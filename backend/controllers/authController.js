const crypto = require('crypto')
const User = require('../model/User')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const sendEmail = require('../utils/sendEmail')

const OTP_EXPIRY_MS = 10 * 60 * 1000
const OTP_RESEND_INTERVAL_MS = 60 * 1000
const MAX_OTP_ATTEMPTS = 5

const generateToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '30d' })
}

const hashOtp = (otp) => crypto.createHash('sha256').update(otp).digest('hex')

const clearOtp = (user, clearSentAt = true) => {
    user.otp = undefined
    user.otpExpiry = undefined
    user.otpAttempts = 0
    if (clearSentAt) {
        user.otpSentAt = undefined
    }
}

const sendVerificationOtp = async (user) => {
    const now = Date.now()
    if (user.otpSentAt && now - user.otpSentAt.getTime() < OTP_RESEND_INTERVAL_MS) {
        return false
    }

    const otp = crypto.randomInt(100000, 1000000).toString()
    user.otp = hashOtp(otp)
    user.otpExpiry = new Date(now + OTP_EXPIRY_MS)
    user.otpSentAt = new Date(now)
    user.otpAttempts = 0
    await user.save()

    try {
        await sendEmail(
            user.email,
            'Verify your ShopNest email',
            `Your ShopNest verification code is ${otp}. It expires in 10 minutes.`
        )
    } catch (error) {
        clearOtp(user)
        await user.save()
        throw error
    }

    return true
}

const registerUser = async (req, res) => {
    const { name, email, password } = req.body
    if (!name || !email || !password) {
        return res.status(400).json({ message: 'Name, email, and password are required' })
    }

    try {
        let user = await User.findOne({ email })
        if (user && user.verified) {
            return res.status(400).json({ message: 'User already exists' })
        }

        const isNewUser = !user
        if (!user) {
            const salt = await bcrypt.genSalt(10)
            const hashedPassword = await bcrypt.hash(password, salt)
            user = new User({ name, email, password: hashedPassword, verified: false })
        }

        const sent = await sendVerificationOtp(user)
        if (!sent) {
            return res.status(429).json({ message: 'Please wait before requesting another verification code' })
        }

        res.status(isNewUser ? 201 : 200).json({
            message: 'Verification code sent to your email',
            email: user.email
        })
    } catch (error) {
        console.error('Registration error:', error)
        res.status(500).json({ message: 'Could not register or send a verification code' })
    }
}

const resendVerificationOtp = async (req, res) => {
    const { email } = req.body
    if (!email) {
        return res.status(400).json({ message: 'Email is required' })
    }

    try {
        const user = await User.findOne({ email })
        if (!user) {
            return res.status(404).json({ message: 'No user found with this email' })
        }
        if (user.verified) {
            return res.status(400).json({ message: 'Email is already verified. Please log in.' })
        }

        const sent = await sendVerificationOtp(user)
        if (!sent) {
            return res.status(429).json({ message: 'Please wait before requesting another verification code' })
        }

        res.json({ message: 'A new verification code was sent to your email' })
    } catch (error) {
        console.error('Resend verification code error:', error)
        res.status(500).json({ message: 'Could not send a verification code' })
    }
}

const verifyEmail = async (req, res) => {
    const { email, otp } = req.body
    if (!email || typeof otp !== 'string' || !/^\d{6}$/.test(otp)) {
        return res.status(400).json({ message: 'Email and a 6-digit verification code are required' })
    }

    try {
        const user = await User.findOne({ email })
        if (!user) {
            return res.status(400).json({ message: 'No user found with this email' })
        }
        if (user.verified) {
            return res.status(400).json({ message: 'Email is already verified. Please log in.' })
        }
        if (!user.otp || !user.otpExpiry || user.otpExpiry.getTime() <= Date.now()) {
            clearOtp(user)
            await user.save()
            return res.status(400).json({ message: 'Verification code expired. Request a new one.' })
        }

        const savedOtp = Buffer.from(user.otp, 'hex')
        const submittedOtp = Buffer.from(hashOtp(otp), 'hex')
        const isValidOtp = savedOtp.length === submittedOtp.length &&
            crypto.timingSafeEqual(savedOtp, submittedOtp)

        if (!isValidOtp) {
            user.otpAttempts = (user.otpAttempts || 0) + 1
            const attemptsExceeded = user.otpAttempts >= MAX_OTP_ATTEMPTS
            if (attemptsExceeded) {
                clearOtp(user, false)
            }
            await user.save()
            return res.status(attemptsExceeded ? 429 : 400).json({
                message: attemptsExceeded
                    ? 'Too many incorrect codes. Request a new verification code.'
                    : 'Invalid verification code'
            })
        }

        user.verified = true
        clearOtp(user)
        await user.save()

        res.json({
            message: 'Email verified successfully',
            _id: user._id,
            name: user.name,
            email: user.email,
            role: user.role,
            token: generateToken(user._id)
        })
    } catch (error) {
        console.error('Email verification error:', error)
        res.status(500).json({ message: 'Error verifying email' })
    }
}

const loginUser = async (req, res) => {
    const { email, password } = req.body
    try {
        const user = await User.findOne({ email })
        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.status(400).json({ message: 'Invalid email or password' })
        }
        if (!user.verified) {
            return res.status(403).json({ message: 'Please verify your email before logging in' })
        }

        res.json({
            _id: user._id,
            name: user.name,
            email: user.email,
            role: user.role,
            token: generateToken(user._id)
        })
    } catch (error) {
        console.error('Login error:', error)
        res.status(500).json({ message: 'Error logging in user' })
    }
}

const getUsers = async (req, res) => {
    try {
        const users = await User.find().select('-password')
        res.json(users)
    } catch (error) {
        res.status(500).json({ message: 'Error fetching users' })
    }
}

module.exports = {
    registerUser,
    resendVerificationOtp,
    verifyEmail,
    loginUser,
    getUsers
}
