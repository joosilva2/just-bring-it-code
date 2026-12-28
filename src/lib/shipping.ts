export type ShippingOption = "standard" | "express";

export const SHIPPING_OPTIONS = {
  standard: {
    label: "Loggi (Envio Padrão)",
    cost: 0,
  },
  express: {
    label: "Correios SEDEX",
    cost: 1420,
  },
} as const;

export const getShippingCost = (option: ShippingOption) => SHIPPING_OPTIONS[option].cost;
