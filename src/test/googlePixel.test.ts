import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  from: vi.fn(),
  explicitAdAcceptance: vi.fn(),
  permitsOrdinaryAds: vi.fn(),
  updateGoogleAdConsent: vi.fn(),
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { from: mocks.from },
}));

vi.mock("@/lib/ad-consent", () => ({
  permitsOrdinaryAds: mocks.permitsOrdinaryAds,
  explicitAdAcceptance: mocks.explicitAdAcceptance,
  updateGoogleAdConsent: mocks.updateGoogleAdConsent,
}));

describe("Google Ads purchase conversion", () => {
  beforeEach(() => {
    vi.resetModules();
    mocks.from.mockReset();
    mocks.explicitAdAcceptance.mockReset();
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


describe("Google Ads existing checkout region", () => {
  beforeEach(() => {
    vi.resetModules();
    document.head.innerHTML = "";
    window.gtag = vi.fn();
    mocks.permitsOrdinaryAds.mockResolvedValue(true);
    mocks.from.mockReturnValue({ select: () => ({ eq: async () => ({
      data: [{ pixel_id: "AW-18663145325", conversion_label: "hHETCM2podcdEO3-o8NF" }], error: null,
    }) }) });
  });

  it("sends checkout UF in designated address fields with both acceptances", async () => {
    mocks.explicitAdAcceptance.mockReturnValue(true);
    const { trackGooglePurchase } = await import("@/lib/googlePixel");
    await trackGooglePurchase(12470, "ORDER-REGION", "BRL", { region: "sp", acceptedAtCheckout: true });
    expect(window.gtag).toHaveBeenCalledWith("set", "user_data", { address: { region: "SP", country: "BR" } });
    expect(window.gtag).toHaveBeenLastCalledWith("set", "user_data", null);
  });

  it.each([[false, true], [true, false]])("omits location if event-time or current permission is absent (%s, %s)", async (atCheckout, current) => {
    mocks.explicitAdAcceptance.mockReturnValue(current);
    const { trackGooglePurchase } = await import("@/lib/googlePixel");
    await trackGooglePurchase(12470, "ORDER-REGION", "BRL", { region: "SP", acceptedAtCheckout: atCheckout });
    expect(window.gtag).not.toHaveBeenCalledWith("set", "user_data", expect.objectContaining({ address: expect.anything() }));
    expect(window.gtag).toHaveBeenCalledWith("event", "conversion", expect.objectContaining({ value: 124.7 }));
  });
});
