from io import BytesIO
from tempfile import TemporaryDirectory
from decimal import Decimal

from django.contrib.auth.models import User
from django.core.files.uploadedfile import SimpleUploadedFile
from django.core import mail
from django.test import TestCase, override_settings
from django.urls import reverse
from django.utils.encoding import force_bytes
from django.utils.http import urlsafe_base64_encode
from PIL import Image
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

    def test_registration_sends_activation_email_and_activates_user(self):
        response = self.client.post(
            reverse("register"),
            {
                "fname": "New",
                "lname": "Customer",
                "email": "new@example.com",
                "password": "SecurePass123!",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201)
        user = User.objects.get(username="new@example.com")
        self.assertFalse(user.is_active)
        self.assertEqual(len(mail.outbox), 1)

        uid = urlsafe_base64_encode(force_bytes(user.pk))
        token = generate_token.make_token(user)
        activation = self.client.get(reverse("activate", kwargs={"uidb64": uid, "token": token}))
        user.refresh_from_db()
        self.assertEqual(activation.status_code, 200)
        self.assertTrue(user.is_active)

    def test_jwt_login_and_invalid_authentication(self):
        login = self.client.post(
            reverse("token_obtain_pair"),
            {"username": self.customer.username, "password": "SecurePass123!"},
            format="json",
        )
        self.assertEqual(login.status_code, 200)
        self.assertIn("token", login.data)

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
            with override_settings(MEDIA_ROOT=media_root):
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
