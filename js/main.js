import { PRODUCTS, STORE } from "./config.js";
import { applyLang, getLang, onLangChange, t, INGREDIENTS } from "./i18n.js";
import * as cart from "./cart.js";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const PRODUCT = PRODUCTS["herbal-tea-220"];

/* ---------------- no page zoom ---------------- */
// Block pinch-zoom (iOS Safari ignores user-scalable=no) and Ctrl/⌘ zoom.
// Double-tap zoom is turned off in CSS with touch-action.
["gesturestart", "gesturechange", "gestureend"].forEach((ev) =>
  document.addEventListener(ev, (e) => e.preventDefault(), { passive: false }));
document.addEventListener("touchmove", (e) => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
addEventListener("wheel", (e) => { if (e.ctrlKey || e.metaKey) e.preventDefault(); }, { passive: false });
addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && ["+", "=", "-", "_", "0"].includes(e.key)) e.preventDefault();
});

function renderIngredients() {
  $("#ingredients").innerHTML = INGREDIENTS.map(
    (i) => `<li><span class="ing-icon" aria-hidden="true">${i.icon}</span>${i[getLang()]}</li>`
  ).join("");
}
onLangChange(() => {
  renderIngredients();
  renderCart(cart.getLines());
  renderPrice();
  $("#lidBtn span").textContent = t(lidOpen ? "viewer.lidClose" : "viewer.lid");
  renderTimer();
  $("#waChat").href = `https://wa.me/${STORE.whatsappNumber}?text=${encodeURIComponent(t("chat.msg"))}`;
});

/* ---------------- 360 viewer ---------------- */
const viewerEl = $("#viewer");
const slider = $("#angle");
let viewer = null, lidOpen = false, sliding = false;

async function initViewer() {
  try {
    const probe = document.createElement("canvas");
    if (!(probe.getContext("webgl2") || probe.getContext("webgl"))) throw new Error("no webgl");
    const { createViewer } = await import("./viewer360.js");
    viewer = await createViewer(viewerEl, {
      onAngle: (deg) => {
        if (!sliding) slider.value = deg;
        $("#angleOut").textContent = `${deg}°`;
      },
      hotspots: [
        { key: "hs.lid", at: [0.62, 1.95, 0.62], normal: [0.6, 0.6, 0.6], lid: true },
        { key: "hs.herbs", at: [-0.55, 1.15, 0.84], normal: [-0.5, 0, 0.85] },
        { key: "hs.weight", at: [0.7, -0.78, 0.72], normal: [0.7, 0, 0.7] },
        { key: "hs.brew", at: [-0.82, 0.86, -0.6], normal: [-0.82, 0, -0.6] },
      ],
    });
    applyLang(); // fill hotspot texts
  } catch (err) {
    console.warn("3D viewer unavailable, using photo fallback", err);
    viewerEl.classList.add("fallback");
  }
}
initViewer();

slider.addEventListener("input", () => { sliding = true; viewer?.setAngle(+slider.value); });
slider.addEventListener("change", () => { sliding = false; });

$("#autoBtn").addEventListener("click", (e) => {
  if (!viewer) return;
  viewer.setAutoRotate(!viewer.autoRotate);
  e.currentTarget.setAttribute("aria-pressed", viewer.autoRotate);
});
$("#lidBtn").addEventListener("click", (e) => {
  if (!viewer) return;
  lidOpen = viewer.toggleLid();
  e.currentTarget.setAttribute("aria-pressed", lidOpen);
  $("#lidBtn span").textContent = t(lidOpen ? "viewer.lidClose" : "viewer.lid");
});
viewerEl.addEventListener("dblclick", () => {
  if (!viewer) return;
  lidOpen = !lidOpen;
  $("#lidBtn").setAttribute("aria-pressed", lidOpen);
  $("#lidBtn span").textContent = t(lidOpen ? "viewer.lidClose" : "viewer.lid");
});
$("#resetBtn").addEventListener("click", () => {
  viewer?.reset(); lidOpen = false;
  $("#lidBtn").setAttribute("aria-pressed", false);
  $("#lidBtn span").textContent = t("viewer.lid");
});

