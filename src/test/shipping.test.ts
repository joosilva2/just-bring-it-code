import { describe, expect, it } from "vitest";
import { getShippingCost, SHIPPING_OPTIONS } from "@/lib/shipping";

describe("shipping options", () => {
  it("keeps Loggi standard shipping free", () => {
    expect(SHIPPING_OPTIONS.standard.label).toBe("Loggi (Envio Padrão)");
    expect(getShippingCost("standard")).toBe(0);
  });

  it("charges R$ 14,20 for Correios SEDEX", () => {
    expect(SHIPPING_OPTIONS.express.label).toBe("Correios SEDEX");
    expect(getShippingCost("express")).toBe(1420);
  });
});
