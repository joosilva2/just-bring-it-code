import { useState } from "react";
import { ArrowLeft, Minus, Plus, ShoppingBag, ShoppingCart, Trash2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import VariantPicker from "@/components/product/VariantPicker";
import { useCart } from "@/hooks/useCart";
import { HOME_FLEX_MAX_QUANTITY, HOME_FLEX_UNIT_PRICE, HOME_FLEX_VARIANT_MAP } from "@/lib/homeflex";
import type { HomeFlexVariant } from "@/lib/homeflex";

const formatBRL = (cents: number) =>
  (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const Cart = () => {
  const navigate = useNavigate();
  const { items, count, subtotal, addItem, updateQuantity, removeItem } = useCart();
  const [pickerOpen, setPickerOpen] = useState(false);

  const handleAddVariant = (variant: HomeFlexVariant) => {
    addItem(variant);
    setPickerOpen(false);
  };

  const handleCheckout = () => {
    if (!items.length) return;
    navigate("/checkout", { state: { fromCart: true, items } });
  };

  return (
    <div className="storefront min-h-screen">
      <div className="mx-auto min-h-screen w-full max-w-md bg-gray-50 pb-28">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-gray-200 bg-white px-4 py-3">
          <button type="button" onClick={() => navigate("/")} aria-label="Voltar para a loja" className="p-1">
            <ArrowLeft className="h-5 w-5 text-gray-700" />
          </button>
          <h1 className="flex-1 text-center text-base font-semibold text-gray-800">Seu carrinho</h1>
          <div className="flex w-6 justify-center text-gray-700">
            <ShoppingCart className="h-5 w-5" />
          </div>
        </header>

        {items.length === 0 ? (
          <section className="flex min-h-[60vh] flex-col items-center justify-center px-8 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gray-100">
              <ShoppingBag className="h-8 w-8 text-gray-400" />
            </div>
            <h2 className="text-lg font-semibold text-gray-800">Seu carrinho está vazio</h2>
            <p className="mt-2 text-sm text-gray-500">Escolha uma opção do armário para começar.</p>
            <button
              type="button"
              onClick={() => setPickerOpen(true)}
              className="mt-6 rounded-lg bg-primary px-6 py-3 text-sm font-bold text-primary-foreground"
            >
              Escolher opções
            </button>
          </section>
        ) : (
          <>
            <section className="mt-2 bg-white px-4 py-4">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-sm font-bold text-gray-800">Opções escolhidas</h2>
                <span className="text-xs text-gray-500">{count} {count === 1 ? "item" : "itens"}</span>
              </div>
              <div className="space-y-4">
                {items.map((item) => {
                  const variant = HOME_FLEX_VARIANT_MAP[item.variant];
                  return (
                    <article key={item.variant} className="flex gap-3 border-b border-gray-100 pb-4 last:border-0 last:pb-0">
                      <img src={variant.image} alt={variant.label} className="h-20 w-20 rounded-lg bg-gray-50 object-contain" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="text-sm font-medium text-gray-800">Armário HomeFlex</h3>
                            <p className="mt-0.5 text-xs text-gray-500">{variant.label}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeItem(item.variant)}
                            aria-label={`Remover ${variant.label}`}
                            className="p-1 text-gray-400 hover:text-primary"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                        <div className="mt-2 flex items-center justify-between gap-2">
                          <span className="text-sm font-bold text-primary">{formatBRL(HOME_FLEX_UNIT_PRICE)}</span>
                          <div className="flex items-center rounded-lg border border-gray-200">
                            <button
                              type="button"
                              aria-label={`Diminuir quantidade de ${variant.label}`}
                              onClick={() => updateQuantity(item.variant, item.quantity - 1)}
                              disabled={item.quantity <= 1}
                              className="p-2 text-gray-500 disabled:opacity-30"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="min-w-7 text-center text-sm text-gray-800">{item.quantity}</span>
                            <button
                              type="button"
                              aria-label={`Aumentar quantidade de ${variant.label}`}
                              onClick={() => updateQuantity(item.variant, item.quantity + 1)}
                              disabled={item.quantity >= HOME_FLEX_MAX_QUANTITY}
                              className="p-2 text-gray-500 disabled:opacity-30"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => setPickerOpen(true)}
                className="mt-5 w-full rounded-lg border border-primary py-2.5 text-sm font-semibold text-primary"
              >
                Adicionar outra opção
              </button>
            </section>

            <section className="mt-2 bg-white px-4 py-4">
              <div className="flex justify-between text-sm text-gray-600">
                <span>Subtotal dos produtos</span>
                <span>{formatBRL(subtotal)}</span>
              </div>
              <div className="mt-2 flex justify-between text-sm text-gray-600">
                <span>Envio padrão</span>
                <span className="font-medium text-emerald-600">Grátis</span>
              </div>
              <div className="mt-3 flex items-baseline justify-between border-t border-gray-200 pt-3">
                <span className="text-sm font-bold text-gray-800">Total dos produtos</span>
                <span className="text-lg font-bold text-primary">{formatBRL(subtotal)}</span>
              </div>
              <p className="mt-2 text-xs text-gray-400">Você poderá escolher o Correios SEDEX no checkout.</p>
            </section>

            <div className="fixed bottom-0 left-0 right-0 z-40 mx-auto max-w-md border-t border-gray-200 bg-white p-4 shadow-[0_-4px_12px_rgba(0,0,0,0.08)]">
              <button
                type="button"
                onClick={handleCheckout}
                className="w-full rounded-lg bg-primary py-3.5 text-sm font-bold text-primary-foreground"
              >
                Ir para o checkout
              </button>
            </div>
          </>
        )}

        <VariantPicker
          open={pickerOpen}
          onOpenChange={setPickerOpen}
          onConfirm={handleAddVariant}
          title="Escolha uma opção"
          confirmLabel="Adicionar ao carrinho"
        />
      </div>
    </div>
  );
};

export default Cart;
