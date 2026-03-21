import { AlertTriangle, BarChart3, Camera, Database, Eye, EyeOff, FileText, ImagePlus, Lock, LogOut, Mail, Package, Pencil, Plus, Search, ShoppingBag, Trash2, TrendingUp, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import LogViewer from '../components/LogViewer';
import { useAuth } from '../context/AuthContext';
import { db } from '../data/mockDb';

export default function AdminPage() {
    const { isAdmin, adminSession, adminLogin, adminLogout } = useAuth();
    const [tab, setTab] = useState('dashboard');
    const [products, setProducts] = useState([]);
    const [orders, setOrders] = useState([]);
    const [report, setReport] = useState(null);
    const [editProduct, setEditProduct] = useState(null);
    const [showForm, setShowForm] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterCategory, setFilterCategory] = useState('All');
    const [deleteConfirm, setDeleteConfirm] = useState(null);
    const [seedLoading, setSeedLoading] = useState(false);
    const [seedMessage, setSeedMessage] = useState(null);
    const [mainImage, setMainImage] = useState(null); // base64 or URL
    const [extraImages, setExtraImages] = useState([]); // [base64 or URL]

    // Login state
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loginError, setLoginError] = useState('');
    const [loginLoading, setLoginLoading] = useState(false);

    useEffect(() => {
        if (isAdmin) refresh();
    }, [isAdmin]);

    const refresh = async () => {
        setProducts(await db.getAllProducts());
        setOrders(await db.getOrders());
        setReport(await db.getSalesReport());
    };

    // ─── Admin Login Handler ────────────────────────────────
    const handleLogin = async (e) => {
        e.preventDefault();
        setLoginError('');
        setLoginLoading(true);
        try {
            await adminLogin(email, password);
        } catch (err) {
            setLoginError(err.message || 'Login failed');
        }
        setLoginLoading(false);
    };

    // ─── Login Screen ───────────────────────────────────────
    if (!isAdmin) {
        return (
            <div className="admin-page fade-in">
                <div className="admin-login-card">
                    <div className="admin-login-icon">
                        <Lock size={32} />
                    </div>
                    <h2>Admin Login</h2>
                    <p className="admin-login-hint">Secure access for authorized administrators only</p>

                    <form onSubmit={handleLogin} className="admin-login-form">
                        <div className="form-group">
                            <label><Mail size={14} /> Email</label>
                            <input type="email" value={email} onChange={e => setEmail(e.target.value)}
                                placeholder="admin@rajapearl.com" required />
                        </div>
                        <div className="form-group">
                            <label><Lock size={14} /> Password</label>
                            <input type="password" value={password} onChange={e => setPassword(e.target.value)}
                                placeholder="••••••••" required />
                        </div>
                        {loginError && <div className="admin-login-error">{loginError}</div>}
                        <button type="submit" className="btn-admin-login" disabled={loginLoading}>
                            {loginLoading ? <span className="spinner-sm" /> : null}
                            {loginLoading ? 'Signing in...' : 'Sign In'}
                        </button>
                    </form>

                    <div className="admin-login-demo">
                        <strong>Demo credentials:</strong><br />
                        admin@rajapearl.com / admin123
                    </div>
                </div>
            </div>
        );
    }

    // ─── Image Helpers ──────────────────────────────────────
    const compressImage = (file, maxWidth = 600) => {
        return new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                const img = new Image();
                img.onload = () => {
                    const canvas = document.createElement('canvas');
                    const ratio = Math.min(maxWidth / img.width, 1);
                    canvas.width = img.width * ratio;
                    canvas.height = img.height * ratio;
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                    resolve(canvas.toDataURL('image/jpeg', 0.7));
                };
                img.src = e.target.result;
            };
            reader.readAsDataURL(file);
        });
    };

    const handleMainImagePick = async (e) => {
        const file = e.target.files[0];
        if (file) setMainImage(await compressImage(file));
    };

    const handleExtraImagesPick = async (e) => {
        const files = Array.from(e.target.files);
        const compressed = await Promise.all(files.map(f => compressImage(f)));
        setExtraImages(prev => [...prev, ...compressed].slice(0, 5));
    };

    const removeExtraImage = (idx) => {
        setExtraImages(prev => prev.filter((_, i) => i !== idx));
    };

    // ─── Product Save Handler ───────────────────────────────
    const handleSaveProduct = async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const data = {
            name: fd.get('name'),
            price: +fd.get('price'),
            originalPrice: +fd.get('originalPrice') || +fd.get('price'),
            discount: +fd.get('discount') || 0,
            category: fd.get('category'),
            stock: +fd.get('stock'),
            description: fd.get('description'),
            image: mainImage || editProduct?.image || 'https://images.pexels.com/photos/1191531/pexels-photo-1191531.jpeg?auto=compress&cs=tinysrgb&w=600',
            images: extraImages.length > 0 ? extraImages : (editProduct?.images || []),
            isNew: fd.get('isNew') === 'on',
            hidden: fd.get('hidden') === 'on',
            rating: editProduct?.rating || 4.5,
            popularity: editProduct?.popularity || 50,
        };
        if (editProduct) {
            await db.updateProduct(editProduct.id, data, adminSession?.uid);
        } else {
            await db.addProduct(data, adminSession?.uid);
        }
        setEditProduct(null);
        setShowForm(false);
        setMainImage(null);
        setExtraImages([]);
        refresh();
    };

    // ─── Delete Handler ─────────────────────────────────────
    const handleDelete = async (id, permanent) => {
        if (permanent) {
            await db.deleteProduct(id, adminSession?.uid);
        } else {
            await db.toggleProductVisibility(id, adminSession?.uid);
        }
        setDeleteConfirm(null);
        refresh();
    };

    const handleToggleVisibility = async (id) => {
        await db.toggleProductVisibility(id, adminSession?.uid);
        refresh();
    };

    const handleStatusChange = async (orderId, newStatus) => {
        await db.updateOrderStatus(orderId, newStatus, adminSession?.uid);
        refresh();
    };

    const handleDeliveryDateChange = async (orderId, dateValue) => {
        if (!dateValue) return;
        await db.updateDeliveryDate(orderId, new Date(dateValue).toISOString());
        refresh();
    };

    // ─── Seed Database Handler ──────────────────────────────
    const handleSeed = async () => {
        setSeedLoading(true);
        setSeedMessage(null);
        try {
            const result = await db.forceSeed();
            setSeedMessage(result);
            if (result.success) {
                await refresh();
            }
        } catch (err) {
            setSeedMessage({ success: false, message: err.message });
        }
        setSeedLoading(false);
    };

    // ─── Filtered Products ──────────────────────────────────
    const filteredProducts = products.filter(p => {
        const matchSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase());
        const matchCategory = filterCategory === 'All' || p.category === filterCategory;
        return matchSearch && matchCategory;
    });

    return (
        <div className="admin-page fade-in">
            {/* Admin Header */}
            <div className="admin-header-bar">
                <div>
                    <h1 className="page-title" style={{ margin: 0 }}>Admin Panel</h1>
                    <span className="admin-user-info">Logged in as <strong>{adminSession?.name}</strong></span>
                </div>
                <button className="btn-admin-logout" onClick={adminLogout}>
                    <LogOut size={16} /> Logout
                </button>
            </div>

            <div className="admin-tabs">
                <button className={tab === 'dashboard' ? 'active' : ''} onClick={() => setTab('dashboard')}>
                    <BarChart3 size={14} /> Dashboard
                </button>
                <button className={tab === 'products' ? 'active' : ''} onClick={() => setTab('products')}>
                    <Package size={14} /> Products
                </button>
                <button className={tab === 'orders' ? 'active' : ''} onClick={() => setTab('orders')}>
                    <ShoppingBag size={14} /> Orders
                </button>
                <button className={tab === 'logs' ? 'active' : ''} onClick={() => setTab('logs')}>
                    <FileText size={14} /> Logs
                </button>
            </div>

            {/* ═══ Dashboard ═══ */}
            {tab === 'dashboard' && report && (
                <div className="admin-dashboard">
                    <div className="stat-card revenue"><TrendingUp size={24} /><div><h3>₹{report.totalRevenue.toLocaleString()}</h3><span>Total Revenue</span></div></div>
                    <div className="stat-card orders"><Package size={24} /><div><h3>{report.totalOrders}</h3><span>Total Orders</span></div></div>
                    <div className="stat-card products-stat"><ShoppingBag size={24} /><div><h3>{report.totalProducts}</h3><span>Products</span></div></div>
                    <div className="stat-card alerts"><AlertTriangle size={24} /><div><h3>{report.lowStockProducts?.length || 0}</h3><span>Low Stock</span></div></div>

                    {/* Low Stock Alerts */}
                    {report.lowStockProducts?.length > 0 && (
                        <div className="top-products-card low-stock-alert-card">
                            <h3>⚠️ Low Stock Alerts</h3>
                            {report.lowStockProducts.map(p => (
                                <div key={p.id} className="top-product-row">
                                    <span>{p.name}</span>
                                    <span className="low-stock">{p.stock} left</span>
                                </div>
                            ))}
                        </div>
                    )}

                    {report.topProducts.length > 0 && (
                        <div className="top-products-card">
                            <h3>🏆 Top Selling Products</h3>
                            {report.topProducts.map((p, i) => (
                                <div key={i} className="top-product-row">
                                    <span>#{i + 1} {p.name}</span>
                                    <span>{p.qty} sold</span>
                                </div>
                            ))}
                        </div>
                    )}

                    <div className="admin-quick-stats">
                        <div className="quick-stat"><span>Hidden Products</span><strong>{report.hiddenCount}</strong></div>
                        <div className="quick-stat"><span>Out of Stock</span><strong>{report.outOfStockCount}</strong></div>
                    </div>

                    {/* Seed Database Section */}
                    <div className="top-products-card" style={{ marginTop: '1rem' }}>
                        <h3>🗄️ Database Management</h3>
                        <p style={{ fontSize: '0.85rem', color: 'var(--text-light)', margin: '0.5rem 0 1rem' }}>
                            Seed the database with 20 sample products. This will clear existing products and insert fresh demo data.
                        </p>
                        {seedMessage && (
                            <div style={{
                                padding: '0.75rem',
                                borderRadius: '8px',
                                marginBottom: '0.75rem',
                                background: seedMessage.success ? '#e8f5e9' : '#ffebee',
                                color: seedMessage.success ? '#2e7d32' : '#c62828',
                                fontSize: '0.85rem',
                            }}>
                                {seedMessage.success ? '✅' : '❌'} {seedMessage.message}
                            </div>
                        )}
                        <button
                            className="btn-add-product"
                            onClick={handleSeed}
                            disabled={seedLoading}
                            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                        >
                            {seedLoading ? <span className="spinner-sm" /> : <Database size={16} />}
                            {seedLoading ? 'Seeding Database...' : 'Seed Database'}
                        </button>
                    </div>
                </div>
            )}

            {/* ═══ Products ═══ */}
            {tab === 'products' && (
                <div className="admin-products">
                    <div className="admin-product-controls">
                        <button className="btn-add-product" onClick={() => { setEditProduct(null); setShowForm(true); }}>
                            <Plus size={16} /> Add Product
                        </button>
                        <div className="admin-search-filter">
                            <div className="admin-search-wrap">
                                <Search size={14} />
                                <input placeholder="Search products..."
                                    value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
                            </div>
                            <select value={filterCategory} onChange={e => setFilterCategory(e.target.value)}>
                                <option value="All">All Categories</option>
                                {db.CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                            </select>
                        </div>
                    </div>

                    <div className="admin-product-count">
                        Showing {filteredProducts.length} of {products.length} products
                    </div>

                    {/* Product Form Modal */}
                    {showForm && (
                        <div className="admin-form-overlay" onClick={() => { setShowForm(false); setEditProduct(null); }}>
                            <form className="admin-form" onSubmit={handleSaveProduct} onClick={e => e.stopPropagation()}>
                                <div className="admin-form-header">
                                    <h3>{editProduct ? '✏️ Edit Product' : '➕ Add New Product'}</h3>
                                    <button type="button" onClick={() => { setShowForm(false); setEditProduct(null); }}><X size={20} /></button>
                                </div>
                                <div className="form-group">
                                    <label>Product Name *</label>
                                    <input name="name" required defaultValue={editProduct?.name} placeholder="e.g. Pearl Necklace Set" />
                                </div>
                                <div className="form-row">
                                    <div className="form-group">
                                        <label>Selling Price (₹) *</label>
                                        <input name="price" type="number" required defaultValue={editProduct?.price} placeholder="4500" />
                                    </div>
                                    <div className="form-group">
                                        <label>Original Price (₹)</label>
                                        <input name="originalPrice" type="number" defaultValue={editProduct?.originalPrice} placeholder="5500" />
                                    </div>
                                </div>
                                <div className="form-row">
                                    <div className="form-group">
                                        <label>Discount (%)</label>
                                        <input name="discount" type="number" min="0" max="100" defaultValue={editProduct?.discount || 0} />
                                    </div>
                                    <div className="form-group">
                                        <label>Stock Quantity *</label>
                                        <input name="stock" type="number" required defaultValue={editProduct?.stock || 10} />
                                    </div>
                                </div>
                                <div className="form-group">
                                    <label>Category *</label>
                                    <select name="category" defaultValue={editProduct?.category || 'Pearls'}>
                                        {db.CATEGORIES.map(c => <option key={c}>{c}</option>)}
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label>Main Product Image *</label>
                                    <div className="img-upload-zone">
                                        {(mainImage || editProduct?.image) ? (
                                            <div className="img-preview-wrap">
                                                <img src={mainImage || editProduct?.image} alt="Preview" className="img-preview" />
                                                <button type="button" className="img-remove-btn" onClick={() => { setMainImage(null); if (editProduct) editProduct.image = null; }}>
                                                    <X size={14} />
                                                </button>
                                            </div>
                                        ) : (
                                            <div className="img-upload-placeholder">
                                                <ImagePlus size={28} />
                                                <span>Tap to select image</span>
                                            </div>
                                        )}
                                        <div className="img-upload-btns">
                                            <label className="img-upload-btn">
                                                <ImagePlus size={14} /> Gallery
                                                <input type="file" accept="image/*" onChange={handleMainImagePick} hidden />
                                            </label>
                                            <label className="img-upload-btn">
                                                <Camera size={14} /> Camera
                                                <input type="file" accept="image/*" capture="environment" onChange={handleMainImagePick} hidden />
                                            </label>
                                        </div>
                                    </div>
                                </div>
                                <div className="form-group">
                                    <label>Additional Images (up to 5)</label>
                                    <div className="extra-imgs-grid">
                                        {(extraImages.length > 0 ? extraImages : (editProduct?.images || [])).map((img, idx) => (
                                            <div key={idx} className="extra-img-thumb">
                                                <img src={img} alt={`Extra ${idx + 1}`} />
                                                <button type="button" className="img-remove-btn-sm" onClick={() => removeExtraImage(idx)}>
                                                    <X size={10} />
                                                </button>
                                            </div>
                                        ))}
                                        {(extraImages.length > 0 ? extraImages : (editProduct?.images || [])).length < 5 && (
                                            <label className="extra-img-add">
                                                <Plus size={20} />
                                                <input type="file" accept="image/*" multiple onChange={handleExtraImagesPick} hidden />
                                            </label>
                                        )}
                                    </div>
                                </div>
                                <div className="form-group">
                                    <label>Description</label>
                                    <textarea name="description" rows="3" defaultValue={editProduct?.description}
                                        placeholder="Product description..." />
                                </div>
                                <div className="form-checkbox-row">
                                    <label className="checkbox-label">
                                        <input name="isNew" type="checkbox" defaultChecked={editProduct?.isNew} />
                                        <span>Mark as New Arrival</span>
                                    </label>
                                    <label className="checkbox-label">
                                        <input name="hidden" type="checkbox" defaultChecked={editProduct?.hidden} />
                                        <span>Hidden (not visible to customers)</span>
                                    </label>
                                </div>
                                <button type="submit" className="btn-primary-md btn-full">
                                    {editProduct ? '💾 Update Product' : '🚀 Publish Product'}
                                </button>
                            </form>
                        </div>
                    )}

                    {/* Delete Confirmation Modal */}
                    {deleteConfirm && (
                        <div className="admin-form-overlay" onClick={() => setDeleteConfirm(null)}>
                            <div className="admin-delete-modal" onClick={e => e.stopPropagation()}>
                                <h3>Delete "{deleteConfirm.name}"?</h3>
                                <p>Choose an action:</p>
                                <div className="delete-actions">
                                    <button className="btn-hide" onClick={() => handleDelete(deleteConfirm.id, false)}>
                                        <EyeOff size={16} /> {deleteConfirm.hidden ? 'Unhide' : 'Hide'} Product
                                    </button>
                                    <button className="btn-perm-delete" onClick={() => handleDelete(deleteConfirm.id, true)}>
                                        <Trash2 size={16} /> Permanently Delete
                                    </button>
                                    <button className="btn-cancel" onClick={() => setDeleteConfirm(null)}>Cancel</button>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Product Table */}
                    <div className="admin-table-wrap">
                        <table className="admin-table">
                            <thead>
                                <tr>
                                    <th>Product</th>
                                    <th>Category</th>
                                    <th>Price</th>
                                    <th>Stock</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredProducts.map(p => (
                                    <tr key={p.id} className={p.hidden ? 'hidden-row' : ''}>
                                        <td>
                                            <div className="admin-product-cell">
                                                <img src={p.image} alt="" />
                                                <div>
                                                    <span>{p.name}</span>
                                                    {p.isNew && <small className="admin-new-badge">NEW</small>}
                                                </div>
                                            </div>
                                        </td>
                                        <td><span className="admin-cat-badge">{p.category}</span></td>
                                        <td>
                                            <strong>₹{p.price.toLocaleString()}</strong>
                                            {p.discount > 0 && <small className="admin-discount">-{p.discount}%</small>}
                                        </td>
                                        <td>
                                            <span className={p.stock === 0 ? 'out-of-stock-badge' : p.stock <= 5 ? 'low-stock' : ''}>
                                                {p.stock === 0 ? 'Out of Stock' : p.stock}
                                            </span>
                                        </td>
                                        <td>
                                            <button className={`status-toggle ${p.hidden ? 'hidden-status' : 'active-status'}`}
                                                onClick={() => handleToggleVisibility(p.id)}
                                                title={p.hidden ? 'Click to show' : 'Click to hide'}>
                                                {p.hidden ? <><EyeOff size={12} /> Hidden</> : <><Eye size={12} /> Active</>}
                                            </button>
                                        </td>
                                        <td>
                                            <button className="icon-btn edit" onClick={() => { setEditProduct(p); setShowForm(true); }}><Pencil size={14} /></button>
                                            <button className="icon-btn delete" onClick={() => setDeleteConfirm(p)}><Trash2 size={14} /></button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* ═══ Orders ═══ */}
            {tab === 'orders' && (
                <div className="admin-orders">
                    {orders.length === 0 ? (
                        <div className="empty-state-lg"><p>No orders yet.</p></div>
                    ) : (
                        <div className="admin-table-wrap">
                            <table className="admin-table">
                                <thead>
                                    <tr><th>Order ID</th><th>Customer</th><th>Total</th><th>Payment</th><th>Status</th><th>Delivery Date</th></tr>
                                </thead>
                                <tbody>
                                    {orders.map(o => (
                                        <tr key={o.id}>
                                            <td><strong>{o.orderId || o.id}</strong><br /><small>{new Date(o.date).toLocaleDateString()}</small></td>
                                            <td>{o.customer?.name}<br /><small>{o.customer?.phone}</small></td>
                                            <td>₹{o.total.toLocaleString()}</td>
                                            <td>{o.paymentMethod}</td>
                                            <td>
                                                <select value={o.status} onChange={e => handleStatusChange(o.id, e.target.value)} className="status-select">
                                                    {db.ORDER_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                                                </select>
                                            </td>
                                            <td>
                                                <input
                                                    type="date"
                                                    className="delivery-date-input"
                                                    value={o.estimatedDelivery ? new Date(o.estimatedDelivery).toISOString().split('T')[0] : ''}
                                                    onChange={e => handleDeliveryDateChange(o.id, e.target.value)}
                                                    min={new Date().toISOString().split('T')[0]}
                                                />
                                                {!o.estimatedDelivery && <small style={{ color: '#e74c3c', display: 'block', marginTop: '2px' }}>Not set</small>}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}
            {/* ═══ Logs ═══ */}
            {tab === 'logs' && (
                <div className="admin-section">
                    <div className="admin-section-header">
                        <h2>📋 System Logs</h2>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-lighter)' }}>Real-time structured logs from all services</span>
                    </div>
                    <LogViewer />
                </div>
            )}
        </div>
    );
}
