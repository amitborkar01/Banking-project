/* ─────────────────────────────────────────
   MyBank — script.js
   Handles: navigation, form validation,
   API calls to Flask backend, toast/alerts
───────────────────────────────────────── */

const API = 'http://127.0.0.1:5000/api';

// ══════════════════════════════════════════
// NAVIGATION
// ══════════════════════════════════════════
const navItems   = document.querySelectorAll('.nav-item');
const sections   = document.querySelectorAll('.section');
const hamburger  = document.getElementById('hamburgerBtn');
const sidebar    = document.getElementById('sidebar');
const overlay    = document.getElementById('sidebarOverlay');

function switchSection(id) {
  sections.forEach(s => s.classList.remove('active'));
  navItems.forEach(n => n.classList.remove('active'));

  const targetSection = document.getElementById(`section-${id}`);
  const targetNav     = document.querySelector(`[data-section="${id}"]`);

  if (targetSection) {
    targetSection.classList.add('active');
    // Re-trigger animation
    targetSection.style.animation = 'none';
    void targetSection.offsetWidth;
    targetSection.style.animation = '';
  }
  if (targetNav) targetNav.classList.add('active');

  // Close sidebar on mobile after selection
  closeSidebar();

  // Reset any result panels
  hideEl('createSuccess');
  hideEl('detailsResult');
}

navItems.forEach(item => {
  item.addEventListener('click', () => switchSection(item.dataset.section));
});

// Hamburger toggle
hamburger.addEventListener('click', () => {
  const open = sidebar.classList.toggle('open');
  overlay.classList.toggle('show', open);
  hamburger.classList.toggle('open', open);
});

function closeSidebar() {
  sidebar.classList.remove('open');
  overlay.classList.remove('show');
  hamburger.classList.remove('open');
}
overlay.addEventListener('click', closeSidebar);

// ══════════════════════════════════════════
// TOAST
// ══════════════════════════════════════════
let toastTimer;
const toast    = document.getElementById('toast');
const toastMsg = document.getElementById('toastMsg');
const toastIcon= document.getElementById('toastIcon');

function showToast(msg, type = 'success') {
  clearTimeout(toastTimer);
  toastMsg.textContent = msg;
  toastIcon.textContent = type === 'success' ? '✓' : '✕';
  toast.className = `toast ${type} show`;
  toastTimer = setTimeout(() => toast.classList.remove('show'), 5000);
}
document.getElementById('toastClose').addEventListener('click', () => toast.classList.remove('show'));

// ══════════════════════════════════════════
// HELPERS
// ══════════════════════════════════════════
function showEl(id)  { document.getElementById(id)?.classList.remove('hidden'); }
function hideEl(id)  { document.getElementById(id)?.classList.add('hidden'); }
function markInvalid(id, msg) {
  const el = document.getElementById(id);
  if (el) el.classList.add('invalid');
  const errEl = document.getElementById(`err-${id}`);
  if (errEl) errEl.textContent = msg;
}
function clearValidity(formEl) {
  formEl.querySelectorAll('input').forEach(i => i.classList.remove('invalid'));
  formEl.querySelectorAll('.field-error').forEach(e => e.textContent = '');
}

function setLoading(btnEl, loaderId, loading) {
  const loader = document.getElementById(loaderId);
  const text   = btnEl.querySelector('.btn-text');
  if (loading) {
    btnEl.disabled = true;
    text?.classList.add('hidden');
    loader?.classList.remove('hidden');
  } else {
    btnEl.disabled = false;
    text?.classList.remove('hidden');
    loader?.classList.add('hidden');
  }
}

async function callApi(endpoint, body) {
  const res  = await fetch(`${API}${endpoint}`, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify(body)
  });
  return res.json();
}

