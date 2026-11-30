from app import views
from django.urls import path


urlpatterns = [
    path('', views.getRoutes, name='getRoutes'),
    path('products/', views.getProducts, name='getProducts'),
    path('product/<int:pk>/', views.getProduct, name='getProduct'),
    path('users/login', views.MyTokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('users/register/', views.registerUser, name='register'),
    path('activate/<uidb64>/<token>/', views.ActivateAccount.as_view(), name='activate'),
    path('orders/add/',views.addOrderItems, name='orders-add'),
    path('orders/',views.getOrders, name='orders'),
    path('orders/myorders/',views.getMyOrders, name='myorders'),
    path('orders/<int:pk>/',views.getOrderById, name='user-order'),
    path('orders/<int:pk>/deliver/', views.updateOrderToDelivered, name='order-deliver'),

    # admin urls
    path('products/create/',views.createProduct, name='product-create'),
    path('products/update/<int:pk>/',views.updateProduct, name='product-update'),
    path('products/delete/<int:pk>/',views.deleteProduct, name='product-delete'),
    path('upload/',views.uploadImage, name='image-upload'),

    path('users/getallusers/',views.getUsers, name='getUsers'),
    path('users/update/<int:pk>/',views.updateUser, name='updateUser'),
    path('users/delete/<int:pk>/',views.deleteUser, name='deleteUser'),
    path('users/<int:pk>/',views.getUserById, name='getUserById'), 

    path('users/profile/',views.getUserProfile, name='getUserProfile'),
    path('users/profile/update/',views.updateUserProfile, name='updateUserProfile'),
]