/* ---------------- buy box ---------------- */
let qty = 1;
const qtyOut = $("#qty");
const setQty = (n) => { qty = Math.max(1, Math.min(99, n)); qtyOut.value = qty; renderPrice(true); };
function renderPrice(bump) {
  const el = $("#price");
  el.textContent = cart.money(PRODUCT.price * qty);
  $("#unitPrice").textContent = qty > 1 ? `${qty} × ${cart.money(PRODUCT.price)}` : t("hero.perJar");
  $("#deliveryNote").textContent = `+ ${cart.money(STORE.deliveryFee)} ${t("hero.delivery")}`;
  if (bump) el.animate([{ transform: "scale(1)" }, { transform: "scale(1.12)" }, { transform: "scale(1)" }], { duration: 260 });
}
$("#qtyMinus").addEventListener("click", () => setQty(qty - 1));
$("#qtyPlus").addEventListener("click", () => setQty(qty + 1));
qtyOut.addEventListener("change", () => setQty(parseInt(qtyOut.value, 10) || 1));

const addBtn = $("#addBtn");
addBtn.addEventListener("click", () => {
  cart.add(PRODUCT.id, qty, $("#gift").checked);
  flyToCart(addBtn);
  addBtn.classList.add("done");
  $("span", addBtn).textContent = t("hero.added");
  clearTimeout(addBtn._t);
  addBtn._t = setTimeout(() => {
    addBtn.classList.remove("done");
    $("span", addBtn).textContent = t("hero.add");
  }, 1600);
  toast(`${t("toast.added")} · ${qty} × ${PRODUCT.size}`);
});
$("#buyNow").addEventListener("click", () => {
  window.open(cart.whatsappUrl([{ id: PRODUCT.id, qty, gift: $("#gift").checked }]), "_blank", "noopener");
});

function flyToCart(from) {
  const target = $("#cartBtn").getBoundingClientRect();
  const start = from.getBoundingClientRect();
  const dot = document.createElement("div");
  dot.className = "fly-dot";
  dot.innerHTML = `<img src="assets/brand/icon-512.png" alt="">`;
  document.body.appendChild(dot);
  const sx = start.left + start.width / 2, sy = start.top + start.height / 2;
  const ex = target.left + target.width / 2, ey = target.top + target.height / 2;
  dot.animate(
    [
      { transform: `translate(${sx}px, ${sy}px) scale(1)`, opacity: 1 },
      { transform: `translate(${(sx + ex) / 2}px, ${Math.min(sy, ey) - 120}px) scale(.9)`, opacity: 1 },
      { transform: `translate(${ex}px, ${ey}px) scale(.25)`, opacity: 0.2 },
    ],
    { duration: 800, easing: "cubic-bezier(.5,0,.3,1)" }
  ).onfinish = () => {
    dot.remove();
    $("#cartBtn").animate([{ transform: "scale(1)" }, { transform: "scale(1.25)" }, { transform: "scale(1)" }], { duration: 350 });
  };
}

let toastTimer;
function toast(msg) {
  const el = $("#toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2200);
}

/* ---------------- cart drawer ---------------- */
const drawer = $("#cart");
const openCart = () => { drawer.classList.add("open"); drawer.setAttribute("aria-hidden", "false"); $("#cartClose").focus(); };
const closeCart = () => { drawer.classList.remove("open"); drawer.setAttribute("aria-hidden", "true"); };
$("#cartBtn").addEventListener("click", openCart);
$("#cartClose").addEventListener("click", closeCart);
$("#cartBackdrop").addEventListener("click", closeCart);
$("#cartContinue").addEventListener("click", closeCart);
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeCart(); });

function renderCart(lines) {
  const n = cart.count();
  $("#cartCount").textContent = n;
  $("#cartCount").hidden = n === 0;
  const list = $("#cartItems");
  if (!lines.length) {
    list.innerHTML = `<li class="cart-empty"><img src="assets/img/cup-blend.jpg" alt=""><p>${t("cart.empty")}</p></li>`;
  } else {
    list.innerHTML = lines.map((l, i) => {
      const p = PRODUCTS[l.id];
      return `<li class="cart-line">
        <img src="${p.image}" alt="">
        <div class="cart-info">
          <strong>${p.name[getLang()]}</strong>
          <small>${p.size}${l.gift ? " · " + t("cart.giftOn") : ""}</small>
          <div class="stepper small">
            <button type="button" data-i="${i}" data-d="-1" aria-label="-">−</button>
            <output>${l.qty}</output>
            <button type="button" data-i="${i}" data-d="1" aria-label="+">+</button>
          </div>
        </div>
        <div class="cart-right">
          <span>${cart.money(l.qty * p.price)}</span>
          <button type="button" class="link" data-remove="${i}">${t("cart.remove")}</button>
        </div>
      </li>`;
    }).join("");
  }
  $("#cartSubtotal").textContent = cart.money(cart.subtotal());
  $("#cartDelivery").textContent = cart.money(cart.delivery());
  $("#cartTotal").textContent = cart.money(cart.total());
  $("#checkout").toggleAttribute("disabled", !lines.length);
}
$("#cartItems").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.dataset.remove != null) cart.setQty(+b.dataset.remove, 0);
  else if (b.dataset.i != null) {
    const i = +b.dataset.i;
    cart.setQty(i, cart.getLines()[i].qty + +b.dataset.d);
  }
});
$("#checkout").addEventListener("click", () => window.open(cart.whatsappUrl(), "_blank", "noopener"));
cart.onCartChange(renderCart);

