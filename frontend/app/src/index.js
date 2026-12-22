import React from 'react';
import ReactDOM from 'react-dom/client';
import axios from 'axios';
import './index.css';
import App from './App';
import reportWebVitals from './reportWebVitals';
import './bootstrap.min.css';
import store from './store.js';
import { Provider } from 'react-redux';
import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap/dist/js/bootstrap.bundle.min.js';
import './theme.css';

const apiUrl = process.env.REACT_APP_API_URL;
if (process.env.NODE_ENV === 'production' && !apiUrl) {
  throw new Error('Set REACT_APP_API_URL to the deployed backend URL.');
}
axios.defaults.baseURL = apiUrl ? apiUrl.replace(/\/+$/, '') : '';

const root = ReactDOM.createRoot(document.getElementById('root'));

root.render(
  <Provider store={store}>
    <App />
  </Provider>,

  // document.getElementById("root")
);

reportWebVitals();
