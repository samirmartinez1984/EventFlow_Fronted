// =============================================
// utils.js - Shared Utilities for EventFlow
// =============================================

// ---- Toast Notifications ----
const Toast = {
    show: (message, type = 'info', duration = 4000) => {
        let container = document.getElementById('toast-container');
        if (!container) {
            container = document.createElement('div');
            container.id = 'toast-container';
            document.body.appendChild(container);
        }

        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;

        const icons = { success: '✓', error: '✕', warning: '⚠', info: 'ℹ' };
        toast.innerHTML = `<span class="toast-icon">${icons[type] || icons.info}</span><span class="toast-message">${message}</span>`;

        container.appendChild(toast);
        setTimeout(() => toast.classList.add('toast-show'), 10);
        setTimeout(() => {
            toast.classList.remove('toast-show');
            setTimeout(() => toast.remove(), 300);
        }, duration);
    },
    success: (msg) => Toast.show(msg, 'success'),
    error: (msg) => Toast.show(msg, 'error'),
    warning: (msg) => Toast.show(msg, 'warning'),
    info: (msg) => Toast.show(msg, 'info'),
};

// ---- Modal ----
const Modal = {
    open: (modalId) => {
        const m = document.getElementById(modalId);
        if (m) { m.classList.add('active'); document.body.style.overflow = 'hidden'; }
    },
    close: (modalId) => {
        const m = document.getElementById(modalId);
        if (m) { m.classList.remove('active'); document.body.style.overflow = ''; }
    },
    closeAll: () => {
        document.querySelectorAll('.modal.active').forEach(m => m.classList.remove('active'));
        document.body.style.overflow = '';
    }
};

// ---- Loader ----
const Loader = {
    show: () => {
        let loader = document.getElementById('global-loader');
        if (!loader) {
            loader = document.createElement('div');
            loader.id = 'global-loader';
            loader.innerHTML = `<div class="loader-spinner"></div>`;
            document.body.appendChild(loader);
        }
        loader.classList.add('active');
    },
    hide: () => {
        const loader = document.getElementById('global-loader');
        if (loader) loader.classList.remove('active');
    }
};

