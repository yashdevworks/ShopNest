const Razorpay = require('razorpay')
const crypto = require('crypto')
dotenv = require('dotenv').config()

const createOrder = async (req, res) => {
    try {
        const instance = new Razorpay({
            key_id: process.env.RAZORPAY_KEY_ID,
            key_secret: process.env.RAZORPAY_KEY_SECRET,
        });
        const options = {
            amount: req.body.amount * 100, // Amount in paise
            currency: 'INR',
            receipt: crypto.randomBytes(10).toString('hex'), // Generate a random receipt ID
        };
        const order = await instance.orders.create(options);
        res.json(order);
    } catch (error) {
        console.error('createOrder error:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};


const verifyPayment = async (req, res) => {
    try {
        const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
        const generated_signature = crypto
            .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
            .update(razorpay_order_id + '|' + razorpay_payment_id)
            .digest('hex');
        if (generated_signature === razorpay_signature) {
            res.json({ message: 'Payment verified successfully' });
        } else {
            res.status(400).json({ message: 'Invalid signature' });
        }
    } catch (error) {
        console.error('verifyPayment error:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};


module.exports = {
    createOrder,
    verifyPayment
}