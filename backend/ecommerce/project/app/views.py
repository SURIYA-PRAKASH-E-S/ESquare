from decimal import Decimal, InvalidOperation, ROUND_HALF_UP
import logging

from django.conf import settings
from django.contrib.auth import get_user_model, password_validation
from django.core.exceptions import ValidationError
from django.core.mail import EmailMessage
from django.core.validators import validate_email
from django.db import IntegrityError, transaction
from django.db.models import F
from django.shortcuts import get_object_or_404, render
from django.template.loader import render_to_string
from django.utils import timezone
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_decode, urlsafe_base64_encode
from django.views import View
from PIL import Image as PillowImage, UnidentifiedImageError
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.exceptions import AuthenticationFailed
from rest_framework.permissions import AllowAny, IsAdminUser, IsAuthenticated
from rest_framework.response import Response
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework_simplejwt.views import TokenObtainPairView

from .email import EmailDeliveryError
from .models import Order, OrderItem, Product, ShippingAddress
from .serializer import OrderSerializer, ProductSerializer, UserSerializer, UserSerializerWithToken
from .utils import generate_token

User = get_user_model()
logger = logging.getLogger(__name__)
TAX_RATE = Decimal("0.03")
FREE_SHIPPING_THRESHOLD = Decimal("10000.00")
SHIPPING_FEE = Decimal("50.00")
MAX_IMAGE_SIZE = 5 * 1024 * 1024


def _money(value):
    return value.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)


def _order_input_error(message):
    return Response({"detail": message}, status=status.HTTP_400_BAD_REQUEST)


class StockUnavailable(Exception):
    pass
@api_view(['GET'])
@permission_classes([AllowAny])
def getRoutes(request):
    myapis=[{
        "products": request.build_absolute_uri("/api/products/"),
        "product": request.build_absolute_uri("/api/product/1/"),
        "login": request.build_absolute_uri("/api/users/login"),
        "register": request.build_absolute_uri("/api/users/register/"),
    }]
    return Response(myapis)

@api_view(['GET'])
@permission_classes([AllowAny])
def getProducts(request):
    products = Product.objects.all()
    serializer = ProductSerializer(products, many=True)
    return Response(serializer.data)

@api_view(['GET'])
@permission_classes([AllowAny])
def getProduct(request, pk):
    product = get_object_or_404(Product, _id=pk)
    serializer = ProductSerializer(product, many=False)
    return Response(serializer.data)

# class MyTokenObtainPairSerializer(TokenObtainPairSerializer):
#     @classmethod
#     def get_token(cls, user):
#         token = super().get_token(user)

#         # Add custom claims
#         token['username'] = user.username
#         token['email'] = user.email
#         # ...

#         return token

class MyTokenObtainPairSerializer(TokenObtainPairSerializer):
    def validate(self, attrs):
        username_field = User.USERNAME_FIELD
        username = str(attrs.get(username_field, "")).strip()
        if "@" in username:
            username = username.lower()
        attrs[username_field] = username

        user = User.objects.filter(**{username_field: username}).first()
        password = attrs.get("password")
        if user and not user.is_active and isinstance(password, str) and user.check_password(password):
            raise AuthenticationFailed(
                "Your account is not activated. Please use the activation link sent to your email."
            )

        try:
            data = super().validate(attrs)
        except AuthenticationFailed as error:
            raise AuthenticationFailed("Invalid email or password.") from error

        serializer = UserSerializerWithToken(self.user).data
        for k, v in serializer.items():
            data[k] = v

        return data


class MyTokenObtainPairView(TokenObtainPairView):
    serializer_class = MyTokenObtainPairSerializer


