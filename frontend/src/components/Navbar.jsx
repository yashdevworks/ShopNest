import React, { useContext, useLayoutEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import { Link, useNavigate } from 'react-router-dom'
import "../styles/navbar.css"
import { AuthContext } from '../context/AuthContext'

const Navbar = () => {
    const {user, logout} = useContext(AuthContext)
    const cartItems = useSelector((state) => state.cart.cartItems)
    const cartItemCount = cartItems.reduce((total, item) => total + (item.qty || 0), 0)
    const navigate = useNavigate()
    const [theme, setTheme] = useState(() => (
        localStorage.getItem('shopnest-theme') === 'light' ? 'light' : 'dark'
    ))

    useLayoutEffect(() => {
        document.body.classList.toggle('theme-blue-light', theme === 'light')
        localStorage.setItem('shopnest-theme', theme)
    }, [theme])

    const handleLogout = () => {
        logout()
        navigate('/login')
    }

    const toggleTheme = () => {
        setTheme(currentTheme => currentTheme === 'dark' ? 'light' : 'dark')
    }

    return (
        <nav className="navbar">
            <div className="navbar-brand">
                <Link to="/">
                    <img className="logo" width="36px" src="ShopNestLogo.png" alt="" />
                    ShopNest
                </Link>
            </div>
            <ul className="navbar-links">
                <li><Link to="/shop">Shop</Link></li>
                <li><Link to="/cart">Cart ({cartItemCount})</Link></li>
                <li>
                    <button
                        type="button"
                        className="theme-toggle"
                        onClick={toggleTheme}
                        aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
                        aria-pressed={theme === 'light'}
                    >
                        {theme === 'dark' ? 'Light theme' : 'Dark theme'}
                    </button>
                </li>
                {user ? (
                    <>
                        <li><Link to="/profile">Hi, {user.name}</Link></li>
                        {user.role === 'admin' && <li><Link to="/admin">Admin</Link></li>}
                        <li><button onClick={handleLogout} className='btn-logout'>Logout</button></li>
                    </>
                ) : (
                    <>
                        <li><Link to="/login">Login</Link></li>
                    </>
                )
             }

            </ul>
        </nav>
    )
}

export default Navbar
