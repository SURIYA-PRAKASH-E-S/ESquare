import React from "react";
import { Badge, Card } from "react-bootstrap";
import {Link} from 'react-router-dom'

function ProductScreen({ products }) {
  return (
    <Card className="product-card">
      <Link className="product-card__media" to={`/product/${products._id}`} aria-label={`View ${products.name}`}>
        <Card.Img
          className="product-card__image"
          src={products.image}
          alt={products.name}
        />
      </Link>
      <Card.Body>
        <Link className="product-card__title" to={`/product/${products._id}`}>
          {products.name}
        </Link>
        <div className="product-card__meta mt-2">
          <span className="text-warning">★</span> {products.rating} · {products.numReviews} reviews
        </div>
        <div className="product-card__price">₹{products.price}</div>
        <div className="product-card__footer">
          <Badge bg={products.countInStock > 0 ? 'success' : 'secondary'}>
            {products.countInStock > 0 ? 'In stock' : 'Out of stock'}
          </Badge>
          <Link className="btn btn-sm btn-outline-primary" to={`/product/${products._id}`}>
            View details
          </Link>
        </div>
      </Card.Body>
    </Card>
  );
}

export default ProductScreen;
