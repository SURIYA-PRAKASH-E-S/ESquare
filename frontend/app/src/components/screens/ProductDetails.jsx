import React,{useEffect,useState} from "react";
import { useParams, Link,useNavigate } from "react-router-dom";
import { Row, Col, Image, Form, Card, Button, Badge } from "react-bootstrap";
// import products from "../../products";
// import axios from "axios";
import { useDispatch, useSelector } from "react-redux";
import Loader from "../Loader";
import Message from "../Message";
// import { listProducts } from "../../actions/ProductAction";
import { detailsProduct } from "../../actions/ProductAction";

function ProductDetails() {
  const { id } = useParams();
  // const product = products.find((p) => p._id === id);
  const productDetails = useSelector((state) => state.productDetails);
  const { loading, error, product } = productDetails;
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [qty, setQty] = useState(1);

  useEffect(() => {
    dispatch(detailsProduct(id));
  }, [dispatch,id]);

 const addToCartHandler = () => {
    navigate(`/cart/${id}?qty=${qty}`);
  }

  return (
    
    <div className="product-details-page">
      <Link to="/" className="btn btn-dark my-3">← Back to collection</Link>
      {loading ? (
        <div className="py-5 text-center"><Loader /></div>
      ) : error ? (
        <Message variant="danger">{error}</Message>
      ) : !product ? (
        <Message variant="danger">Product not found!</Message>
      ) : (
        <Row className="g-4 align-items-stretch">
          <Col lg={7}>
            <div className="product-details__image-panel">
              <Image className="product-details__image" src={product.image} alt={product.name} fluid />
            </div>
          </Col>
          <Col lg={5}>
            <Card className="product-details__info mb-4">
              <span className="eyebrow">{product.brand || 'ESquare collection'}</span>
              <h1 className="mt-3">{product.name}</h1>
              <div className="product-card__meta mb-3">
                <span className="text-warning">★</span> {product.rating} · {product.numReviews} reviews
              </div>
              <p className="mb-4">{product.description}</p>
              <div className="row g-3">
                <div className="col-6">
                  <span className="product-card__meta d-block">Category</span>
                  <strong>{product.category || 'General'}</strong>
                </div>
                <div className="col-6">
                  <span className="product-card__meta d-block">Availability</span>
                  <Badge bg={product.countInStock > 0 ? 'success' : 'secondary'}>
                    {product.countInStock > 0 ? 'In stock' : 'Out of stock'}
                  </Badge>
                </div>
              </div>
              <div className="product-card__price mt-4">₹{product.price}</div>
            </Card>

            <Card className="product-details__purchase">
              <Card.Body>
                <div className="d-flex align-items-center justify-content-between mb-3">
                  <span className="product-card__meta">Ready to make it yours?</span>
                  <Badge bg={product.countInStock > 0 ? 'success' : 'secondary'}>
                    {product.countInStock > 0 ? 'Available' : 'Sold out'}
                  </Badge>
                </div>
                <Form.Group controlId="quantity" className="mb-3">
                  <Form.Label>Quantity</Form.Label>
                  <Form.Control
                    as="select"
                    value={qty}
                    disabled={product.countInStock === 0}
                    onChange={(e) => setQty(e.target.value)}
                  >
                    {[...Array(product.countInStock).keys()].map((x) => (
                      <option key={x + 1} value={x + 1}>{x + 1}</option>
                    ))}
                  </Form.Control>
                </Form.Group>
                <Button
                  className="w-100"
                  variant="success"
                  disabled={product.countInStock === 0}
                  onClick={addToCartHandler}
                  type="button"
                >
                  {product.countInStock > 0 ? 'Add to cart' : 'Currently unavailable'}
                </Button>
              </Card.Body>
            </Card>
          </Col>
        </Row>
      )}
    </div>
  );
}

export default ProductDetails;
