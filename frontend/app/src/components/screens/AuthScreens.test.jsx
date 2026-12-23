import React from 'react';
import axios from 'axios';
import { configureStore } from '@reduxjs/toolkit';
import { fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { userLoginReducers, userSignupReducers } from '../../reducers/UserReducers';
import LoginScreen from './LoginScreen';
import SignupScreen from './SignupScreen';

jest.mock('axios', () => ({
  post: jest.fn(),
}));

const createStore = (preloadedState) => configureStore({
  reducer: {
    userLogin: userLoginReducers,
    userSignup: userSignupReducers,
  },
  preloadedState,
});

const fillSignupForm = () => {
  fireEvent.change(screen.getByLabelText('First Name'), { target: { value: 'New' } });
  fireEvent.change(screen.getByLabelText('Last Name'), { target: { value: 'Customer' } });
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'new@example.com' } });
  fireEvent.change(screen.getByPlaceholderText('Enter your password'), {
    target: { value: 'a password accepted by the form' },
  });
  fireEvent.change(screen.getByPlaceholderText('Enter your confirm password'), {
    target: { value: 'a password accepted by the form' },
  });
  fireEvent.click(screen.getByLabelText('Agree to terms and conditions'));
};

beforeEach(() => {
  axios.post.mockReset();
  localStorage.clear();
});

test('registration displays delivery failures and re-enables after the request', async () => {
  axios.post.mockRejectedValue({
    response: {
      status: 503,
      data: { detail: 'We could not send the activation email. Please try again later.' },
    },
  });
  render(
    <Provider store={createStore()}>
      <MemoryRouter>
        <SignupScreen />
      </MemoryRouter>
    </Provider>
  );

  const submit = screen.getByRole('button', { name: 'Create account' });
  expect(submit).toBeDisabled();
  fillSignupForm();
  expect(submit).toBeEnabled();
  fireEvent.click(submit);

  expect(await screen.findByText(/could not send the activation email/i)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Create account' })).toBeEnabled();
});

test('registration success shows activation instructions without redirecting', async () => {
  axios.post.mockResolvedValue({
    data: { details: 'Registration successful! Please check your email to activate your account.' },
  });
  render(
    <Provider store={createStore()}>
      <MemoryRouter>
        <SignupScreen />
      </MemoryRouter>
    </Provider>
  );
  fillSignupForm();
  fireEvent.click(screen.getByRole('button', { name: 'Create account' }));

  expect(await screen.findByText(/check your email to activate your account/i)).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Create your account' })).toBeInTheDocument();
});

test('registration displays duplicate-account responses from the API', async () => {
  axios.post.mockRejectedValue({
    response: {
      status: 409,
      data: { detail: 'An account with this email already exists.', code: 'email_exists' },
    },
  });
  render(
    <Provider store={createStore()}>
      <MemoryRouter>
        <SignupScreen />
      </MemoryRouter>
    </Provider>
  );
  fillSignupForm();
  fireEvent.click(screen.getByRole('button', { name: 'Create account' }));

  expect(await screen.findByText(/account with this email already exists/i)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Create account' })).toBeEnabled();
});

test('login accepts an existing password and displays the inactive-account response', async () => {
  axios.post.mockRejectedValue({
    response: {
      status: 401,
      data: { detail: 'Your account is not activated. Please use the activation link sent to your email.' },
    },
  });
  render(
    <Provider store={createStore()}>
      <MemoryRouter>
        <LoginScreen />
      </MemoryRouter>
    </Provider>
  );

  const submit = screen.getByRole('button', { name: 'Sign in' });
  expect(submit).toBeDisabled();
  fireEvent.change(screen.getByLabelText('Email'), {
    target: { value: 'new@example.com' },
  });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'short' } });
  expect(submit).toBeEnabled();
  fireEvent.click(submit);

  expect(await screen.findByText(/account is not activated/i)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled();
});

test('login displays an invalid-credentials response', async () => {
  axios.post.mockRejectedValue({
    response: {
      status: 401,
      data: { detail: 'Invalid email or password.' },
    },
  });
  render(
    <Provider store={createStore()}>
      <MemoryRouter>
        <LoginScreen />
      </MemoryRouter>
    </Provider>
  );
  fireEvent.change(screen.getByLabelText('Email'), {
    target: { value: 'new@example.com' },
  });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'short' } });
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

  expect(await screen.findByText('Invalid email or password.')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled();
});

test('login stays open when user info has no token', () => {
  render(
    <Provider store={createStore({ userLogin: { userInfo: {} }, userSignup: {} })}>
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route path="/login" element={<LoginScreen />} />
          <Route path="/" element={<h1>Home</h1>} />
        </Routes>
      </MemoryRouter>
    </Provider>
  );

  expect(screen.getByRole('heading', { name: 'Sign in to ESquare' })).toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: 'Home' })).not.toBeInTheDocument();
});

test('successful login stores JWT response and follows the requested redirect', async () => {
  axios.post.mockResolvedValue({
    data: { username: 'new@example.com', token: 'jwt-token' },
  });
  render(
    <Provider store={createStore()}>
      <MemoryRouter initialEntries={['/login?redirect=/dashboard']}>
        <Routes>
          <Route path="/login" element={<LoginScreen />} />
          <Route path="/dashboard" element={<h1>Dashboard</h1>} />
        </Routes>
      </MemoryRouter>
    </Provider>
  );
  fireEvent.change(screen.getByLabelText('Email'), {
    target: { value: 'new@example.com' },
  });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'short' } });
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

  expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument();
  expect(JSON.parse(localStorage.getItem('userInfo'))).toEqual({
    username: 'new@example.com',
    token: 'jwt-token',
  });
});
