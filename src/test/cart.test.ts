import { describe, expect, it } from "vitest";
import {
  addItemToCart,
  getCartItemCount,
  getCartSubtotal,
  normalizeCartItems,
  updateCartItemQuantity,
} from "@/lib/cart";

 describe("cart", () => {
  it("keeps different variants and merges repeated selections", () => {
    let items = addItemToCart([], "2pretos");
    items = addItemToCart(items, "2brancos");
    items = addItemToCart(items, "2pretos");

    expect(items).toEqual([
      { variant: "2pretos", quantity: 2 },
      { variant: "2brancos", quantity: 1 },
    ]);
    expect(getCartItemCount(items)).toBe(3);
    expect(getCartSubtotal(items)).toBe(37410);
  });

  it("updates quantities without changing the other options", () => {
    const items = updateCartItemQuantity(
      [
        { variant: "2pretos", quantity: 1 },
        { variant: "1cada", quantity: 2 },
      ],
      "2pretos",
      3,
    );

    expect(items).toEqual([
      { variant: "2pretos", quantity: 3 },
      { variant: "1cada", quantity: 2 },
    ]);
  });

  it("ignores invalid stored values", () => {
    expect(normalizeCartItems([{ variant: "invalid", quantity: 4 }, { variant: "1cada", quantity: 2 }])).toEqual([
      { variant: "1cada", quantity: 2 },
    ]);
  });
});
