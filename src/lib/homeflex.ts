import flexV2pretos from "@/assets/flex-variant-2pretos.png";
import flexV2brancos from "@/assets/flex-variant-2brancos.png";
import flexV1cada from "@/assets/flex-variant-1cada.png";

export type HomeFlexVariant = "2pretos" | "2brancos" | "1cada";

export interface HomeFlexVariantOption {
  value: HomeFlexVariant;
  label: string;
  image: string;
}

export const HOME_FLEX_UNIT_PRICE = 12470;
export const HOME_FLEX_ORIGINAL_PRICE = 14990;
export const HOME_FLEX_MAX_QUANTITY = 10;

export const HOME_FLEX_VARIANTS: HomeFlexVariantOption[] = [
  { value: "2pretos", label: "2 Pretos", image: flexV2pretos },
  { value: "2brancos", label: "2 Brancos", image: flexV2brancos },
  { value: "1cada", label: "1 Preto e 1 Branco", image: flexV1cada },
];

export const HOME_FLEX_VARIANT_MAP = Object.fromEntries(
  HOME_FLEX_VARIANTS.map((variant) => [variant.value, variant]),
) as Record<HomeFlexVariant, HomeFlexVariantOption>;

export const isHomeFlexVariant = (value: unknown): value is HomeFlexVariant =>
  typeof value === "string" && value in HOME_FLEX_VARIANT_MAP;