// ══════════════════════════════════════════
// CREATE ACCOUNT
// ══════════════════════════════════════════
document.getElementById('createForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target;
  clearValidity(form);
  hideEl('createSuccess');

  const name  = document.getElementById('c-name').value.trim();
  const age   = document.getElementById('c-age').value.trim();
  const email = document.getElementById('c-email').value.trim();
  const pin   = document.getElementById('c-pin').value.trim();

  let valid = true;

  if (!name) { markInvalid('c-name', 'Name is required.'); valid = false; }
  if (!age || isNaN(age) || +age < 18) {
    markInvalid('c-age', 'You must be at least 18 years old.');
    valid = false;
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    markInvalid('c-email', 'Please enter a valid email.');
    valid = false;
  }
  if (!pin || !/^\d{4}$/.test(pin)) {
    markInvalid('c-pin', 'PIN must be exactly 4 digits.');
    valid = false;
  }
  if (!valid) return;

  const btn = document.getElementById('createBtn');
  setLoading(btn, 'createLoader', true);

  try {
    const data = await callApi('/create', { name, age: +age, email, pin });
    if (data.success) {
      document.getElementById('accountChip').textContent = data.accountNo;
      showEl('createSuccess');
      form.reset();
      showToast('Account created successfully! 🎉', 'success');
    } else {
      showToast(data.message, 'error');
    }
  } catch {
    showToast('Could not connect to server. Make sure the Flask backend is running.', 'error');
  } finally {
    setLoading(btn, 'createLoader', false);
  }
});

// ══════════════════════════════════════════
// DEPOSIT
// ══════════════════════════════════════════
// Quick-amount buttons
document.querySelectorAll('#section-deposit .quick-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.getElementById('d-amount').value = btn.dataset.val;
  });
});

document.getElementById('depositForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target;
  clearValidity(form);

  const acc    = document.getElementById('d-acc').value.trim();
  const pin    = document.getElementById('d-pin').value.trim();
  const amount = document.getElementById('d-amount').value.trim();

  let valid = true;
  if (!acc) { markInvalid('d-acc', 'Account number is required.'); valid = false; }
  if (!pin || !/^\d{4}$/.test(pin)) { markInvalid('d-pin', 'PIN must be 4 digits.'); valid = false; }
  if (!amount || +amount <= 0) { markInvalid('d-amount', 'Enter a valid amount.'); valid = false; }
  if (!valid) return;

  const btn = form.querySelector('.btn');
  setLoading(btn, 'depositLoader', true);

  try {
    const data = await callApi('/deposit', { accountNo: acc, pin, amount: +amount });
    if (data.success) {
      showToast(`${data.message} New balance: ₹${data.balance.toLocaleString('en-IN')}`, 'success');
      form.reset();
    } else {
      showToast(data.message, 'error');
    }
  } catch {
    showToast('Could not connect to server. Make sure the Flask backend is running.', 'error');
  } finally {
    setLoading(btn, 'depositLoader', false);
  }
});

// ══════════════════════════════════════════
// WITHDRAW
// ══════════════════════════════════════════
document.querySelectorAll('#section-withdraw .quick-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.getElementById('w-amount').value = btn.dataset.val;
  });
});

document.getElementById('withdrawForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target;
  clearValidity(form);

  const acc    = document.getElementById('w-acc').value.trim();
  const pin    = document.getElementById('w-pin').value.trim();
  const amount = document.getElementById('w-amount').value.trim();

  let valid = true;
  if (!acc) { markInvalid('w-acc', 'Account number is required.'); valid = false; }
  if (!pin || !/^\d{4}$/.test(pin)) { markInvalid('w-pin', 'PIN must be 4 digits.'); valid = false; }
  if (!amount || +amount <= 0) { markInvalid('w-amount', 'Enter a valid amount.'); valid = false; }
  if (!valid) return;

  const btn = form.querySelector('.btn');
  setLoading(btn, 'withdrawLoader', true);

  try {
    const data = await callApi('/withdraw', { accountNo: acc, pin, amount: +amount });
    if (data.success) {
      showToast(`${data.message} Remaining balance: ₹${data.balance.toLocaleString('en-IN')}`, 'success');
      form.reset();
    } else {
      showToast(data.message, 'error');
    }
  } catch {
    showToast('Could not connect to server. Make sure the Flask backend is running.', 'error');
  } finally {
    setLoading(btn, 'withdrawLoader', false);
  }
});

