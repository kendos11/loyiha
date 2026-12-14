// SecureAuth frontend — C++ Crow API bilan ulangan.
const API_BASE = "https://secureauth-api-7mf7.onrender.com";

const tabs = [...document.querySelectorAll('[data-tab]')];
const forms = [...document.querySelectorAll('.form')];
const notice = document.getElementById('notice');
const successView = document.getElementById('success-view');
const successTitle = document.getElementById('success-title');
const successKicker = document.getElementById('success-kicker');
const successMessage = document.getElementById('success-message');
const successIcon = document.getElementById('success-icon');
const successBack = document.getElementById('success-back');
const tabBar = document.querySelector('.tabs');
const panelHead = document.querySelector('.panel-head');

function showTab(name) {
  successView.hidden = true;
  tabBar.hidden = false;
  panelHead.hidden = false;
  forms.forEach(form => form.classList.toggle('active', form.id === name));
  document.querySelectorAll('.tab').forEach(tab => {
    const active = tab.dataset.tab === name;
    tab.classList.toggle('active', active);
    tab.setAttribute('aria-selected', String(active));
  });
  notice.textContent = '';
  notice.className = 'notice';
}

function showSuccess(kind, username = '') {
  forms.forEach(form => form.classList.remove('active'));
  tabBar.hidden = true;
  panelHead.hidden = true;
  notice.textContent = '';
  notice.className = 'notice';
  successView.hidden = false;
  successIcon.textContent = '✓';

  const messages = {
    register: {
      kicker: 'RO‘YXATDAN O‘TISH YAKUNLANDI',
      title: 'Tabriklaymiz!',
      message: `Hisobingiz muvaffaqiyatli yaratildi${username ? `, ${username}` : ''}. Endi yangi hisobingiz bilan tizimga kirishingiz mumkin.`,
      button: 'Kirish sahifasiga o‘tish'
    },
    login: {
      kicker: 'KIRISH MUVAFFAQIYATLI',
      title: 'Xush kelibsiz!',
      message: `Siz tizimga muvaffaqiyatli kirdingiz${username ? `, ${username}` : ''}. SecureAuth’dan foydalanishingiz mumkin.`,
      button: 'Kirish oynasiga qaytish'
    },
    reset: {
      kicker: 'PAROL YANGILANDI',
      title: 'Hammasi tayyor!',
      message: 'Parolingiz muvaffaqiyatli yangilandi. Endi yangi parolingiz bilan tizimga kirishingiz mumkin.',
      button: 'Kirish sahifasiga qaytish'
    }
  };

  const content = messages[kind];
  successKicker.textContent = content.kicker;
  successTitle.textContent = content.title;
  successMessage.textContent = content.message;
  successBack.textContent = content.button;
}

successBack.addEventListener('click', () => showTab('login'));
tabs.forEach(tab => tab.addEventListener('click', () => showTab(tab.dataset.tab)));

async function send(path, data) {
  const response = await fetch(`${API_BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });

  let result;
  try {
    result = await response.json();
  } catch {
    result = { success: false, message: 'Serverdan noto‘g‘ri javob keldi.' };
  }

  if (!response.ok || !result.success) {
    throw new Error(result.message || 'Xatolik yuz berdi.');
  }
  return result;
}

function bind(formId, path, fields) {
  const form = document.getElementById(formId);
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const button = form.querySelector('.submit');
    button.disabled = true;
    notice.textContent = 'So‘rov yuborilmoqda…';
    notice.className = 'notice';

    const formData = new FormData(form);
    const data = {};
    fields.forEach(field => data[field] = formData.get(field));

    try {
      await send(path, data);
      const username = data.username || '';
      form.reset();
      showSuccess(formId, username);
    } catch (error) {
      notice.textContent = error.message;
      notice.className = 'notice error';
    } finally {
      button.disabled = false;
    }
  });
}

bind('login', '/api/login', ['username', 'password']);
bind('register', '/api/register', ['username', 'password', 'secret_code']);
bind('reset', '/api/password/reset', ['username', 'secret_code', 'new_password']);
