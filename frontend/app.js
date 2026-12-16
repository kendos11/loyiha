/* SecureAuth — frontend logikasi + Three.js (3D robot, velosiped, fon shakllari)
   API manzili va endpointlar o‘zgarmagan. */
(() => {
"use strict";

const API_BASE = "https://secureauth-api-7mf7.onrender.com";

/* =====================================================================
   1) FORMA LOGIKASI (login / ro‘yxatdan o‘tish / parolni tiklash / success)
   ===================================================================== */
const $ = id => document.getElementById(id);
const tabs = [...document.querySelectorAll("[data-tab]")];
const forms = [...document.querySelectorAll(".form")];
const notice = $("notice");
const successView = $("success-view");
const tabsBar = document.querySelector(".tabs");

const headings = {
  login: ["XUSH KELIBSIZ", "Hisobingizga kiring", "Davom etish uchun login va parolingizni kiriting."],
  register: ["YANGI HISOB", "Hisob yarating", "Bir necha qadamda yangi hisobingizni yarating."],
  reset: ["HISOBNI TIKLASH", "Yangi parol o‘rnating", "Username va maxfiy kodingizni kiriting."]
};

/* UI <-> 3D robot o‘rtasidagi umumiy holat */
const ui = { password: false, mood: null, rideClicks: 0, say: null };

function setNotice(text = "", kind = "") {
  notice.textContent = text;
  notice.className = "notice" + (kind ? " " + kind : "");
}

function showTab(name) {
  successView.hidden = true;
  tabsBar.hidden = name === "reset";
  forms.forEach(form => form.classList.toggle("active", form.id === name));
  document.querySelectorAll(".tab").forEach(tab => {
    const active = tab.dataset.tab === name;
    tab.classList.toggle("active", active);
    tab.setAttribute("aria-selected", String(active));
  });
  const copy = headings[name] || headings.login;
  $("form-kicker").textContent = copy[0];
  $("form-title").textContent = copy[1];
  $("form-description").textContent = copy[2];
  setNotice();
}

function showSuccess(kind, username = "") {
  forms.forEach(form => form.classList.remove("active"));
  tabsBar.hidden = true;
  setNotice();
  successView.hidden = false;
  const who = username ? ", " + username : "";
  const messages = {
    register: ["RO‘YXATDAN O‘TISH YAKUNLANDI", "Tabriklaymiz!", `Hisobingiz muvaffaqiyatli yaratildi${who}. Endi yangi hisobingiz bilan tizimga kirishingiz mumkin.`],
    login: ["KIRISH MUVAFFAQIYATLI", "Xush kelibsiz!", `Siz tizimga muvaffaqiyatli kirdingiz${who}.`],
    reset: ["PAROL YANGILANDI", "Hammasi tayyor!", "Parolingiz muvaffaqiyatli yangilandi. Endi yangi parolingiz bilan tizimga kirishingiz mumkin."]
  };
  const message = messages[kind] || messages.login;
  $("success-kicker").textContent = message[0];
  $("success-title").textContent = message[1];
  $("success-message").textContent = message[2];
  ui.mood = "happy";
}

$("success-back").addEventListener("click", () => showTab("login"));
tabs.forEach(tab => tab.addEventListener("click", () => showTab(tab.dataset.tab)));

async function send(path, data) {
  const controller = new AbortController();
  const abortTimer = setTimeout(() => controller.abort(), 75000);
  const wakeTimer = setTimeout(() => {
    setNotice("Server uyg‘onmoqda (bepul hosting), 30–60 soniya kuting…", "wait");
  }, 3500);
  try {
    let response;
    try {
      response = await fetch(`${API_BASE}${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        signal: controller.signal
      });
    } catch (err) {
      throw new Error(err && err.name === "AbortError"
        ? "Server javob bermadi. Birozdan so‘ng qayta urinib ko‘ring."
        : "Serverga ulanib bo‘lmadi. Internetni tekshirib, qayta urinib ko‘ring.");
    }
    let result;
    try {
      result = await response.json();
    } catch {
      result = { success: false, message: "Serverdan noto‘g‘ri javob keldi." };
    }
    if (!response.ok || !result.success) throw new Error(result.message || "Xatolik yuz berdi.");
    return result;
  } finally {
    clearTimeout(abortTimer);
    clearTimeout(wakeTimer);
  }
}

function bind(formId, path, fields) {
  const form = $(formId);
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const button = form.querySelector(".submit");
    button.disabled = true;
    setNotice("So‘rov yuborilmoqda…", "wait");
    const formData = new FormData(form);
    const data = {};
    fields.forEach(field => { data[field] = formData.get(field); });
    try {
      await send(path, data);
      form.reset();
      showSuccess(formId, data.username || "");
    } catch (error) {
      setNotice(error.message, "error");
      ui.mood = "error";
    } finally {
      button.disabled = false;
    }
  });
}

bind("login", "/api/login", ["username", "password"]);
bind("register", "/api/register", ["username", "password", "secret_code"]);
bind("reset", "/api/password/reset", ["username", "secret_code", "new_password"]);

/* Parol / maxfiy kod maydoniga fokus: robot to‘xtab, ko‘zini yopadi */
const isSecret = el => el && el.tagName === "INPUT" && el.type === "password";
document.addEventListener("focusin", e => { if (isSecret(e.target)) ui.password = true; });
document.addEventListener("focusout", e => {
  if (isSecret(e.target) && !isSecret(e.relatedTarget)) ui.password = false;
});

showTab("login");

/* =====================================================================
   2) THREE.JS — fon shakllari + 3D robot + velosiped
   ===================================================================== */
const pointer = { x: innerWidth / 2, y: innerHeight * 0.4, last: -99, seen: false };
function onPointer(e) {
  pointer.x = e.clientX; pointer.y = e.clientY;
  pointer.last = performance.now() / 1000; pointer.seen = true;
}
window.addEventListener("pointermove", onPointer, { passive: true });
window.addEventListener("pointerdown", onPointer, { passive: true });

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, k) => a + (b - a) * k;
const rand = (a, b) => a + Math.random() * (b - a);

async function boot3D() {
  let THREE;
  try {
    THREE = await import("three");
  } catch (err) {
    console.warn("Three.js yuklanmadi (internetni tekshiring). Forma baribir ishlaydi.");
    return;
  }
  let RoomEnvironment = null;
  try { RoomEnvironment = (await import("three/addons/environments/RoomEnvironment.js")).RoomEnvironment; } catch (err) { /* ixtiyoriy */ }

  let bg, world;
  try {
    bg = createBackground(THREE);
    world = createWorld(THREE, RoomEnvironment);
  } catch (err) {
    console.warn("3D ishga tushmadi (WebGL mavjud emas?). Forma baribir ishlaydi.");
    return;
  }

  const bikeBtn = $("bike-control");
  bikeBtn.hidden = false;
  bikeBtn.addEventListener("click", () => { ui.rideClicks++; });

  function resize() {
    const w = innerWidth, h = innerHeight;
    bg.resize(w, h);
    world.resize(w, h);
  }
  window.addEventListener("resize", resize);
  resize();

  const mouse = { x: 0, y: 0 };
  let prev = performance.now() / 1000;
  function frame() {
    requestAnimationFrame(frame);
    if (document.hidden) { prev = performance.now() / 1000; return; }
    const now = performance.now() / 1000;
    const dt = Math.min(0.05, now - prev); prev = now;
    /* sichqoncha yo‘q bo‘lsa (telefon) — fon o‘zi sekin siljiydi */
    let tx, ty;
    if (pointer.seen && now - pointer.last < 6) {
      tx = pointer.x / innerWidth * 2 - 1; ty = -(pointer.y / innerHeight * 2 - 1);
    } else {
      tx = Math.sin(now * 0.31) * 0.6; ty = Math.cos(now * 0.23) * 0.45;
    }
    mouse.x = lerp(mouse.x, tx, 1 - Math.exp(-dt * 4));
    mouse.y = lerp(mouse.y, ty, 1 - Math.exp(-dt * 4));
    bg.update(now, dt, mouse);
    world.update(now, dt);
  }
  frame();
}

/* ---------- Fon: 99 ta shakl (kub, uchburchak, olti burchak + neon zarralar) ---------- */
function createBackground(THREE) {
  const canvas = $("bg3d");
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  const scene = new THREE.Scene();
  const FOV = 55, CAM_Z = 30;
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 200);
  camera.position.z = CAM_Z;
  const tanHalf = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
  const palette = [0x52e0ff, 0x5aa2ff, 0x00f0ff, 0x7f8cff, 0x6ff0c0, 0x3a7bff];

  const geos = [
    new THREE.BoxGeometry(1, 1, 1),                    // kub
    new THREE.CylinderGeometry(0.8, 0.8, 0.3, 3),      // uchburchak (prizma)
    new THREE.CylinderGeometry(0.8, 0.8, 0.3, 6)       // olti burchak (prizma)
  ];
  const edges = geos.map(g => new THREE.EdgesGeometry(g));
  const shapes = [];
  const Z_MIN = -34, Z_MAX = 12;

  for (let i = 0; i < 75; i++) {
    const kind = i % 3;
    const color = palette[Math.floor(Math.random() * palette.length)];
    const z = rand(Z_MIN, Z_MAX);
    const depth = (z - Z_MIN) / (Z_MAX - Z_MIN);           // 0 = uzoq, 1 = yaqin
    const group = new THREE.Group();
    const fill = new THREE.Mesh(geos[kind], new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.05 + depth * 0.06, depthWrite: false }));
    const line = new THREE.LineSegments(edges[kind], new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.35 + depth * 0.5 }));
    group.add(fill, line);
    const size = rand(0.7, 1.9) * (kind === 0 ? 0.9 : 1.1);
    group.scale.setScalar(size);
    group.rotation.set(rand(0, 6.28), rand(0, 6.28), rand(0, 6.28));
    scene.add(group);
    shapes.push({
      group, depth, z, nx: rand(-1.05, 1.05), ny: rand(-1.05, 1.05),
      rx: rand(-0.5, 0.5), ry: rand(-0.6, 0.6), phase: rand(0, 6.28), fl: rand(0.25, 0.7)
    });
  }

  /* neon zarralar */
  const P = 24;
  const pPos = new Float32Array(P * 3), pCol = new Float32Array(P * 3);
  const parts = [];
  for (let i = 0; i < P; i++) {
    const c = new THREE.Color(palette[i % palette.length]);
    pCol.set([c.r, c.g, c.b], i * 3);
    parts.push({ z: rand(-26, 14), nx: rand(-1, 1), ny: rand(-1, 1), phase: rand(0, 6.28) });
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
  pGeo.setAttribute("color", new THREE.BufferAttribute(pCol, 3));
  const sprite = document.createElement("canvas"); sprite.width = sprite.height = 64;
  const sctx = sprite.getContext("2d");
  const grad = sctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "rgba(255,255,255,1)"); grad.addColorStop(0.25, "rgba(255,255,255,.7)"); grad.addColorStop(1, "rgba(255,255,255,0)");
  sctx.fillStyle = grad; sctx.fillRect(0, 0, 64, 64);
  const points = new THREE.Points(pGeo, new THREE.PointsMaterial({
    size: 1.1, map: new THREE.CanvasTexture(sprite), vertexColors: true, transparent: true,
    depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true
  }));
  points.frustumCulled = false;
  scene.add(points);

  let aspect = 1;
  const halfH = z => (CAM_Z - z) * tanHalf;

  return {
    resize(w, h) {
      aspect = w / h;
      renderer.setSize(w, h, false);
      camera.aspect = aspect; camera.updateProjectionMatrix();
    },
    update(t, dt, m) {
      for (const s of shapes) {
        const hh = halfH(s.z), k = s.depth;
        /* chuqurlikka qarab turlicha siljish + oldinga/orqaga harakat */
        const ox = m.x * (k - 0.3) * 7;
        const oy = m.y * (k - 0.3) * 5;
        const oz = (m.y * 0.6 + m.x * 0.4) * (k - 0.35) * 14;
        const p = s.group.position;
        p.x = s.nx * hh * aspect + ox;
        p.y = s.ny * hh + oy + Math.sin(t * s.fl + s.phase) * 0.6;
        p.z = s.z + oz;
        s.group.rotation.x += s.rx * dt; s.group.rotation.y += s.ry * dt;
      }
      const arr = pGeo.attributes.position.array;
      for (let i = 0; i < P; i++) {
        const q = parts[i], hh = halfH(q.z), k = (q.z + 26) / 40;
        arr[i * 3] = q.nx * hh * aspect + m.x * (k - 0.25) * 9;
        arr[i * 3 + 1] = q.ny * hh + m.y * (k - 0.25) * 6 + Math.sin(t * 0.6 + q.phase) * 0.9;
        arr[i * 3 + 2] = q.z + (m.y * 0.5 + m.x * 0.5) * (k - 0.3) * 16;
      }
      pGeo.attributes.position.needsUpdate = true;
      camera.position.x = m.x * 0.8; camera.position.y = m.y * 0.5;
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
    }
  };
}

/* ---------- Robot + velosiped dunyosi ---------- */
function createWorld(THREE, RoomEnvironment) {
  const canvas = $("fg3d");
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  /* Ortografik kamera: 1 birlik = 1 piksel, shu sabab robot sahifaning pastida aniq joylashadi */
  const camera = new THREE.OrthographicCamera(0, 1, 1, 0, -2000, 2000);
  camera.position.z = 1000;

  if (RoomEnvironment) {
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    } catch (err) { /* muhit xaritasiz ham ishlaydi */ }
  }
  scene.add(new THREE.HemisphereLight(0xcfe6ff, 0x18365f, 0.8));
  const key = new THREE.DirectionalLight(0xffffff, 1.8); key.position.set(-3, 5, 6); scene.add(key);
  const rim = new THREE.DirectionalLight(0x52e0ff, 2.2); rim.position.set(4, 2, -5); scene.add(rim);
  const fill = new THREE.DirectionalLight(0x7aa8ff, 0.7); fill.position.set(4, 1, 5); scene.add(fill);

  /* ---- materiallar ---- */
  const std = (color, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color, metalness: 0.2, roughness: 0.38 }, o));
  const matBody = std(0xe4f0ff, { metalness: 0.15, roughness: 0.3 });
  const matShell = std(0x9cc2f0, { metalness: 0.3, roughness: 0.38 });
  const matDark = std(0x06122a, { metalness: 0.4, roughness: 0.16 });
  const matJoint = std(0x3a5886, { metalness: 0.5, roughness: 0.4 });
  const matGlow = std(0x52e0ff, { emissive: 0x52e0ff, emissiveIntensity: 1.5, roughness: 0.5 });
  const matEye = new THREE.MeshBasicMaterial({ color: 0x7ff0ff });
  const matCheek = new THREE.MeshBasicMaterial({ color: 0xff8fb0, transparent: true, opacity: 0.55 });
  const matMouth = new THREE.MeshBasicMaterial({ color: 0x7ff0ff });
  const matBike = std(0x2f74f0, { emissive: 0x1450c8, emissiveIntensity: 0.55, metalness: 0.45, roughness: 0.3 });
  const matTire = std(0x0a1426, { roughness: 0.7, metalness: 0.1 });

  const sphereG = new THREE.SphereGeometry(1, 32, 24);
  const mk = (geo, mat, pos, scl, parent) => {
    const m = new THREE.Mesh(geo, mat);
    if (pos) m.position.set(pos[0], pos[1], pos[2]);
    if (scl) m.scale.set(scl[0], scl[1], scl[2]);
    if (parent) parent.add(m);
    return m;
  };
  const capsule = (r, len, mat) => new THREE.Mesh(new THREE.CapsuleGeometry(r, Math.max(0.001, len - 2 * r), 6, 14), mat);

  /* ================= ROBOT ================= */
  const root = new THREE.Group();            // piksel koordinatalarida joylashadi
  scene.add(root);
  const rig = new THREE.Group();             // yaw (burilish) + lean
  root.add(rig);
  const body = new THREE.Group();            // bob (tebranish)
  rig.add(body);

  /* ko‘lanka */
  const shadow = (() => {
    const c = document.createElement("canvas"); c.width = c.height = 128;
    const g = c.getContext("2d");
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, "rgba(0,0,0,.75)"); gr.addColorStop(0.55, "rgba(0,0,0,.3)"); gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    const gl = g.createRadialGradient(64, 64, 10, 64, 64, 64);
    gl.addColorStop(0, "rgba(82,224,255,0)"); gl.addColorStop(0.6, "rgba(82,224,255,.35)"); gl.addColorStop(1, "rgba(82,224,255,0)");
    g.globalCompositeOperation = "lighter"; g.fillStyle = gl; g.fillRect(0, 0, 128, 128);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
    m.position.set(0, 0.03, -0.3); m.scale.set(1.7, 0.34, 1);
    root.add(m);
    return m;
  })();

  /* tana */
  const torso = capsule(0.34, 0.9, matBody); torso.position.set(0, 0.92, 0); torso.scale.set(1.05, 1, 0.9); body.add(torso);
  mk(sphereG, matDark, [0, 1.0, 0.285], [0.2, 0.17, 0.07], body);
  const chest = mk(sphereG, matGlow, [0, 1.0, 0.325], [0.07, 0.07, 0.04], body);
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.026, 10, 40), matShell);
  belt.rotation.x = Math.PI / 2; belt.position.y = 0.66; belt.scale.set(1.05, 0.92, 1); body.add(belt);

  /* bosh */
  const headPivot = new THREE.Group(); headPivot.position.set(0, 1.34, 0); body.add(headPivot);
  const head = new THREE.Group(); head.position.set(0, 0.33, 0); headPivot.add(head);
  mk(sphereG, matBody, null, [0.56, 0.46, 0.5], head);
  mk(sphereG, matDark, [0, 0.0, 0.33], [0.45, 0.33, 0.2], head);                 // visor
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.1, 20), matShell);
    ear.rotation.z = Math.PI / 2; ear.position.set(s * 0.56, -0.02, 0); head.add(ear);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.017, 8, 24), matGlow);
    ring.rotation.y = Math.PI / 2; ring.position.set(s * 0.62, -0.02, 0); head.add(ring);
  }
  const antenna = new THREE.Group(); antenna.position.set(0, 0.42, 0); head.add(antenna);
  const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.26, 8), matShell); stalk.position.y = 0.13; antenna.add(stalk);
  const bulb = mk(sphereG, matGlow, [0, 0.3, 0], [0.07, 0.07, 0.07], antenna);

  const eyes = [];
  for (const s of [-1, 1]) {
    const g = new THREE.Group(); g.position.set(s * 0.17, 0.05, 0.515); head.add(g);
    const e = mk(sphereG, matEye, null, [0.072, 0.1, 0.022], g);
    const hl = mk(sphereG, new THREE.MeshBasicMaterial({ color: 0xffffff }), [0.02 * s * -1, 0.035, 0.02], [0.022, 0.026, 0.01], g);
    eyes.push({ g, e, hl, base: g.position.clone() });
    mk(sphereG, matCheek, [s * 0.29, -0.1, 0.45], [0.06, 0.035, 0.02], head);
  }
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.013, 8, 24, Math.PI), matMouth);
  mouth.position.set(0, -0.1, 0.51); mouth.rotation.z = Math.PI; head.add(mouth);
  mk(new THREE.CylinderGeometry(0.1, 0.12, 0.12, 16), matJoint, [0, 1.36, 0], null, body);   // bo‘yin

  /* qo‘l va oyoqlar (2 bo‘g‘inli IK) */
  const AL1 = 0.44, AL2 = 0.44, LL1 = 0.27, LL2 = 0.27;
  const _down = new THREE.Vector3(0, -1, 0);
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

  function makeLimb(l1, l2, r, mat, endMat, endScale) {
    const upper = new THREE.Group(), lower = new THREE.Group();
    const um = capsule(r, l1, mat); um.position.y = -l1 / 2; upper.add(um);
    const lm = capsule(r * 0.92, l2, mat); lm.position.y = -l2 / 2; lower.add(lm);
    mk(sphereG, matJoint, null, [r * 1.3, r * 1.3, r * 1.3], lower);        // tirsak / tizza
    const end = mk(sphereG, endMat, null, endScale);
    rig.add(upper, lower, end);
    return { l1, l2, upper, lower, end };
  }
  const arms = [-1, 1].map(s => {
    const limb = makeLimb(AL1, AL2, 0.07, matShell, matBody, [0.125, 0.135, 0.1]);
    limb.side = s; limb.shoulder = V(s * 0.4, 1.12, 0);
    mk(sphereG, matJoint, [s * 0.4, 1.12, 0], [0.1, 0.1, 0.1], body);
    limb.pos = V(s * 0.52, 0.6, 0.06); limb.pole = V();
    return limb;
  });
  const legs = [-1, 1].map(s => {
    const limb = makeLimb(LL1, LL2, 0.075, matShell, matBody, [0.135, 0.075, 0.21]);
    limb.side = s; limb.hip = V(s * 0.2, 0.58, 0);
    mk(sphereG, matJoint, [s * 0.2, 0.55, 0], [0.1, 0.1, 0.1], body);
    return limb;
  });

  const _d = V(), _p = V(), _e = V(), _t = V(), _a = V();
  function solve(limb, S, T, pole) {
    const { l1, l2 } = limb;
    _d.copy(T).sub(S);
    let dist = _d.length();
    dist = clamp(dist, 0.06, l1 + l2 - 0.003);
    _d.normalize();
    const a = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist);
    const h = Math.sqrt(Math.max(l1 * l1 - a * a, 0));
    _p.copy(pole).addScaledVector(_d, -pole.dot(_d));
    if (_p.lengthSq() < 1e-6) _p.set(0, 0, 1);
    _p.normalize();
    _e.copy(S).addScaledVector(_d, a).addScaledVector(_p, h);
    _t.copy(S).addScaledVector(_d, dist);
    limb.upper.position.copy(S);
    limb.upper.quaternion.setFromUnitVectors(_down, _a.copy(_e).sub(S).normalize());
    limb.lower.position.copy(_e);
    limb.lower.quaternion.setFromUnitVectors(_down, _a.copy(_t).sub(_e).normalize());
    limb.end.position.copy(_t);
  }

  /* ================= VELOSIPED (old tomoni +z) ================= */
  const bike = new THREE.Group(); bike.position.z = -30; scene.add(bike);
  const WR = 0.3;                                         // g‘ildirak radiusi
  const R_ = V(0, WR, -0.5), F_ = V(0, WR, 0.55), C_ = V(0, 0.3, -0.05), SEAT = V(0, 0.6, -0.2), HT = V(0, 0.8, 0.43), HB = V(0, 0.6, 0.49);
  const bar = (a, b, r, mat) => {
    const dir = b.clone().sub(a), len = dir.length();
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 10), mat);
    m.position.copy(a).addScaledVector(dir, 0.5);
    m.quaternion.setFromUnitVectors(V(0, 1, 0), dir.normalize());
    bike.add(m); return m;
  };
  const wheels = [R_, F_].map(pos => {
    const w = new THREE.Group(); w.position.copy(pos); bike.add(w);
    const tire = new THREE.Mesh(new THREE.TorusGeometry(WR, 0.045, 12, 40), matTire); tire.rotation.y = Math.PI / 2; w.add(tire);
    const rimM = new THREE.Mesh(new THREE.TorusGeometry(WR - 0.05, 0.014, 8, 40), matGlow); rimM.rotation.y = Math.PI / 2; w.add(rimM);
    for (let i = 0; i < 6; i++) {
      const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, (WR - 0.05) * 2, 5), matShell);
      sp.rotation.x = (i / 6) * Math.PI; w.add(sp);
    }
    mk(new THREE.CylinderGeometry(0.04, 0.04, 0.09, 12), matJoint, null, null, w).rotation.z = Math.PI / 2;
    return w;
  });
  bar(R_, C_, 0.022, matBike); bar(C_, SEAT, 0.022, matBike); bar(SEAT, HT, 0.024, matBike);
  bar(C_, HB, 0.026, matBike); bar(R_, SEAT, 0.018, matBike); bar(HB, F_, 0.02, matBike);
  bar(HB, V(0, 0.93, 0.41), 0.02, matShell);
  bar(V(-0.27, 0.93, 0.41), V(0.27, 0.93, 0.41), 0.02, matShell);
  for (const s of [-1, 1]) bar(V(s * 0.27, 0.93, 0.41), V(s * 0.31, 0.93, 0.41), 0.035, matGlow);
  mk(sphereG, matDark, [0, 0.635, -0.25], [0.1, 0.04, 0.2], bike);
  const crank = new THREE.Group(); crank.position.copy(C_); bike.add(crank);
  const CR = 0.13;
  for (const s of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, CR, 6), matShell);
    arm.position.set(s * 0.1, 0, 0); arm.rotation.x = 0; crank.add(arm);
    arm.userData = { s };
  }
  const pedals = [-1, 1].map(s => mk(new THREE.BoxGeometry(0.1, 0.03, 0.15), matGlow, [s * 0.17, 0, 0], null, bike));
  const crankArms = crank.children.slice();

  /* ================= HOLAT ================= */
  const st = {
    W: 800, H: 600, S: 50, ground: 14,
    x: 300, dir: 1, yaw: 0, act: null, actT: 0, actDur: 0, lastAct: "", phase: 0, speed: 0,
    coverW: 0, eyeOpen: 1, blink: rand(2, 4), blinkT: 0,
    mood: "normal", moodT: 0, shake: 0,
    ride: "none", rideT: 0, rideFrom: 0, rideTo: 0, bikeV: 0, bikeDir: -1, bikeYaw: -1.15, bikeMode: "parked", bikeX: 0,
    crankA: 0, wheelA: 0, jumpY: 0, lean: 0, say: 0, sayUntil: 0, lastRideClicks: 0,
    headYaw: 0, headPitch: 0, eyeX: 0, eyeY: 0, antLag: 0
  };
  const bubble = $("bubble"), bubbleText = $("mascot-status"), bikeBtn = $("bike-control"), bikeLabel = $("bike-label");
  let bubbleW = 160;
  function say(text, secs = 3) {
    if (bubbleText.textContent !== text) { bubbleText.textContent = text; bubbleW = bubble.offsetWidth || 160; }
    st.sayUntil = performance.now() / 1000 + secs;
  }
  ui.say = say;

  const RIDE_DY = 0.19;          // o‘rindiq ustida o‘tirgandagi balandlik (birlik)
  const parkX = () => st.W - (1.25 * st.S + 18);
  const bounds = () => { const m = st.S * 1.1 + 12; return [m, st.W - m]; };

  function resize(w, h) {
    st.W = w; st.H = h;
    st.S = clamp(Math.min(w * 0.13, h * 0.085), 40, 56);
    renderer.setSize(w, h, false);
    camera.left = 0; camera.right = w; camera.top = h; camera.bottom = 0; camera.updateProjectionMatrix();
    root.scale.setScalar(st.S); bike.scale.setScalar(st.S);
    st.ground = Math.max(8, Math.min(18, h * 0.02));
    bikeBtn.style.width = Math.round(2.3 * st.S) + "px"; bikeBtn.style.height = Math.round(1.7 * st.S) + "px";
    if (st.bikeMode === "parked") st.bikeX = parkX();
    st.x = clamp(st.x, bounds()[0], bounds()[1]);
  }
  st.bikeX = parkX();

  /* ---- harakatlarni rejalashtirish ---- */
  const ACTS = [["walk", 3], ["run", 2], ["jump", 2], ["dance", 1.4], ["wave", 1.2], ["idle", 1.3]];
  const LINES = { walk: ["Sayr qilyapman…", "Zerikmay yuribman"], run: ["Yugur-yugur!", "Kim tezroq?"], jump: ["Hop!", "Yuqoriga!"], dance: ["Raqsga tushamiz!", "Musiqa yo‘q, lekin baribir!"], wave: ["Salom!", "Sizni kutayotgandim!"] };
  function pickAct() {
    const opts = ACTS.filter(a => a[0] !== st.lastAct);
    let total = opts.reduce((s, a) => s + a[1], 0), r = Math.random() * total, name = opts[0][0];
    for (const a of opts) { if ((r -= a[1]) <= 0) { name = a[0]; break; } }
    st.lastAct = name; st.act = name; st.actT = 0;
    st.actDur = { walk: rand(2.6, 5), run: rand(1.6, 3.2), jump: 0.78 * (Math.random() < 0.5 ? 1 : 2), dance: 2.8, wave: 2.4, idle: rand(1.2, 2.2) }[name];
    const [lo, hi] = bounds();
    if (Math.random() < 0.4) st.dir *= -1;
    if (st.x < lo + st.S * 2) st.dir = 1; else if (st.x > hi - st.S * 2) st.dir = -1;
    if (LINES[name] && Math.random() < 0.45) say(LINES[name][Math.floor(Math.random() * LINES[name].length)], 2.4);
  }
  pickAct();

  const smooth = (cur, tgt, dt, k) => lerp(cur, tgt, 1 - Math.exp(-dt * k));
  const arc = u => 4 * u * (1 - u);

  /* ---- yordamchi vektorlar ---- */
  const tgt = V(), polev = V(), coverT = V(), coverPole = V(), rideT = V();

  function update(t, dt) {
    const S = st.S, W = st.W, H = st.H;
    const frozen = ui.password;
    const [lo, hi] = bounds();

    /* UI hodisalari */
    if (ui.mood) { st.mood = ui.mood; st.moodT = t + (ui.mood === "happy" ? 3.4 : 2.2); if (ui.mood === "error") st.shake = 1.4; if (ui.mood === "happy") { say("Ajoyib! Hammasi bajarildi!", 3); } else say("Hmm, qayta tekshirib ko‘ring.", 3); ui.mood = null;
      if (st.mood === "happy" && st.ride === "none") { st.act = "cheer"; st.actT = 0; st.actDur = 3.2; } }
    if (st.mood !== "normal" && t > st.moodT) st.mood = "normal";
    if (ui.rideClicks !== st.lastRideClicks) { st.lastRideClicks = ui.rideClicks; toggleRide(); }
    if (frozen && !st.wasFrozen) say("Parolingiz maxfiy — ko‘rmayman!", 60);
    if (!frozen && st.wasFrozen) say("Davom etamiz!", 1.8);
    st.wasFrozen = frozen;

    /* ---- harakat mantiqi ---- */
    let moving = 0, runAmt = 0, airU = -1, armMode = "rest", vTarget = 0, yawT = 0;
    const act = st.act;
    if (!frozen) {
      if (st.ride === "none") {
        st.actT += dt;
        if (st.actT >= st.actDur) pickAct();
        const a = st.act;
        vTarget = a === "walk" ? 2.0 * S : a === "run" ? 6 * S : a === "jump" ? 2.4 * S : 0;
        if (a === "jump" || a === "cheer") { airU = (st.actT % 0.78) / 0.78; }
      } else if (st.ride === "toBike") {
        vTarget = 6 * S; st.dir = Math.sign(st.bikeX - st.x) || 1;
        if (Math.abs(st.bikeX - st.x) < S * 0.25) { st.ride = "mount"; st.rideT = 0; st.rideFrom = st.x; st.speed = 0; }
      }
    }
    if (frozen) { st.speed = 0; } else st.speed = smooth(st.speed, vTarget, dt, 9);

    if (st.ride === "none" || st.ride === "toBike") {
      if (!frozen) st.x += st.dir * st.speed * dt;
      if (st.ride === "none") {
        if (st.x < lo) { st.x = lo; st.dir = 1; } else if (st.x > hi) { st.x = hi; st.dir = -1; }
      }
    }
    const a = st.ride === "none" ? st.act : st.ride === "toBike" ? "run" : "";
    moving = clamp(st.speed / (S * 1.2), 0, 1);
    runAmt = clamp((st.speed - 3 * S) / (3 * S), 0, 1);
    const stride = lerp(0.3, 0.5, runAmt);
    if (st.speed > 0.1) st.phase += st.speed * Math.PI / (2 * stride * S) * dt;

    /* ---- velosiped holati ---- */
    let riderX = st.x, riderY = 0, riderLift = 0;
    if (st.ride === "mount") {
      st.rideT += dt; const u = clamp(st.rideT / 0.6, 0, 1);
      riderX = lerp(st.rideFrom, st.bikeX, u); riderLift = lerp(0, RIDE_DY * S, u) + arc(u) * S * 0.9;
      airU = u;
      if (u >= 1) { st.ride = "riding"; st.bikeMode = "ridden"; st.bikeDir = Math.sign(st.bikeX < W / 2 ? 1 : -1) || -1; st.bikeV = 0; say("Vuuu! Sayrga chiqdik!", 3); }
    } else if (st.ride === "riding") {
      if (!frozen) st.bikeV = smooth(st.bikeV, 4.4 * S, dt, 2.2); else st.bikeV = 0;
      st.bikeX += st.bikeDir * st.bikeV * dt;
      if (st.bikeX < lo + S * 0.4) { st.bikeX = lo + S * 0.4; st.bikeDir = 1; } else if (st.bikeX > hi) { st.bikeX = hi; st.bikeDir = -1; }
      riderX = st.bikeX; riderLift = RIDE_DY * S + Math.sin(t * 9) * 0.012 * S * (st.bikeV / (4.4 * S));
    } else if (st.ride === "dismount") {
      st.rideT += dt; const u = clamp(st.rideT / 0.7, 0, 1);
      riderX = lerp(st.rideFrom, st.rideTo, u); riderLift = lerp(RIDE_DY * S, 0, u) + arc(u) * S * 0.9;
      airU = u; st.bikeV = smooth(st.bikeV, 0, dt, 6);
      if (u >= 1) { st.ride = "none"; st.x = st.rideTo; st.dir = st.rideTo < st.bikeX ? -1 : 1; st.speed = 0; st.bikeMode = "returning"; st.lastAct = ""; pickAct(); say("Yana o‘ynaymiz!", 2.2); }
    }
    if (st.ride === "mount" || st.ride === "riding" || st.ride === "dismount") st.x = riderX;

    if (st.bikeMode === "returning") {
      const px = parkX(), d = px - st.bikeX;
      st.bikeDir = Math.sign(d) || 1;
      st.bikeV = smooth(st.bikeV, 3.6 * S, dt, 3);
      st.bikeX += st.bikeDir * Math.min(Math.abs(d), st.bikeV * dt);
      if (Math.abs(d) < 2) { st.bikeX = px; st.bikeMode = "parked"; st.bikeV = 0; }
    }
    const bikeMoving = st.bikeV > 1;
    /* velosiped burilishi: to‘xtab turganda tomoshabinga qaragan */
    const bikeYawT = bikeMoving || st.bikeMode === "ridden" ? st.bikeDir * 1.15 : -1.15;
    st.bikeYaw = smooth(st.bikeYaw, bikeYawT, dt, 7);
    const roll = st.bikeV / (WR * S);
    st.wheelA += st.bikeDir * Math.sign(1) * roll * dt * (Math.cos(st.bikeYaw) >= 0 ? 1 : 1);
    st.crankA += st.bikeV / S * 2.6 * dt * (st.bikeDir || 1) * 1;

    /* ---- yaw ---- */
    if (st.ride === "riding" || st.ride === "mount" || st.ride === "dismount") yawT = st.bikeYaw;
    else if (frozen) yawT = 0;
    else if (st.speed > 0.3 * S) yawT = st.dir * 1.1;
    else if (a === "dance") yawT = Math.sin(t * 3.2) * 0.6;
    else yawT = 0;
    st.yaw = smooth(st.yaw, yawT, dt, frozen ? 14 : 7);
    rig.rotation.y = st.yaw;

    /* ---- sakrash ---- */
    let jumpH = 0, sq = 0;
    if (airU >= 0 && st.ride !== "mount" && st.ride !== "dismount") {
      jumpH = arc(airU) * 1.0;
      sq = Math.max(0, 1 - airU / 0.14) * 0.12 + Math.max(0, (airU - 0.86) / 0.14) * 0.12;
    }
    st.jumpY = frozen ? smooth(st.jumpY, 0, dt, 25) : jumpH * S;
    rig.scale.set(1 + sq * 0.5, 1 - sq + (airU > 0.14 && airU < 0.86 ? 0.05 : 0), 1 + sq * 0.5);

    /* ---- robot ildizi ---- */
    root.position.x = st.x;
    root.position.y = st.ground + (st.ride === "none" || st.ride === "toBike" ? st.jumpY : riderLift);
    shadow.position.y = 0.03 - (root.position.y - st.ground) / S;
    const lift = (root.position.y - st.ground) / S;
    shadow.scale.set(1.7 / (1 + lift * 0.6), 0.34 / (1 + lift * 0.6), 1);
    shadow.material.opacity = clamp(1 - lift * 0.35, 0.3, 1);
    root.position.z = 0;

    /* ---- poza (oyoq / qo‘l maqsadlari) ---- */
    const riding = st.ride === "riding" || st.ride === "mount" || st.ride === "dismount";
    const walkAmt = moving;
    const breathe = Math.sin(t * 2.2) * 0.012;
    let bob = breathe + Math.abs(Math.sin(st.phase)) * 0.05 * walkAmt;
    if (a === "dance" && !frozen) bob = Math.abs(Math.sin(t * 7)) * 0.08;
    if (riding) bob = Math.sin(t * 9) * 0.01 * clamp(st.bikeV / (4 * S), 0, 1);
    body.position.y = bob;
    st.lean = smooth(st.lean, frozen ? 0 : riding ? 0.14 : runAmt * 0.26 + (a === "dance" ? Math.sin(t * 3.5) * 0.06 : 0), dt, 8);
    rig.rotation.x = st.lean;

    /* oyoqlar */
    legs.forEach((L, i) => {
      const s = L.side, ph = st.phase + (s > 0 ? 0 : Math.PI);
      let z = Math.cos(ph) * stride * walkAmt, y = 0.13 + Math.max(0, -Math.sin(ph)) * (0.13 + runAmt * 0.1) * walkAmt;
      let x = s * 0.2;
      if (airU >= 0 && !riding && !frozen) { y = 0.13 + Math.sin(Math.PI * airU) * 0.3; z = 0.12 * s; }
      tgt.set(x, y, z + 0.02);
      polev.set(0, 0.1, 1);
      if (riding) {
        const ang = st.crankA + (s > 0 ? 0 : Math.PI);
        tgt.set(s * 0.17, C_.y - Math.cos(ang) * CR + 0.1 - RIDE_DY, C_.z + Math.sin(ang) * CR + 0.02);
        if (st.ride !== "riding") tgt.set(s * 0.17, C_.y - CR + 0.1 - RIDE_DY, C_.z + 0.02);
        polev.set(0, 0.3, 1);
      }
      solve(L, L.hip, tgt, polev);
      L.end.position.y -= 0.03; L.end.position.z += 0.055;
      L.end.rotation.x = riding ? 0 : 0;
    });
    /* qo‘llar */
    const swing = Math.max(0.0001, walkAmt);
    arms.forEach(A => {
      const s = A.side;
      const ph = st.phase + (s > 0 ? Math.PI : 0);                       // oyoqqa teskari
      let want = V(s * 0.52, 0.6, 0.06);
      if (riding) want.set(s * 0.26, 0.93 - RIDE_DY, 0.41);
      else if (airU >= 0 || a === "cheer") want.set(s * 0.62, 1.78, 0.1);
      else if (a === "dance") want.set(s * (0.58 + Math.sin(t * 7 + s) * 0.08), 1.45 + Math.sin(t * 7 + (s > 0 ? 0 : Math.PI)) * 0.35, 0.12);
      else if (a === "wave" && s > 0) want.set(0.66 + Math.sin(t * 11) * 0.17, 1.72, 0.12);
      else if (walkAmt > 0.02) {
        const y = lerp(0.6, 0.78, runAmt), z = Math.cos(ph) * lerp(0.24, 0.5, runAmt);
        want.set(s * 0.5, lerp(0.6, y, walkAmt), 0.06 + z * walkAmt);
      }
      A.pos.x = smooth(A.pos.x, want.x, dt, 16); A.pos.y = smooth(A.pos.y, want.y, dt, 16); A.pos.z = smooth(A.pos.z, want.z, dt, 16);
    });

    /* ko‘zni yopish — qo‘llar bilan */
    st.coverW = smooth(st.coverW, frozen ? 1 : 0, dt, frozen ? 16 : 7);
    const cw = st.coverW;
    arms.forEach(A => {
      const s = A.side;
      coverT.set(s * 0.19, 1.67 - (riding ? RIDE_DY * 0 : 0), 0.64);
      tgt.copy(A.pos).lerp(coverT, cw < 0.5 ? 2 * cw * cw : 1 - Math.pow(-2 * cw + 2, 2) / 2);
      polev.set(s * 0.45, -0.2, -0.9).lerp(coverPole.set(s * 0.9, -0.6, -0.15), cw);
      solve(A, A.shoulder, tgt, polev);
    });

    /* bosh va ko‘z: sichqoncha harakatiga qarab */
    const hx = st.x, hy = H - (root.position.y + 1.66 * S);
    let px = pointer.x, py = pointer.y;
    if (!pointer.seen || t - pointer.last > 8) { px = W / 2; py = H * 0.35; }
    const dx = px - hx, dy = py - hy;
    const lookYaw = clamp(dx / (Math.max(300, W * 0.28)), -1, 1) * 0.95;
    const lookPitch = clamp(dy / 320, -1, 1) * 0.42;
    let hyT = clamp(lookYaw - st.yaw * 0.85, -1.0, 1.0), hpT = lookPitch;
    if (cw > 0) { hyT = lerp(hyT, 0, cw); hpT = lerp(hpT, 0.1, cw); }
    st.headYaw = smooth(st.headYaw, hyT, dt, 10); st.headPitch = smooth(st.headPitch, hpT, dt, 10);
    st.shake = Math.max(0, st.shake - dt);
    const shakeY = st.shake > 0 ? Math.sin(t * 22) * 0.3 * Math.min(1, st.shake) : 0;
    headPivot.rotation.set(st.headPitch + (a === "dance" ? Math.sin(t * 7) * 0.06 : 0), st.headYaw + shakeY, clamp(-dx / 2500, -0.12, 0.12) * (1 - cw) + (a === "dance" ? Math.sin(t * 3.5) * 0.1 : 0));

    st.eyeX = smooth(st.eyeX, clamp(dx / 260, -1, 1) - st.headYaw * 0.4, dt, 14);
    st.eyeY = smooth(st.eyeY, clamp(-dy / 220, -1, 1) - st.headPitch * 0.6, dt, 14);
    st.blink -= dt;
    if (st.blink <= 0) { st.blinkT = 0.15; st.blink = rand(2.4, 5); }
    st.blinkT = Math.max(0, st.blinkT - dt);
    const openT = (frozen ? 0 : st.blinkT > 0 ? 0.08 : st.mood === "happy" ? 0.7 : 1);
    st.eyeOpen = smooth(st.eyeOpen, openT, dt, frozen ? 30 : 22);
    const eyeCol = st.mood === "error" ? 0xff9aab : 0x7ff0ff;
    matEye.color.setHex(eyeCol); matMouth.color.setHex(eyeCol);
    eyes.forEach(E => {
      E.g.position.x = E.base.x + clamp(st.eyeX, -1, 1) * 0.045;
      E.g.position.y = E.base.y + clamp(st.eyeY, -1, 1) * 0.035;
      E.g.scale.set(1 + (1 - st.eyeOpen) * 0.25, Math.max(0.07, st.eyeOpen), 1);
      E.hl.visible = st.eyeOpen > 0.5;
    });
    const happy = st.mood === "happy", sad = st.mood === "error";
    mouth.rotation.z = sad ? 0 : Math.PI;
    mouth.position.y = sad ? -0.14 : -0.1;
    mouth.scale.set(lerp(mouth.scale.x, happy ? 1.5 : 1, 0.2), lerp(mouth.scale.y, happy ? 1.6 : sad ? 0.7 : 1, 0.2), 1);

    /* antenna, ko‘krak chirog‘i */
    st.antLag = smooth(st.antLag, -st.dir * (st.speed / S) * 0.07, dt, 6);
    antenna.rotation.z = Math.sin(t * 4) * 0.09 + st.antLag;
    matGlow.emissiveIntensity = 1.2 + Math.sin(t * 3) * 0.5;
    bulb.scale.setScalar(0.07 + Math.sin(t * 6) * 0.008);

    /* ---- velosiped joylashuvi ---- */
    bike.position.x = st.bikeX; bike.position.y = st.ground;
    bike.rotation.y = st.bikeYaw;
    wheels.forEach(w => { w.rotation.x = st.wheelA; });
    crank.rotation.x = st.crankA;
    crankArms.forEach(arm => { arm.position.set(arm.userData.s * 0.1, 0, 0); });
    pedals.forEach((p, i) => {
      const s = i === 0 ? -1 : 1, ang = st.crankA + (s > 0 ? 0 : Math.PI);
      p.position.set(s * 0.17, C_.y - Math.cos(ang) * CR, C_.z + Math.sin(ang) * CR);
    });
    crankArms.forEach(arm => { const s = arm.userData.s, ang = st.crankA + (s > 0 ? 0 : Math.PI); arm.rotation.set(0, 0, 0); arm.position.set(s * 0.1, -Math.cos(ang) * CR / 2 - 0, Math.sin(ang) * CR / 2); arm.rotation.x = -ang; });
    crank.rotation.x = 0; crank.position.copy(C_);

    /* bosiladigan maydon va yozuv */
    const bw = 2.3 * S, bh = 1.7 * S;
    bikeBtn.style.transform = `translate(${Math.round(st.bikeX - bw / 2)}px, ${Math.round(H - st.ground - bh + 6)}px)`;
    const wantRide = st.ride === "riding" || st.ride === "mount" || st.ride === "toBike";
    const label = wantRide ? "Velosipeddan tush" : "Velosipedga min";
    if (bikeLabel.textContent !== label) { bikeLabel.textContent = label; bikeBtn.setAttribute("aria-pressed", String(wantRide)); }

    /* gap pufagi */
    const nowS = performance.now() / 1000;
    const show = nowS < st.sayUntil;
    bubble.classList.toggle("show", show);
    if (show) {
      const bx = clamp(st.x - bubbleW / 2, 8, W - bubbleW - 8), by = Math.max(8, H - (root.position.y + 2.95 * S));
      bubble.style.transform = `translate(${Math.round(bx)}px, ${Math.round(by)}px)`;
    }

    renderer.render(scene, camera);
  }

  function toggleRide() {
    if (ui.password) return;
    if (st.ride === "none") {
      st.bikeMode = st.bikeMode === "returning" ? "parked-stop" : st.bikeMode;
      if (st.bikeMode === "parked-stop") { st.bikeMode = "parked"; st.bikeV = 0; }
      st.ride = "toBike"; st.act = "run"; st.actT = 0; st.actDur = 99; say("Hozir minaman!", 2);
    } else if (st.ride === "toBike") {
      st.ride = "none"; st.lastAct = ""; pickAct(); say("Yana o‘ynaymiz!", 2);
    } else if (st.ride === "riding") {
      st.ride = "dismount"; st.rideT = 0; st.rideFrom = st.bikeX;
      const [lo, hi] = bounds();
      const side = st.bikeX > st.W / 2 ? -1 : 1;
      st.rideTo = clamp(st.bikeX + side * 1.8 * st.S, lo, hi);
      st.bikeMode = "ridden";
      say("Tushdim!", 1.8);
    }
  }

  return { resize, update, toggleRide };
}

boot3D();
})();
