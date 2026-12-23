import React, { useState, useEffect } from "react";
import { Button, Row, Col, Container, Form } from "react-bootstrap";
import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { login } from "../../actions/UserAction";
import Message from "../Message";
import Loader from "../Loader";

export default function LoginScreen() {

  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const redirectTarget = new URLSearchParams(location.search).get("redirect");
  const redirect = redirectTarget && redirectTarget.startsWith("/") && !redirectTarget.startsWith("//")
    ? redirectTarget
    : "/";
  const userLogin = useSelector((state) => state.userLogin);
  const { loading, error, userInfo } = userLogin;

  const [FormValues, setFormValues] = useState({
    email: "",
    password: "",
  });

  const [FormErrors, setFormErrors] = useState({
    email: "",
    password: "",
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormValues((previousValues) => ({
      ...previousValues,
      [name]: value,
    }));
    if (name === "email") {
      const emailregex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      setFormErrors((previousErrors) => ({
        ...previousErrors,
        email: value && !emailregex.test(value.trim()) ? "Enter a valid email address." : "",
      }));
    }
  };

  const getValidationForm = (name) => {
    if (!FormValues[name]) return "";
    return FormErrors[name] ? "is invalid" : "is-valid";
  };

  const submitHandler = (e) => {
    e.preventDefault();
    dispatch(
      login(FormValues.email.trim().toLowerCase(), FormValues.password)
    );
  };


  const isFormValid = () => {
    return (
      FormValues.email.trim().length > 0 &&
      FormValues.password.length > 0 &&
      !FormErrors.email
    );
  };

   useEffect(() => {
    if (userInfo?.token) {
      navigate(redirect);
    }
  }, [userInfo, navigate,redirect]);

  return (
    <>
      <Container className="auth-page">
        <Row className="justify-content-center">

          {loading ? (
            <Col className="text-center"><Loader /></Col>
          ) : (
            <Col xs={12} sm={10} md={8} lg={6} xl={5}>
              <Form onSubmit={submitHandler} className="auth-card">
                <div className="text-center mb-4">
                  <span className="eyebrow">WELCOME BACK</span>
                  <h1 className="h2 mt-2">Sign in to ESquare</h1>
                  <p className="auth-subtitle">Your next great find is just a sign-in away.</p>
                </div>
                {error && (
                  <Message variant="danger">
                    {error}
                  </Message>
                )}

                <Form.Group controlId="email" className="mt-3">
                  <Form.Label>Email</Form.Label>
                  <Form.Control
                    type="email"
                    placeholder="Enter your email"
                    name="email"
                    required
                    value={FormValues.email}
                    onChange={handleChange}
                    isInvalid={!!FormErrors.email}
                    className={getValidationForm("email")}
                  ></Form.Control>
                  <Form.Control.Feedback type="invalid">
                    {FormErrors.email}
                  </Form.Control.Feedback>
                </Form.Group>


                <Form.Group controlId="pass1" className="mt-3">
                  <Form.Label>Password</Form.Label>
                  <Form.Control
                    type="password"
                    placeholder="Enter your password"
                    name="password"
                    required
                    value={FormValues.password}
                    onChange={handleChange}
                  ></Form.Control>
                </Form.Group>


                <Button
                  type="submit"
                  className="mt-4 w-100"
                  variant="success"
                  disabled={loading || !isFormValid()}
                >
                  {loading ? "Signing in..." : "Sign in"}
                </Button>

                <div className="pt-4 text-center">
                  <span className="text-muted">New to ESquare? </span>
                  <Link to="/signup">Create an account</Link>
                </div>
                
              </Form>
            </Col>)}
        </Row>
      </Container>
    </>
  );
}
