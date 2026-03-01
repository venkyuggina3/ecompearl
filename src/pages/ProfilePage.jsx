import { ChevronRight, ClipboardList, Heart, LogOut, Shield, User } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import QRCodeCard from '../components/QRCodeCard';
import { useAuth } from '../context/AuthContext';

export default function ProfilePage() {
    const navigate = useNavigate();
    const { user, login, logout, isLoggedIn, isAdmin } = useAuth();
    const [step, setStep] = useState('phone'); // phone, otp, done
    const [phone, setPhone] = useState('');
    const [name, setName] = useState('');
    const [otp, setOtp] = useState('');

    const handleSendOtp = (e) => {
        e.preventDefault();
        if (phone.length < 10) return alert('Please enter a valid phone number');
        setStep('otp');
    };

    const handleVerifyOtp = (e) => {
        e.preventDefault();
        if (otp.length < 4) return alert('Please enter 4-digit OTP');
        // Simulated OTP — any 4 digits work
        login({ name, phone, role: phone === '9999999999' ? 'admin' : 'user' });
        setStep('done');
    };

    const handleLogout = () => {
        logout();
        setStep('phone');
        setPhone('');
        setName('');
        setOtp('');
    };

    // ─── Not logged in ───
    if (!isLoggedIn) {
        return (
            <div className="profile-page fade-in">
                <h1 className="page-title">My Account</h1>
                <div className="auth-card">
                    <div className="auth-icon"><User size={48} /></div>

                    {step === 'phone' && (
                        <form onSubmit={handleSendOtp}>
                            <h2>Login / Register</h2>
                            <p className="auth-hint">Enter your details to get started</p>
                            <div className="form-group">
                                <label>Your Name</label>
                                <input type="text" required value={name} onChange={e => setName(e.target.value)} placeholder="Full Name" />
                            </div>
                            <div className="form-group">
                                <label>Mobile Number</label>
                                <input type="tel" required value={phone} onChange={e => setPhone(e.target.value)} placeholder="+91 9999999999" maxLength="10" />
                            </div>
                            <button type="submit" className="btn-primary-md">Send OTP</button>
                            <p className="admin-hint">💡 Use phone <b>9999999999</b> for Admin access</p>
                        </form>
                    )}

                    {step === 'otp' && (
                        <form onSubmit={handleVerifyOtp}>
                            <h2>Enter OTP</h2>
                            <p className="auth-hint">We sent a code to +91 {phone}</p>
                            <div className="form-group">
                                <input type="text" required value={otp} onChange={e => setOtp(e.target.value)}
                                    placeholder="Enter 4-digit OTP" maxLength="4" className="otp-input" />
                            </div>
                            <button type="submit" className="btn-primary-md">Verify & Login</button>
                            <p className="auth-hint" style={{ cursor: 'pointer' }} onClick={() => setStep('phone')}>← Change number</p>
                            <p className="admin-hint">🔓 Enter any 4 digits (simulated OTP)</p>
                        </form>
                    )}
                </div>
            </div>
        );
    }

    // ─── Logged in ───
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
                {isAdmin && (
                    <button className="profile-menu-item admin" onClick={() => navigate('/admin')}>
                        <Shield size={20} /> <span>Admin Panel</span> <ChevronRight size={18} />
                    </button>
                )}
                <button className="profile-menu-item logout" onClick={handleLogout}>
                    <LogOut size={20} /> <span>Logout</span>
                </button>
            </div>

            <QRCodeCard />
        </div>
    );
}
