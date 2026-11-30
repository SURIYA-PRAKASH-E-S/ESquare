import React,{useEffect} from "react";
import {Row,Col} from 'react-bootstrap'
import { Link } from 'react-router-dom'
import ProductScreen from './screens/ProductScreen'
import  { listProducts } from "../actions/ProductAction";
import { useDispatch, useSelector } from "react-redux";
import Loader from "./Loader";
import Message from "./Message";

function Home() {

const dispatch = useDispatch();
const productList = useSelector((state) => state.productList);
const { loading, error, products } = productList;
  useEffect(() => {
       dispatch(listProducts());
  }, [dispatch]);


  return (
    <div className="storefront">
      <section className="hero-panel">
        <div className="hero-copy">
          <span className="hero-kicker">ESQUARE / THE MARKETPLACE</span>
          <h1>Good finds.<br /><span>Better everyday.</span></h1>
          <p>Explore a considered collection of useful things, standout essentials, and new favorites.</p>
          <div className="hero-actions">
            <a className="btn btn-primary" href="#products">Explore products</a>
            <Link className="btn btn-outline-primary" to="/cart">View your cart</Link>
          </div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="hero-orbit">
            <div className="hero-orbit-mark">ES</div>
          </div>
        </div>
      </section>

      <section id="products" className="products-section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">THE COLLECTION</span>
            <h2 className="mt-2">Latest products</h2>
            <p>Find something you’ll love.</p>
          </div>
        </div>
        {loading ? (
          <div className="py-5 text-center"><Loader /></div>
        ) : error ? (
          <Message variant="danger">{error}</Message>
        ) : products.length === 0 ? (
          <Message variant="info">No products are available right now.</Message>
        ) : (
          <Row className="g-4">
            {products?.map((product) => (
              <Col key={product._id} xs={12} sm={6} lg={4} xl={3}>
                <ProductScreen products={product} />
              </Col>
            ))}
          </Row>
        )}
      </section>
    </div>
  )

}

export default Home
