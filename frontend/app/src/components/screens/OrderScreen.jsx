import React,{useEffect} from 'react'
import {Link,useNavigate,useParams} from 'react-router-dom'
import {useDispatch,useSelector} from 'react-redux'
import {Button,Col,Row,Image,Card,ListGroup} from 'react-bootstrap'
import {getOrderDetails,deliverOrder} from '../../actions/OrderAction'
import {ORDER_DELIVERY_RESET} from '../../constants/OrderConstants'
import Loader from '../Loader'
import Message from '../Message'

function OrderScreen() {
  const navigate = useNavigate()
  const {id} = useParams()
  const dispatch = useDispatch()
 

  const orderDetails = useSelector((state) => state.orderDetails)
  const { order, loading, error } = orderDetails


  const orderDeliver = useSelector((state) => state.orderDeliver)
  const {loading:loadingDeliver, success:successDeliver} = orderDeliver

  const userLogin = useSelector((state) => state.userLogin)
  const { userInfo } = userLogin

  const itemsPrice = order?.orderItems
    ? order.orderItems.reduce((acc, item) => acc + Number(item.price) * item.qty, 0).toFixed(2)
    : '0.00'

  useEffect(() => {
    if(!userInfo?.token){
      navigate('/login')
    } 
    else {
      dispatch(getOrderDetails(id))
    }

  }, [dispatch, id, navigate, userInfo])

  useEffect(() => {
    if (successDeliver) {
      dispatch({ type: ORDER_DELIVERY_RESET })
      dispatch(getOrderDetails(id))
    }
  }, [dispatch, id, successDeliver])

  const deliverHandler = () => {
    dispatch(deliverOrder(order))
  }

  return loading?(<Loader />):error?(<Message variant="danger">
    {error}
  </Message>):(
   <div className="order-details-page">
    <div className="screen-heading">
      <div>
        <span className="eyebrow">ORDER DETAILS</span>
        <h1 className="mt-2">Order {order._id}</h1>
      </div>
    </div>
    <Row className="g-4">
      <Col md={8}>
        <ListGroup variant='flush'>
          <ListGroup.Item>
            <h2>Shipping</h2>
            <p><strong>Name: </strong>{order.user ? `${order.user.first_name} ${order.user.last_name}` : 'Unavailable'}</p>
            {order.user?.email && <p><strong>Email: </strong><a href={`mailto:${order.user.email}`}>{order.user.email}</a></p>}
            <p>
              <strong>Shipping Address: </strong>{order.shippingAddress?.address || 'Unavailable'}{order.shippingAddress?.city ? `, ${order.shippingAddress.city}` : ''} {order.shippingAddress?.postalCode || ''}, {order.shippingAddress?.country || ''}
            </p>

            {order.isDelivered ? (
              <Message variant='success'>
                Delivered on {order.deliveredAt}
              </Message>
            ) : (
              <Message variant='danger'>
                Not Delivered
              </Message>
            )}


          </ListGroup.Item>

          <ListGroup.Item>
            <h2>Payment Method</h2>
            <p><strong>Method: </strong>{order.paymentMethod}</p>

            {order.isPaid ? (
              <Message variant='success'>
                Paid on {order.paidAt}
              </Message>
            ) : (
              <Message variant='danger'>
                Not Paid
              </Message>
            )}
          </ListGroup.Item>

          <ListGroup.Item>
            <h2>Order Items</h2>
            {order.orderItems.length === 0 ? (
              <Message variant='info'>
                Order is empty
              </Message>
            ) : (
              <ListGroup variant='flush'>
                {order.orderItems.map((item,index) => (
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
                <Col>₹{order.shippingPrice}</Col>
              </Row>
            </ListGroup.Item>
            <ListGroup.Item>
              <Row>
                <Col>Tax(GST-3%)</Col>
                <Col>₹{order.taxPrice}</Col>
              </Row>
            </ListGroup.Item>
            <ListGroup.Item>
              <Row>
                <Col>Total</Col>
                <Col>₹{order.totalPrice}</Col>
              </Row>
            </ListGroup.Item>
          </ListGroup>
          {loadingDeliver && <Loader />}
          {userInfo?.token && userInfo.isAdmin && !order.isDelivered && (
            <ListGroup.Item>
              <Button type='button' className='btn btn-block' onClick={deliverHandler}>
                Mark As Delivered
              </Button>
            </ListGroup.Item>
          )}
              
        </Card>
      </Col>


    </Row>
   </div>
  )
}

export default OrderScreen

