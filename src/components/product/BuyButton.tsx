import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Home, MessageCircle, ShoppingCart } from "lucide-react";
import { trackClick } from "@/lib/tracking";
import { prefetchCheckout } from "@/lib/prefetchCheckout";
import ChatWidget from "@/components/product/ChatWidget";
import VariantPicker from "@/components/product/VariantPicker";
import { Button } from "@/components/ui/button";
import { useCart } from "@/hooks/useCart";
import type { HomeFlexVariant } from "@/lib/homeflex";

type PickerMode = "cart" | "buy";

const BuyButton = ({ inline = false }: { inline?: boolean }) => {
  const navigate = useNavigate();
  const { addItem, count } = useCart();
  const [pickerMode, setPickerMode] = useState<PickerMode | null>(null);
  const [chatOpen, setChatOpen] = useState(false);

  const openPicker = (mode: PickerMode) => {
    prefetchCheckout();
    setPickerMode(mode);
  };

  const handleCartClick = () => {
    if (count > 0) {
      navigate("/carrinho");
      return;
    }
    openPicker("cart");
  };

  const handleConfirm = (variant: HomeFlexVariant) => {
    if (!pickerMode) return;

    if (pickerMode === "cart") {
      addItem(variant);
      trackClick("adicionar_carrinho", variant);
      navigate("/carrinho");
    } else {
      trackClick("comprar_agora", variant);
      navigate("/checkout", {
        state: {
          color: variant,
          items: [{ variant, quantity: 1 }],
          fromCart: false,
        },
      });
    }
    setPickerMode(null);
  };

  return (
    <>
      <ChatWidget open={chatOpen} onClose={() => setChatOpen(false)} />
      <VariantPicker
        open={pickerMode !== null}
        onOpenChange={(open) => !open && setPickerMode(null)}
        onConfirm={handleConfirm}
        title={pickerMode === "buy" ? "Escolha a opção para comprar" : "Escolha uma opção"}
        confirmLabel={pickerMode === "buy" ? "Comprar agora" : "Adicionar ao carrinho"}
      />

      {inline ? (
        <div className="hidden md:flex px-4 py-3 gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={handleCartClick}
            className="flex-1 rounded h-11 gap-2 text-sm font-semibold"
          >
            <ShoppingCart className="h-4 w-4" />
            {count > 0 ? `Ver carrinho (${count})` : "Adicionar ao carrinho"}
          </Button>
          <Button
            type="button"
            onClick={() => openPicker("buy")}
            className="flex-1 rounded h-11 gap-2 text-sm font-semibold"
          >
            Comprar agora
          </Button>
        </div>
      ) : (
        <div className="storefront-buybar fixed bottom-0 left-0 right-0 z-40 bg-background border-t border-border md:hidden">
          <div className="flex items-center h-16">
            <div className="flex items-center">
              <button
                type="button"
                onClick={() => navigate("/")}
                className="flex flex-col items-center justify-center w-14 h-14 text-gray-500"
              >
                <Home className="h-5 w-5" />
                <span className="text-[10px] mt-0.5">Loja</span>
              </button>
              <button
                type="button"
                onClick={() => setChatOpen(true)}
                className="flex flex-col items-center justify-center w-14 h-14 text-gray-500 active:text-red-500"
              >
                <MessageCircle className="h-5 w-5" />
                <span className="text-[10px] mt-0.5">Chat</span>
              </button>
            </div>

            <div className="flex flex-1 items-center gap-2 px-2">
              <button
                type="button"
                onClick={handleCartClick}
                aria-label={count > 0 ? `Carrinho, ${count} ${count === 1 ? "item" : "itens"}` : "Carrinho"}
                className="relative flex items-center justify-center w-9 h-9 text-destructive flex-shrink-0"
              >
                <ShoppingCart className="h-6 w-6" />
                {count > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[9px] font-bold text-primary-foreground">
                    {count}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => openPicker("cart")}
                className="flex-1 flex items-center justify-center rounded-md border border-primary py-2.5 text-xs font-bold text-primary leading-tight text-center transition-colors active:bg-accent"
              >
                Adicionar ao<br />carrinho
              </button>
              <button
                type="button"
                onClick={() => openPicker("buy")}
                className="flex-1 flex items-center justify-center rounded-md bg-primary py-2.5 text-xs font-bold text-primary-foreground uppercase leading-tight text-center transition-colors active:bg-primary/90"
              >
                COMPRAR<br />AGORA
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default BuyButton;
