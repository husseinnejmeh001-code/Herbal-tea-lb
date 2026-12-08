// Interactive 360° product viewer: a 3D model of the Herbal Tea jar
// rebuilt from the product photo (real logo + real herb texture).
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const TAU = Math.PI * 2;

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

/* ---------- canvas textures ---------- */

function drawLabel(logo, maxAniso) {
  // Label wraps the full circumference; u = 0.5 faces the viewer.
  const W = 4096, H = 1264;
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d");

  // paper with a whisper of texture
  g.fillStyle = "#fbf9f9";
  g.fillRect(0, 0, W, H);
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = `rgba(0,0,0,${Math.random() * 0.025})`;
    g.fillRect(Math.random() * W, Math.random() * H, 2, 2);
  }

  // front: the real logo from the jar photo
  const lw = 1060, lh = lw * (logo.height / logo.width);
  g.drawImage(logo, W / 2 - lw / 2 - 10, H * 0.25, lw, lh);

  // "not for pregnant women" pictogram (as on the real label)
  const ix = W / 2 - 250, iy = H * 0.83;
  g.lineWidth = 9; g.strokeStyle = "#c8102e";
  g.beginPath(); g.arc(ix, iy, 48, 0, TAU); g.stroke();
  g.fillStyle = "#3a3a3a";
  g.beginPath(); g.arc(ix - 4, iy - 26, 11, 0, TAU); g.fill();
  g.beginPath(); g.ellipse(ix + 4, iy + 10, 17, 26, 0.15, 0, TAU); g.fill();
  g.beginPath(); g.moveTo(ix - 34, iy - 34); g.lineTo(ix + 34, iy + 34); g.stroke();

  g.fillStyle = "#555";
  g.font = "600 40px Poppins, Arial, sans-serif";
  g.textAlign = "center";
  g.fillText("220 gram", W / 2 + 450, iy + 14);

  // back left: ingredients-style panel
  const panel = (cx, title, lines) => [cx, cx - W, cx + W].forEach((x) => panelAt(x, title, lines));
  const panelAt = (cx, title, lines) => {
    g.textAlign = "center";
    g.fillStyle = "#d6145f";
    g.font = "700 58px Poppins, Arial, sans-serif";
    g.fillText(title, cx, H * 0.24);
    g.fillRect(cx - 80, H * 0.275, 160, 7);
    g.fillStyle = "#2b2228";
    g.font = "500 46px Poppins, Arial, sans-serif";
    lines.forEach((l, i) => g.fillText(l, cx, H * 0.39 + i * 80));
  };
  panel(W * 0.07, "HOW TO BREW", [
    "1 tsp (≈2 g) per cup",
    "Water just off the boil",
    "Steep 5 – 7 minutes",
    "Enjoy warm or iced",
  ]);
  panel(W * 0.93, "GOOD TO KNOW", [
    "Loose-leaf herbal blend",
    "Keep sealed, cool & dry",
    "Not for pregnant or",
    "breastfeeding women",
  ]);

  // tiny script mark on the back seam area
  g.fillStyle = "rgba(214,20,95,.75)";
  g.font = "italic 600 54px 'Caveat', 'Brush Script MT', cursive";
  g.textAlign = "center";
  g.font = "700 72px 'Caveat', 'Brush Script MT', cursive";
  [0, W].forEach((x) => g.fillText("sip • steep • smile", x, H * 0.93));

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = maxAniso;
  return t;
}

