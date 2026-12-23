import logging
from urllib.parse import urlparse

import requests
from django.conf import settings
from django.core.mail.backends.base import BaseEmailBackend

logger = logging.getLogger(__name__)


class EmailDeliveryError(Exception):
    def __init__(self, reason):
        self.reason = reason
        super().__init__(reason)


class GmailScriptEmailBackend(BaseEmailBackend):
    timeout = (5, 20)

    def send_messages(self, email_messages):
        if not email_messages:
            return 0

        sent_count = 0
        for message in email_messages:
            try:
                self._send_message(message)
            except EmailDeliveryError as error:
                if not self.fail_silently:
                    raise
                logger.warning("Gmail Script email delivery failed (%s).", error.reason)
                continue
            sent_count += 1

        return sent_count

    @staticmethod
    def _send_message(message):
        script_url = getattr(settings, "GMAIL_SCRIPT_URL", "")
        secret = getattr(settings, "GMAIL_SCRIPT_SECRET", "")
        if not script_url or not secret:
            raise EmailDeliveryError("email configuration is missing")
        parsed_url = urlparse(script_url)
        if parsed_url.scheme != "https" or not parsed_url.netloc:
            raise EmailDeliveryError("email configuration must use HTTPS")

        payload = {
            "secret": secret,
            "to": ", ".join(message.recipients()),
            "subject": message.subject,
            "html": message.body,
        }
        try:
            response = requests.post(
                script_url,
                json=payload,
                timeout=GmailScriptEmailBackend.timeout,
                allow_redirects=True,
            )
        except requests.Timeout as error:
            raise EmailDeliveryError("request timed out") from error
        except requests.RequestException as error:
            raise EmailDeliveryError("request failed") from error

        if response.status_code != 200:
            raise EmailDeliveryError(f"Gmail Script returned HTTP {response.status_code}")

        try:
            response_data = response.json()
        except ValueError as error:
            raise EmailDeliveryError("provider returned invalid JSON") from error

        if not isinstance(response_data, dict) or response_data.get("ok") is not True:
            raise EmailDeliveryError("provider rejected the email")
