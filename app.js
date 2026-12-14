
// GitHub Pages frontend. C++ backend deployed on Render.
const API_BASE = "https://secureauth-api-7mf7.onrender.com";

const tabs = [...document.querySelectorAll('[data-tab]')];
const forms = [...document.querySelectorAll('.form')];
const notice = document.getElementById('notice');

function showTab(name) {
    forms.forEach(f => f.classList.toggle('active', f.id === name));

    document.querySelectorAll('.tab').forEach(t => {
        const active = t.dataset.tab === name;
        t.classList.toggle('active', active);
        t.setAttribute('aria-selected', String(active));
    });

    notice.textContent = '';
    notice.className = 'notice';
}

tabs.forEach(t => t.addEventListener('click', () => showTab(t.dataset.tab)));

async function send(path, data) {
    if (!API_BASE) {
        throw new Error('Backend hali ulanmagan.');
    }

    const r = await fetch(`${API_BASE}${path}`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(data)
    });

    let j;

    try {
        j = await r.json();
    } catch {
        j = {
            success: false,
            message: 'Serverdan noto‘g‘ri javob keldi.'
        };
    }

    if (!r.ok || !j.success) {
        throw new Error(j.message || 'Xatolik yuz berdi.');
    }

    return j;
}

function bind(id, path, fields, successText) {
    document.getElementById(id).addEventListener('submit', async e => {
        e.preventDefault();

        const form = e.currentTarget;
        const button = form.querySelector('.submit');

        button.disabled = true;
        notice.textContent = 'So‘rov yuborilmoqda…';
        notice.className = 'notice';

        const fd = new FormData(form);
        const data = {};

        fields.forEach(k => data[k] = fd.get(k));

        try {
            const result = await send(path, data);

            notice.textContent = result.message || successText;
            notice.className = 'notice';

            form.reset();

            if (id !== 'login') {
                showTab('login');
            }
        } catch (err) {
            notice.textContent = err.message;
            notice.className = 'notice error';
        } finally {
            button.disabled = false;
        }
    });
}

bind(
    'login',
    '/api/login',
    ['username', 'password'],
    'Kirish muvaffaqiyatli.'
);

bind(
    'register',
    '/api/register',
    ['username', 'password', 'secret_code'],
    'Hisob yaratildi.'
);

bind(
    'reset',
    '/api/password/reset',
    ['username', 'secret_code', 'new_password'],
    'Parol yangilandi.'
);
