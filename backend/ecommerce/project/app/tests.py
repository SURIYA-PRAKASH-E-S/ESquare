from io import BytesIO
from tempfile import TemporaryDirectory
from decimal import Decimal
from unittest.mock import Mock, patch

from django.contrib.auth.models import User
from django.core.files.uploadedfile import SimpleUploadedFile
from django.core import mail
from django.test import TestCase, override_settings
from django.urls import reverse
from django.utils.encoding import force_bytes
from django.utils.http import urlsafe_base64_encode
from PIL import Image
import requests
from rest_framework.test import APIClient

from .models import Order, OrderItem, Product
from .utils import generate_token


@override_settings(EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend")
class CommerceAPITests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.customer = User.objects.create_user(
            username="customer@example.com",
            email="customer@example.com",
            password="SecurePass123!",
            is_active=True,
        )
        self.admin = User.objects.create_user(
            username="admin@example.com",
            email="admin@example.com",
            password="SecurePass123!",
            is_active=True,
            is_staff=True,
        )
        self.product = Product.objects.create(
            user=self.admin,
            name="Sample product",
            price=Decimal("100.00"),
            countInStock=5,
        )

    def order_payload(self, product=None, quantity=2):
        return {
            "orderItems": [{"product": (product or self.product)._id, "qty": quantity, "price": "0.01"}],
            "shippingAddress": {
                "address": "1 Main Street",
                "city": "Example City",
                "postalCode": "12345",
                "country": "Example",
            },
            "paymentMethod": "Cash on Delivery",
            "itemsPrice": "0.01",
            "taxPrice": "0.00",
            "shippingPrice": "0.00",
            "totalPrice": "0.01",
        }

    def registration_payload(self, email="new@example.com"):
        return {
            "fname": "New",
            "lname": "Customer",
            "email": email,
            "password": "SecurePass123!",
        }

    def test_registration_sends_activation_email_and_activates_user(self):
        response = self.client.post(
            reverse("register"),
            self.registration_payload(),
            format="json",
        )

        self.assertEqual(response.status_code, 201)
        user = User.objects.get(username="new@example.com")
        self.assertFalse(user.is_active)
        self.assertEqual(len(mail.outbox), 1)
        self.assertIn("/api/activate/", mail.outbox[0].body)

        uid = urlsafe_base64_encode(force_bytes(user.pk))
        token = generate_token.make_token(user)
        activation = self.client.get(reverse("activate", kwargs={"uidb64": uid, "token": token}))
        user.refresh_from_db()
        self.assertEqual(activation.status_code, 200)
        self.assertTrue(user.is_active)
        login = self.client.post(
            reverse("token_obtain_pair"),
            {"username": user.username, "password": "SecurePass123!"},
            format="json",
        )
        self.assertEqual(login.status_code, 200)
        self.assertIn("token", login.data)

    def test_registration_rejects_duplicate_email_and_username(self):
        User.objects.create_user(
            username="different-username",
            email="duplicate-email@example.com",
            password="SecurePass123!",
        )
        duplicate_email = self.client.post(
            reverse("register"),
            self.registration_payload("duplicate-email@example.com"),
            format="json",
        )
        self.assertEqual(duplicate_email.status_code, 409)
        self.assertEqual(duplicate_email.data["code"], "email_exists")

        User.objects.create_user(
            username="duplicate-username@example.com",
            email="different-email@example.com",
            password="SecurePass123!",
        )
        duplicate_username = self.client.post(
            reverse("register"),
            self.registration_payload("duplicate-username@example.com"),
            format="json",
        )
        self.assertEqual(duplicate_username.status_code, 409)
        self.assertEqual(duplicate_username.data["code"], "username_exists")

    @override_settings(CORS_ALLOWED_ORIGINS=["https://e-square-ashen.vercel.app"])
    def test_registration_errors_include_cors_headers(self):
        User.objects.create_user(
            username="existing@example.com",
            email="existing@example.com",
            password="SecurePass123!",
        )
        response = self.client.post(
            reverse("register"),
            self.registration_payload("existing@example.com"),
            format="json",
            HTTP_ORIGIN="https://e-square-ashen.vercel.app",
        )
        self.assertEqual(response.status_code, 409)
        self.assertEqual(
            response["Access-Control-Allow-Origin"],
            "https://e-square-ashen.vercel.app",
        )

    @override_settings(CORS_ALLOWED_ORIGINS=["https://e-square-ashen.vercel.app"])
    def test_api_cors_preflight_allows_auth_headers_and_supported_methods(self):
        for method in ("GET", "POST", "PUT", "PATCH", "DELETE"):
            response = self.client.options(
                reverse("getProducts"),
                HTTP_ORIGIN="https://e-square-ashen.vercel.app",
                HTTP_ACCESS_CONTROL_REQUEST_METHOD=method,
                HTTP_ACCESS_CONTROL_REQUEST_HEADERS="authorization,content-type",
            )
            self.assertEqual(response.status_code, 200)
            self.assertEqual(
                response["Access-Control-Allow-Origin"],
                "https://e-square-ashen.vercel.app",
            )
            allowed_methods = {
                value.strip()
                for value in response["Access-Control-Allow-Methods"].split(",")
            }
            self.assertIn(method, allowed_methods)
            allowed_headers = {
                value.strip().lower()
                for value in response["Access-Control-Allow-Headers"].split(",")
            }
            self.assertTrue({"authorization", "content-type"} <= allowed_headers)

    def test_registration_email_provider_failure_does_not_create_account(self):
        provider_response = Mock(status_code=422)
        with override_settings(
            EMAIL_BACKEND="app.email.ResendEmailBackend",
            RESEND_API_KEY="test-resend-key",
            RESEND_ACTIVATION_TEMPLATE_ID="test-template-id",
            DEFAULT_FROM_EMAIL="noreply@example.com",
        ), patch("app.email.requests.post", return_value=provider_response):
            response = self.client.post(
                reverse("register"),
                self.registration_payload(),
                format="json",
            )

        self.assertEqual(response.status_code, 503)
        self.assertEqual(response.data["code"], "email_delivery_failed")
        self.assertFalse(User.objects.filter(email="new@example.com").exists())

    def test_registration_timeout_rolls_back_and_retry_succeeds(self):
        provider_response = Mock(status_code=200)
        provider_response.json.return_value = {"id": "email-id"}
        with override_settings(
            EMAIL_BACKEND="app.email.ResendEmailBackend",
            RESEND_API_KEY="test-resend-key",
            RESEND_ACTIVATION_TEMPLATE_ID="test-template-id",
            DEFAULT_FROM_EMAIL="noreply@example.com",
        ), patch("app.email.requests.post", side_effect=requests.Timeout):
            failed = self.client.post(
                reverse("register"),
                self.registration_payload(),
                format="json",
            )

        self.assertEqual(failed.status_code, 503)
        self.assertFalse(User.objects.filter(email="new@example.com").exists())

        with override_settings(
            EMAIL_BACKEND="app.email.ResendEmailBackend",
            RESEND_API_KEY="test-resend-key",
            RESEND_ACTIVATION_TEMPLATE_ID="test-template-id",
            DEFAULT_FROM_EMAIL="noreply@example.com",
        ), patch("app.email.requests.post", return_value=provider_response) as send_email:
            retried = self.client.post(
                reverse("register"),
                self.registration_payload(),
                format="json",
            )

        self.assertEqual(retried.status_code, 201)
        self.assertFalse(User.objects.get(email="new@example.com").is_active)
        self.assertEqual(send_email.call_args.kwargs["timeout"], (3.05, 10))
        payload = send_email.call_args.kwargs["json"]
        self.assertEqual(set(payload), {"from", "to", "subject", "template"})
        self.assertEqual(payload["from"], "noreply@example.com")
        self.assertEqual(payload["to"], ["new@example.com"])
        self.assertEqual(payload["subject"], "Activate your account")
        self.assertEqual(payload["template"]["id"], "test-template-id")
        self.assertEqual(
            payload["template"]["variables"]["USER_FIRST_NAME"],
            "New",
        )
        self.assertTrue(
            payload["template"]["variables"]["ACTIVATION_URL"].startswith(
                "http://testserver/api/activate/"
            )
        )
        self.assertFalse({"html", "text", "react"} & set(payload))

    def test_registration_retries_email_for_existing_inactive_account(self):
        inactive_user = User.objects.create_user(
            username="new@example.com",
            email="new@example.com",
            password="OriginalPass123!",
            first_name="Original",
            is_active=False,
        )
        rejected_response = Mock(status_code=403)
        rejected_response.json.return_value = {
            "name": "validation_error",
            "message": "Sender is not verified for customer@example.com; key test-resend-key",
        }
        success_response = Mock(status_code=200)
        success_response.json.return_value = {"id": "email-id"}
        resend_settings = {
            "EMAIL_BACKEND": "app.email.ResendEmailBackend",
            "RESEND_API_KEY": "test-resend-key",
            "RESEND_ACTIVATION_TEMPLATE_ID": "test-template-id",
            "DEFAULT_FROM_EMAIL": "noreply@example.com",
        }

        with override_settings(**resend_settings), patch(
            "app.email.requests.post", return_value=rejected_response
        ), self.assertLogs("app.email", level="WARNING") as captured_logs:
            failed = self.client.post(
                reverse("register"),
                self.registration_payload(),
                format="json",
            )

        self.assertEqual(failed.status_code, 503)
        self.assertEqual(User.objects.filter(email="new@example.com").count(), 1)
        inactive_user.refresh_from_db()
        self.assertFalse(inactive_user.is_active)
        self.assertEqual(inactive_user.first_name, "Original")

        safe_log = "\n".join(captured_logs.output)
        self.assertIn("HTTP 403", safe_log)
        self.assertIn("validation_error", safe_log)
        self.assertIn("[redacted-email]", safe_log)
        self.assertIn("[redacted-key]", safe_log)
        self.assertNotIn("customer@example.com", safe_log)
        self.assertNotIn("test-resend-key", safe_log)

        with override_settings(**resend_settings), patch(
            "app.email.requests.post", return_value=success_response
        ) as send_email:
            retried = self.client.post(
                reverse("register"),
                self.registration_payload(),
                format="json",
            )

        self.assertEqual(retried.status_code, 200)
        self.assertEqual(User.objects.filter(email="new@example.com").count(), 1)
        inactive_user.refresh_from_db()
        self.assertFalse(inactive_user.is_active)
        self.assertEqual(inactive_user.first_name, "Original")
        self.assertTrue(send_email.called)
        request_args = send_email.call_args
        self.assertEqual(request_args.args[0], "https://api.resend.com/emails")
        self.assertEqual(
            request_args.kwargs["headers"]["Authorization"],
            "Bearer test-resend-key",
        )
        self.assertEqual(request_args.kwargs["json"]["to"], ["new@example.com"])

    def test_invalid_activation_token_does_not_activate_account(self):
        response = self.client.post(
            reverse("register"),
            self.registration_payload(),
            format="json",
        )
        self.assertEqual(response.status_code, 201)
        user = User.objects.get(email="new@example.com")
        uid = urlsafe_base64_encode(force_bytes(user.pk))
        token = generate_token.make_token(user) + "invalid"

        activation = self.client.get(reverse("activate", kwargs={"uidb64": uid, "token": token}))
        user.refresh_from_db()
        self.assertEqual(activation.status_code, 200)
        self.assertFalse(user.is_active)

    def test_jwt_login_and_invalid_authentication(self):
        login = self.client.post(
            reverse("token_obtain_pair"),
            {"username": self.customer.username, "password": "SecurePass123!"},
            format="json",
        )
        self.assertEqual(login.status_code, 200)
        self.assertIn("token", login.data)

        invalid_login = self.client.post(
            reverse("token_obtain_pair"),
            {"username": self.customer.username, "password": "wrong-password"},
            format="json",
        )
        self.assertEqual(invalid_login.status_code, 401)
        self.assertEqual(invalid_login.data["detail"], "Invalid email or password.")

        inactive = User.objects.create_user(
            username="inactive@example.com",
            email="inactive@example.com",
            password="SecurePass123!",
            is_active=False,
        )
        inactive_login = self.client.post(
            reverse("token_obtain_pair"),
            {"username": inactive.username, "password": "SecurePass123!"},
            format="json",
        )
        self.assertEqual(inactive_login.status_code, 401)
        self.assertIn("not activated", str(inactive_login.data["detail"]))

        self.client.credentials(HTTP_AUTHORIZATION="Bearer invalid-token")
        denied = self.client.get(reverse("myorders"))
        self.assertEqual(denied.status_code, 401)

    def test_product_read_and_admin_crud_permissions(self):
        listing = self.client.get(reverse("getProducts"))
        detail = self.client.get(reverse("getProduct", kwargs={"pk": self.product._id}))
        self.assertEqual(listing.status_code, 200)
        self.assertEqual(listing.data[0]["_id"], self.product._id)
        self.assertEqual(detail.status_code, 200)

        self.client.force_authenticate(self.customer)
        denied = self.client.post(reverse("product-create"), {}, format="json")
        self.assertEqual(denied.status_code, 403)

        self.client.force_authenticate(self.admin)
        created = self.client.post(reverse("product-create"), {}, format="json")
        self.assertEqual(created.status_code, 200)
        updated = self.client.put(
            reverse("product-update", kwargs={"pk": created.data["_id"]}),
            {
                "name": "Updated item",
                "price": "25.50",
                "countInStock": 3,
                "brand": "Brand",
                "category": "Category",
                "description": "Description",
            },
            format="json",
        )
        self.assertEqual(updated.status_code, 200)
        self.assertEqual(updated.data["name"], "Updated item")
        deleted = self.client.delete(
            reverse("product-delete", kwargs={"pk": created.data["_id"]})
        )
        self.assertEqual(deleted.status_code, 200)

    def test_user_management_requires_admin_and_customers_cannot_promote(self):
        self.client.force_authenticate(self.customer)
        list_response = self.client.get(reverse("getUsers"))
        update_response = self.client.put(
            reverse("updateUser", kwargs={"pk": self.customer.pk}),
            {"first_name": "Attacker", "last_name": "Customer", "email": self.customer.email, "isAdmin": True},
            format="json",
        )
        self.assertEqual(list_response.status_code, 403)
        self.assertEqual(update_response.status_code, 403)

        own_profile = self.client.get(reverse("getUserById", kwargs={"pk": self.customer.pk}))
        other_profile = self.client.get(reverse("getUserById", kwargs={"pk": self.admin.pk}))
        self.assertEqual(own_profile.status_code, 200)
        self.assertEqual(other_profile.status_code, 403)

        self.client.force_authenticate(self.admin)
        updated = self.client.put(
            reverse("updateUser", kwargs={"pk": self.customer.pk}),
            {
                "first_name": "Updated",
                "last_name": "Customer",
                "email": self.customer.email,
                "isAdmin": False,
            },
            format="json",
        )
        self.assertEqual(updated.status_code, 200)
        self.assertEqual(updated.data["first_name"], "Updated")

        self.client.force_authenticate(self.customer)
        profile_update = self.client.put(
            reverse("updateUserProfile"),
            {"fname": "Profile", "lname": "Customer", "password": ""},
            format="json",
        )
        self.assertEqual(profile_update.status_code, 200)
        self.assertEqual(profile_update.data["first_name"], "Profile")

    def test_order_uses_server_price_and_updates_stock(self):
        self.client.force_authenticate(self.customer)
        response = self.client.post(reverse("orders-add"), self.order_payload(), format="json")

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["totalPrice"], "256.00")
        self.assertEqual(response.data["taxPrice"], "6.00")
        self.assertEqual(response.data["shippingPrice"], "50.00")
        self.assertEqual(OrderItem.objects.get(order_id=response.data["_id"]).price, "100.00")
        self.product.refresh_from_db()
        self.assertEqual(self.product.countInStock, 3)

    def test_insufficient_stock_creates_no_partial_order(self):
        self.client.force_authenticate(self.customer)
        response = self.client.post(
            reverse("orders-add"),
            self.order_payload(quantity=6),
            format="json",
        )

        self.assertEqual(response.status_code, 400)
        self.assertEqual(Order.objects.count(), 0)
        self.product.refresh_from_db()
        self.assertEqual(self.product.countInStock, 5)

    def test_invalid_server_product_price_rejects_order(self):
        self.product.price = Decimal("-1.00")
        self.product.save(update_fields=["price"])
        self.client.force_authenticate(self.customer)

        response = self.client.post(reverse("orders-add"), self.order_payload(), format="json")

        self.assertEqual(response.status_code, 400)
        self.assertEqual(Order.objects.count(), 0)
        self.product.refresh_from_db()
        self.assertEqual(self.product.countInStock, 5)

    def test_product_image_upload_is_admin_only_and_returns_saved_image(self):
        self.client.force_authenticate(self.customer)
        denied = self.client.post(reverse("image-upload"), {}, format="multipart")
        self.assertEqual(denied.status_code, 403)

        image_buffer = BytesIO()
        Image.new("RGB", (1, 1), color="red").save(image_buffer, format="PNG")
        image_buffer.seek(0)
        uploaded_file = SimpleUploadedFile(
            "product.png",
            image_buffer.read(),
            content_type="image/png",
        )

        self.client.force_authenticate(self.admin)
        with TemporaryDirectory() as media_root:
            with override_settings(
                MEDIA_ROOT=media_root,
                STORAGES={
                    "default": {"BACKEND": "django.core.files.storage.FileSystemStorage"},
                    "staticfiles": {
                        "BACKEND": "whitenoise.storage.CompressedManifestStaticFilesStorage"
                    },
                },
            ):
                response = self.client.post(
                    reverse("image-upload"),
                    {"product_id": self.product._id, "image": uploaded_file},
                    format="multipart",
                )

        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.data["image"].endswith("product.png"))

    def test_order_history_and_private_order_details(self):
        self.client.force_authenticate(self.customer)
        created = self.client.post(reverse("orders-add"), self.order_payload(quantity=1), format="json")
        order_id = created.data["_id"]

        history = self.client.get(reverse("myorders"))
        details = self.client.get(reverse("user-order", kwargs={"pk": order_id}))
        self.assertEqual(history.status_code, 200)
        self.assertEqual(len(history.data), 1)
        self.assertEqual(details.status_code, 200)

        other_customer = User.objects.create_user(
            username="other@example.com",
            password="SecurePass123!",
            is_active=True,
        )
        self.client.force_authenticate(other_customer)
        self.assertEqual(
            self.client.get(reverse("user-order", kwargs={"pk": order_id})).status_code,
            403,
        )

        self.client.force_authenticate(self.admin)
        self.assertEqual(self.client.get(reverse("orders")).status_code, 200)
        self.assertEqual(
            self.client.get(reverse("user-order", kwargs={"pk": order_id})).status_code,
            200,
        )
        delivered = self.client.put(reverse("order-deliver", kwargs={"pk": order_id}), {}, format="json")
        self.assertEqual(delivered.status_code, 200)
        self.assertTrue(delivered.data["isDelivered"])
