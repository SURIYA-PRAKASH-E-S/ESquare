import React from 'react'
import {Navigate, useNavigate} from 'react-router-dom'
import {useDispatch,useSelector} from 'react-redux'
import {Form,Button,Col} from 'react-bootstrap'
import FormContainer from '../FormContainer'
import CheckoutSteps from '../CheckoutSteps'
import {savePaymentMethod} from '../../actions/CartAction'

function PaymentScreen() {
    const navigate = useNavigate()


    const cart = useSelector(state => state.cart)
    const { shippingAddress } = cart
    
    const dispatch = useDispatch()

    if (!shippingAddress?.address || !shippingAddress?.city || !shippingAddress?.postalCode || !shippingAddress?.country) {
        return <Navigate to='/checkout' replace />
    }

    const submitHandler = (e) => {
        e.preventDefault()
        dispatch(savePaymentMethod('Cash on Delivery'))
        navigate('/placeorder')
    }



  return (
    <div>
      <FormContainer>
        <CheckoutSteps step1 step2 step3 />
        <span className="eyebrow">CHECKOUT</span>
        <h1 className="mt-2">Payment method</h1>
        <p className="product-card__meta mb-4">Choose how you’d like to pay for your order.</p>
        <Form onSubmit={submitHandler}>
          <Form.Group>
            <Form.Label as='legend'>Select Method</Form.Label>
            <Col>
            <Form.Check
              type='radio'
              label='Cash on Delivery'
              value='Cash on Delivery'
              checked
              readOnly
            />            
            </Col>
          </Form.Group>
            <Button type='submit' variant='primary'>
                Continue
            </Button>
        </Form>
      </FormContainer>
    </div>
  )
}

export default PaymentScreen
