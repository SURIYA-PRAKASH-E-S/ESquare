import React, { useEffect } from 'react'
import { LinkContainer } from 'react-router-bootstrap'
import { Table, Button } from 'react-bootstrap'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import Message from '../Message'
import Loader from '../Loader'
import { listOrders } from '../../actions/OrderAction'

function OrderListScreen() {
    const dispatch = useDispatch()
    const navigate = useNavigate()
    const orderList = useSelector(state => state.orderList)
    const { loading, error, orders } = orderList

    const userLogin = useSelector(state => state.userLogin)
    const { userInfo } = userLogin

    useEffect(() => {
        if (userInfo && userInfo.isAdmin) {
            dispatch(listOrders())
        }
        else {
            navigate('/login')
        }
    }, [dispatch, navigate, userInfo])





    return (
        <>
            <div>
                <div className="screen-heading">
                    <div>
                        <span className="eyebrow">ADMINISTRATION</span>
                        <h1 className="mt-2">Orders</h1>
                        <p className="mb-0">Review customer orders and update delivery status.</p>
                    </div>
                </div>
                {loading ? <Loader /> : error ? <Message variant='danger'>{error}</Message> : orders.length === 0 ? (
                    <Message variant='info'>There are no orders yet.</Message>
                ) : (
                    <Table striped hover responsive className='table-sm'>
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>USER</th>
                                <th>DATE</th>
                                <th>TOTAL</th>
                                <th>PAID</th>
                                <th>DELIVERED</th>
                                <th></th>
                            </tr>
                        </thead>
                        <tbody>
                            {orders.map(order => (
                                <tr key={order._id}>
                                    <td>{order._id}</td>
                                    <td>{order.user && order.user.name}</td>
                                    <td> {order.createdAt.substring(0, 10)}
                                        </td>

                                    <td>Rs.{Number(order.totalPrice || 0).toFixed(2)}</td>

                                    <td> {order.isPaid ? (
                                        <>
                                            {order.paidAt.substring(0, 10)}

                                            <i className='fa-solid fa-circle-check'
                                                style={{ color: 'green' }}>
                                            </i>
                                        </>
                                    ) : (
                                        <i className='fa-solid fa-circle-xmark'
                                            style={{ color: 'red' }}>
                                        </i>
                                    )}
                                    </td>



                                    <td>
                                        {order.isDelivered ? (
                                            <>
                                                { order.deliveredAt.substring(0, 10)}

                                                <i className='fa-solid fa-circle-check'
                                                    style={{ color: 'green' }}>
                                                </i>
                                            </>
                                        ) : (
                                            <i className='fa-solid fa-circle-xmark'
                                                style={{ color: 'red' }}>
                                            </i>
                                        )}
                                    </td>
                                    <td>
                                        <LinkContainer to={`/order/${order._id}`}>
                                            <Button variant='light' className='btn-sm'>
                                                Details
                                            </Button>
                                        </LinkContainer>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </Table>
                )}
            </div>


        </>
    )
}

export default OrderListScreen
