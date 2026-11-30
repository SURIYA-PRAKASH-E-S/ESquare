import React from "react";
import { Navbar, Container, Nav, NavDropdown, Badge } from "react-bootstrap";
import { LinkContainer } from "react-router-bootstrap";
import { useDispatch, useSelector } from "react-redux";
import { logout } from "../actions/UserAction";

function Header() {
  const userLogin = useSelector((state) => state.userLogin);
  const { userInfo } = userLogin;
  const cartItems = useSelector((state) => state.cart.cartItems || []);
  const dispatch = useDispatch();
  const cartCount = cartItems.reduce((count, item) => count + Number(item.qty || 0), 0);

  const logoutHandler = () => {
    dispatch(logout());
  };

  return (
      <Navbar collapseOnSelect expand="lg" className="site-navbar">
        <Container fluid="xl">
          <LinkContainer to="/">
            <Navbar.Brand>
              <span className="brand-mark">ES</span>
              <span className="brand-word">quare</span>
            </Navbar.Brand>
          </LinkContainer>
          <Navbar.Toggle aria-controls="main-navigation" aria-label="Toggle navigation" />
          <Navbar.Collapse id="main-navigation">
            <Nav className="ms-auto">
              <LinkContainer to="/checkout">
                <Nav.Link>Checkout</Nav.Link>
              </LinkContainer>

              <LinkContainer to="/cart">
                <Nav.Link>
                  Cart
                  {cartCount > 0 && <Badge className="cart-count">{cartCount}</Badge>}
                </Nav.Link>
              </LinkContainer>

              {userInfo?.token ? (
                <NavDropdown title={`Hi, ${userInfo.first_name || 'Account'}`} id="account-menu">
                    <LinkContainer to="/profile">
                      <NavDropdown.Item>Profile</NavDropdown.Item>
                    </LinkContainer>
                    <NavDropdown.Item onClick={logoutHandler}>Logout</NavDropdown.Item>
                </NavDropdown>
              ) : (
                <>
                  <LinkContainer to="/login">
                    <Nav.Link>Login</Nav.Link>
                  </LinkContainer>
                  <LinkContainer to="/signup">
                    <Nav.Link className="nav-signup">Create account</Nav.Link>
                  </LinkContainer>
                </>
              )}

              {userInfo?.token && userInfo.isAdmin && (
                <NavDropdown title="Admin" id="admin-menu">
                  <LinkContainer to="/admin/userList">
                    <NavDropdown.Item>Users</NavDropdown.Item>
                  </LinkContainer>
                  <LinkContainer to="/admin/productList">
                    <NavDropdown.Item>Products</NavDropdown.Item>
                  </LinkContainer>
                  <LinkContainer to="/admin/orderList">
                    <NavDropdown.Item>Orders</NavDropdown.Item>
                  </LinkContainer>
                </NavDropdown>
              )}
            </Nav>
          </Navbar.Collapse>
        </Container>
      </Navbar>
  );
}

export default Header;
