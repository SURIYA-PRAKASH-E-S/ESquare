import { createStore,combineReducers,applyMiddleware } from "@reduxjs/toolkit";
import {thunk} from "redux-thunk";
import { composeWithDevTools } from "@redux-devtools/extension";
import { productListReducers,productDetailsReducers,productCreateReducers,productUpdateReducers,productDeleteReducers} from "./reducers/ProductReducers";
import { userSignupReducers,userLoginReducers,userListReducers,userDeleteReducers,userUpdateReducers,userDetailsReducers,userUpdateProfileReducers} from "./reducers/UserReducers";
import { cartReducers } from "./reducers/CartReducers";
import { orderCreateReducers,orderDetailsReducers,orderDeliveryReducers,orderListReducers,orderListMyReducers} from "./reducers/OrderReducers";

const reducer = combineReducers({
    productList: productListReducers,
    productDetails: productDetailsReducers,
    userSignup: userSignupReducers,
    userLogin: userLoginReducers,
    cart: cartReducers,
    orderCreate: orderCreateReducers,
    orderDetails: orderDetailsReducers,
    orderDeliver: orderDeliveryReducers,

    // admin
    productCreate: productCreateReducers,
    productUpdate: productUpdateReducers,
    productDelete: productDeleteReducers,
    orderList: orderListReducers,
    userList: userListReducers,
    userDelete: userDeleteReducers,
    userUpdate: userUpdateReducers,
    userDetails: userDetailsReducers,
    userUpdateProfile: userUpdateProfileReducers,
    orderMyList: orderListMyReducers
    

});

const userInfoFromStorage = localStorage.getItem("userInfo") ? 
JSON.parse(localStorage.getItem("userInfo")) : {};

const cartItemsFromStorage = localStorage.getItem("cartItems") ?
 JSON.parse(localStorage.getItem("cartItems")) : [];

const shippingAddressFromStorage = localStorage.getItem("shippingAddress") ?
 JSON.parse(localStorage.getItem("shippingAddress")) : {};

const paymentMethodFromStorage = localStorage.getItem("paymentMethod") ?
 JSON.parse(localStorage.getItem("paymentMethod")) : '';

const initialState = {
    userLogin: { userInfo: userInfoFromStorage },
    cart: { cartItems: cartItemsFromStorage, shippingAddress: shippingAddressFromStorage, paymentMethod: paymentMethodFromStorage },
};

const middleware = [thunk];

const store = createStore(reducer, initialState, composeWithDevTools(applyMiddleware(...middleware)));


export default store;