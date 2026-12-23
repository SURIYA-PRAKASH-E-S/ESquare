import React, { useState, useEffect } from "react";
import { Button, Row, Col, Container, Form, InputGroup } from "react-bootstrap";
import { signup } from "../../actions/UserAction";
import { useDispatch, useSelector } from "react-redux";
import Message from "../Message";
import Loader from "../Loader";
import { Link } from "react-router-dom";

export default function SignupScreen() {
  const dispatch = useDispatch();
  const [message, setMessage] = useState(null);
  const [showPassword, setShowPassword] = useState(false);

  const userSignup = useSelector((state) => state.userSignup);
  const { loading, error, userInfo } = userSignup;
  const [FormValues, setFormValues] = useState({
    firstname: "",
    lastname: "",
    email: "",
    password: "",
    confirmpassword: "",
    termsAccepted: false,
  });

  const emailIsValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(FormValues.email.trim());
  const FormErrors = {
    firstname: FormValues.firstname.trim() ? "" : "This field is required.",
    lastname: FormValues.lastname.trim() ? "" : "This field is required.",
    email: FormValues.email && !emailIsValid ? "Enter a valid email address." : "",
    password: FormValues.password && FormValues.password.length < 8
      ? "Password must be at least 8 characters."
      : "",
    confirmpassword: FormValues.confirmpassword && FormValues.password !== FormValues.confirmpassword
      ? "Passwords do not match."
      : "",
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    const newValue = type === "checkbox" ? checked : value;

    setFormValues((previousValues) => ({
      ...previousValues,
      [name]: newValue,
    }));
  };

  const getValidationForm = (name) => {
    if (!FormValues[name]) return "";
    return FormErrors[name] ? "is-invalid" : "is-valid";
  };

  const isFormValid = () => {
    return (
      FormValues.firstname.trim().length > 0 &&
      FormValues.lastname.trim().length > 0 &&
      emailIsValid &&
      FormValues.password.length >= 8 &&
      FormValues.password === FormValues.confirmpassword &&
      FormValues.termsAccepted
    );
  };

  const submitHandler = (e) => {
    e.preventDefault();
    dispatch(
      signup(
        FormValues.firstname.trim(),
        FormValues.lastname.trim(),
        FormValues.email.trim().toLowerCase(),
        FormValues.password
      )
    );
  };

  useEffect(() => {
    if (userInfo?.details) {
      setMessage(userInfo.details);
    }
  }, [userInfo]);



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
                  <span className="eyebrow">JOIN THE COMMUNITY</span>
                  <h1 className="h2 mt-2">Create your account</h1>
                  <p className="auth-subtitle">A better way to discover your next favorite thing.</p>
                </div>
                {message && (
                  <Message variant="success">
                    {message}
                  </Message>
                )}

                {error && (
                  <Message variant="danger">
                    {error}
                  </Message>
                )}
                <Form.Group controlId="firstname">
                  <Form.Label>First Name</Form.Label>
                  <Form.Control
                    type="text"
                    placeholder="Enter your first name"
                    name="firstname"
                    value={FormValues.firstname}
                    onChange={handleChange}
                    isInvalid={!!FormValues.firstname && !!FormErrors.firstname}
                    className={getValidationForm("firstname")}
                  ></Form.Control>
                  <Form.Control.Feedback type="invalid">
                    {FormErrors.firstname}
                  </Form.Control.Feedback>
                </Form.Group>

                <Form.Group controlId="lastname" className="mt-3">
                  <Form.Label>Last Name</Form.Label>
                  <Form.Control
                    type="text"
                    placeholder="Enter your last name"
                    name="lastname"
                    value={FormValues.lastname}
                    onChange={handleChange}
                    isInvalid={!!FormValues.lastname && !!FormErrors.lastname}
                    className={getValidationForm("lastname")}
                  ></Form.Control>
                  <Form.Control.Feedback type="invalid">
                    {FormErrors.lastname}
                  </Form.Control.Feedback>
                </Form.Group>

                <Form.Group controlId="email" className="mt-3">
                  <Form.Label>Email</Form.Label>
                  <Form.Control
                    type="email"
                    placeholder="Enter your email"
                    name="email"
                    value={FormValues.email}
                    onChange={handleChange}
                    isInvalid={!!FormValues.email && !!FormErrors.email}
                    className={getValidationForm("email")}
                  ></Form.Control>
                  <Form.Control.Feedback type="invalid">
                    {FormErrors.email}
                  </Form.Control.Feedback>
                </Form.Group>




                <Form.Group className="mt-3">
                  <Form.Label>Password</Form.Label>

                  <InputGroup>
                    <Form.Control
                      type={showPassword ? "text" : "password"}
                      placeholder="Enter your password"
                      name="password"
                      minLength={8}
                      required
                      value={FormValues.password}
                      onChange={handleChange}
                      isInvalid={!!FormErrors.password}
                    />

                    <InputGroup.Text
                      onClick={() => setShowPassword(!showPassword)}
                      style={{ cursor: "pointer" }}
                    >
                      <i className={showPassword ? "fa fa-eye" : "fa fa-eye-slash"}></i>
                    </InputGroup.Text>
                  </InputGroup>

                  {FormErrors.password && (
                    <div className="text-danger mt-1">
                      {FormErrors.password}
                    </div>
                  )}
                </Form.Group>





                <Form.Group className="mt-3">
                  <Form.Label>Confirm Password</Form.Label>

                  <InputGroup>
                    <Form.Control
                      type={showPassword ? "text" : "password"}
                      placeholder="Enter your confirm password"
                      name="confirmpassword"
                      required
                      value={FormValues.confirmpassword}
                      onChange={handleChange}
                      isInvalid={!!FormErrors.confirmpassword}
                    />

                    <InputGroup.Text
                      onClick={() => setShowPassword(!showPassword)}
                      style={{ cursor: "pointer" }}
                    >
                      <i className={showPassword ? "fa fa-eye" : "fa fa-eye-slash"}></i>
                    </InputGroup.Text>
                  </InputGroup>

                  {FormErrors.confirmpassword && (
                    <div className="text-danger mt-1">
                      {FormErrors.confirmpassword}
                    </div>
                  )}
                </Form.Group>



                <Form.Group className="mt-3">
                  <Form.Check
                    id="termsAccepted"
                    required
                    label="Agree to terms and conditions"
                    feedback="You must agree before submitting."
                    name="termsAccepted"
                    value={FormValues.termsAccepted}
                    checked={FormValues.termsAccepted}
                    onChange={handleChange}
                    isInvalid={!!FormErrors.termsAccepted}
                    className={getValidationForm("termsAccepted")}
                  />
                </Form.Group>
                <Button
                  type="submit"
                  className="mt-4 w-100"
                  variant="success"
                  disabled={loading || !isFormValid()}
                >
                  {loading ? "Sending activation email..." : "Create account"}
                </Button>

                <div className="pt-4 text-center">
                  <span className="text-muted">Already have an account? </span>
                  <Link to="/login">Sign in</Link>
                </div>

              </Form>
            </Col>)}
        </Row>
      </Container>
    </>
  );
}