function ridgeTexture() {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 8;
  const g = c.getContext("2d");
  for (let x = 0; x < 512; x += 4) {
    g.fillStyle = x % 8 === 0 ? "#fff" : "#888";
    g.fillRect(x, 0, 4, 8);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.repeat.set(8, 1);
  return t;
}

function shadowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d");
  const grd = g.createRadialGradient(128, 128, 10, 128, 128, 128);
  grd.addColorStop(0, "rgba(120,20,60,.42)");
  grd.addColorStop(0.55, "rgba(120,20,60,.14)");
  grd.addColorStop(1, "rgba(120,20,60,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

function leafTexture(hue) {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  g.translate(32, 32);
  g.rotate(Math.random() * TAU);
  g.fillStyle = `hsl(${hue}, 45%, ${30 + Math.random() * 15}%)`;
  g.beginPath();
  g.moveTo(0, -26);
  g.quadraticCurveTo(20, 0, 0, 26);
  g.quadraticCurveTo(-20, 0, 0, -26);
  g.fill();
  g.strokeStyle = "rgba(255,255,255,.25)";
  g.lineWidth = 2;
  g.beginPath(); g.moveTo(0, -22); g.lineTo(0, 22); g.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/* ---------- viewer ---------- */

export async function createViewer(container, { onAngle, hotspots = [] } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  container.prepend(renderer.domElement);
  renderer.domElement.classList.add("viewer-canvas");

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
  let distance = 10.5, targetDistance = distance;

  const key = new THREE.DirectionalLight(0xffffff, 1.6);
  key.position.set(4, 6, 6);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xffc4dc, 1.2);
  rim.position.set(-5, 3, -4);
  scene.add(rim);
  scene.add(new THREE.AmbientLight(0xffffff, 0.35));

  const [logoImg, herbsImg] = await Promise.all([
    loadImage("assets/textures/logo.png"),
    loadImage("assets/textures/herbs.jpg"),
  ]);
  if (document.fonts && document.fonts.ready) await document.fonts.ready;
  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  const herbsTex = new THREE.Texture(herbsImg);
  herbsTex.colorSpace = THREE.SRGBColorSpace;
  herbsTex.wrapS = herbsTex.wrapT = THREE.RepeatWrapping;
  herbsTex.repeat.set(3, 3);
  herbsTex.anisotropy = maxAniso;
  herbsTex.needsUpdate = true;

  const jar = new THREE.Group();
  scene.add(jar);

  // herbs filling the jar
  const herbsMat = new THREE.MeshStandardMaterial({ map: herbsTex, bumpMap: herbsTex, bumpScale: 2.5, roughness: 0.95, envMapIntensity: 0.45 });
  const fill = new THREE.Mesh(new THREE.CylinderGeometry(0.955, 0.955, 2.86, 96, 1, true), herbsMat);
  fill.position.y = -0.05;
  jar.add(fill);
  const capTex = herbsTex.clone();
  capTex.repeat.set(1.2, 1.2);
  capTex.needsUpdate = true;
  const capMat = new THREE.MeshStandardMaterial({ map: capTex, bumpMap: capTex, bumpScale: 3, roughness: 1, envMapIntensity: 0.45 });
  const cap = new THREE.Mesh(new THREE.CircleGeometry(0.955, 64), capMat);
  cap.rotation.x = -Math.PI / 2;
  cap.position.y = 1.38;
  jar.add(cap);

  // label
  const labelMat = new THREE.MeshStandardMaterial({ map: drawLabel(logoImg, maxAniso), roughness: 0.55 });
  const label = new THREE.Mesh(new THREE.CylinderGeometry(1.008, 1.008, 1.95, 160, 1, true, -Math.PI, TAU), labelMat);
  label.position.y = -0.02;
  jar.add(label);

  // clear plastic shell
  const shellProfile = [
    [0, -1.5], [0.86, -1.5], [0.95, -1.485], [0.99, -1.45], [1.0, -1.38],
    [1.0, 1.38], [0.99, 1.45], [0.96, 1.5], [0.94, 1.53], [0.94, 1.62],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const shellMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.2,
    clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.6, side: THREE.DoubleSide, depthWrite: false,
  });
  const shell = new THREE.Mesh(new THREE.LatheGeometry(shellProfile, 128), shellMat);
  shell.renderOrder = 2;
  jar.add(shell);

  // screw lid
  const lidProfile = [
    [0.9, 0], [1.045, 0], [1.055, 0.04], [1.055, 0.4], [1.04, 0.45], [0.99, 0.475], [0, 0.48],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const lidMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, roughness: 0.32, clearcoat: 0.4, clearcoatRoughness: 0.25,
    bumpMap: ridgeTexture(), bumpScale: 0.6, side: THREE.DoubleSide,
  });
  const lid = new THREE.Mesh(new THREE.LatheGeometry(lidProfile, 128), lidMat);
  const lidPivot = new THREE.Group();
  lidPivot.position.y = 1.5;
  lidPivot.add(lid);
  jar.add(lidPivot);

  // soft floor shadow
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(4.6, 4.6),
    new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -1.52;
  scene.add(shadow);

  // floating leaves when the lid opens
  const leafTextures = [95, 80, 110, 345, 50].map(leafTexture);
  const leaves = [];
  function spawnLeaf() {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({
      map: leafTextures[(Math.random() * leafTextures.length) | 0], transparent: true, depthWrite: false,
    }));
    const a = Math.random() * TAU, r = Math.random() * 0.7;
    s.position.set(Math.cos(a) * r, 1.45, Math.sin(a) * r);
    s.scale.setScalar(0.12 + Math.random() * 0.12);
    s.userData = { vy: 0.5 + Math.random() * 0.6, vx: (Math.random() - 0.5) * 0.5, vz: (Math.random() - 0.5) * 0.5, life: 0, spin: (Math.random() - 0.5) * 3 };
    jar.add(s);
    leaves.push(s);
  }

  /* ---------- interaction ---------- */
  let rotY = -0.35, rotX = 0.12, velY = 0, velX = 0;
  let autoRotate = true, lastInteract = -1e9, lidOpen = false, lidT = 0;
  const pointers = new Map();
  let pinchStart = 0, pinchDist0 = 0;
  const el = renderer.domElement;

  el.addEventListener("pointerdown", (e) => {
    el.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    container.classList.add("grabbing", "touched");
    lastInteract = performance.now();
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinchStart = Math.hypot(a.x - b.x, a.y - b.y);
      pinchDist0 = targetDistance;
    }
  });
  el.addEventListener("pointermove", (e) => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY;
    lastInteract = performance.now();
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinchStart) targetDistance = THREE.MathUtils.clamp(pinchDist0 * (pinchStart / d), 6.5, 14);
      return;
    }
    velY = dx * 0.0085;
    velX = dy * 0.004;
    rotY += velY;
    rotX = THREE.MathUtils.clamp(rotX + velX, -0.45, 0.6);
  });
  const release = (e) => {
    pointers.delete(e.pointerId);
    if (!pointers.size) container.classList.remove("grabbing");
    pinchStart = 0;
  };
  el.addEventListener("pointerup", release);
  el.addEventListener("pointercancel", release);
  el.addEventListener("wheel", (e) => {
    e.preventDefault();
    targetDistance = THREE.MathUtils.clamp(targetDistance + e.deltaY * 0.006, 6.5, 14);
    lastInteract = performance.now();
  }, { passive: false });
  el.addEventListener("dblclick", () => api.toggleLid());

  /* ---------- hotspots ---------- */
  const hs = hotspots.map((h) => {
    const node = document.createElement("button");
    node.className = "hotspot";
    node.type = "button";
    node.innerHTML = `<span class="hotspot-dot"></span><span class="hotspot-tip" data-i18n="${h.key}"></span>`;
    node.addEventListener("click", () => node.classList.toggle("open"));
    container.appendChild(node);
    return { ...h, node, pos: new THREE.Vector3(...h.at), normal: new THREE.Vector3(...h.normal).normalize() };
  });
  const tmpV = new THREE.Vector3(), tmpN = new THREE.Vector3(), camDir = new THREE.Vector3();

  /* ---------- sizing & loop ---------- */
  function resize() {
    const w = container.clientWidth, h = container.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(container);
  resize();

  let visible = true;
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; }).observe(container);

  const clock = new THREE.Clock();
  let lastReported = null;

  function frame() {
    requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05);
    if (!visible) return;
    const now = performance.now();
    const idle = now - lastInteract > 2600;

    if (!pointers.size) {
      rotY += velY; velY *= 0.92;
      velX *= 0.9;
      if (autoRotate && idle) rotY += dt * 0.45;
      if (idle) rotX += (0.12 - rotX) * 0.02;
    }
    distance += (targetDistance - distance) * 0.12;

    jar.rotation.y = rotY;
    jar.rotation.x = rotX * 0.35;
    camera.position.set(0, 0.4 + rotX * 4, distance);
    camera.lookAt(0, 0.15, 0);
    jar.position.y = Math.sin(now / 1100) * 0.04; // gentle float
    shadow.scale.setScalar(1 - jar.position.y * 0.6);

    // lid animation
    lidT += ((lidOpen ? 1 : 0) - lidT) * 0.08;
    lidPivot.position.set(lidT * 1.2, 1.5 + lidT * 0.5, lidT * 0.3);
    lidPivot.rotation.set(0, lidT * 2.2, -lidT * 0.55);
    if (lidOpen && lidT > 0.6 && Math.random() < 0.18 && leaves.length < 40) spawnLeaf();
    for (let i = leaves.length - 1; i >= 0; i--) {
      const s = leaves[i], u = s.userData;
      u.life += dt;
      s.position.x += u.vx * dt + Math.sin(u.life * 3 + i) * 0.004;
      s.position.y += u.vy * dt;
      s.position.z += u.vz * dt;
      s.material.rotation += u.spin * dt;
      s.material.opacity = Math.max(0, 1 - u.life / 2.4);
      if (u.life > 2.4) { jar.remove(s); s.material.dispose(); leaves.splice(i, 1); }
    }

    // report angle (0–359) for the slider
    const deg = Math.round((((-rotY * 180) / Math.PI) % 360 + 360) % 360);
    if (deg !== lastReported) { lastReported = deg; onAngle && onAngle(deg); }

    renderer.render(scene, camera);

    // project hotspots
    const w = container.clientWidth, h = container.clientHeight;
    camera.getWorldDirection(camDir);
    for (const s of hs) {
      tmpV.copy(s.pos).applyMatrix4(jar.matrixWorld);
      tmpN.copy(s.normal).transformDirection(jar.matrixWorld);
      const facing = -tmpN.dot(camDir);
      tmpV.project(camera);
      s.node.style.transform = `translate(${(tmpV.x * 0.5 + 0.5) * w}px, ${(-tmpV.y * 0.5 + 0.5) * h}px)`;
      const show = facing > 0.25 && !(s.lid && lidT > 0.1);
      s.node.classList.toggle("hidden", !show);
      if (!show) s.node.classList.remove("open");
    }
  }
  frame();
  container.classList.add("ready");

  const api = {
    setAngle(deg) { rotY = (-deg * Math.PI) / 180; velY = 0; lastInteract = performance.now(); },
    setAutoRotate(on) { autoRotate = on; if (on) lastInteract = -1e9; },
    get autoRotate() { return autoRotate; },
    toggleLid() { lidOpen = !lidOpen; lastInteract = performance.now(); return lidOpen; },
    zoom(step) { targetDistance = THREE.MathUtils.clamp(targetDistance + step, 6.5, 14); },
    reset() { targetDistance = 10.5; rotX = 0.12; rotY = -0.35; velY = 0; lidOpen = false; },
  };
  return api;
}
