import { useEffect, useState } from "react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { HOME_FLEX_VARIANTS, type HomeFlexVariant } from "@/lib/homeflex";

interface VariantPickerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (variant: HomeFlexVariant) => void;
  title: string;
  confirmLabel: string;
}

const VariantPicker = ({
  open,
  onOpenChange,
  onConfirm,
  title,
  confirmLabel,
}: VariantPickerProps) => {
  const [selectedVariant, setSelectedVariant] = useState<HomeFlexVariant | null>(null);

  useEffect(() => {
    if (open) setSelectedVariant(null);
  }, [open]);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="mx-auto max-w-md rounded-t-2xl bg-white p-5">
        <SheetHeader className="mb-4 text-left">
          <SheetTitle className="text-base font-semibold text-gray-800">{title}</SheetTitle>
          <SheetDescription className="sr-only">
            Selecione uma das opções disponíveis para continuar.
          </SheetDescription>
        </SheetHeader>
        <div className="grid grid-cols-3 gap-2 mb-4">
          {HOME_FLEX_VARIANTS.map((variant) => (
            <button
              key={variant.value}
              type="button"
              aria-pressed={selectedVariant === variant.value}
              onClick={() => setSelectedVariant(variant.value)}
              className={`flex flex-col items-center gap-2 rounded-xl border-2 p-2 transition-colors ${
                selectedVariant === variant.value
                  ? "border-primary bg-red-50"
                  : "border-gray-200 hover:border-gray-300"
              }`}
            >
              <div className="w-full aspect-square rounded-lg overflow-hidden bg-white">
                <img src={variant.image} alt="" className="w-full h-full object-contain" />
              </div>
              <span className="text-[11px] font-medium text-gray-700 text-center leading-tight">
                {variant.label}
              </span>
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => selectedVariant && onConfirm(selectedVariant)}
          disabled={!selectedVariant}
          className={`w-full rounded-full py-3 text-sm font-bold text-white transition-colors ${
            selectedVariant ? "bg-primary hover:bg-red-600" : "bg-gray-300 cursor-not-allowed"
          }`}
        >
          {confirmLabel}
        </button>
      </SheetContent>
    </Sheet>
  );
};

export default VariantPicker;