def _send_activation_email(request, user):
    uid = urlsafe_base64_encode(force_bytes(user.pk))
    token = generate_token.make_token(user)
    activation_path = f"/api/activate/{uid}/{token}/"
    activation_url = request.build_absolute_uri(activation_path)
    message = render_to_string('activate_account.html', {
        'user': user,
        'activation_url': activation_url,
        'uid': uid,
        'token': token,
    })
    email_message = EmailMessage(
        subject='Activate your account',
        body=message,
        from_email=settings.DEFAULT_FROM_EMAIL,
        to=[user.email],
    )
    email_message.content_subtype = 'html'
    email_message.template_variables = {
        "USER_FIRST_NAME": user.first_name,
        "ACTIVATION_URL": activation_url,
    }
    if not email_message.send(fail_silently=False):
        raise EmailDeliveryError("provider did not accept the activation email")



@api_view(['POST'])
@permission_classes([AllowAny])
def registerUser(request):
    data = request.data
    email = data.get('email')
    password = data.get('password', '')
    first_name = data.get('fname')
    last_name = data.get('lname')

    if (
        not isinstance(first_name, str)
        or not first_name.strip()
        or not isinstance(last_name, str)
        or not last_name.strip()
        or not isinstance(email, str)
        or not email.strip()
        or len(first_name) > 150
        or len(last_name) > 150
        or not isinstance(password, str)
        or not password
    ):
        return _order_input_error("First name, last name, email, and password are required.")

    email = email.strip().lower()
    username = email
    first_name = first_name.strip()
    last_name = last_name.strip()
    if len(email) > 150:
        return _order_input_error("Enter a valid email address and name.")

    user_candidate = User(username=username, email=email, first_name=first_name, last_name=last_name)
    try:
        validate_email(email)
        password_validation.validate_password(password, user=user_candidate)
        with transaction.atomic():
            user = User.objects.filter(email__iexact=email).first()
            is_retry = user is not None and not user.is_active
            if user and user.is_active:
                return Response(
                    {"detail": "An account with this email already exists.", "code": "email_exists"},
                    status=status.HTTP_409_CONFLICT,
                )
            if user is None:
                if User.objects.filter(username__iexact=username).exists():
                    return Response(
                        {"detail": "An account with this username already exists.", "code": "username_exists"},
                        status=status.HTTP_409_CONFLICT,
                    )
                user = User.objects.create_user(
                    username=username,
                    email=email,
                    first_name=first_name,
                    last_name=last_name,
                    password=password,
                    is_active=False,
                )
            _send_activation_email(request, user)
        return Response({
            'details': 'Registration successful! Please check your email to activate your account.'
        }, status=status.HTTP_200_OK if is_retry else status.HTTP_201_CREATED)
    except ValidationError as error:
        return Response({'detail': error.messages}, status=status.HTTP_400_BAD_REQUEST)
    except EmailDeliveryError as error:
        logger.warning("Activation email delivery failed (%s).", error.reason)
        return Response(
            {
                "detail": "We could not send the activation email. Please try again later.",
                "code": "email_delivery_failed",
            },
            status=status.HTTP_503_SERVICE_UNAVAILABLE,
        )
    except IntegrityError:
        if User.objects.filter(email__iexact=email).exists():
            return Response(
                {"detail": "An account with this email already exists.", "code": "email_exists"},
                status=status.HTTP_409_CONFLICT,
            )
        if User.objects.filter(username__iexact=username).exists():
            return Response(
                {"detail": "An account with this username already exists.", "code": "username_exists"},
                status=status.HTTP_409_CONFLICT,
            )
        logger.exception("Unexpected database error during registration.")
        return Response(
            {"detail": "Registration could not be completed. Please try again later."},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )



class ActivateAccount(View):
    def get(self, request, uidb64, token):
        try:
            uid = force_str(urlsafe_base64_decode(uidb64))
            user = User.objects.get(pk=uid)
        except (TypeError, ValueError, OverflowError, User.DoesNotExist):
            user = None

        if user is not None and generate_token.check_token(user, token):
            user.is_active = True
            user.save()
            message = {'detail': 'Account activated successfully'}
            return render(request, 'activate_success.html', {'message': message})
        else:
            message = {'detail': 'Activation link is invalid'}
            return render(request, 'activate_failed.html', {'message': message})