// ---- Format Helpers ----
const Format = {
    currency: (val) => {
        const n = parseFloat(val);
        return isNaN(n) ? '$0.00' : `$${n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;
    },

    date: (val) => {
        if (!val) return '-';
        const d = new Date(val);
        return isNaN(d) ? val : d.toLocaleDateString('es-ES', {
            year: 'numeric', month: 'long', day: 'numeric'
        });
    },

    datetime: (val) => {
        if (!val) return '-';
        const d = new Date(val);
        return isNaN(d) ? val : d.toLocaleDateString('es-ES', {
            year: 'numeric', month: 'short', day: 'numeric',
            hour: '2-digit', minute: '2-digit'
        });
    },

    // ISO 8601 for backend
    toISO: (dateStr) => {
        if (!dateStr) return '';
        const d = new Date(dateStr);
        return isNaN(d) ? dateStr : d.toISOString().slice(0, 19);
    }
};

// ---- Validation Helpers ----
const Validate = {
    email: (val) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val),
    required: (val) => val !== null && val !== undefined && String(val).trim() !== '',
    minLen: (val, n) => String(val).trim().length >= n,
    range: (val, min, max) => {
        const n = Number(val);
        return !isNaN(n) && n >= min && n <= max;
    },
    positive: (val) => Number(val) > 0,
    futureDate: (val) => new Date(val) > new Date(),

    form: (rules) => {
        const errors = {};
        for (const [field, { value, checks }] of Object.entries(rules)) {
            for (const check of checks) {
                if (!check.fn(value)) {
                    errors[field] = check.msg;
                    break;
                }
            }
        }
        return errors;
    },

    showErrors: (errors, prefix = '') => {
        // Clear previous
        document.querySelectorAll('.field-error').forEach(e => e.textContent = '');
        document.querySelectorAll('.form-input.invalid').forEach(e => e.classList.remove('invalid'));
        // Set new
        for (const [field, msg] of Object.entries(errors)) {
            const errEl = document.getElementById(`${prefix}${field}-error`);
            const inputEl = document.getElementById(`${prefix}${field}`);
            if (errEl) errEl.textContent = msg;
            if (inputEl) inputEl.classList.add('invalid');
        }
    },

    clearErrors: (prefix = '') => {
        document.querySelectorAll('.field-error').forEach(e => e.textContent = '');
        document.querySelectorAll('.form-input.invalid').forEach(e => e.classList.remove('invalid'));
    }
};

// ---- Table Builder ----
function buildTable(containerId, columns, data, actions = []) {
    const container = document.getElementById(containerId);
    if (!container) return;

    if (!data || data.length === 0) {
        container.innerHTML = `<div class="empty-state"><div class="empty-icon">📭</div><p>No hay datos disponibles</p></div>`;
        return;
    }

    const thead = columns.map(c => `<th>${c.label}</th>`).join('');
    const actHead = actions.length ? '<th>Acciones</th>' : '';

    const tbody = data.map(row => {
        const cells = columns.map(c => {
            let val = c.render ? c.render(row) : (row[c.key] ?? '-');
            return `<td data-label="${c.label}">${val}</td>`;
        }).join('');
        const actCell = actions.length
            ? `<td class="actions-cell">${actions.map(a =>
                `<button class="btn btn-sm ${a.class || 'btn-secondary'}" data-id="${row.id}" onclick="(${a.fn.toString()})(${JSON.stringify(row)})">${a.icon || ''} ${a.label}</button>`
            ).join(' ')}</td>`
            : '';
        return `<tr>${cells}${actCell}</tr>`;
    }).join('');

    container.innerHTML = `
    <table class="data-table">
      <thead><tr>${thead}${actHead}</tr></thead>
      <tbody>${tbody}</tbody>
    </table>
  `;
}

// ---- Confirm Dialog ----
function confirmDialog(message) {
    return new Promise(resolve => {
        const overlay = document.createElement('div');
        overlay.className = 'confirm-overlay';
        overlay.innerHTML = `
      <div class="confirm-box">
        <div class="confirm-icon">⚠️</div>
        <p class="confirm-message">${message}</p>
        <div class="confirm-actions">
          <button class="btn btn-secondary" id="confirm-cancel">Cancelar</button>
          <button class="btn btn-danger" id="confirm-ok">Confirmar</button>
        </div>
      </div>
    `;
        document.body.appendChild(overlay);
        setTimeout(() => overlay.classList.add('active'), 10);

        const remove = () => { overlay.classList.remove('active'); setTimeout(() => overlay.remove(), 300); };
        overlay.querySelector('#confirm-ok').onclick = () => { remove(); resolve(true); };
        overlay.querySelector('#confirm-cancel').onclick = () => { remove(); resolve(false); };
        overlay.addEventListener('click', e => { if (e.target === overlay) { remove(); resolve(false); } });
    });
}

// ---- Nav Builder ----
function buildNav(role) {
    const user = Auth.getUser();
    const navLinks = role === 'ADMIN'
        ? [
            { href: '#dashboard', label: '📊 Dashboard', section: 'dashboard' },
            { href: '#eventos', label: '🎪 Eventos', section: 'eventos' },
            { href: '#tipoboletos', label: '🎫 Tipos de Boletos', section: 'tipoboletos' },
            { href: '#compras', label: '🛒 Compras', section: 'compras' },
        ]
        : [
            { href: '#eventos', label: '🎪 Eventos', section: 'eventos' },
            { href: '#carrito', label: '🛒 Carrito', section: 'carrito' },
            { href: '#miscompras', label: '📋 Mis Compras', section: 'miscompras' },
        ];

    return `
    <nav class="navbar">
      <div class="nav-brand">
        <span class="brand-icon">🎟️</span>
        <span class="brand-name">EventFlow</span>
        ${role === 'ADMIN' ? '<span class="badge-admin">Admin</span>' : ''}
      </div>
      <div class="nav-links" id="nav-links">
        ${navLinks.map(l => `<a href="${l.href}" class="nav-link" data-section="${l.section}">${l.label}</a>`).join('')}
      </div>
      <div class="nav-user">
        <div class="user-info">
          <span class="user-name">${user ? (user.nombre || user.nombres || '') : ''}</span>
          <span class="user-role ${role === 'ADMIN' ? 'role-admin' : 'role-client'}">${role}</span>
        </div>
        <button class="btn btn-outline-sm" onclick="Auth.logout()">⎋ Salir</button>
      </div>
      <button class="nav-toggle" id="nav-toggle" onclick="document.getElementById('nav-links').classList.toggle('open')">☰</button>
    </nav>
  `;
}

// ---- Section Router ----
function showSection(sectionId, allSections) {
    allSections.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.style.display = 'none';
    });
    const target = document.getElementById(sectionId);
    if (target) target.style.display = 'block';

    document.querySelectorAll('.nav-link').forEach(a => {
        a.classList.toggle('active', a.dataset.section === sectionId);
    });
}

window.Toast = Toast;
window.Modal = Modal;
window.Loader = Loader;
window.Format = Format;
window.Validate = Validate;
window.buildTable = buildTable;
window.confirmDialog = confirmDialog;
window.buildNav = buildNav;
window.showSection = showSection;
