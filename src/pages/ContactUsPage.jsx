import { Clock, Mail, MapPin, MessageCircle, Phone, Sparkles } from 'lucide-react';
import { useState } from 'react';

export default function ContactUsPage() {
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        phone: '',
        comment: ''
    });

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        // Here you would typically send the data to a backend
        alert('Thank you for your message. We will get back to you soon!');
        setFormData({ name: '', email: '', phone: '', comment: '' });
    };

    return (
        <div className="page-container page-contact">
            <div className="contact-header">
                <h1>Contact Us</h1>
            </div>

            <section className="contact-section">
                <h2>We're Here to Help You</h2>
                <p>
                    At <strong>Raja Pearls</strong>, we value trust, tradition, and meaningful connections.
                    Whether you have a question about our jewelry, need guidance in selecting the perfect piece,
                    or would like updates about your order, our team is always here to assist you.
                </p>
                <div className="contact-divider" />
            </section>

            <section className="contact-section">
                <h3 className="contact-heading"><MessageCircle className="contact-icon-accent" size={20} color="#ff4081" /> Get in Touch</h3>

                <div className="contact-info-block">
                    <p className="contact-label"><Mail size={16} /> <strong>Email:</strong></p>
                    <a href="mailto:shnaidu@gmail.com" className="contact-value link">shnaidu@gmail.com</a>
                </div>

                <div className="contact-info-block">
                    <p className="contact-label"><Phone size={16} color="#e91e63" /> <strong>Phone / WhatsApp:</strong></p>
                    <p className="contact-value">+91 9866250214</p>
                </div>

                <div className="contact-info-block">
                    <p className="contact-label"><Clock size={16} /> <strong>Working Hours:</strong></p>
                    <p className="contact-value">Monday – Saturday<br />10:00 AM – 8:00 PM</p>
                    <p className="contact-sub-value"><i>(Closed on Sundays & Public Holiday)</i></p>
                </div>
                <div className="contact-divider" />
            </section>

            <section className="contact-section">
                <h3 className="contact-heading"><MapPin className="contact-icon-accent" size={20} color="#2196f3" /> Store Address</h3>
                <p className="contact-value"><strong>Raja Pearls</strong><br />KVR Swamy Road,<br />Main Road,<br />Rajamundry, Andhra Pradesh 533101</p>

                <h4 className="contact-subheading">Store Location</h4>
                <div className="map-container">
                    <iframe
                        title="Raja Pearls Location"
                        src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d15264.409390297495!2d81.7618956!3d16.9926884!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3a37a3f01b97ad89%3A0xe6bf44bc47a24ebb!2KVR%20Swamy%20Rd%2C%20Innespeta%2C%20Rajamahendravaram%2C%20Andhra%20Pradesh%20533101!5e0!3m2!1sen!2sin!4v1709950000000!5m2!1sen!2sin"
                        width="100%"
                        height="250"
                        style={{ border: 0, borderRadius: '8px' }}
                        allowFullScreen=""
                        loading="lazy"
                        referrerPolicy="no-referrer-when-downgrade">
                    </iframe>
                </div>
                <div className="contact-divider" />
            </section>

            <section className="contact-section">
                <h3 className="contact-heading"><MessageCircle className="contact-icon-accent" size={20} color="#fff" fill="#fff" /> Send Us a Message</h3>
                <p>Have a query or special request?<br />Fill out the form below and our team will get back to you as soon as possible.</p>

                <div className="contact-help-list">
                    <h4>We can help you with:</h4>
                    <ul>
                        <li>Product details & availability</li>
                        <li>Panchaloha & Silver jewellery information</li>
                        <li>Order & delivery support</li>
                        <li>Custom or bulk enquiries</li>
                    </ul>
                </div>
                <div className="contact-divider" />
            </section>

            <section className="contact-section">
                <h3 className="contact-heading"><Sparkles className="contact-icon-accent" size={20} color="#ffb300" /> Stay Connected</h3>
                <p>Follow us on social media to explore our latest collections, new arrivals, and traditional inspirations.</p>

                <form className="contact-form" onSubmit={handleSubmit}>
                    <div className="form-group">
                        <input
                            type="text"
                            name="name"
                            placeholder="Name"
                            value={formData.name}
                            onChange={handleChange}
                        />
                    </div>
                    <div className="form-group">
                        <input
                            type="email"
                            name="email"
                            placeholder="Email *"
                            required
                            value={formData.email}
                            onChange={handleChange}
                        />
                    </div>
                    <div className="form-group">
                        <input
                            type="tel"
                            name="phone"
                            placeholder="Phone number"
                            value={formData.phone}
                            onChange={handleChange}
                        />
                    </div>
                    <div className="form-group">
                        <textarea
                            name="comment"
                            placeholder="Comment"
                            rows="5"
                            value={formData.comment}
                            onChange={handleChange}
                        ></textarea>
                    </div>
                    <button type="submit" className="contact-submit-btn">Send</button>
                </form>
            </section>
        </div>
    );
}