@api_view(['POST'])
@permission_classes([IsAuthenticated])
def addOrderItems(request):
    data = request.data
    order_items = data.get('orderItems')
    shipping_data = data.get('shippingAddress')

    if not isinstance(order_items, list) or not order_items:
        return _order_input_error("An order must contain at least one item.")
    if len(order_items) > 50:
        return _order_input_error("An order cannot contain more than 50 line items.")
    if data.get('paymentMethod') != "Cash on Delivery":
        return _order_input_error("Cash on Delivery is the only supported payment method.")
    if not isinstance(shipping_data, dict) or any(
        not str(shipping_data.get(field, '')).strip()
        for field in ('address', 'city', 'postalCode', 'country')
    ):
        return _order_input_error("Complete shipping address details are required.")
    if any(len(str(shipping_data[field]).strip()) > 200 for field in ('address', 'city', 'postalCode', 'country')):
        return _order_input_error("Shipping address fields cannot exceed 200 characters.")

    quantities = {}
    for item in order_items:
        if not isinstance(item, dict):
            return _order_input_error("Each order item must be an object.")
        try:
            raw_product_id = item.get('product')
            raw_quantity = item.get('qty')
            if isinstance(raw_product_id, bool) or isinstance(raw_quantity, bool):
                raise ValueError
            product_id = int(raw_product_id)
            quantity = int(raw_quantity)
            if str(product_id) != str(raw_product_id) or str(quantity) != str(raw_quantity):
                raise ValueError
        except (TypeError, ValueError):
            return _order_input_error("Order items require a valid product and quantity.")
        if quantity < 1:
            return _order_input_error("Order item quantities must be positive.")
        quantities[product_id] = quantities.get(product_id, 0) + quantity

    try:
        with transaction.atomic():
            products = {
                product._id: product
                for product in Product.objects.select_for_update().filter(_id__in=quantities)
            }
            if len(products) != len(quantities):
                return _order_input_error("One or more products are no longer available.")

            for product_id, quantity in quantities.items():
                product = products[product_id]
                if product.price is None or product.price < 0:
                    return _order_input_error(f"{product.name or 'A product'} has an invalid price.")
                if product.countInStock is None or product.countInStock < quantity:
                    return _order_input_error(
                        f"Insufficient stock for {product.name or 'a product'}."
                    )

            items_total = _money(sum(
                (products[product_id].price * quantity for product_id, quantity in quantities.items()),
                Decimal("0.00"),
            ))
            tax_total = _money(items_total * TAX_RATE)
            shipping_total = (
                Decimal("0.00") if items_total > FREE_SHIPPING_THRESHOLD else SHIPPING_FEE
            )
            order_total = _money(items_total + tax_total + shipping_total)

            order = Order.objects.create(
                user=request.user,
                paymentMethod="Cash on Delivery",
                taxPrice=str(tax_total),
                shippingPrice=str(shipping_total),
                totalPrice=str(order_total),
            )
            ShippingAddress.objects.create(
                order=order,
                address=str(shipping_data['address']).strip(),
                city=str(shipping_data['city']).strip(),
                postalCode=str(shipping_data['postalCode']).strip(),
                country=str(shipping_data['country']).strip(),
                shippingPrice=str(shipping_total),
            )

            for product_id, quantity in quantities.items():
                product = products[product_id]
                updated = Product.objects.filter(
                    _id=product_id,
                    countInStock__gte=quantity,
                ).update(countInStock=F('countInStock') - quantity)
                if updated != 1:
                    raise StockUnavailable(
                        f"Insufficient stock for {product.name or 'a product'}."
                    )

            for item in order_items:
                product = products[int(item['product'])]
                quantity = int(item['qty'])
                OrderItem.objects.create(
                    product=product,
                    order=order,
                    name=product.name or '',
                    qty=quantity,
                    price=str(product.price),
                    image=product.image.url if product.image else '',
                )

        return Response(OrderSerializer(order).data, status=status.HTTP_201_CREATED)
    except StockUnavailable as error:
        return _order_input_error(str(error))
    except (InvalidOperation, TypeError, ValueError):
        return _order_input_error("The order contains invalid item data.")



