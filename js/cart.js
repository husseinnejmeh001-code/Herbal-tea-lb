// Tiny cart: persisted in localStorage, checkout as a WhatsApp order message.
import { STORE, PRODUCTS } from "./config.js";
import { t, getLang } from "./i18n.js";

const KEY = "ht-cart-v1";
const listeners = new Set();
let lines = load(); // [{ id, qty, gift }]

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY)) || [];
    return raw.filter((l) => PRODUCTS[l.id] && l.qty > 0);
  } catch { return []; }
}
function save() {
  localStorage.setItem(KEY, JSON.stringify(lines));
  listeners.forEach((fn) => fn(lines));
}

export const onCartChange = (fn) => { listeners.add(fn); fn(lines); };
export const money = (n) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: STORE.currency }).format(n);

export function add(id, qty = 1, gift = false) {
  const line = lines.find((l) => l.id === id && l.gift === gift);
  if (line) line.qty = Math.min(line.qty + qty, 99);
  else lines.push({ id, qty, gift });
  save();
}
export function setQty(index, qty) {
  if (qty <= 0) lines.splice(index, 1);
  else lines[index].qty = Math.min(qty, 99);
  save();
}
export const count = () => lines.reduce((s, l) => s + l.qty, 0);
export const subtotal = (ls = lines) => ls.reduce((s, l) => s + l.qty * PRODUCTS[l.id].price, 0);
export const delivery = (ls = lines) => (ls.length ? STORE.deliveryFee : 0);
export const total = (ls = lines) => subtotal(ls) + delivery(ls);
export const getLines = () => lines;

export function whatsappUrl(overrideLines) {
  const ls = overrideLines || lines;
  const lang = getLang();
  const body = [
    t("wa.hello"),
    ...ls.map((l) => {
      const p = PRODUCTS[l.id];
      return `• ${l.qty} × ${p.name[lang]} (${p.size})${l.gift ? " — " + t("wa.gift") : ""} = ${money(l.qty * p.price)}`;
    }),
    "",
    `${t("wa.subtotal")}: ${money(subtotal(ls))}`,
    `${t("wa.delivery")}: ${money(delivery(ls))}`,
    `${t("wa.total")}: ${money(total(ls))}`,
    t("wa.thanks"),
  ].join("\n");
  const num = (STORE.whatsappNumber || "").replace(/\D/g, "");
  return `https://wa.me/${num}?text=${encodeURIComponent(body)}`;
}
