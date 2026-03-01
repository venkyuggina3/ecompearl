import { createContext, useContext, useEffect, useState } from 'react';
import { db } from '../data/mockDb';

const WishlistContext = createContext();

export function WishlistProvider({ children }) {
    const [wishlistIds, setWishlistIds] = useState([]);

    useEffect(() => {
        db.getWishlist().then(setWishlistIds);
    }, []);

    const toggle = async (productId) => {
        const updated = await db.toggleWishlist(productId);
        setWishlistIds([...updated]);
    };

    const isWishlisted = (id) => wishlistIds.includes(id);

    return (
        <WishlistContext.Provider value={{ wishlistIds, toggle, isWishlisted }}>
            {children}
        </WishlistContext.Provider>
    );
}

export const useWishlist = () => useContext(WishlistContext);
