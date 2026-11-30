import React, { useEffect } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { Row, Col, ListGroup, Image, Card, Button } from 'react-bootstrap'
import { useDispatch, useSelector } from 'react-redux'
import CheckoutSteps from '../CheckoutSteps'
import Message from '../Message'
import { createOrder } from '../../actions/OrderAction'
import { ORDER_CREATE_RESET } from '../../constants/OrderConstants'

function PlaceOrderScreen() {
  const navigate = useNavigate()
  const orderCreate = useSelector(state => state.orderCreate)
  const { order, success, error, loading } = orderCreate

  const dispatch = useDispatch()

  const cart = useSelector(state => state.cart)

  const itemsPrice = cart.cartItems.reduce((acc, item) => acc + Number(item.price) * item.qty, 0).toFixed(2)
  const shippingPrice = (Number(itemsPrice) > 10000 ? 0 : 50).toFixed(2)
  const taxPrice = Number((0.03 * Number(itemsPrice)).toFixed(2))
  const totalPrice = (Number(itemsPrice) + Number(shippingPrice) + Number(taxPrice)).toFixed(2)

  useEffect(() => {
    if (success) {
      navigate(`/order/${order._id}`)
      dispatch({ type: ORDER_CREATE_RESET })
    }
  }, [dispatch, navigate, order, success])

  const placeOrderHandler = () => {
    dispatch(createOrder({
      orderItems: cart.cartItems,
      shippingAddress: cart.shippingAddress,
      paymentMethod: cart.paymentMethod,
      itemsPrice,
      shippingPrice,
      taxPrice,
      totalPrice
    }))
  }

  if (!cart.paymentMethod) {
    return <Navigate to='/payment' replace />
  }

  return (
    <>
      <CheckoutSteps step1 step2 step3 step4 />
      <div className="screen-heading">
        <div>
          <span className="eyebrow">FINAL REVIEW</span>
          <h1 className="mt-2">Review your order</h1>
          <p className="mb-0">Check your delivery details and items before placing your order.</p>
        </div>
      </div>
      <Row className="g-4">
        <Col md={8}>
          <ListGroup variant='flush' className="screen-panel">
            <ListGroup.Item>
              <h2>Shipping</h2>
              <p>
                <strong>Address: </strong>
                {cart.shippingAddress.address}, {cart.shippingAddress.city}{' '}
                {cart.shippingAddress.postalCode},{' '}
                {cart.shippingAddress.country}
              </p>
            </ListGroup.Item>
            <ListGroup.Item>
              <h2>Payment Method</h2>
              <p><strong>Method: </strong>
              Cash on Delivery</p>
            </ListGroup.Item>
            <ListGroup.Item>
              <h2>Order Items</h2>
              {cart.cartItems.length === 0 ? <Message>Your cart is empty</Message> : (
                <ListGroup variant='flush'>
                  {cart.cartItems.map((item, index) => (
                    <ListGroup.Item key={index}>
                      <Row>
                        <Col md={1}>
                          <Image src={item.image} alt={item.name} fluid rounded />
                        </Col>
                        <Col>
                          <Link to={`/product/${item.product}`}>{item.name}</Link>
                        </Col>
                        <Col md={4}>
                          {item.qty} x ₹{item.price} = ₹{(item.qty * item.price).toFixed(2)}
                        </Col>





                      </Row>
                    </ListGroup.Item>
                  ))}
                </ListGroup>
              )}
            </ListGroup.Item>
          </ListGroup>
        </Col>

        <Col md={4}>
        <Card className="order-summary">
          <ListGroup variant='flush'>
            <ListGroup.Item>
              <h2>Order Summary</h2>
            </ListGroup.Item>
            <ListGroup.Item>
              <Row>
                <Col>Items</Col>
                <Col>₹{itemsPrice}</Col>
              </Row>
            </ListGroup.Item>
            <ListGroup.Item>
              <Row>
                <Col>Shipping</Col>
                <Col>₹{shippingPrice}</Col>
              </Row>
            </ListGroup.Item>
            <ListGroup.Item>
              <Row>
                <Col>Tax(GST-3%)</Col>
                <Col>₹{taxPrice}</Col>
              </Row>
            </ListGroup.Item>
            <ListGroup.Item>
              <Row>
                <Col>Total</Col>
                <Col>₹{totalPrice}</Col>
              </Row>
            </ListGroup.Item>
            <ListGroup.Item>
              {error && <Message variant='danger'>{error}</Message>}
            </ListGroup.Item>
            <ListGroup.Item>
              <Button
                type='button'
                variant='dark'
                disabled={cart.cartItems.length === 0 || loading}
                onClick={placeOrderHandler}
              >
                {loading ? 'Placing order...' : 'Place Order'}
              </Button>
            </ListGroup.Item>
          </ListGroup>
        </Card>
        </Col>
      </Row>
    </>
  )
}

export default PlaceOrderScreen
