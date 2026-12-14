// SecureAuth frontend — connected to the deployed C++ Crow API.
const API_BASE = "https://secureauth-api-7mf7.onrender.com";

const tabs = [...document.querySelectorAll('[data-tab]')];
const forms = [...document.querySelectorAll('.form')];
const notice = document.getElementById('notice');

function showTab(name) {
  forms.forEach(form => form.classList.toggle('active', form.id === name));
  document.querySelectorAll('.tab').forEach(tab => {
    const active = tab.dataset.tab === name;
    tab.classList.toggle('active', active);
    tab.setAttribute('aria-selected', String(active));
  });
  notice.textContent = '';
  notice.className = 'notice';
}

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
  if (!form) return;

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
      const result = await send(path, data);
      notice.textContent = result.message || 'Amal muvaffaqiyatli bajarildi.';
      notice.className = 'notice';
      form.reset();
      if (formId !== 'login') showTab('login');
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
