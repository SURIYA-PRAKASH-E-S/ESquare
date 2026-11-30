import React, { useState, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Button, Form } from 'react-bootstrap'
import Message from '../Message'
import Loader from '../Loader'
import { detailsProduct, updateProduct } from '../../actions/ProductAction'
import { PRODUCT_UPDATE_RESET } from '../../constants/ProductConstants'
import { Link, useNavigate, useParams } from 'react-router-dom'
import FormContainer from '../FormContainer'
import axios from 'axios'


function ProductEditScreen() {
    const dispatch = useDispatch()
    const navigate = useNavigate()
    const { id } = useParams();
    const [message, setMessage] = useState("");

    const [name, setName] = useState('');
    const [price, setPrice] = useState(0);
    const [image, setImage] = useState('');
    const [brand, setBrand] = useState('');
    const [category, setCategory] = useState('');
    const [countInStock, setCountInStock] = useState(0);
    const [description, setDescription] = useState('');
    const [uploading, setUploading] = useState(false);
    const { userInfo } = useSelector(state => state.userLogin)

    const handleClose = () => setMessage(false);

    const productDetails = useSelector(state => state.productDetails)
    const { loading, error, product } = productDetails

    const productUpdate = useSelector(state => state.productUpdate)
    const { loading: loadingUpdate, error: errorUpdate, success: successUpdate } = productUpdate

    useEffect(() => {
            if (successUpdate) {
        dispatch({ type: PRODUCT_UPDATE_RESET })
        navigate('/admin/productlist')
    } else {
        if (!product.name || String(product._id) !== String(id)) {
            dispatch(detailsProduct(id))
        } else {
            setName(product.name)
            setPrice(product.price)
            setImage(product.image)
            setBrand(product.brand)
            setCategory(product.category)
            setCountInStock(product.countInStock)
            setDescription(product.description)
        }
    }
    }, [successUpdate, product, id, dispatch, navigate])


    const uploadFileHandler = async (e) => {
        const file = e.target.files[0]

        if (!file) {
            setMessage("Please select a file to upload.");
            return;
        }

        const formData = new FormData()

        formData.append('image', file)
        formData.append('product_id', id)
        setUploading(true)

        try {
            const config = {
                headers: {
                    Authorization: `Bearer ${userInfo.token}`,
                },
            }
            const { data } = await axios.post('/api/upload/', formData, config)

            setImage(data.image)
            setUploading(false)
        } catch (error) {
            setMessage(error.response?.data?.detail || error.message)
            setUploading(false)
        }
    }


    const submitHandler = (e) => {
        e.preventDefault()
        dispatch(updateProduct({
            _id: id,
            name,
            price,
            image,
            brand,
            category,
            countInStock,
            description
        }))
    }

    return (
        <>
            <Link to='/admin/productlist' className='btn btn-secondary my-3'>
                Go Back
            </Link>

            <FormContainer>
                <span className="eyebrow">ADMINISTRATION / CATALOG</span>
                <h1>Edit Product</h1>
                {message && <Message variant='danger' onClose={handleClose}>{message}</Message>}
                {loadingUpdate && <Loader />}
                {errorUpdate && <Message variant='danger' onClose={handleClose}>{errorUpdate}</Message>}
                {loading ? <Loader /> : error ? <Message variant='danger' onClose={handleClose}>{error}</Message> : (
                    <Form onSubmit={submitHandler}>
                        <Form.Group controlId='name' className='mb-3'>
                            <Form.Label>Name</Form.Label>
                            <Form.Control
                                type='text'
                                placeholder='Enter name'
                                required
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                            ></Form.Control>
                        </Form.Group>

                        <Form.Group controlId='price' className='mb-3'>
                            <Form.Label>Price</Form.Label>
                            <Form.Control
                                type='number'
                                placeholder='Enter price'
                                min='0'
                                step='0.01'
                                required
                                value={price}
                                onChange={(e) => setPrice(e.target.value)}
                            ></Form.Control>
                        </Form.Group>

                        <Form.Group controlId='image' className='mb-3'>

                            <Form.Label>Image</Form.Label>

                            <Form.Control
                                type='text'
                                placeholder='Enter image'
                                value={image}
                                onChange={(e) => setImage(e.target.value)}
                            />

                            <Form.Control
                                type='file'
                                id='image-file'
                                accept='image/*'
                                onChange={uploadFileHandler}
                            />

                            {uploading && <Loader />}

                        </Form.Group>

                        <Form.Group controlId='brand' className='mb-3'>
                            <Form.Label>Brand</Form.Label>
                            <Form.Control
                                type='text'
                                placeholder='Enter brand'
                                value={brand}
                                onChange={(e) => setBrand(e.target.value)}
                            ></Form.Control>
                        </Form.Group>

                        <Form.Group controlId='category' className='mb-3'>
                            <Form.Label>Category</Form.Label>
                            <Form.Control
                                type='text'
                                placeholder='Enter category'
                                value={category}
                                onChange={(e) => setCategory(e.target.value)}
                            ></Form.Control>
                        </Form.Group>

                        <Form.Group controlId='countInStock' className='mb-3'>
                            <Form.Label>Count In Stock</Form.Label>
                            <Form.Control
                                type='number'
                                placeholder='Enter count in stock'
                                min='0'
                                step='1'
                                required
                                value={countInStock}
                                onChange={(e) => setCountInStock(e.target.value)}
                            ></Form.Control>
                        </Form.Group>

                        <Form.Group controlId='description' className='mb-3'>
                            <Form.Label>Description</Form.Label>
                            <Form.Control
                                as='textarea'
                                row={3}
                                placeholder='Enter description'
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                            ></Form.Control>
                        </Form.Group>

                        <Button type='submit' variant='success' className='mb-3'>
                            Save product
                        </Button>
                    </Form>
                )}
            </ FormContainer>

        </>
    )
}

export default ProductEditScreen
