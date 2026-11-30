import {CART_ADD_ITEM_REQUEST,CART_ADD_ITEM,CART_ADD_ITEM_FAIL,CART_REMOVE_ITEM,CART_CLEAR_ITEMS,CART_SAVE_SHIPPING_ADDRESS,CART_SAVE_PAYMENT_METHOD} from '../constants/CartConstants';


export const cartReducers = (state = { cartItems: [] }, action) => {
    switch (action.type) {
        case CART_ADD_ITEM_REQUEST:
            return { ...state, loading: true, cartError: null };
        case CART_ADD_ITEM:
            const item = action.payload;
            const existItem = state.cartItems.find((x) => x.product === item.product);
            if (existItem) {
                return {
                    ...state,
                    loading: false,
                    cartError: null,
                    cartItems: state.cartItems.map((x) =>
                        x.product === existItem.product ? item : x
                    ),
                };
            } else {
                return {
                    ...state,
                    loading: false,
                    cartError: null,
                    cartItems: [...state.cartItems, item],
                };
            }
        case CART_ADD_ITEM_FAIL:
            return { ...state, loading: false, cartError: action.payload };
        case CART_REMOVE_ITEM:
            return {
                ...state,
                cartItems: state.cartItems.filter((x) => x.product !== action.payload),
            };
        case CART_CLEAR_ITEMS:
            return {
                ...state,
                cartItems: [],
            };
        case CART_SAVE_SHIPPING_ADDRESS:
            return {
                ...state,
                shippingAddress: action.payload,
            };
        case CART_SAVE_PAYMENT_METHOD:
            return {
                ...state,
                paymentMethod: action.payload,
            };
        default:
            return state;
    }
};