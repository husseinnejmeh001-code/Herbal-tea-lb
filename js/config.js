// ─────────────────────────────────────────────────────────────
//  STORE SETTINGS — edit these values, everything else updates.
// ─────────────────────────────────────────────────────────────
export const STORE = {
  // Your WhatsApp number in international format, digits only (e.g. "9613123456").
  // Leave empty and the order opens WhatsApp so the customer can pick a contact.
  whatsappNumber: "",
  currency: "USD",
  currencySymbol: "$",
};

export const PRODUCTS = {
  "herbal-tea-220": {
    id: "herbal-tea-220",
    name: { en: "Herbal Tea — Never Gain Weight", ar: "هيربال تي — Never Gain Weight" },
    size: "220 g",
    price: 18, // ← placeholder price, set your real price here
    image: "assets/img/jar-gift.jpg",
  },
};
