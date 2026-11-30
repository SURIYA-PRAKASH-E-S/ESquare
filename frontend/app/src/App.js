import React from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Header from './components/Header'
import Home from './components/Home'
import { Container } from 'react-bootstrap'
import Footer from './components/Footer'
import LoginScreen from './components/screens/LoginScreen'
import SignupScreen from './components/screens/SignupScreen'
import ProductDetails from './components/screens/ProductDetails'
import CartScreen from './components/screens/CartScreen'
import ShippingScreen from './components/screens/ShippingScreen'
import PlaceOrderScreen from './components/screens/PlaceOrderScreen'
import PaymentScreen from './components/screens/PaymentScreen'
import OrderScreen from './components/screens/OrderScreen'
import ProductListScreen from './components/screens/ProductListScreen'
import ProductEditScreen from './components/screens/ProductEditScreen'
import OrderListScreen from './components/screens/OrderListScreen'
import UserListScreen from './components/screens/UserListScreen'
import UserEditScreen from './components/screens/UserEditScreen'
import ProfileScreen from './components/screens/ProfileScreen'
import ProtectedRoute from './components/ProtectedRoute'

export default function App() {
  return (
    <>
      <BrowserRouter>
        <Header />
        <main>
          <Container fluid="xl">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/product/:id" element={<ProductDetails />} />
              <Route path="/login" element={<LoginScreen />} />
              <Route path="/signup" element={<SignupScreen />} />
              <Route path="/cart/:id?" element={<CartScreen/>} />
              <Route path="/checkout" element={<ProtectedRoute><ShippingScreen /></ProtectedRoute>} />
              <Route path="/placeorder" element={<ProtectedRoute><PlaceOrderScreen /></ProtectedRoute>} />
              <Route path="/payment" element={<ProtectedRoute><PaymentScreen /></ProtectedRoute>} />
              <Route path="/order/:id" element={<ProtectedRoute><OrderScreen /></ProtectedRoute>} />
              <Route path="/admin/productList" element={<ProtectedRoute adminOnly><ProductListScreen /></ProtectedRoute>} />
              <Route path="/admin/product/:id/edit" element={<ProtectedRoute adminOnly><ProductEditScreen /></ProtectedRoute>} />
              <Route path="/admin/orderList" element={<ProtectedRoute adminOnly><OrderListScreen /></ProtectedRoute>} />
              <Route path="/admin/userList" element={<ProtectedRoute adminOnly><UserListScreen /></ProtectedRoute>} />
              <Route path="/admin/user/:id/edit" element={<ProtectedRoute adminOnly><UserEditScreen /></ProtectedRoute>} />
              <Route path="/profile" element={<ProtectedRoute><ProfileScreen /></ProtectedRoute>} />
            </Routes>
          </Container>

        </main>
        <Footer />
      </BrowserRouter>



    </>

  )
}


