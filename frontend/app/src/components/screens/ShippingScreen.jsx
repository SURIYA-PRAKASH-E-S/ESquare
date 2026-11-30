import React, { useState } from "react";
import { Button, Form } from "react-bootstrap";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { saveShippingAddress } from "../../actions/CartAction";
import FormContainer from "../FormContainer";
import CheckoutSteps from "../CheckoutSteps";

function ShippingScreen() {
   const navigate = useNavigate();
   const cart = useSelector((state) => state.cart);
   const { shippingAddress } = cart;
   const dispatch = useDispatch();
  const [address, setAddress] = useState(shippingAddress.address);
  const [city, setCity] = useState(shippingAddress.city);
  const [postalCode, setPostalCode] = useState(shippingAddress.postalCode);
  const [country, setCountry] = useState(shippingAddress.country);

  const submitHandler = (e) => {
    e.preventDefault();
    dispatch(saveShippingAddress({ address, city, postalCode, country }));
    navigate("/payment");
  }
  return (
    <FormContainer>
      <CheckoutSteps step1 step2 />
      <span className="eyebrow">CHECKOUT / 01</span>
      <h1 className="mt-2">Delivery details</h1>
      <p className="product-card__meta mb-4">Where should we send your order?</p>
      <Form onSubmit={submitHandler}>
        <Form.Group controlId="address" className="mb-3">
          <Form.Label>Address</Form.Label>
          <Form.Control
            type="text"
            placeholder="Enter address"
            value={address?address:""}
            required
            maxLength={200}
            onChange={(e) => setAddress(e.target.value)}
          />
        </Form.Group>

        <Form.Group controlId="city" className="mb-3">
          <Form.Label>City</Form.Label>
          <Form.Control
            type="text"
            placeholder="Enter city"
            value={city?city:""}
            required
            maxLength={200}
            onChange={(e) => setCity(e.target.value)}
          />
        </Form.Group>

        <Form.Group controlId="postalCode" className="mb-3">
          <Form.Label>Postal Code</Form.Label>
          <Form.Control
            type="text"
            placeholder="Enter postal code"
            value={postalCode?postalCode:""}
            required
            maxLength={200}
            onChange={(e) => setPostalCode(e.target.value)}
          />
        </Form.Group>

        <Form.Group controlId="country" className="mb-3">
          <Form.Label>Country</Form.Label>
          <Form.Control
            type="text"
            placeholder="Enter country"
            value={country?country:""}
            required
            maxLength={200}
            onChange={(e) => setCountry(e.target.value)}
          />
        </Form.Group>

        <Button className="mt-4" type="submit" variant="success">
          Continue
        </Button>
      </Form>
    </FormContainer>
  )
}

export default ShippingScreen
