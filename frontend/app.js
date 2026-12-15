const API_BASE = "https://secureauth-api-7mf7.onrender.com";

const tabs = [...document.querySelectorAll("[data-tab]")];
const forms = [...document.querySelectorAll(".form")];
const notice = document.getElementById("notice");
const successView = document.getElementById("success-view");
const robot = document.getElementById("robot");
const mascotArea = document.getElementById("mascot-area");
const mascotStatus = document.getElementById("mascot-status");
const bikeControl = document.getElementById("bike-control");
const bikeLabel = document.getElementById("bike-label");
const successBack = document.getElementById("success-back");

const headings = {
  login: ["XUSH KELIBSIZ", "Hisobingizga kiring", "Davom etish uchun login va parolingizni kiriting."],
  register: ["YANGI HISOB", "Hisob yarating", "Bir necha qadamda yangi hisobingizni yarating."],
  reset: ["HISOBNI TIKLASH", "Yangi parol o‘rnating", "Username va maxfiy kodingizni kiriting."]
};

let riding = false;
let passwordMode = false;
let playTimer = null;

function robotState(state = "", message = "Men shu yerdaman!") {
  robot.classList.remove("is-password", "is-happy", "is-error", "is-running", "is-playing", "is-riding");
  if (state) robot.classList.add(state);
  mascotArea.classList.toggle("is-riding", riding);
  mascotStatus.textContent = message;
  if (riding && !passwordMode) robot.classList.add("is-riding");
}

function resumeMascot() {
  if (passwordMode) return;
  if (riding) {
    robotState("is-riding", "Vuuu! Sayrga chiqdik!");
  } else {
    robotState("is-playing", "Men shu yerdaman! O‘ynayapman.");
    clearTimeout(playTimer);
    playTimer = setTimeout(() => {
      if (!passwordMode && !riding) robotState("is-running", "Yugur-yugur!");
    }, 2200);
  }
}

function showTab(name) {
  passwordMode = false;
  successView.hidden = true;
  document.querySelector(".tabs").hidden = false;
  forms.forEach(form => form.classList.toggle("active", form.id === name));
  document.querySelectorAll(".tab").forEach(tab => {
    const active = tab.dataset.tab === name;
    tab.classList.toggle("active", active);
    tab.setAttribute("aria-selected", String(active));
  });
  const copy = headings[name] || headings.login;
  document.getElementById("form-kicker").textContent = copy[0];
  document.getElementById("form-title").textContent = copy[1];
  document.getElementById("form-description").textContent = copy[2];
  notice.textContent = "";
  notice.className = "notice";
  resumeMascot();
}

function showSuccess(kind, username = "") {
  passwordMode = false;
  forms.forEach(form => form.classList.remove("active"));
  document.querySelector(".tabs").hidden = true;
  notice.textContent = "";
  notice.className = "notice";
  successView.hidden = false;
  const messages = {
    register: ["RO‘YXATDAN O‘TISH YAKUNLANDI", "Tabriklaymiz!", `Hisobingiz muvaffaqiyatli yaratildi${username ? ", " + username : ""}. Endi yangi hisobingiz bilan tizimga kirishingiz mumkin.`],
    login: ["KIRISH MUVAFFAQIYATLI", "Xush kelibsiz!", `Siz tizimga muvaffaqiyatli kirdingiz${username ? ", " + username : ""}.`],
    reset: ["PAROL YANGILANDI", "Hammasi tayyor!", "Parolingiz muvaffaqiyatli yangilandi. Endi yangi parolingiz bilan tizimga kirishingiz mumkin."]
  };
  const message = messages[kind];
  document.getElementById("success-kicker").textContent = message[0];
  document.getElementById("success-title").textContent = message[1];
  document.getElementById("success-message").textContent = message[2];
  robotState("is-happy", "Ajoyib! Hammasi bajarildi.");
}

successBack.addEventListener("click", () => showTab("login"));
tabs.forEach(tab => tab.addEventListener("click", () => showTab(tab.dataset.tab)));

