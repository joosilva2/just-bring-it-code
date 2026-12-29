import {
  HOME_FLEX_MAX_QUANTITY,
  HOME_FLEX_UNIT_PRICE,
  isHomeFlexVariant,
  type HomeFlexVariant,
} from "@/lib/homeflex";

export const CART_STORAGE_KEY = "casa_pratica_cart_v1";

export interface CartItem {
  variant: HomeFlexVariant;
  quantity: number;
}

const clampQuantity = (value: unknown) => {
  const quantity = Math.floor(Number(value));
  if (!Number.isFinite(quantity) || quantity < 1) return 1;
  return Math.min(quantity, HOME_FLEX_MAX_QUANTITY);
};

export const normalizeCartItems = (value: unknown): CartItem[] => {
  if (!Array.isArray(value)) return [];

  const merged = new Map<HomeFlexVariant, number>();
  for (const entry of value) {
    if (!entry || typeof entry !== "object") continue;
    const candidate = entry as { variant?: unknown; color?: unknown; quantity?: unknown };
    const variant = candidate.variant ?? candidate.color;
    if (!isHomeFlexVariant(variant)) continue;
    const quantity = clampQuantity(candidate.quantity);
    merged.set(
      variant,
      Math.min(HOME_FLEX_MAX_QUANTITY, (merged.get(variant) || 0) + quantity),
    );
  }

  return Array.from(merged, ([variant, quantity]) => ({ variant, quantity }));
};

export const readCart = (): CartItem[] => {
  if (typeof window === "undefined") return [];
  try {
    return normalizeCartItems(JSON.parse(window.localStorage.getItem(CART_STORAGE_KEY) || "[]"));
  } catch {
    return [];
  }
};

export const writeCart = (items: CartItem[]) => {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(normalizeCartItems(items)));
  } catch {
    // The cart still works for the current page when storage is unavailable.
  }
};

export const addItemToCart = (
  items: CartItem[],
  variant: HomeFlexVariant,
  quantity = 1,
): CartItem[] => {
  const normalized = normalizeCartItems(items);
  const existing = normalized.find((item) => item.variant === variant);
  if (existing) {
    return normalized.map((item) =>
      item.variant === variant
        ? { ...item, quantity: Math.min(HOME_FLEX_MAX_QUANTITY, item.quantity + clampQuantity(quantity)) }
        : item,
    );
  }
  return [...normalized, { variant, quantity: clampQuantity(quantity) }];
};

export const updateCartItemQuantity = (
  items: CartItem[],
  variant: HomeFlexVariant,
  quantity: number,
): CartItem[] => {
  if (quantity <= 0) return items.filter((item) => item.variant !== variant);
  return normalizeCartItems(items).map((item) =>
    item.variant === variant ? { ...item, quantity: clampQuantity(quantity) } : item,
  );
};

export const removeCartItem = (items: CartItem[], variant: HomeFlexVariant): CartItem[] =>
  normalizeCartItems(items).filter((item) => item.variant !== variant);

export const getCartItemCount = (items: CartItem[]) =>
  normalizeCartItems(items).reduce((total, item) => total + item.quantity, 0);

export const getCartSubtotal = (items: CartItem[]) =>
  getCartItemCount(items) * HOME_FLEX_UNIT_PRICE;
