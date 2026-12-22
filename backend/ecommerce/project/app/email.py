import logging

import requests
from django.conf import settings
from django.core.mail.backends.base import BaseEmailBackend

logger = logging.getLogger(__name__)


class EmailDeliveryError(Exception):
    def __init__(self, reason):
        self.reason = reason
        super().__init__(reason)


class ResendEmailBackend(BaseEmailBackend):
    api_url = "https://api.resend.com/emails"
    timeout = (3.05, 10)

    def send_messages(self, email_messages):
        if not email_messages:
            return 0

        api_key = getattr(settings, "RESEND_API_KEY", "")
        if not api_key or not settings.DEFAULT_FROM_EMAIL:
            raise EmailDeliveryError("email configuration is missing")

        sent_count = 0
        for message in email_messages:
            try:
                self._send_message(message, api_key)
            except EmailDeliveryError as error:
                if not self.fail_silently:
                    raise
                logger.warning("Resend email delivery failed (%s).", error.reason)
                continue
            sent_count += 1

        return sent_count

    def _send_message(self, message, api_key):
        payload = {
            "from": message.from_email or settings.DEFAULT_FROM_EMAIL,
            "to": message.recipients(),
            "subject": message.subject,
            "html" if message.content_subtype == "html" else "text": message.body,
        }
        try:
            response = requests.post(
                self.api_url,
                json=payload,
                headers={"Authorization": f"Bearer {api_key}"},
                timeout=self.timeout,
            )
        except requests.Timeout as error:
            self._raise_failure("request timed out", error)
        except requests.RequestException as error:
            self._raise_failure("connection failed", error)

        if not 200 <= response.status_code < 300:
            logger.warning("Resend rejected an email request with HTTP %s.", response.status_code)
            self._raise_failure("provider rejected request")

        try:
            response_data = response.json()
        except ValueError as error:
            self._raise_failure("provider returned invalid JSON", error)

        if (
            not isinstance(response_data, dict)
            or not isinstance(response_data.get("id"), str)
            or not response_data["id"].strip()
        ):
            self._raise_failure("provider returned an invalid response")

    def _raise_failure(self, reason, error=None):
        raise EmailDeliveryError(reason) from error
