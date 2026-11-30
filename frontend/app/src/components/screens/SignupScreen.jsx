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
    termsAccepted: null,
  });

  const [FormErrors, setFormErrors] = useState({
    firstname: "",
    lastname: "",
    email: "",
    password: "",
    confirmpassword: "",
    termsAccepted: null,
  });

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    const newValue = type === "checkbox" ? checked : value;

    setFormValues({
      ...FormValues,
      [name]: newValue,
    });
    ValidateField(name, newValue);
  };

  const getValidationForm = (name) => {
    if (FormValues[name] === "") return "";
    return FormErrors[name] ? "is-invalid" : "is-valid";
  };

  const ValidateField = (name, value) => {
    let erromsg = null;
    switch (name) {
      case "firstname":
      case "lastname":
        if (!value) {
          erromsg = "This field is required ...";
        }
        break;

      case "email":
        const emailregex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
        if (!emailregex.test(value)) {
          erromsg = "Invalid email format ...";
        }
        break;

      case "password":
        const minLength = 6;
        const passwordregex = /^(?=.*[0-9])(?=.*[a-z])(?=.*[A-Z])(?=.*[_$@ *!])[A-Za-z0-9_$@ *!]{6,}$/;

        if (value.length < minLength || !passwordregex.test(value)) {
          erromsg =
            "Password must include at least [1-9][a-z][A-Z][_$@*!..] and minimum length is 6 characters..!!";
        }
        break;
      case "confirmpassword":
        if (value !== FormValues.password) {
          erromsg = "Password do not match..!!";
        }
        break;

      case "termsAccepted":
        if (!value) {
          erromsg = "You must accept terms and conditions...";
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

  const isFormValid = () => {
    return (
      Object.values(FormErrors).every((error) => error === null) &&
      Object.entries(FormValues)
        .filter(([name]) => name !== "termsAccepted")
        .every(([, value]) => value !== "") &&
      FormValues.password === FormValues.confirmpassword &&
      FormValues.termsAccepted
    );
  };

  const submitHandler = (e) => {
    e.preventDefault();
    dispatch(
      signup(FormValues.firstname, FormValues.lastname, FormValues.email, FormValues.password)
    );
    // navigate("/login");
  };

  useEffect(() => {
    if (userInfo) {
      setMessage(userInfo.details);
    }
  }, [userInfo]);



  // const showPassword = () => {
  //   var x = document.getElementById("pass1");
  //   var z = document.getElementById("pass2");
  //   if (x.type === "password" && z.type === "password") {
  //     x.type = "text";
  //     z.type = "text";
  //     setShow(`fa fa-eye`);
  //   } else {
  //     x.type = "password";
  //     z.type = "password";
  //     setShow(`fa fa-eye-slash`);
  //   }
  // }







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
                    isInvalid={!!FormErrors.firstname}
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
                    isInvalid={!!FormErrors.lastname}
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
                    isInvalid={!!FormErrors.email}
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
                      value={FormValues.password}
                      onChange={handleChange}
                      isInvalid={!!FormErrors.password}
                      isValid={
                        FormValues.password.length > 0 &&
                        !FormErrors.password
                      }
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
                      value={FormValues.confirmpassword}
                      onChange={handleChange}
                      isInvalid={!!FormErrors.confirmpassword}
                      isValid={
                        FormValues.confirmpassword.length > 0 &&
                        !FormErrors.confirmpassword
                      }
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
                <Form.Control.Feedback type="invalid">
                  {FormErrors.termsAccepted}
                </Form.Control.Feedback>

                <Button
                  type="submit"
                  className="mt-4 w-100"
                  variant="success"
                  disabled={!isFormValid()}
                >
                  Create account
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
