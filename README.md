# Herbal Tea — Never Gain Weight 🍵

Product website for the Herbal Tea 220 g jar. It's a static site with no build step.

## Features
- **Interactive 360° 3D jar.** The real logo and herbs are taken from the product photo and wrapped onto a WebGL model. You can drag to spin, scroll or pinch to zoom, and use a rotation slider and auto-spin. **Open lid** (or a double-tap) lifts the lid and leaves float out. Hotspots point out product details, and a printed back label shows brewing info.
- **Add to cart** with a quantity stepper, a gift-wrap option, a fly-to-cart animation, and a cart drawer that is saved in the browser.
- **Checkout on WhatsApp.** The order is sent as a ready-made WhatsApp message.
- **Product description** in tabs: Description · What's inside · How to brew · Good to know.
- **Steep timer** with a filling cup and a chime when the tea is ready.
- **English / Arabic** (full RTL), gallery with lightbox, FAQ, mobile-friendly layout.

## Before going live: edit `js/config.js` and `js/i18n.js`
1. `whatsappNumber`: your number in international format (digits only).
2. `price`: currently a **placeholder of $18**.
3. `INGREDIENTS` in `js/i18n.js`: **check this list against the real jar label.**

## Run locally
```
python3 -m http.server 8000   # then open http://localhost:8000
```
You need a local server because ES modules don't load from `file://`. To deploy, enable GitHub Pages on this branch, or use Netlify or Vercel. No build is needed.
