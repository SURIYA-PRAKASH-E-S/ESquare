import React,{useEffect} from 'react'
import { useDispatch,useSelector } from 'react-redux'
import { Table,Button,Row,Col,Modal } from 'react-bootstrap'
import { LinkContainer } from 'react-router-bootstrap'
import Message from '../Message'
import Loader from '../Loader'
import { listProducts,deleteProduct,createProduct } from '../../actions/ProductAction'
import { PRODUCT_CREATE_RESET } from '../../constants/ProductConstants'
import { useNavigate } from 'react-router-dom'

function ProductListScreen() {
    const dispatch = useDispatch()
    const navigate = useNavigate()
    const [productToDelete, setProductToDelete] = React.useState(null)

    const productList = useSelector(state => state.productList)
    const { loading,error,products } = productList



    const productDelete = useSelector(state => state.productDelete)
    const { loading:loadingDelete,error:errorDelete,success:successDelete } = productDelete

    const productCreate = useSelector(state => state.productCreate)
    const { loading:loadingCreate,error:errorCreate,success:successCreate,product:createdProduct } = productCreate



    const userLogin = useSelector(state => state.userLogin)
    const { userInfo } = userLogin

    useEffect(() => {
        dispatch({ type: PRODUCT_CREATE_RESET })

        if(!userInfo.isAdmin){
            navigate('/login')
        }

        if(successCreate){
            navigate(`/admin/product/${createdProduct._id}/edit`)
        }
        

        dispatch(listProducts())

    }, [dispatch,userInfo,navigate,successDelete,successCreate,createdProduct])

    const createProductHandler = () => {
        dispatch(createProduct())
    }

    const deleteHandler = (id) => {
        setProductToDelete(id)
    }

    const confirmDeleteHandler = () => {
        if (productToDelete) {
            dispatch(deleteProduct(productToDelete))
        }
        setProductToDelete(null)
    }
  return (
    <>
        <Row className='screen-heading'>
            <Col>
                <span className="eyebrow">ADMINISTRATION</span>
                <h1 className="mt-2">Products</h1>
            </Col>
            <Col className='text-lg-end'>
                <Button variant='success' onClick={createProductHandler}>
                    <i className='fas fa-plus me-2' aria-hidden="true"></i> Create product
                </Button>
            </Col>
        </Row>

        {loadingDelete && <Loader />}
        {errorDelete && <Message variant='danger'>{errorDelete}</Message>}

        {loadingCreate && <Loader />}
        {errorCreate && <Message variant='danger'>{errorCreate}</Message>}

        {loading ? <Loader /> : error ? <Message variant='danger'>{error}</Message> : products.length === 0 ? (
            <Message variant='info'>No products are available.</Message>
        ) : (
            <Table striped hover responsive className='table-sm'>
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Name</th>
                        <th>Price</th>
                        <th>Category</th>
                        <th>Brand</th>
                        <th></th>
                    </tr>
                </thead>
                <tbody>
                    {products.map(product => (
                        <tr key={product._id}>
                            <td>{product._id}</td>
                            <td>{product.name}</td>
                            <td>Rs.{product.price}</td>
                            <td>{product.category}</td>
                            <td>{product.brand}</td>

                            <td>
                                <LinkContainer to={`/admin/product/${product._id}/edit`}>
                                    <Button variant='light' className='btn-sm me-2' aria-label={`Edit ${product.name}`}>
                                        <i className='fas fa-edit'></i>
                                    </Button>
                                </LinkContainer>
                                <Button variant='danger' className='btn-sm' aria-label={`Delete ${product.name}`} onClick={() => deleteHandler(product._id)}>
                                    <i className='fas fa-trash'></i>
                                </Button>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </Table>
        )}

        <Modal show={Boolean(productToDelete)} onHide={() => setProductToDelete(null)} centered>
            <Modal.Header closeButton>
                <Modal.Title>Delete this product?</Modal.Title>
            </Modal.Header>
            <Modal.Body>This product will be removed from the catalog. This action cannot be undone.</Modal.Body>
            <Modal.Footer>
                <Button variant="light" onClick={() => setProductToDelete(null)}>Cancel</Button>
                <Button variant="danger" onClick={confirmDeleteHandler}>Delete product</Button>
            </Modal.Footer>
        </Modal>

    </>

  )
}

export default ProductListScreen;
