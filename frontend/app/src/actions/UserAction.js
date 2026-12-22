import {USER_SIGNUP_REQUEST,USER_SIGNUP_SUCCESS,USER_SIGNUP_FAIL,
    USER_LOGIN_REQUEST,USER_LOGIN_SUCCESS,USER_LOGIN_FAIL,
USER_LOGOUT,USER_LIST_REQUEST, USER_LIST_SUCCESS, USER_LIST_FAIL,
      USER_DELETE_REQUEST, USER_DELETE_SUCCESS, USER_DELETE_FAIL, 
      USER_UPDATE_REQUEST, USER_UPDATE_SUCCESS, USER_UPDATE_FAIL,
       USER_DETAILS_REQUEST,USER_DETAILS_SUCCESS,USER_DETAILS_FAIL,
       USER_UPDATE_PROFILE_REQUEST,USER_UPDATE_PROFILE_SUCCESS,
       USER_UPDATE_PROFILE_FAIL} from "../constants/UserConstants";
import axios from "axios";
import { clearSessionOnUnauthorized } from "./session";

const getRequestError = (error, fallback) => {
    const data = error.response?.data;
    if (typeof data?.detail === "string") return data.detail;
    if (Array.isArray(data?.detail)) return data.detail.join(" ");
    if (typeof data?.message === "string") return data.message;
    if (data && typeof data === "object") {
        const fieldErrors = Object.entries(data)
            .map(([field, messages]) => {
                const details = Array.isArray(messages) ? messages.join(" ") : messages;
                return typeof details === "string" ? `${field}: ${details}` : "";
            })
            .filter(Boolean);
        if (fieldErrors.length) return fieldErrors.join(" ");
    }
    if (error.request) return "Unable to reach the server. Check your connection and try again.";
    if (error.response?.status >= 500) return "The server could not complete your request. Please try again later.";
    return fallback;
};

export const signup = (fname,lname,email,password) => async (dispatch) => {
    try {
        dispatch({ type: USER_SIGNUP_REQUEST });
        const config = {
            headers: {
                "Content-Type": "application/json",
            },
        };
        const { data } = await axios.post('/api/users/register/', { fname:fname, lname:lname, email:email, password:password }, config);
        
        dispatch({ type: USER_SIGNUP_SUCCESS, payload: data, });
    } catch (error) {
        dispatch({ 
            type: USER_SIGNUP_FAIL, 
            payload: getRequestError(error, "Registration failed. Please check your details and try again."),
        });
    }
};

export const login = (email, password) => async (dispatch) => {
    try {
        dispatch({ type: USER_LOGIN_REQUEST });
        const config = {
            headers: {
                "Content-Type": "application/json",
            },
        };
        const { data } = await axios.post('/api/users/login', { username:email, password:password }, config);
        
        // Save user information in Local Storage
        localStorage.setItem('userInfo', JSON.stringify(data));

        dispatch({ type: USER_LOGIN_SUCCESS, payload: data, });
    } catch (error) {
        dispatch({ 
            type: USER_LOGIN_FAIL, 
            payload: getRequestError(error, "Unable to sign in. Check your email and password."),
        });
    }
}


export const logout = () => async (dispatch) => {
    localStorage.removeItem("userInfo");
    try {
        dispatch({ type: USER_LOGOUT });
    } catch (error) {
        console.error('Error logging out:', error);
    }
};


export const listUsers = () => async (dispatch, getState) => {
    try {
        dispatch({ type: USER_LIST_REQUEST });

        const { userLogin: { userInfo } } = getState();

        const config = {
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${userInfo.token}`,
            },
        };

        const { data } = await axios.get('/api/users/getallusers/', config);

        dispatch({ type: USER_LIST_SUCCESS, payload: data });
    } catch (error) {
        clearSessionOnUnauthorized(dispatch, error);
        dispatch({ 
            type: USER_LIST_FAIL, 
            payload: error.response && error.response.data.detail ? error.response.data.detail : error.message, 
        });
    }
};

export const deleteUser = (id) => async (dispatch, getState) => {
    try {
        dispatch({ type: USER_DELETE_REQUEST });
        const { userLogin: { userInfo } } = getState();

        const config = {
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${userInfo.token}`,
            },
        };

        await axios.delete(`/api/users/delete/${id}/`, config);
        dispatch({ type: USER_DELETE_SUCCESS });
    } catch (error) {
        clearSessionOnUnauthorized(dispatch, error);
        dispatch({ 
            type: USER_DELETE_FAIL, 
            payload: error.response && error.response.data.detail ? error.response.data.detail : error.message, 
        });
    }
};


export const updateUser = (user) => async (dispatch, getState) => {
    try {
        dispatch({ type: USER_UPDATE_REQUEST });
        const { userLogin: { userInfo } } = getState();

        const config = {
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${userInfo.token}`,
            },
        };
        
        const { data } = await axios.put(`/api/users/update/${user.id}/`, user, config);

        dispatch({ type: USER_UPDATE_SUCCESS});

        dispatch({ type: USER_DETAILS_SUCCESS, payload: data });



    } catch (error) {
        clearSessionOnUnauthorized(dispatch, error);
        dispatch({ 
            type: USER_UPDATE_FAIL, 
            payload: error.response && (error.response.data.detail || error.response.data.message) ? error.response.data.detail || error.response.data.message : error.message, 
        });
    }
};


export const getUserDetails = (id) => async (dispatch, getState) => {
    try {
        dispatch({ type: USER_DETAILS_REQUEST });
        const { userLogin: { userInfo } } = getState();

        const token = userInfo?.token;

        if (!token) {
            throw new Error("JWT token not found. Please login again.");
        }

        const config = {
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${userInfo.token}`,
            },
        };
        //  const { data } = await axios.get(
        //     `/api/users/${id}/`,
        //     config
        // )
         const url = id === 'profile'
            ? '/api/users/profile/'
            : `/api/users/${id}/`;
        const { data } = await axios.get(url, config);
        dispatch({ type: USER_DETAILS_SUCCESS, payload: data });
    } catch (error) {
        clearSessionOnUnauthorized(dispatch, error);
        dispatch({ 
            type: USER_DETAILS_FAIL, 
            payload: error.response && error.response.data.detail ? error.response.data.detail : error.message, 
        });
    }
};

export const updateUserProfile = (user) => async (dispatch, getState) => {
    try {
        dispatch({ type: USER_UPDATE_PROFILE_REQUEST });
        const { userLogin: { userInfo } } = getState();

        const config = {
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${userInfo.token}`,
            },
        };

        const { data } = await axios.put(`/api/users/profile/update/`, user, config);

        dispatch({ type: USER_UPDATE_PROFILE_SUCCESS, payload: data });

        dispatch({ type: USER_DETAILS_SUCCESS, payload: data });

        dispatch({ type: USER_LOGIN_SUCCESS, payload: data });

        localStorage.setItem('userInfo', JSON.stringify(data));

    } catch (error) {
        clearSessionOnUnauthorized(dispatch, error);
        dispatch({ 
            type: USER_UPDATE_PROFILE_FAIL, 
            payload: error.response && error.response.data.detail ? error.response.data.detail : error.message, 
        });
    }
};