@api_view(['GET'])
@permission_classes([IsAdminUser])
def getOrders(request):
    orders = Order.objects.all()
    serializer = OrderSerializer(orders, many=True)
    return Response(serializer.data)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def getMyOrders(request):
    user=request.user
    orders = user.order_set.all()
    serializer = OrderSerializer(orders, many=True)
    return Response(serializer.data)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def getOrderById(request, pk):
    user = request.user
    try:
        order = Order.objects.get(_id=pk)
        if user.is_staff or order.user == user:
            serializer = OrderSerializer(order, many=False)
            return Response(serializer.data)
        else:
            return Response({'detail': 'Not authorized to view this order'}, status=status.HTTP_403_FORBIDDEN)
    except Order.DoesNotExist:
        return Response({'detail': 'Order not found'}, status=status.HTTP_404_NOT_FOUND)


@api_view(['PUT'])
@permission_classes([IsAdminUser])
def updateOrderToDelivered(request, pk):
    order = get_object_or_404(Order, _id=pk)
    if not order.isDelivered:
        order.isDelivered = True
        order.deliveredAt = timezone.now()
        order.save(update_fields=['isDelivered', 'deliveredAt'])
    return Response(OrderSerializer(order).data)
 

# Admin views for product management
@api_view(['POST'])
@permission_classes([IsAdminUser])
def createProduct(request):
    user = request.user
    product = Product.objects.create(
        user=user,
        name='Sample Name',
        price=0,
        brand='Sample Brand',
        countInStock=0,
        category='Sample Category',
        description=''
    )
    serializer = ProductSerializer(product, many=False)
    return Response(serializer.data)



@api_view(['PUT'])
@permission_classes([IsAdminUser])
def updateProduct(request, pk):
    data = request.data
    product = get_object_or_404(Product, _id=pk)
    try:
        price = Decimal(str(data.get('price')))
        stock = int(data.get('countInStock'))
    except (InvalidOperation, TypeError, ValueError):
        return _order_input_error("Price and stock must be valid numbers.")
    if (
        not price.is_finite()
        or price < 0
        or price > Decimal("99999.99")
        or stock < 0
        or stock > 2147483647
    ):
        return _order_input_error("Price or stock is outside the supported range.")
    product.name = str(data.get('name', '')).strip()
    product.price = price
    product.brand = str(data.get('brand', '')).strip()
    product.countInStock = stock
    product.category = str(data.get('category', '')).strip()
    product.description = str(data.get('description', '')).strip()
    if not product.name or len(product.name) > 200:
        return _order_input_error("Product name is required and cannot exceed 200 characters.")
    if len(product.brand) > 200 or len(product.category) > 200:
        return _order_input_error("Brand and category cannot exceed 200 characters.")
    product.save()
    serializer = ProductSerializer(product, many=False)
    return Response(serializer.data)


@api_view(['POST'])
@permission_classes([IsAdminUser])
def uploadImage(request):
    try:
        product_id = int(request.data.get('product_id'))
    except (TypeError, ValueError):
        return _order_input_error("A valid product ID is required.")
    product = get_object_or_404(Product, _id=product_id)
    image = request.FILES.get('image')
    if not image:
        return _order_input_error("An image file is required.")
    if image.size > MAX_IMAGE_SIZE:
        return _order_input_error("Image file must be 5 MB or smaller.")
    try:
        with PillowImage.open(image) as uploaded_image:
            uploaded_image.verify()
    except (UnidentifiedImageError, OSError, ValueError, PillowImage.DecompressionBombError):
        return _order_input_error("The uploaded file is not a valid image.")
    image.seek(0)
    product.image = image
    product.save()
    return Response({'image': product.image.url}, status=status.HTTP_200_OK)



