import {createSlice} from '@reduxjs/toolkit';

const initialState = {
    cartItems: localStorage.getItem('cartItems') ? JSON.parse(localStorage.getItem('cartItems')) : []
};

const getItemId = (item) => item.productId ?? item._id;

const cartSlice = createSlice({
    name: 'cart',
    initialState,
    reducers: {
        addToCart: (state, action) => {
            const item = action.payload;
            const itemId = getItemId(item);
            const existItem = state.cartItems.find((x) => getItemId(x) === itemId);
            if (existItem) {
                existItem.qty = (existItem.qty || 0) + (item.qty || 1);
            } else {
                state.cartItems.push(item);
            }
            localStorage.setItem('cartItems', JSON.stringify(state.cartItems));
        },

        updateCartItemQty: (state, action) => {
            const { productId, qty } = action.payload;
            const item = state.cartItems.find((x) => getItemId(x) === productId);
            if (item) {
                item.qty = qty;
                localStorage.setItem('cartItems', JSON.stringify(state.cartItems));
            }
        },

        removeFromCart: (state, action) => {
            const itemId = action.payload;
            state.cartItems = state.cartItems.filter((x) => getItemId(x) !== itemId);
            localStorage.setItem('cartItems', JSON.stringify(state.cartItems));
        },

        clearCart: (state) => {
            state.cartItems = [];
            localStorage.removeItem('cartItems');
        }
    }
});

export const { addToCart, updateCartItemQty, removeFromCart, clearCart } = cartSlice.actions;
export default cartSlice.reducer;