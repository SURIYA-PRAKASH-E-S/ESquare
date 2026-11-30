import React, { useState, useEffect } from 'react'
import { LinkContainer } from 'react-router-bootstrap'
import { Button, Form } from 'react-bootstrap'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate, useParams } from 'react-router-dom'
import Message from '../Message'
import Loader from '../Loader'
import { updateUser, getUserDetails } from '../../actions/UserAction'
import FormContainer from '../FormContainer'
import { USER_UPDATE_RESET } from '../../constants/UserConstants'

function UserEditScreen() {
  const { id } = useParams();
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [isAdmin, setIsAdmin] = useState(false)

  const userDetails = useSelector(state => state.userDetails)
  const { loading, error, user } = userDetails

  const userUpdate = useSelector(state => state.userUpdate)
  const { loading: loadingUpdate, error: errorUpdate, success: successUpdate } = userUpdate


  useEffect(() => {
    if (successUpdate) {
      dispatch({ type: USER_UPDATE_RESET })
      navigate('/admin/userlist')
    } else {
      if (!user || user._id !== Number(id)) {
        dispatch(getUserDetails(id))
      } else {
        setFirstName(user.first_name || '')
        setLastName(user.last_name || '')
        setEmail(user.email)
        setIsAdmin(user.isAdmin)
      }
    }
  }, [dispatch, navigate, id, user, successUpdate])


  const submitHandler = (e) => {
    e.preventDefault()
    dispatch(updateUser({
      id: user._id,
      first_name: firstName,
      last_name: lastName,
      email,
      isAdmin
    }))
  }


  return (
    <>
      <br />
      <LinkContainer to='/admin/userlist'>
        <Button variant='dark' className='my-3'>Go Back</Button>
      </LinkContainer>

      <FormContainer>
        <span className="eyebrow">ADMINISTRATION / ACCOUNTS</span>
        <h1>Edit User</h1>
        {loadingUpdate && <Loader />}
        {errorUpdate && <Message variant='danger'>
          {errorUpdate}
        </Message>}
        {loading ? <Loader /> : error ? <Message variant='danger'>
          {error}
        </Message> : (
          <Form onSubmit={submitHandler}>
            <Form.Group controlId='firstName' className='my-3'>
              <Form.Label>First name</Form.Label>
              <Form.Control
                type='text'
                placeholder='Enter first name'
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
              ></Form.Control>
            </Form.Group>

            <Form.Group controlId='lastName' className='my-3'>
              <Form.Label>Last name</Form.Label>
              <Form.Control
                type='text'
                placeholder='Enter last name'
                required
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
              ></Form.Control>
            </Form.Group>

            <Form.Group controlId='email' className='my-3'>
              <Form.Label>Email Address</Form.Label>
              <Form.Control
                type='email'
                placeholder='Enter email'
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              ></Form.Control>
            </Form.Group>

            <Form.Group controlId='isAdmin' className='my-3'>
              <Form.Check
                type='checkbox'
                label='Is Admin'
                checked={isAdmin}
                onChange={(e) => setIsAdmin(e.target.checked)}
              ></Form.Check>
            </Form.Group>

            <Button type='submit' variant='success' >
              Save user
            </Button>
          </Form>
        )}
      </FormContainer>

    </>
  )
}

export default UserEditScreen
