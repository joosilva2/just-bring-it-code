import { supabase } from "@/integrations/supabase/client";
import { explicitAdAcceptance, permitsOrdinaryAds, updateGoogleAdConsent } from "./ad-consent";

declare global {
  interface Window {
    dataLayer: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

export type GooglePurchaseRegion = { region: string; acceptedAtCheckout: boolean };

type GooglePixel = { pixel_id: string; conversion_label: string | null };

let initialized = false;
let loadedPixels: GooglePixel[] = [];
let readyPromise: Promise<void> | null = null;

function ensureGtag() {
  window.dataLayer = window.dataLayer || [];
  if (!window.gtag) {
    window.gtag = function (...args: unknown[]) {
      window.dataLayer?.push(args);
    };
  }
}

function injectScript(pixelId: string) {
  const src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(pixelId)}`;
  if (document.querySelector(`script[src="${src}"]`)) return;
  const s = document.createElement("script");
  s.async = true;
  s.src = src;
  s.dataset.googleAds = "true";
  document.head.appendChild(s);
}

export function buildGoogleConversionEvent(
  amountInCents: number,
  transactionId: string,
  currency = "BRL",
) {
  return {
    value: amountInCents / 100,
    currency,
    transaction_id: transactionId,
  };
}

/** Carrega as conversões ativas do Google Ads e registra as visitas de página. */
export function initGooglePixels(): Promise<void> {
  if (readyPromise) return readyPromise;
  readyPromise = (async () => {
    if (initialized) return;
    if (!(await permitsOrdinaryAds())) {
      readyPromise = null;
      return;
    }
    initialized = true;
    try {
      const { data, error } = await (supabase as any)
        .from("google_pixels")
        .select("pixel_id,conversion_label")
        .eq("is_active", true);
      if (error || !data || data.length === 0) return;

      loadedPixels = data as GooglePixel[];
      ensureGtag();
      injectScript(loadedPixels[0].pixel_id);
      const gtag = window.gtag;
      if (!gtag) return;
      updateGoogleAdConsent("granted");
      gtag("set", "developer_id.dZjgwMW", true);
      gtag("js", new Date());
      for (const p of loadedPixels) {
        gtag("config", p.pixel_id, { send_page_view: true });
      }
    } catch (e) {
      initialized = false;
      readyPromise = null;
      console.error("Google pixel init failed:", e);
    }
  })();
  return readyPromise;
}

/** Dispara a compra aprovada com o valor em reais e o código único do pedido. */
export async function trackGooglePurchase(
  amountInCents: number,
  transactionId: string,
  currency = "BRL",
  location?: GooglePurchaseRegion,
) {
  try {
    if (!Number.isFinite(amountInCents) || amountInCents <= 0 || !transactionId) return;
    await initGooglePixels();
    if (!(await permitsOrdinaryAds()) || !window.gtag || loadedPixels.length === 0) return;
    // Address data requires event-time and current explicit advertising acceptance.
    const region = location?.region?.trim().toUpperCase();
    const brazilStates = "AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO".split(" ");
    const userData = location?.acceptedAtCheckout && explicitAdAcceptance() && region && brazilStates.includes(region)
      ? { address: { region, country: "BR" } } : null;
    window.gtag("set", "user_data", userData);
    for (const p of loadedPixels) {
      if (!p.conversion_label) continue;
      window.gtag("event", "conversion", {
        send_to: `${p.pixel_id}/${p.conversion_label}`,
        ...buildGoogleConversionEvent(amountInCents, transactionId, currency),
      });
    }
    window.gtag("set", "user_data", null);
  } catch (e) {
    console.error("Google purchase event failed:", e);
  }
}
