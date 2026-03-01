// Mock Free Database (Using In-Browser Storage)
// This simulates a real internet database like Firebase or Supabase but completely FREE and local
// It stores your Products and Order Transactions permanently in the user's browser.

export const db = {
    // Initialize Database with Demo Products if empty
    init: () => {
        if (!localStorage.getItem('pearl_db_products')) {
            const demoProducts = [
                { id: '1', name: 'Freshwater Pearl Necklace Set', price: 4500, category: 'Pearl', image: 'https://images.unsplash.com/photo-1599643478519-8a1961ebe3f1?auto=format&fit=crop&q=80&w=400' },
                { id: '2', name: 'South Sea Pearl Drop Earrings', price: 2800, category: 'Pearl', image: 'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&q=80&w=400' },
                { id: '3', name: 'Diamond & Pearl Choker', price: 12500, category: 'Bridal', image: 'https://images.unsplash.com/photo-1611591437281-460bfbe1220a?auto=format&fit=crop&q=80&w=400' },
                { id: '4', name: 'Kundan Gold Plated Set', price: 8900, category: 'Gold', image: 'https://images.unsplash.com/photo-1629858597394-b1dfdc384d2d?auto=format&fit=crop&q=80&w=400' },
                { id: '5', name: 'Classic Pearl Bracelet', price: 1500, category: 'Pearl', image: 'https://images.unsplash.com/photo-1611085583191-a3b181a88401?auto=format&fit=crop&q=80&w=400' },
                { id: '6', name: 'Temple Jewelry Bridal Set', price: 18000, category: 'Bridal', image: 'https://images.unsplash.com/photo-1599643478519-8a1961ebe3f1?auto=format&fit=crop&q=80&w=400' },
            ];
            localStorage.setItem('pearl_db_products', JSON.stringify(demoProducts));
        }
        if (!localStorage.getItem('pearl_db_orders')) {
            localStorage.setItem('pearl_db_orders', JSON.stringify([]));
        }
    },

    // Get all products
    getProducts: async () => {
        return new Promise((resolve) => {
            setTimeout(() => {
                const data = localStorage.getItem('pearl_db_products');
                resolve(data ? JSON.parse(data) : []);
            }, 300); // simulate network latency
        });
    },

    // Save a new order
    saveOrder: async (orderData) => {
        return new Promise((resolve) => {
            setTimeout(() => {
                const currentOrders = JSON.parse(localStorage.getItem('pearl_db_orders') || '[]');
                const newOrder = {
                    ...orderData,
                    id: 'ORD-' + Math.random().toString(36).substr(2, 9).toUpperCase(),
                    date: new Date().toISOString(),
                    status: 'Processing', // Processing -> Shipped -> Delivered
                };
                currentOrders.unshift(newOrder); // Add to top
                localStorage.setItem('pearl_db_orders', JSON.stringify(currentOrders));
                resolve(newOrder);
            }, 800);
        });
    },

    // Get user's orders (for tracking)
    getOrders: async () => {
        return new Promise((resolve) => {
            setTimeout(() => {
                const data = localStorage.getItem('pearl_db_orders');
                resolve(data ? JSON.parse(data) : []);
            }, 300);
        });
    }
};