async function send(path, data) {
  const response = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data)
  });
  let result;
  try {
    result = await response.json();
  } catch {
    result = { success: false, message: "Serverdan noto‘g‘ri javob keldi." };
  }
  if (!response.ok || !result.success) throw new Error(result.message || "Xatolik yuz berdi.");
  return result;
}

function bind(formId, path, fields) {
  const form = document.getElementById(formId);
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const button = form.querySelector(".submit");
    button.disabled = true;
    notice.textContent = "So‘rov yuborilmoqda…";
    notice.className = "notice";
    const formData = new FormData(form);
    const data = {};
    fields.forEach(field => data[field] = formData.get(field));
    try {
      await send(path, data);
      form.reset();
      showSuccess(formId, data.username || "");
    } catch (error) {
      notice.textContent = error.message;
      notice.className = "notice error";
      mascotStatus.textContent = "Hmm, yana bir bor tekshirib ko‘ring.";
      robotState("is-error", "Hmm, yana bir bor tekshirib ko‘ring.");
    } finally {
      button.disabled = false;
    }
  });
}

bind("login", "/api/login", ["username", "password"]);
bind("register", "/api/register", ["username", "password", "secret_code"]);
bind("reset", "/api/password/reset", ["username", "secret_code", "new_password"]);

/* Password focus: robot freezes, closes eyes, and covers them with both hands. */
document.querySelectorAll('input[type="password"]').forEach(input => {
  input.addEventListener("focus", () => {
    passwordMode = true;
    robotState("is-password", "Parolingiz maxfiy — ko‘rmayman!");
  });
  input.addEventListener("blur", () => {
    passwordMode = false;
    resumeMascot();
  });
});

/* Bicycle is a toggle: click once to ride, click again to get off. */
bikeControl.addEventListener("click", () => {
  if (passwordMode) {
    mascotStatus.textContent = "Avval parol maydonidan chiqing!";
    return;
  }
  riding = !riding;
  bikeControl.classList.toggle("is-active", riding);
  bikeLabel.textContent = riding ? "Velosipeddan tush" : "Velosipedga min";
  resumeMascot();
});

/* Pointer parallax: foreground and background layers move at different depths. */
let pointerX = 0, pointerY = 0, framePending = false;
window.addEventListener("pointermove", event => {
  pointerX = event.clientX;
  pointerY = event.clientY;
  if (framePending) return;
  framePending = true;
  requestAnimationFrame(() => {
    const rect = robot.getBoundingClientRect();
    const dx = pointerX - (rect.left + rect.width / 2);
    const dy = pointerY - (rect.top + 45);
    const angle = Math.atan2(dy, dx);
    const distance = Math.min(3.5, Math.hypot(dx, dy) / 100);
    document.querySelectorAll(".eye b").forEach(pupil => {
      pupil.style.transform = `translate(${Math.cos(angle) * distance}px, ${Math.sin(angle) * distance}px)`;
    });
    if (!passwordMode && !riding) {
      robot.querySelector(".head").style.transform =
        `rotate(${Math.max(-7, Math.min(7, dx / 90))}deg) translateY(-1px)`;
    }
    const x = pointerX / innerWidth - .5;
    const y = pointerY / innerHeight - .5;
    document.querySelectorAll(".poly").forEach((shape, index) => {
      const depth = (index % 5 + 1) * 2.2;
      shape.style.translate = `${x * depth * 3}px ${y * depth * 3}px`;
      shape.style.rotate = `${x * (index % 2 ? 5 : -5)}deg`;
    });
    framePending = false;
  });
}, { passive: true });

/* Natural blinking when not hiding behind hands. */
function blink() {
  if (passwordMode) return;
  const eyes = [...document.querySelectorAll(".eye")];
  eyes.forEach(eye => { eye.style.height = "3px"; eye.style.top = "28px"; });
  setTimeout(() => {
    if (!passwordMode) eyes.forEach(eye => { eye.style.height = ""; eye.style.top = ""; });
  }, 150);
}
setInterval(blink, 4200);

showTab("login");
