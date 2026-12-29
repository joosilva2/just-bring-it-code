import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  addItemToCart,
  CART_STORAGE_KEY,
  getCartItemCount,
  getCartSubtotal,
  readCart,
  removeCartItem,
  updateCartItemQuantity,
  writeCart,
  type CartItem,
} from "@/lib/cart";
import type { HomeFlexVariant } from "@/lib/homeflex";

interface CartContextValue {
  items: CartItem[];
  count: number;
  subtotal: number;
  addItem: (variant: HomeFlexVariant, quantity?: number) => void;
  updateQuantity: (variant: HomeFlexVariant, quantity: number) => void;
  removeItem: (variant: HomeFlexVariant) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export const CartProvider = ({ children }: { children: ReactNode }) => {
  const [items, setItems] = useState<CartItem[]>(() => readCart());

  useEffect(() => {
    writeCart(items);
  }, [items]);

  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key === CART_STORAGE_KEY) setItems(readCart());
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  const addItem = useCallback((variant: HomeFlexVariant, quantity = 1) => {
    setItems((current) => addItemToCart(current, variant, quantity));
  }, []);

  const updateQuantity = useCallback((variant: HomeFlexVariant, quantity: number) => {
    setItems((current) => updateCartItemQuantity(current, variant, quantity));
  }, []);

  const removeItem = useCallback((variant: HomeFlexVariant) => {
    setItems((current) => removeCartItem(current, variant));
  }, []);

  const clearCart = useCallback(() => setItems([]), []);

  const value = useMemo(
    () => ({
      items,
      count: getCartItemCount(items),
      subtotal: getCartSubtotal(items),
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
    }),
    [items, addItem, updateQuantity, removeItem, clearCart],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used within CartProvider");
  return context;
};