/* ---------------- tabs ---------------- */
$$(".tab").forEach((tab) =>
  tab.addEventListener("click", () => {
    $$(".tab").forEach((x) => x.setAttribute("aria-selected", x === tab));
    $$(".tab-panel").forEach((p) => (p.hidden = p.id !== tab.getAttribute("aria-controls")));
  })
);

/* ---------------- steep timer ---------------- */
let timerTotal = 5 * 60, timerLeft = timerTotal, timerRun = null, timerEnd = 0;
const ring = $("#ringFg");
const CIRC = 2 * Math.PI * 88;
ring.style.strokeDasharray = CIRC;

function renderTimer() {
  const m = Math.floor(timerLeft / 60), s = Math.floor(timerLeft % 60);
  $("#timerTime").textContent = `${m}:${String(s).padStart(2, "0")}`;
  ring.style.strokeDashoffset = CIRC * (timerLeft / timerTotal);
  $("#timerStart").textContent = t(timerRun ? "timer.pause" : "timer.start");
  $$(".preset").forEach((b) => (b.querySelector("small").textContent = t("timer.min")));
  $("#cupFill").style.transform = `scaleY(${1 - timerLeft / timerTotal})`;
}
function tick() {
  timerLeft = Math.max(0, (timerEnd - performance.now()) / 1000);
  if (timerLeft <= 0) {
    clearInterval(timerRun); timerRun = null;
    $("#timerStatus").textContent = t("timer.done");
    $(".timer").classList.add("ready");
    chime();
  }
  renderTimer();
}
$("#timerStart").addEventListener("click", () => {
  if (timerRun) { clearInterval(timerRun); timerRun = null; }
  else {
    if (timerLeft <= 0) timerLeft = timerTotal;
    $("#timerStatus").textContent = "";
    $(".timer").classList.remove("ready");
    timerEnd = performance.now() + timerLeft * 1000;
    timerRun = setInterval(tick, 250);
  }
  renderTimer();
});
$("#timerReset").addEventListener("click", () => {
  clearInterval(timerRun); timerRun = null; timerLeft = timerTotal;
  $("#timerStatus").textContent = "";
  $(".timer").classList.remove("ready");
  renderTimer();
});
$$(".preset").forEach((b) =>
  b.addEventListener("click", () => {
    $$(".preset").forEach((x) => x.setAttribute("aria-pressed", x === b));
    clearInterval(timerRun); timerRun = null;
    timerTotal = timerLeft = +b.dataset.min * 60;
    $("#timerStatus").textContent = "";
    $(".timer").classList.remove("ready");
    renderTimer();
  })
);
function chime() {
  try {
    const ac = new (window.AudioContext || window.webkitAudioContext)();
    [880, 1175, 1568].forEach((f, i) => {
      const o = ac.createOscillator(), g = ac.createGain();
      o.frequency.value = f; o.type = "sine";
      g.gain.setValueAtTime(0.0001, ac.currentTime + i * 0.18);
      g.gain.exponentialRampToValueAtTime(0.2, ac.currentTime + i * 0.18 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + i * 0.18 + 0.9);
      o.connect(g).connect(ac.destination);
      o.start(ac.currentTime + i * 0.18); o.stop(ac.currentTime + i * 0.18 + 1);
    });
  } catch {}
}

/* ---------------- header & reveal ---------------- */
const header = $(".site-header");
addEventListener("scroll", () => header.classList.toggle("scrolled", scrollY > 10), { passive: true });

const io = new IntersectionObserver((entries) => entries.forEach((e) => {
  if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
}), { threshold: 0.15 });
$$(".reveal").forEach((el) => io.observe(el));

/* ---------------- lightbox ---------------- */
const lb = $("#lightbox");
$$(".gallery img").forEach((img) => img.addEventListener("click", () => {
  $("img", lb).src = img.src;
  $("img", lb).alt = img.alt;
  lb.showModal();
}));
lb.addEventListener("click", () => lb.close());

/* ---------------- boot ---------------- */
$("#year").textContent = new Date().getFullYear();
applyLang();
