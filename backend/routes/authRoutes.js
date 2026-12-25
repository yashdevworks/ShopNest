const express = require('express')
const router = express.Router()
const { registerUser, resendVerificationOtp, loginUser, verifyEmail, getUsers } = require('../controllers/authController')
const { protect } = require('../middleware/authMiddleware')
const { admin } = require('../middleware/adminMiddleware')

router.post('/register', registerUser)
router.post('/login', loginUser)
router.post('/verify', verifyEmail)
router.post('/resend-otp', resendVerificationOtp)
router.get('/users', protect, admin, getUsers)
module.exports = router