@api_view(['DELETE'])
@permission_classes([IsAdminUser])
def deleteProduct(request, pk):
    try:
        product = Product.objects.get(_id=pk)
        product.delete()

        return Response(
            {'detail': 'Product deleted successfully'},
            status=status.HTTP_200_OK
        )

    except Product.DoesNotExist:
        return Response(
            {'detail': 'Product not found'},
            status=status.HTTP_404_NOT_FOUND
        )

@api_view(['GET'])
@permission_classes([IsAdminUser])
def getUsers(request):
    users = User.objects.all()
    serializer = UserSerializer(users, many=True)
    return Response(serializer.data)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def getUserById(request, pk):
    try:
        user = User.objects.get(id=pk)
        if not (request.user.is_staff or request.user.id == user.id):
            return Response({'detail': 'Not authorized to view this user'}, status=status.HTTP_403_FORBIDDEN)
        serializer = UserSerializer(user, many=False)
        return Response(serializer.data)
    except User.DoesNotExist:
        return Response({'detail': 'User not found'}, status=status.HTTP_404_NOT_FOUND)



@api_view(['GET'])
@permission_classes([IsAuthenticated])
def getUserProfile(request):
    user = request.user
    serializer = UserSerializer(user, many=False)
    return Response(serializer.data)


@api_view(['PUT'])
@permission_classes([IsAuthenticated])
def updateUserProfile(request):
    user = request.user
    data = request.data

    first_name = str(data.get('fname', '')).strip()
    last_name = str(data.get('lname', '')).strip()
    if not first_name or not last_name or len(first_name) > 150 or len(last_name) > 150:
        return _order_input_error("First name and last name are required.")

    user.first_name = first_name
    user.last_name = last_name
    password = data.get('password', '')
    if password:
        try:
            password_validation.validate_password(password, user=user)
        except ValidationError as error:
            return Response({'detail': error.messages}, status=status.HTTP_400_BAD_REQUEST)
        user.set_password(password)

    user.save()
    return Response(UserSerializerWithToken(user).data)
    



@api_view(['PUT'])
@permission_classes([IsAdminUser])
def updateUser(request, pk):
    try:
        user = User.objects.get(id=pk)
        data = request.data

        first_name = str(data.get('first_name', '')).strip()
        last_name = str(data.get('last_name', '')).strip()
        email = str(data.get('email', '')).strip().lower()
        if (
            not first_name
            or not last_name
            or len(first_name) > 150
            or len(last_name) > 150
            or not email
            or len(email) > 150
        ):
            return _order_input_error("First name, last name, and email are required.")
        validate_email(email)
        if User.objects.exclude(id=user.id).filter(email__iexact=email).exists():
            return _order_input_error("That email address is already in use.")
        user.first_name = first_name
        user.last_name = last_name
        user.email = email
        user.username = email
        is_admin = data.get('isAdmin', user.is_staff)
        if not isinstance(is_admin, bool):
            return _order_input_error("The admin flag must be a boolean.")
        user.is_staff = is_admin
        user.save()
        serializer = UserSerializer(user, many=False)
        return Response(serializer.data)

    except User.DoesNotExist:
        return Response({'detail': 'User not found'}, status=status.HTTP_404_NOT_FOUND)
    except IntegrityError:
        return _order_input_error("That email address is already in use.")
    except ValidationError as error:
        return Response({'detail': error.messages}, status=status.HTTP_400_BAD_REQUEST)


@api_view(['DELETE'])
@permission_classes([IsAdminUser])
def deleteUser(request, pk):
    try:
        user = User.objects.get(id=pk)
        user.delete()

        return Response(
            {'detail': 'User deleted successfully'},
            status=status.HTTP_200_OK
        )

    except User.DoesNotExist:
        return Response(
            {'detail': 'User not found'},
            status=status.HTTP_404_NOT_FOUND
        )