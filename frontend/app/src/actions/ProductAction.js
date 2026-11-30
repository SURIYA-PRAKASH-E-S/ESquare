import Axios from "axios";
import { clearSessionOnUnauthorized } from "./session";
import {
  PRODUCT_LIST_REQUEST,
  PRODUCT_LIST_SUCCESS,
  PRODUCT_LIST_FAIL,
  PRODUCT_DETAILS_REQUEST,
  PRODUCT_DETAILS_SUCCESS,
  PRODUCT_DETAILS_FAIL,
  PRODUCT_CREATE_REQUEST,
  PRODUCT_CREATE_SUCCESS,
  PRODUCT_CREATE_FAIL,
  PRODUCT_UPDATE_REQUEST,
  PRODUCT_UPDATE_SUCCESS,
  PRODUCT_UPDATE_FAIL,
  PRODUCT_DELETE_REQUEST,
  PRODUCT_DELETE_SUCCESS,
  PRODUCT_DELETE_FAIL,
} from "../constants/ProductConstants";

export const listProducts = () => async (dispatch) => {
  try {
    dispatch({ type: PRODUCT_LIST_REQUEST });
    const { data } = await Axios.get('/api/products/');
    dispatch({ type: PRODUCT_LIST_SUCCESS, payload: data });
  } catch (error) {
    dispatch({ type: PRODUCT_LIST_FAIL, payload: error.response && error.response.data.detail ? error.response.data.detail : error.message, });
  }
};

export const detailsProduct = (id) => async (dispatch) => {
  try {
    dispatch({ type: PRODUCT_DETAILS_REQUEST, payload: id });
    const { data } = await Axios.get(`/api/product/${id}/`);
    dispatch({ type: PRODUCT_DETAILS_SUCCESS, payload: data });
  } catch (error) {
    dispatch({ type: PRODUCT_DETAILS_FAIL, payload: error.response && error.response.data.detail ? error.response.data.detail : error.message, });
  }
};

// Admin Product Actions

export const createProduct = () => async (dispatch, getState) => {
  try {
    dispatch({ type: PRODUCT_CREATE_REQUEST });
    const { userLogin: { userInfo }, } = getState();

    const config = {
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userInfo.token}`,
      },
    };
    const { data } = await Axios.post(`/api/products/create/`, {}, config);
    dispatch({ type: PRODUCT_CREATE_SUCCESS, payload: data });

  } catch (error) {
    clearSessionOnUnauthorized(dispatch, error);
    dispatch({ type: PRODUCT_CREATE_FAIL, payload: error.response && error.response.data.detail ? error.response.data.detail : error.message, });
  }
};

export const updateProduct = (product) => async (dispatch, getState) => {
  try {
    dispatch({ type: PRODUCT_UPDATE_REQUEST, payload: product });
    const { userLogin: { userInfo }, } = getState();
    const config = {
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userInfo.token}`,
      },
    };
    const { data } = await Axios.put(`/api/products/update/${product._id}/`, product, config);
    dispatch({ type: PRODUCT_UPDATE_SUCCESS, payload: data });
  } catch (error) {
    clearSessionOnUnauthorized(dispatch, error);
    dispatch({ type: PRODUCT_UPDATE_FAIL, 
    payload: error.response && error.response.data.detail ? error.response.data.detail : error.message, });
  }
};

export const deleteProduct = (id) => async (dispatch, getState) => {
  try {
    dispatch({ type: PRODUCT_DELETE_REQUEST, payload: id });
    const { userLogin: { userInfo }, } = getState();
    const config = {
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userInfo.token}`,
      },
    };
    const { data } = await Axios.delete(`/api/products/delete/${id}/`, config);
    dispatch({ type: PRODUCT_DELETE_SUCCESS, payload: data });
  } catch (error) {
    clearSessionOnUnauthorized(dispatch, error);
    dispatch({ type: PRODUCT_DELETE_FAIL,
       payload: error.response && error.response.data.detail ? error.response.data.detail : error.message, });
  }
};