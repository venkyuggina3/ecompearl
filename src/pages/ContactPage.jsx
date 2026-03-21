import { ArrowRight, Instagram, Mail, MapPin, Phone, Youtube } from 'lucide-react';
import { useState } from 'react';

export default function ContactPage() {
    const [email, setEmail] = useState('');
    const [subscribed, setSubscribed] = useState(false);

    const handleSubscribe = (e) => {
        e.preventDefault();
        if (email.includes('@')) {
            setSubscribed(true);
            setEmail('');
            setTimeout(() => setSubscribed(false), 4000);
        }
    };

    return (
        <div className="contact-page fade-in">
            {/* Header */}
            <div className="cp-header">
                <span className="cp-header-tag">CONTACT US</span>
            </div>

            {/* Brand Section */}
            <div className="cp-brand">
                <div className="cp-logo-wrap">
                    <div className="cp-logo-icon">💎</div>
                    <h1 className="cp-brand-name">Venky's Pearls</h1>
                    <p className="cp-brand-tagline">Premium Jewels Since 2024</p>
                </div>
                <div className="cp-divider">
                    <span className="cp-diamond">◆</span>
                </div>
            </div>

            {/* Contact Info */}
            <div className="cp-info-section">
                <div className="cp-info-item">
                    <Phone size={18} />
                    <div>
                        <strong>Call Us</strong>
                        <a href="tel:+917845739469">+91 7845739469</a>
                    </div>
                </div>
                <div className="cp-info-item">
                    <Mail size={18} />
                    <div>
                        <strong>Email</strong>
                        <a href="mailto:venky@rajapearl.com">venky@rajapearl.com</a>
                    </div>
                </div>
                <div className="cp-info-item">
                    <MapPin size={18} />
                    <div>
                        <strong>Visit Us</strong>
                        <p>Hyderabad, Telangana, India</p>
                    </div>
                </div>
            </div>

            {/* Subscribe Section */}
            <div className="cp-subscribe">
                <h2>Subscribe to our emails</h2>
                <form className="cp-subscribe-form" onSubmit={handleSubscribe}>
                    <input
                        type="email"
                        placeholder="Email"
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                        required
                    />
                    <button type="submit" aria-label="Subscribe">
                        <ArrowRight size={18} />
                    </button>
                </form>
                {subscribed && (
                    <p className="cp-subscribed-msg">✅ Thank you for subscribing!</p>
                )}
            </div>

            {/* Social Links */}
            <div className="cp-socials">
                <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="cp-social-icon">
                    <Instagram size={22} />
                </a>
                <a href="https://youtube.com" target="_blank" rel="noopener noreferrer" aria-label="YouTube" className="cp-social-icon">
                    <Youtube size={22} />
                </a>
            </div>

            {/* Footer */}
            <div className="cp-footer">
                <p className="cp-copyright">
                    © {new Date().getFullYear()}, Venky's Pearls. All rights reserved.
                </p>
                <div className="cp-policy-links">
                    <a href="#">Privacy policy</a>
                    <span>·</span>
                    <a href="#">Refund policy</a>
                    <span>·</span>
                    <a href="#">Terms of service</a>
                </div>
                <div className="cp-policy-links">
                    <a href="#">Contact information</a>
                    <span>·</span>
                    <a href="#">Shipping policy</a>
                </div>
            </div>
        </div>
    );
}
