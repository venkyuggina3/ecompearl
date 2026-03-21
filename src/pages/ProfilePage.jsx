import { ChevronRight, ClipboardList, Heart, Loader2, LogOut, Shield, User } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import QRCodeCard from '../components/QRCodeCard';
import { useAuth } from '../context/AuthContext';

export default function ProfilePage() {
    const navigate = useNavigate();
    const { user, logout, isLoggedIn, isAdmin, adminSession, sendOTP, verifyOTP } = useAuth();
    const [step, setStep] = useState('phone'); // phone, otp, done
    const [phone, setPhone] = useState('');
    const [name, setName] = useState('');
    const [otp, setOtp] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    // ── Step 1: Send real OTP via Firebase ───────────────────
    const handleSendOtp = async (e) => {
        e.preventDefault();
        setError('');
        if (phone.length < 10) return setError('Please enter a valid 10-digit mobile number.');
        setLoading(true);
        try {
            await sendOTP(phone, 'recaptcha-container');
            setStep('otp');
        } catch (err) {
            setError(err.message || 'Failed to send OTP. Please try again.');
            // Reset reCAPTCHA so user can retry
            if (window.recaptchaVerifier) {
                window.recaptchaVerifier.clear();
                window.recaptchaVerifier = null;
            }
        } finally {
            setLoading(false);
        }
    };

    // ── Step 2: Verify OTP via Firebase ──────────────────────
    const handleVerifyOtp = async (e) => {
        e.preventDefault();
        setError('');
        if (otp.length < 6) return setError('Please enter the 6-digit OTP sent to your phone.');
        setLoading(true);
        try {
            // verifyOTP saves user to db and sets auth state
            const loggedInUser = await verifyOTP(otp);
            // Save the name provided (verifyOTP may not have it)
            if (loggedInUser && name) {
                localStorage.setItem('rp_user', JSON.stringify({ ...loggedInUser, name }));
            }
            setStep('done');
        } catch (err) {
            setError(err.message || 'Invalid OTP. Please check and try again.');
        } finally {
            setLoading(false);
        }
    };

    const handleLogout = () => {
        logout();
        setStep('phone');
        setPhone('');
        setName('');
        setOtp('');
        setError('');
    };

    const handleChangeNumber = () => {
        setStep('phone');
        setOtp('');
        setError('');
        // Clear reCAPTCHA so it can reinitialise
        if (window.recaptchaVerifier) {
            window.recaptchaVerifier.clear();
            window.recaptchaVerifier = null;
        }
    };

    // ─── Not logged in ────────────────────────────────────────
    if (!isLoggedIn) {
        return (
            <div className="profile-page fade-in">
                <h1 className="page-title">My Account</h1>
                <div className="auth-card">
                    <div className="auth-icon"><User size={48} /></div>

                    {step === 'phone' && (
                        <form onSubmit={handleSendOtp}>
                            <h2>Login / Register</h2>
                            <p className="auth-hint">Enter your mobile number to receive an OTP</p>
                            <div className="form-group" style={{ textAlign: 'left' }}>
                                <label>Your Name</label>
                                <input type="text" required value={name} onChange={e => setName(e.target.value)} placeholder="Full Name" />
                            </div>
                            <div className="form-group" style={{ textAlign: 'left' }}>
                                <label>Mobile Number</label>
                                <div className="phone-input-group">
                                    <span className="phone-prefix">+91</span>
                                    <input
                                        type="tel"
                                        required
                                        value={phone}
                                        onChange={e => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                                        placeholder="10-digit mobile number"
                                        maxLength="10"
                                        inputMode="numeric"
                                    />
                                </div>
                            </div>
                            {error && <p className="auth-error">{error}</p>}
                            {/* Invisible reCAPTCHA container — required by Firebase */}
                            <div id="recaptcha-container" />
                            <button type="submit" className="btn-primary-md btn-full" disabled={loading}>
                                {loading ? <><Loader2 size={16} style={{ animation: 'spin 0.8s linear infinite', marginRight: 6 }} /> Sending OTP…</> : 'Send OTP'}
                            </button>
                        </form>
                    )}

                    {step === 'otp' && (
                        <form onSubmit={handleVerifyOtp}>
                            <h2>Enter OTP</h2>
                            <p className="auth-hint">We sent a 6-digit code to <strong>+91 {phone}</strong></p>
                            <div className="form-group">
                                <input
                                    type="text"
                                    required
                                    value={otp}
                                    onChange={e => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                                    placeholder="Enter 6-digit OTP"
                                    maxLength="6"
                                    className="otp-input"
                                    inputMode="numeric"
                                    autoFocus
                                />
                            </div>
                            {error && <p className="auth-error">{error}</p>}
                            <button type="submit" className="btn-primary-md" disabled={loading}>
                                {loading ? <><Loader2 size={16} style={{ animation: 'spin 0.8s linear infinite' }} /> Verifying…</> : 'Verify & Login'}
                            </button>
                            <p className="auth-hint" style={{ cursor: 'pointer', marginTop: '0.75rem' }} onClick={handleChangeNumber}>
                                ← Change number
                            </p>
                        </form>
                    )}
                </div>

                <QRCodeCard />
            </div>
        );
    }

    // ─── Logged in ────────────────────────────────────────────
    return (
        <div className="profile-page fade-in">
            <h1 className="page-title">My Account</h1>

            <div className="profile-card">
                <div className="profile-avatar">{user.name?.charAt(0)?.toUpperCase() || 'U'}</div>
                <h2>{user.name}</h2>
                <p>+91 {user.phone}</p>
                {isAdmin && <span className="admin-badge">👑 Admin</span>}
            </div>

            <div className="profile-menu">
                <button className="profile-menu-item" onClick={() => navigate('/wishlist')}>
                    <Heart size={20} /> <span>My Wishlist</span> <ChevronRight size={18} />
                </button>
                <button className="profile-menu-item" onClick={() => navigate('/orders')}>
                    <ClipboardList size={20} /> <span>Order History</span> <ChevronRight size={18} />
                </button>
                {isAdmin && adminSession && (
                    <button className="profile-menu-item admin" onClick={() => navigate('/admin')}>
                        <Shield size={20} /> <span>Admin Panel</span> <ChevronRight size={18} />
                    </button>
                )}
                <button className="profile-menu-item logout" onClick={handleLogout}>
                    <LogOut size={20} /> <span>Logout</span>
                </button>
            </div>
        </div>
    );
}