// ══════════════════════════════════════════
// ACCOUNT DETAILS
// ══════════════════════════════════════════
document.getElementById('detailsForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target;
  clearValidity(form);
  hideEl('detailsResult');

  const acc = document.getElementById('det-acc').value.trim();
  const pin = document.getElementById('det-pin').value.trim();

  let valid = true;
  if (!acc) { markInvalid('det-acc', 'Account number is required.'); valid = false; }
  if (!pin || !/^\d{4}$/.test(pin)) { markInvalid('det-pin', 'PIN must be 4 digits.'); valid = false; }
  if (!valid) return;

  const btn = form.querySelector('.btn');
  setLoading(btn, 'detailsLoader', true);

  try {
    const data = await callApi('/details', { accountNo: acc, pin });
    if (data.success) {
      const d = data.data;
      document.getElementById('res-name').textContent    = d.name;
      document.getElementById('res-age').textContent     = d.age + ' years';
      document.getElementById('res-email').textContent   = d.email;
      document.getElementById('res-acc').textContent     = d.accountNo;
      document.getElementById('res-balance').textContent = `₹${d.balance.toLocaleString('en-IN')}`;
      showEl('detailsResult');
      showToast('Account details loaded.', 'success');
    } else {
      showToast(data.message, 'error');
    }
  } catch {
    showToast('Could not connect to server. Make sure the Flask backend is running.', 'error');
  } finally {
    setLoading(btn, 'detailsLoader', false);
  }
});

// ══════════════════════════════════════════
// UPDATE DETAILS
// ══════════════════════════════════════════
document.getElementById('updateForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target;
  clearValidity(form);

  const acc     = document.getElementById('u-acc').value.trim();
  const pin     = document.getElementById('u-pin').value.trim();
  const newName = document.getElementById('u-name').value.trim();
  const newEmail= document.getElementById('u-email').value.trim();
  const newPin  = document.getElementById('u-newpin').value.trim();

  let valid = true;
  if (!acc) { markInvalid('u-acc', 'Account number is required.'); valid = false; }
  if (!pin || !/^\d{4}$/.test(pin)) { markInvalid('u-pin', 'Current PIN must be 4 digits.'); valid = false; }
  if (newPin && !/^\d{4}$/.test(newPin)) { markInvalid('u-newpin', 'New PIN must be exactly 4 digits.'); valid = false; }
  if (newEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail)) {
    showToast('Please enter a valid new email.', 'error');
    valid = false;
  }
  if (!valid) return;

  if (!newName && !newEmail && !newPin) {
    showToast('Please fill in at least one field to update.', 'error');
    return;
  }

  const btn = form.querySelector('.btn');
  setLoading(btn, 'updateLoader', true);

  try {
    const data = await callApi('/update', { accountNo: acc, pin, newName, newEmail, newPin });
    if (data.success) {
      showToast(data.message, 'success');
      form.reset();
    } else {
      showToast(data.message, 'error');
    }
  } catch {
    showToast('Could not connect to server. Make sure the Flask backend is running.', 'error');
  } finally {
    setLoading(btn, 'updateLoader', false);
  }
});

// ══════════════════════════════════════════
// DELETE ACCOUNT
// ══════════════════════════════════════════
document.getElementById('deleteForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target;
  clearValidity(form);

  const acc = document.getElementById('del-acc').value.trim();
  const pin = document.getElementById('del-pin').value.trim();

  let valid = true;
  if (!acc) { markInvalid('del-acc', 'Account number is required.'); valid = false; }
  if (!pin || !/^\d{4}$/.test(pin)) { markInvalid('del-pin', 'PIN must be 4 digits.'); valid = false; }
  if (!valid) return;

  // Confirm dialog
  const confirmed = confirm(
    `Are you sure you want to permanently delete the account "${acc}"?\n\nThis action CANNOT be undone.`
  );
  if (!confirmed) return;

  const btn = form.querySelector('.btn');
  setLoading(btn, 'deleteLoader', true);

  try {
    const data = await callApi('/delete', { accountNo: acc, pin });
    if (data.success) {
      showToast(data.message, 'success');
      form.reset();
    } else {
      showToast(data.message, 'error');
    }
  } catch {
    showToast('Could not connect to server. Make sure the Flask backend is running.', 'error');
  } finally {
    setLoading(btn, 'deleteLoader', false);
  }
});

// ══════════════════════════════════════════
// Clear invalid state on input
// ══════════════════════════════════════════
document.querySelectorAll('input').forEach(input => {
  input.addEventListener('input', () => {
    input.classList.remove('invalid');
    const errEl = document.getElementById(`err-${input.id}`);
    if (errEl) errEl.textContent = '';
  });
});
