import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  from: vi.fn(),
  permitsOrdinaryAds: vi.fn(),
  updateGoogleAdConsent: vi.fn(),
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { from: mocks.from },
}));

vi.mock("@/lib/ad-consent", () => ({
  permitsOrdinaryAds: mocks.permitsOrdinaryAds,
  updateGoogleAdConsent: mocks.updateGoogleAdConsent,
}));

describe("Google Ads purchase conversion", () => {
  beforeEach(() => {
    vi.resetModules();
    mocks.from.mockReset();
    mocks.permitsOrdinaryAds.mockReset();
    mocks.updateGoogleAdConsent.mockReset();
    document.head.innerHTML = "";
    window.dataLayer = [];
    window.gtag = undefined;
  });

  it("sends the confirmed amount in reais with the order transaction ID", async () => {
    const eq = vi.fn().mockResolvedValue({
      data: [{ pixel_id: "AW-18663145325", conversion_label: "hHETCM2podcdEO3-o8NF" }],
      error: null,
    });
    const select = vi.fn().mockReturnValue({ eq });
    mocks.from.mockReturnValue({ select });
    mocks.permitsOrdinaryAds.mockResolvedValue(true);
    const gtag = vi.fn();
    window.gtag = gtag;

    const { trackGooglePurchase } = await import("@/lib/googlePixel");
    await trackGooglePurchase(12470, "ORDER-TEST-123");

    expect(gtag).toHaveBeenCalledWith("event", "conversion", {
      send_to: "AW-18663145325/hHETCM2podcdEO3-o8NF",
      value: 124.7,
      currency: "BRL",
      transaction_id: "ORDER-TEST-123",
    });
  });

  it("does not load Google Ads when advertising tracking is not allowed", async () => {
    mocks.permitsOrdinaryAds.mockResolvedValue(false);
    const gtag = vi.fn();
    window.gtag = gtag;

    const { trackGooglePurchase } = await import("@/lib/googlePixel");
    await trackGooglePurchase(12470, "ORDER-TEST-123");

    expect(gtag).not.toHaveBeenCalled();
    expect(mocks.from).not.toHaveBeenCalled();
  });
});
