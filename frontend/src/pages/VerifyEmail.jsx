import React, { useContext, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import '../styles/auth.css';

const VerifyEmail = () => {
  const { login } = useContext(AuthContext);
  const location = useLocation();
  const navigate = useNavigate();
  const [email, setEmail] = useState(location.state?.email || '');
  const [otp, setOtp] = useState('');

  const handleVerify = async (event) => {
    event.preventDefault();
    if (!/^\d{6}$/.test(otp)) {
      alert('Enter the complete 6-digit verification code.');
      return;
    }

    try {
      const res = await fetch('/api/auth/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otp })
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.message || 'Email verification failed');
        return;
      }

      login(data);
      navigate('/');
    } catch (error) {
      console.error('Email verification failed:', error);
      alert('Could not verify your email. Check your connection and try again.');
    }
  };

  const handleResend = async () => {
    try {
      const res = await fetch('/api/auth/resend-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      const data = await res.json();
      alert(data.message || (res.ok ? 'Verification code sent' : 'Could not resend verification code'));
    } catch (error) {
      console.error('Could not resend verification code:', error);
      alert('Could not resend the code. Check your connection and try again.');
    }
  };

  return (
    <div className="auth-container">
      <form onSubmit={handleVerify} className="auth-form">
        <h2>Verify your email</h2>
        <p>Enter the 6-digit code sent to your email address.</p>
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
        <input
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{6}"
          minLength={6}
          maxLength={6}
          placeholder="6-digit verification code"
          value={otp}
          onChange={(event) => setOtp(event.target.value.replace(/\D/g, '').slice(0, 6))}
          required
        />
        <button type="submit" className="btn" disabled={!/^\d{6}$/.test(otp)}>
          Verify email
        </button>
        <button type="button" className="btn" onClick={handleResend} disabled={!email}>
          Resend code
        </button>
        <p><Link to="/login">Back to login</Link></p>
      </form>
    </div>
  );
};

export default VerifyEmail;
