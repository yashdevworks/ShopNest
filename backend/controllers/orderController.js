const Order = require('../model/Order');

const sendEmail = require('../utils/sendEmail');


// Create a new order
const createOrder = async (req, res) => {
    try {
        const { items, totalAmount, address, paymentId } = req.body;
        if (!items || items.length === 0 || !totalAmount || !address || !paymentId) {
            return res.status(400).json({ message: 'Invalid order data' });
        }

        const order = new Order({
            user: req.user._id,
            items,
            totalAmount,
            address,
            paymentId
        });
        await order.save();

        const message = `Dear ${req.user.name},\n\nYour order has been placed successfully. Your order ID is ${order._id}.\nTotal Amount: $${order.totalAmount}\nShipping Address: ${JSON.stringify(order.address)}\n\nThank you for shopping with us!`;
        let emailSent = true;
        try {
            await sendEmail(req.user.email, 'Order Confirmation', message);
        } catch (emailError) {
            emailSent = false;
            console.error(`Order ${order._id} was saved, but its confirmation email could not be sent:`, emailError);
        }
        res.status(201).json({ message: 'Order created successfully', order, emailSent });
    } catch (error) {
        console.error('createOrder error:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};


const myOrders = async (req, res) => {
    try {
        console.log('Fetching orders for user:', req.user._id);
        const orders = await Order.find({ user: req.user._id }).populate('items.productId', 'name price');
        console.log('Orders found:', orders.length);
        res.json(orders);
    } catch (error) {
        console.error('myOrders error:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};


const getOrders = async (req, res) => {
    try {
        const orders = await Order.find().populate('user', 'name email');
        console.log('Total orders in DB:', orders.length);
        res.json(orders);
    } catch (error) {
        console.error('getOrders error:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};


const updateOrderStatus = async (req, res) => {
    try {
        const { status } = req.body;
        const order = await Order.findById(req.params.id)
        if (order) {
            order.status = status
            await order.save()
            res.json({ message: 'Order status updated successfully', order })
        }
        else {
            res.status(404).json({ message: 'Order not found' })
        }
    } catch (error) {
        res.status(500).json({ message: 'Server error' })
    }
};

module.exports = {
    createOrder,
    myOrders,
    getOrders,
    updateOrderStatus
}