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
  const [message, setMessage] = useState(null);

  const userLogin = useSelector((state) => state.userLogin);
  const { loading, error, userInfo } = userLogin;


  const handleClose = () => {
    setMessage(false);
  }

 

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

    setFormValues({
      ...FormValues,
      [name]: value,
    });
    ValidateField(name, value);
  };

  const getValidationForm = (name) => {
    if (FormValues[name] === "") return "";
    return FormErrors[name] ? "is invalid" : "is-valid";
  };

  const ValidateField = (name, value) => {
    let erromsg = null;
    switch (name) {


      case "email":
        const emailregex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
        if (!emailregex.test(value)) {
          erromsg = "Invalid email format ...";
        }
        break;

      case "password":
        if (value.length < 6) {
          erromsg = "Password must be at least 6 characters...";
        }
        break;

      default:
        break;
    }

    setFormErrors({
      ...FormErrors,
      [name]: erromsg,
    });
  };

  const clearForm = () => {
    setFormValues({
      email: "",
      password: "",

    });

  };

  const submitHandler = (e) => {
    e.preventDefault();
    dispatch(
      login(FormValues.email, FormValues.password)
    );
  };


  const isFormValid = () => {
    return (
      Object.values(FormErrors).every((error) => error === null) &&
      Object.values(FormValues).every((value) => value !== "" && value !== false)
    );
  };

   useEffect(() => {
    if (userInfo) {
      clearForm();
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
                {message && (
                  <Message variant="success" onClose={handleClose}>
                    {message}
                  </Message>)}

                {error && (
                  <Message variant="danger" onClose={handleClose}>
                    {error}
                  </Message>
                )}

                <Form.Group controlId="email" className="mt-3">
                  <Form.Label>Email</Form.Label>
                  <Form.Control
                    type="email"
                    placeholder="Enter your email"
                    name="email"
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
                    value={FormValues.password}
                    onChange={handleChange}
                    isInvalid={!!FormErrors.password}
                    className={getValidationForm("password")}
                  ></Form.Control>
                  <Form.Control.Feedback type="invalid">
                    {FormErrors.password}
                  </Form.Control.Feedback>
                </Form.Group>


                <Button
                  type="submit"
                  className="mt-4 w-100"
                  variant="success"
                  disabled={!isFormValid()}
                >
                  Sign in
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
