import React, { useEffect } from 'react'
import { LinkContainer } from 'react-router-bootstrap'
import { Table, Button, Modal } from 'react-bootstrap'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import Message from '../Message'
import Loader from '../Loader'
import {listUsers,deleteUser} from '../../actions/UserAction'

function UserListScreen() {
    const dispatch = useDispatch()
    const navigate = useNavigate()
    const [userToDelete, setUserToDelete] = React.useState(null)
    const userList = useSelector(state => state.userList)
    const { loading, error, users } = userList

    const userLogin = useSelector(state => state.userLogin)
    const { userInfo } = userLogin

    const userDelete = useSelector(state => state.userDelete)
    const { success: successDelete } = userDelete

    useEffect(() => {
        if (userInfo && userInfo.isAdmin) {
            dispatch(listUsers())
        }
        else {
            navigate('/login')
        }
    }, [dispatch, navigate, userInfo,successDelete])




    const deleteHandler = async (id) => {
        setUserToDelete(id)
    }

    const confirmDeleteHandler = async () => {
        if (userToDelete) {
            await dispatch(deleteUser(userToDelete))
            await dispatch(listUsers())
        }
        setUserToDelete(null)
    }


    return (
        <>
        <div className="screen-heading">
            <div>
                <span className="eyebrow">ADMINISTRATION</span>
                <h1 className="mt-2">Users</h1>
                <p className="mb-0">Manage customer accounts and access roles.</p>
            </div>
        </div>
        {loading ? <Loader /> : error ? <Message variant='danger'>{error}</Message> : users.length === 0 ? (
            <Message variant='info'>No user accounts were found.</Message>
        ) : (
            <Table striped hover responsive className='table-sm'>
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>NAME</th>
                        <th>EMAIL</th>
                        <th>ADMIN</th>
                        <th></th>
                    </tr>
                </thead>
                <tbody>
                    {users.map(user => (
                        <tr key={user._id}>
                            <td>{user._id}</td>
                            <td>{user.name}</td>
                            <td><a href={`mailto:${user.email}`}>{user.email}</a></td>
                            <td>{user.isAdmin ? (
                                <i className='fa-solid fa-circle-check' style={{ color: 'green' }}></i>
                            ) : (
                                <i className='fa-solid fa-circle-xmark' style={{ color: 'red' }}></i>
                            )}</td>
                            <td>
                                <LinkContainer to={`/admin/user/${user._id}/edit`}>
                                    <Button variant='light' className='btn-sm me-2' aria-label={`Edit ${user.name}`}>
                                        <i className='fas fa-edit'></i>
                                    </Button>
                                </LinkContainer>
                                <Button variant='danger' className='btn-sm' aria-label={`Delete ${user.name}`} onClick={() => deleteHandler(user._id)}>
                                    <i className='fas fa-trash'></i>
                                </Button>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </Table>
        )}

        <Modal show={Boolean(userToDelete)} onHide={() => setUserToDelete(null)} centered>
            <Modal.Header closeButton>
                <Modal.Title>Delete this user?</Modal.Title>
            </Modal.Header>
            <Modal.Body>This account will be removed. This action cannot be undone.</Modal.Body>
            <Modal.Footer>
                <Button variant="light" onClick={() => setUserToDelete(null)}>Cancel</Button>
                <Button variant="danger" onClick={confirmDeleteHandler}>Delete user</Button>
            </Modal.Footer>
        </Modal>

        </>
    )
}

export default UserListScreen
