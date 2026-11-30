import React, { useEffect } from 'react'
import { Link, useNavigate, useParams, useLocation } from 'react-router-dom'
import {
    Row,
    Col,
    ListGroup,
    Image,
    Button,
    Card,
    Badge,
} from 'react-bootstrap'
import { useDispatch, useSelector } from 'react-redux'
import Message from '../Message'
import Loader from '../Loader'
import { addToCart, removeFromCart } from '../../actions/CartAction'


function CartScreen({ params }) {
    const { id } = useParams();
    const location = useLocation();
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const productId = id;
    const qty = location.search ? Number(location.search.split('=')[1]) : 1;

    const cart = useSelector((state) => state.cart);
    const { cartItems, cartError, loading } = cart;

    useEffect(() => {
        if (productId) {
            dispatch(addToCart(productId, qty));
        }
    }, [dispatch, productId, qty]);

    const checkoutHandler = () => {
        navigate('/checkout');
    }


    return (
        <div className="cart-page">
            <div className="screen-heading">
                <div>
                    <span className="eyebrow">YOUR SELECTION</span>
                    <h1 className="mt-2">Shopping cart</h1>
                    <p className="mb-0">Review your items before checkout.</p>
                </div>
            </div>
            <Row className="g-4">
                <Col lg={8}>
                    <section className="screen-panel">
                        {cartError && <Message variant='danger'>{cartError}</Message>}
                        {loading && <div className="py-3 text-center"><Loader /></div>}
                        {cartItems.length === 0 ? (
                            <div className="empty-state">
                                <h2>Your cart is waiting</h2>
                                <p>Browse the collection and add something you love.</p>
                                <Link className="btn btn-primary" to="/">Explore products</Link>
                            </div>
                        ) : (
                            <ListGroup variant="flush">
                                {cartItems.map((item) => (
                                    <ListGroup.Item className="cart-line" key={item.product}>
                                        <Row className="align-items-center g-3">
                                            <Col xs="auto">
                                                <Image className="cart-line__image" src={item.image} alt={item.name} />
                                            </Col>
                                            <Col xs={12} sm>
                                                <Link className="fw-semibold" to={`/product/${item.product}`}>{item.name}</Link>
                                                <div className="product-card__meta mt-1">₹{item.price} each</div>
                                            </Col>
                                            <Col xs={6} sm="auto">
                                                <Badge bg="light">Qty: {item.qty}</Badge>
                                            </Col>
                                            <Col xs={6} sm="auto" className="text-sm-end fw-semibold">
                                                ₹{(item.price * item.qty).toFixed(2)}
                                            </Col>
                                            <Col xs="auto">
                                                <Button
                                                    type="button"
                                                    variant="light"
                                                    aria-label={`Remove ${item.name} from cart`}
                                                    onClick={() => dispatch(removeFromCart(item.product))}
                                                >
                                                    <i className="fas fa-trash text-danger" aria-hidden="true"></i>
                                                </Button>
                                            </Col>
                                        </Row>
                                    </ListGroup.Item>
                                ))}
                            </ListGroup>
                        )}
                    </section>
                </Col>
                <Col lg={4}>
                    <Card className="order-summary">
                        <Card.Body>
                            <span className="eyebrow">SUMMARY</span>
                            <h2 className="h4 mt-2">Your order</h2>
                            <div className="d-flex justify-content-between py-3 border-bottom">
                                <span className="text-muted">Items ({cartItems.reduce((acc, item) => acc + item.qty, 0)})</span>
                                <strong>₹{cartItems.reduce((acc, item) => acc + item.price * item.qty, 0).toFixed(2)}</strong>
                            </div>
                            <p className="product-card__meta my-3">Shipping and taxes are calculated at checkout.</p>
                            <Button
                                type="button"
                                className="w-100"
                                variant="success"
                                disabled={cartItems.length === 0}
                                onClick={checkoutHandler}
                            >
                                Proceed to checkout
                            </Button>
                        </Card.Body>
                    </Card>
                </Col>
            </Row>
        </div>
    )
}
export default CartScreen
