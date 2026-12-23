import logging
import re

import requests
from django.conf import settings
from django.core.mail.backends.base import BaseEmailBackend

logger = logging.getLogger(__name__)
EMAIL_PATTERN = re.compile(r"[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}")
API_KEY_PATTERN = re.compile(r"\bre_[A-Za-z0-9_-]+\b")
BEARER_PATTERN = re.compile(r"\bBearer\s+\S+", re.IGNORECASE)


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
        template_id = getattr(settings, "RESEND_ACTIVATION_TEMPLATE_ID", "")
        if not api_key or not settings.DEFAULT_FROM_EMAIL or not template_id:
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
        template_id = getattr(settings, "RESEND_ACTIVATION_TEMPLATE_ID", "")
        template_variables = getattr(message, "template_variables", None)
        if not template_id or not isinstance(template_variables, dict):
            raise EmailDeliveryError("email template configuration is missing")

        payload = {
            "from": message.from_email or settings.DEFAULT_FROM_EMAIL,
            "to": message.recipients(),
            "subject": message.subject,
            "template": {
                "id": template_id,
                "variables": template_variables,
            },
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
            details = self._safe_error_details(response, api_key)
            logger.warning(
                "Resend rejected email delivery with HTTP %s: %s",
                response.status_code,
                details,
            )
            self._raise_failure(f"Resend returned HTTP {response.status_code}")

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

    @staticmethod
    def _safe_error_details(response, api_key):
        try:
            error_data = response.json()
        except ValueError:
            return "provider returned a non-JSON error response"

        if not isinstance(error_data, dict):
            return "provider returned an unexpected error response"

        code = error_data.get("name") or error_data.get("code")
        message = error_data.get("message")
        safe_parts = []
        if isinstance(code, str) and re.fullmatch(r"[A-Za-z0-9_.-]{1,80}", code):
            safe_code = code.replace(api_key, "[redacted-key]")
            safe_code = API_KEY_PATTERN.sub("[redacted-key]", safe_code)
            safe_parts.append(f"code={safe_code}")
        if isinstance(message, str):
            safe_message = message.replace(api_key, "[redacted-key]")
            safe_message = API_KEY_PATTERN.sub("[redacted-key]", safe_message)
            safe_message = BEARER_PATTERN.sub("Bearer [redacted]", safe_message)
            safe_message = EMAIL_PATTERN.sub("[redacted-email]", safe_message)
            safe_parts.append(f"message={safe_message[:240]}")
        return "; ".join(safe_parts) or "provider returned no safe error details"

    def _raise_failure(self, reason, error=None):
        raise EmailDeliveryError(reason) from error
