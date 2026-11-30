import React,{useState,useEffect} from 'react'
import {useNavigate} from 'react-router-dom'
import {useDispatch,useSelector} from 'react-redux'
import {Form,Button,Col,Row,Table} from 'react-bootstrap'
import Loader from '../Loader'
import Message from '../Message'
import {getUserDetails,updateUserProfile} from '../../actions/UserAction'
import {USER_UPDATE_PROFILE_RESET} from '../../constants/UserConstants'
import { listMyOrders } from '../../actions/OrderAction'
import { LinkContainer } from 'react-router-bootstrap'

function ProfileScreen() {
    const [fname,setFname] = useState('')
    const [lname,setLname] = useState('')
    const [password,setPassword] = useState('')
    const [confirmPassword,setConfirmPassword] = useState('')
    const [message,setMessage] = useState(false)
    const navigate = useNavigate()

    const dispatch = useDispatch()

    const handleClose=() => {
        setMessage(false)
    }

    const userDetails = useSelector((state) => state.userDetails)
    const {loading,error,user} = userDetails

    const userLogin = useSelector((state) => state.userLogin)
    const {userInfo} = userLogin

    const userUpdateProfile = useSelector((state) => state.userUpdateProfile)
    const {success} = userUpdateProfile

    const orderMyList = useSelector((state) => state.orderMyList)
    const {loading:loadingOrders,error:errorOrders,orders} = orderMyList

    const userId = userInfo?._id
    const isAuthenticated = Boolean(userInfo?.token)

    useEffect(() => {
        if(!userId || !isAuthenticated){
            navigate('/login')
            return
        }

        dispatch(getUserDetails(userId))
        dispatch(listMyOrders())
    }, [dispatch, navigate, userId, isAuthenticated])

    useEffect(() => {
        if (user) {
            setFname(user.first_name || '')
            setLname(user.last_name || '')
        }
    }, [user])

    useEffect(() => {
        if (success) {
            dispatch({type: USER_UPDATE_PROFILE_RESET})
        }
    }, [dispatch, success])

    const submitHandler = (e) => {
        e.preventDefault()
        if(password !== confirmPassword){
            setMessage('Passwords do not match')
        }else{
            dispatch(updateUserProfile({
                _id: user._id,
                fname: fname,
                lname: lname,
                password: password
            }))
        }
    }

  return (
    <div className="profile-page">
        <div className="screen-heading">
            <div>
                <span className="eyebrow">YOUR ACCOUNT</span>
                <h1 className="mt-2">Profile & orders</h1>
                <p className="mb-0">Manage your details and keep track of your purchases.</p>
            </div>
        </div>
        <Row className='g-4'>
            <Col lg={4}>
                <section className="profile-card">
                <h2 className="h4">Personal details</h2>
                <p className="product-card__meta mb-4">Update your name or choose a new password.</p>
                {message && <Message variant='danger' onClose={handleClose}>{message}</Message>}
                {error && <Message variant='danger' onClose={handleClose}>{error}</Message>}
                {loading && <Loader />}
                <Form onSubmit={submitHandler}>
                    <Form.Group controlId='fname' className='mb-3'>
                        <Form.Label>First Name</Form.Label>
                        <Form.Control
                            type='text'
                            placeholder='Enter First Name'
                            value={fname}
                            onChange={(e) => setFname(e.target.value)}
                        ></Form.Control>
                    </Form.Group>
                    <Form.Group controlId='lname' className='mb-3'>
                        <Form.Label>Last Name</Form.Label>
                        <Form.Control
                            type='text'
                            placeholder='Enter Last Name'
                            value={lname}
                            onChange={(e) => setLname(e.target.value)}
                        ></Form.Control>
                    </Form.Group>
                    <Form.Group controlId='password' className='mb-3'>
                        <Form.Label>Password</Form.Label>
                        <Form.Control
                            type='password'
                            placeholder='Enter Password'
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                        ></Form.Control>
                    </Form.Group>
                    <Form.Group controlId='confirmPassword' className='mb-3'>
                        <Form.Label>Confirm Password</Form.Label>
                        <Form.Control
                            type='password'
                            placeholder='Confirm Password'
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                        ></Form.Control>
                    </Form.Group>
                    <Button type='submit' variant='success' className="w-100 mt-2">
                        Save changes
                    </Button>
                </Form>
                </section>
            </Col>

            <Col lg={8}>
                <section className="screen-panel h-100">
                <div className="section-heading">
                    <div>
                        <span className="eyebrow">PURCHASES</span>
                        <h2 className="mt-2">Order history</h2>
                    </div>
                </div>
                {loadingOrders ? (
                    <div className="py-4 text-center"><Loader /></div>
                ) : errorOrders ? (
                <Message variant='danger' onClose={handleClose}>
                    {errorOrders}</Message>                    ) : orders.length === 0 ? (
                        <div className="empty-state">
                            <h3 className="h5">No orders yet</h3>
                            <p>When you place an order, it will appear here.</p>
                        </div>
                    ) : (
                    <Table striped hover responsive className='table-sm'>
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Date</th>
                                <th>Total</th>
                                <th>Paid</th>
                                <th>Delivered</th>
                                <th></th>
                            </tr>
                        </thead>
                        <tbody>
                            {orders.map((order) => (
                                <tr key={order._id}>
                                    <td>{order._id}</td>
                                    <td>{order.createdAt.substring(0, 10)}</td>
                                    <td>₹ {order.totalPrice}</td>
                                    <td>{order.isPaid ? (<i className='fas fa-check text-success'></i>) : (<i className='fas fa-times text-danger'></i>)}</td>
                                    <td>{order.isDelivered ? (<i className='fas fa-check text-success'></i>) : (<i className='fas fa-times text-danger'></i>)}</td>
                                    <td>
                                        <LinkContainer to={`/order/${order._id}`}>
                                            <Button variant='dark' className='btn-sm'>
                                                Details
                                            </Button>
                                        </LinkContainer>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </Table>
                )}
                </section>
            </Col>
        </Row>
    </div>
  )
}

export default ProfileScreen
