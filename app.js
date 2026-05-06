// ============================================================
// FIREBASE CONFIG & DATA STORE
// ============================================================
const firebaseConfig = {
  apiKey: "AIzaSyAD1EFv505o5aXlIsDH7jYNMCYH2z0jeZk",
  authDomain: "dish-billing-system.firebaseapp.com",
  projectId: "dish-billing-system",
  storageBucket: "dish-billing-system.firebasestorage.app",
  messagingSenderId: "699959674340",
  appId: "1:699959674340:web:15ffda212637a3b3ceb3f1",
  measurementId: "G-E9R89ZDSQQ"
};

firebase.initializeApp(firebaseConfig);
const firestore = firebase.firestore();

const DB = {
  _cache: {},

  // Synchronous get — reads from cache first, then localStorage fallback
  get(key) {
    if (this._cache[key] !== undefined) return this._cache[key];
    try { return JSON.parse(localStorage.getItem('dbs_'+key) || 'null'); } catch { return null; }
  },

  // Synchronous set — updates cache + localStorage + fires Firestore sync in background
  set(key, val) {
    this._cache[key] = val;
    localStorage.setItem('dbs_'+key, JSON.stringify(val));
    this._syncToFirestore(key, val);
  },

  // Load a collection from Firestore into cache
  async loadFromFirestore(key) {
    try {
      const snapshot = await firestore.collection(key).get();
      if (!snapshot.empty) {
        const data = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id }));
        this._cache[key] = data;
        localStorage.setItem('dbs_'+key, JSON.stringify(data));
        return data;
      }
    } catch (e) {
      console.warn('Firebase read error for ' + key + ':', e.message);
    }
    return null;
  },

  // Sync entire array to Firestore (background, non-blocking)
  async _syncToFirestore(key, dataArray) {
    if (!Array.isArray(dataArray)) return;
    try {
      const colRef = firestore.collection(key);
      const snapshot = await colRef.get();
      const batch = firestore.batch();

      // Delete existing docs
      snapshot.docs.forEach(doc => batch.delete(doc.ref));

      // Write all current items
      dataArray.forEach(item => {
        const docRef = colRef.doc(item.id || ('auto_' + Math.random().toString(36).slice(2)));
        const cleanItem = { ...item };
        batch.set(docRef, cleanItem);
      });

      await batch.commit();
    } catch (e) {
      console.warn('Firebase sync error for ' + key + ':', e.message);
    }
  }
};

// Initialize default data — loads from Firebase first, falls back to defaults
async function initData() {
  const keys = ['packages', 'areas', 'customers', 'bills', 'collections', 'complaints', 'smsLog'];

  // Try loading each collection from Firestore
  for (const key of keys) {
    await DB.loadFromFirestore(key);
  }

  // If no packages exist anywhere, seed default data
  if (!DB.get('packages') || DB.get('packages').length === 0) {
    DB.set('packages', [
      { id: 'pkg1', name: 'বেসিক প্যাকেজ', price: 300, speed: '5 Mbps / ৮০ চ্যানেল', color: 'blue', desc: 'সাধারণ ব্যবহারের জন্য' },
      { id: 'pkg2', name: 'স্ট্যান্ডার্ড প্যাকেজ', price: 500, speed: '10 Mbps / ১২০ চ্যানেল', color: 'green', desc: 'পরিবারের জন্য আদর্শ' },
      { id: 'pkg3', name: 'প্রিমিয়াম প্যাকেজ', price: 800, speed: '20 Mbps / ১৮০ চ্যানেল', color: 'orange', desc: 'সর্বোচ্চ মানের সেবা' },
    ]);
  }
  if (!DB.get('areas') || DB.get('areas').length === 0) {
    DB.set('areas', [
      { id: 'area1', name: 'উত্তর পাড়া', lineman: 'রহিম উদ্দিন', desc: 'উত্তর অংশ' },
      { id: 'area2', name: 'দক্ষিণ পাড়া', lineman: 'করিম সাহেব', desc: 'দক্ষিণ অংশ' },
      { id: 'area3', name: 'পূর্ব পাড়া', lineman: 'রহিম উদ্দিন', desc: 'পূর্ব অংশ' },
    ]);
  }
  if (!DB.get('customers') || DB.get('customers').length === 0) {
    DB.set('customers', [
      { id: 'cust1', name: 'মোঃ আব্দুল করিম', mobile: '01711234567', address: 'বাড়ি-১, উত্তর পাড়া', packageId: 'pkg2', areaId: 'area1', status: 'active', joinDate: '2024-01-15', note: '' },
      { id: 'cust2', name: 'রহিমা বেগম', mobile: '01821234567', address: 'বাড়ি-৫, দক্ষিণ পাড়া', packageId: 'pkg1', areaId: 'area2', status: 'active', joinDate: '2024-02-10', note: '' },
      { id: 'cust3', name: 'মোঃ জামাল হোসেন', mobile: '01912345678', address: 'বাড়ি-১২, পূর্ব পাড়া', packageId: 'pkg3', areaId: 'area3', status: 'active', joinDate: '2023-11-20', note: '' },
      { id: 'cust4', name: 'সালমা আক্তার', mobile: '01611234567', address: 'বাড়ি-৩, উত্তর পাড়া', packageId: 'pkg1', areaId: 'area1', status: 'suspended', joinDate: '2024-03-05', note: 'বকেয়া আছে' },
    ]);
  }
  if (!DB.get('bills') || DB.get('bills').length === 0) {
    const today = new Date();
    const m = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}`;
    const pm = `${today.getFullYear()}-${String(today.getMonth()).padStart(2,'0')}`;
    DB.set('bills', [
      { id: 'bill1', customerId: 'cust1', month: pm, amount: 500, dueDate: `${today.getFullYear()}-${String(today.getMonth()).padStart(2,'0')}-10`, status: 'paid', desc: 'মাসিক বিল', paidDate: new Date(Date.now()-864e5*5).toLocaleDateString('bn-BD') },
      { id: 'bill2', customerId: 'cust2', month: pm, amount: 300, dueDate: `${today.getFullYear()}-${String(today.getMonth()).padStart(2,'0')}-10`, status: 'paid', desc: 'মাসিক বিল', paidDate: new Date(Date.now()-864e5*3).toLocaleDateString('bn-BD') },
      { id: 'bill3', customerId: 'cust3', month: m, amount: 800, dueDate: `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-10`, status: 'unpaid', desc: 'মাসিক বিল', paidDate: null },
      { id: 'bill4', customerId: 'cust4', month: m, amount: 300, dueDate: `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-10`, status: 'unpaid', desc: 'মাসিক বিল', paidDate: null },
      { id: 'bill5', customerId: 'cust1', month: m, amount: 500, dueDate: `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-10`, status: 'unpaid', desc: 'মাসিক বিল', paidDate: null },
    ]);
  }
  if (!DB.get('collections') || DB.get('collections').length === 0) {
    DB.set('collections', [
      { id: 'col1', customerId: 'cust1', billId: 'bill1', amount: 500, method: 'cash', note: '', collector: 'admin', date: new Date(Date.now()-864e5*5).toISOString(), receiptNo: 'RCP-001' },
      { id: 'col2', customerId: 'cust2', billId: 'bill2', amount: 300, method: 'bkash', note: '', collector: 'admin', date: new Date(Date.now()-864e5*3).toISOString(), receiptNo: 'RCP-002' },
    ]);
  }
  if (!DB.get('complaints') || DB.get('complaints').length === 0) {
    DB.set('complaints', [
      { id: 'comp1', customerId: 'cust1', type: 'signal', desc: 'সিগনাল দুর্বল হয়ে যাচ্ছে', priority: 'medium', status: 'open', date: new Date(Date.now()-864e5*2).toISOString() },
      { id: 'comp2', customerId: 'cust3', type: 'connection', desc: 'সংযোগ বিচ্ছিন্ন হয়ে যাচ্ছে', priority: 'high', status: 'inprogress', date: new Date(Date.now()-864e5).toISOString() },
    ]);
  }
  if (!DB.get('smsLog')) DB.set('smsLog', []);
}

// ============================================================
// AUTH — Dynamic login system
// ============================================================

// Get auth config from DB (localStorage), with sane defaults
function getAuthConfig() {
  return DB.get('authConfig') || {
    adminPass: 'admin123',
    linemen: [
      { username: 'lineman', pass: 'line123', name: 'রহিম উদ্দিন', areaId: 'area1' }
    ]
  };
}

let currentUser = null;
let _selectedLoginRole = 'admin';

function setRole(role) {
  _selectedLoginRole = role;
  document.querySelectorAll('.role-tab').forEach(t => t.classList.remove('active'));
  event.target.classList.add('active');
  // Clear fields on role switch
  document.getElementById('loginUser').value = '';
  document.getElementById('loginPass').value = '';
  const hints = {
    admin: 'admin',
    lineman: 'লাইনম্যান ইউজারনেম',
    customer: 'মোবাইল নম্বর (যেমন: 01XXXXXXXXX)'
  };
  document.getElementById('loginUser').placeholder = hints[role] || 'ইউজারনেম লিখুন';
}

function doLogin() {
  const user = document.getElementById('loginUser').value.trim();
  const pass = document.getElementById('loginPass').value;
  const btn = document.getElementById('loginBtn');

  if (!user || !pass) { showToast('ইউজারনেম এবং পাসওয়ার্ড দিন', 'error'); return; }

  const cfg = getAuthConfig();
  let matched = null;

  if (_selectedLoginRole === 'admin') {
    // Admin: fixed username 'admin', password from authConfig
    if (user === 'admin' && pass === cfg.adminPass) {
      matched = { username: 'admin', role: 'admin', name: 'সুপার অ্যাডমিন', avatar: 'অ' };
    }
  } else if (_selectedLoginRole === 'lineman') {
    // Lineman: username & password stored in authConfig.linemen
    const lm = (cfg.linemen || []).find(l => l.username === user && l.pass === pass);
    if (lm) {
      matched = { username: user, role: 'lineman', name: lm.name, avatar: lm.name.charAt(0), areaId: lm.areaId };
    }
  } else if (_selectedLoginRole === 'customer') {
    // Customer: username = mobile number, password = their saved password (default 1234)
    const customers = DB.get('customers') || [];
    const cust = customers.find(c => c.mobile === user);
    if (cust) {
      const custPass = cust.loginPass || '1234';
      if (pass === custPass) {
        matched = { username: user, role: 'customer', name: cust.name, avatar: cust.name.charAt(0), customerId: cust.id };
      } else {
        showToast('ভুল পাসওয়ার্ড। ডিফল্ট পাসওয়ার্ড: 1234', 'error'); return;
      }
    } else {
      showToast('এই মোবাইল নম্বরে কোনো গ্রাহক নেই', 'error'); return;
    }
  }

  if (!matched) { showToast('ভুল ইউজারনেম বা পাসওয়ার্ড', 'error'); return; }

  btn.innerHTML = '<span class="spinner"></span> লগইন হচ্ছে...';
  setTimeout(() => {
    currentUser = matched;
    // ✅ Save session so page refresh keeps user logged in
    sessionStorage.setItem('dbs_session', JSON.stringify(matched));
    document.getElementById('loginPage').style.display = 'none';
    document.getElementById('app').style.display = 'block';
    setupDashboard();
    btn.innerHTML = '🔐 লগইন করুন';
  }, 800);
}

function doLogout() {
  currentUser = null;
  _selectedLoginRole = 'admin';
  // ✅ Clear saved session on explicit logout
  sessionStorage.removeItem('dbs_session');
  document.getElementById('loginPage').style.display = 'flex';
  document.getElementById('app').style.display = 'none';
  document.getElementById('loginUser').value = '';
  document.getElementById('loginPass').value = '';
  document.getElementById('loginUser').placeholder = 'ইউজারনেম লিখুন';
  // Reset role tabs
  document.querySelectorAll('.role-tab').forEach((t, i) => t.classList.toggle('active', i === 0));
  showToast('সফলভাবে লগআউট হয়েছে', 'info');
}

function setupDashboard() {
  const u = currentUser;
  document.getElementById('userAvatar').textContent = u.avatar;
  document.getElementById('userDisplayName').textContent = u.name;
  document.getElementById('userRoleDisplay').textContent = u.role === 'admin' ? 'সুপার অ্যাডমিন' : u.role === 'lineman' ? 'লাইনম্যান' : 'গ্রাহক';

  document.getElementById('adminNav').style.display = u.role === 'admin' ? 'block' : 'none';
  document.getElementById('linemanNav').style.display = u.role === 'lineman' ? 'block' : 'none';
  document.getElementById('customerNav').style.display = u.role === 'customer' ? 'block' : 'none';

  setDate();
  if (u.role === 'admin') { showPage('dashboard'); loadDashboard(); }
  else if (u.role === 'lineman') showPage('lmDashboard');
  else showPage('custDashboard');
}

function setDate() {
  const d = new Date();
  document.getElementById('currentDate').textContent = d.toLocaleDateString('bn-BD', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
}

// ============================================================
// NAVIGATION
// ============================================================
function showPage(pageId) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  const page = document.getElementById('page-' + pageId);
  if (page) page.classList.add('active');

  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  event && event.target && event.target.closest('.nav-item') && event.target.closest('.nav-item').classList.add('active');

  const titles = {
    dashboard: 'ড্যাশবোর্ড', customers: 'গ্রাহক ম্যানেজমেন্ট', billing: 'বিল ম্যানেজমেন্ট',
    collection: 'বিল কালেকশন', packages: 'প্যাকেজ ম্যানেজমেন্ট', areas: 'এরিয়া ম্যানেজমেন্ট',
    sms: 'এসএমএস সার্ভিস', complaints: 'অভিযোগ ম্যানেজমেন্ট', reports: 'রিপোর্ট', settings: 'সেটিংস',
    lmDashboard: 'লাইনম্যান ড্যাশবোর্ড', lmArea: 'আমার এরিয়া', lmCollection: 'বিল সংগ্রহ',
    custDashboard: 'আমার তথ্য', custBills: 'আমার বিল',
  };
  document.getElementById('pageTitle').textContent = titles[pageId] || pageId;
  closeSidebar();

  // Load page data
  const loaders = {
    dashboard: loadDashboard, customers: loadCustomers, billing: loadBills,
    collection: loadCollection, packages: loadPackages, areas: loadAreas,
    complaints: loadComplaints, reports: () => loadReport(),
    lmDashboard: loadLmDashboard, lmArea: loadLmArea, lmCollection: loadLmCollection,
    custDashboard: loadCustDashboard, custBills: loadCustBills,
    sms: loadSmsPage,
  };
  if (loaders[pageId]) loaders[pageId]();
}

function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
  document.getElementById('sidebarOverlay').classList.toggle('open');
}
function closeSidebar() {
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('sidebarOverlay').classList.remove('open');
}

// ============================================================
// DASHBOARD
// ============================================================
function loadDashboard() {
  const customers = DB.get('customers') || [];
  const bills = DB.get('bills') || [];
  const collections = DB.get('collections') || [];

  const activeCustomers = customers.filter(c => c.status === 'active').length;
  const unpaidBills = bills.filter(b => b.status === 'unpaid');
  const pendingAmount = unpaidBills.reduce((s, b) => s + b.amount, 0);
  const today = new Date();
  const curMonth = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}`;
  const monthRevenue = collections.filter(c => c.date.startsWith(curMonth.slice(0,7))).reduce((s,c) => s+c.amount, 0);

  document.getElementById('statTotalCustomers').textContent = activeCustomers;
  document.getElementById('statMonthRevenue').textContent = '৳' + monthRevenue.toLocaleString('bn-BD');
  document.getElementById('statPendingBills').textContent = unpaidBills.length;
  document.getElementById('statPendingAmount').textContent = '৳' + pendingAmount.toLocaleString('bn-BD');
  document.getElementById('totalCustomerBadge').textContent = customers.length;
  document.getElementById('pendingBillBadge').textContent = unpaidBills.length;
  document.getElementById('complaintBadge').textContent = (DB.get('complaints') || []).filter(c => c.status === 'open').length;

  // Bar chart
  renderRevenueChart(collections);

  // Recent activity
  renderRecentActivity(collections, bills);

  // Recent collection table
  const recent = [...collections].reverse().slice(0, 5);
  const tbody = document.getElementById('recentCollectionTable');
  tbody.innerHTML = recent.map(col => {
    const cust = customers.find(c => c.id === col.customerId);
    const pkg = (DB.get('packages') || []).find(p => p.id === cust?.packageId);
    return `<tr>
      <td><strong>${cust?.name || '-'}</strong></td>
      <td>${pkg?.name || '-'}</td>
      <td><strong>৳${col.amount}</strong></td>
      <td>${new Date(col.date).toLocaleDateString('bn-BD')}</td>
      <td><span class="badge badge-success">✅ পরিশোধিত</span></td>
    </tr>`;
  }).join('') || '<tr><td colspan="5"><div class="empty-state"><div class="empty-icon">📭</div><p>কোনো ডেটা নেই</p></div></td></tr>';
}

function renderRevenueChart(collections) {
  const months = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push({ key: `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`, label: d.toLocaleDateString('bn-BD', { month: 'short' }) });
  }
  const data = months.map(m => ({ ...m, total: collections.filter(c => c.date.startsWith(m.key)).reduce((s,c) => s+c.amount, 0) }));
  const max = Math.max(...data.map(d => d.total)) || 1;
  const colors = ['#3182ce','#38a169','#dd6b20','#0f4c81','#f0a500','#e53e3e'];

  document.getElementById('revenueChart').innerHTML = data.map((d, i) => `
    <div class="bar-wrap">
      <div class="bar-value">৳${d.total > 0 ? (d.total/1000).toFixed(1)+'k' : '0'}</div>
      <div class="bar" style="height:${Math.max(4, (d.total/max)*90)}px;background:${colors[i]};" title="${d.label}: ৳${d.total}"></div>
      <div class="bar-label">${d.label}</div>
    </div>`).join('');
}

function renderRecentActivity(collections, bills) {
  const activities = [
    ...collections.slice(-3).map(c => ({ type: 'payment', text: `💰 বিল সংগ্রহ - ৳${c.amount}`, date: c.date })),
    ...bills.filter(b => b.status === 'unpaid').slice(-2).map(b => ({ type: 'bill', text: `🧾 নতুন বিল - ${b.amount}`, date: new Date().toISOString() })),
  ].sort((a,b) => new Date(b.date) - new Date(a.date)).slice(0, 6);

  document.getElementById('recentActivity').innerHTML = activities.map(a => `
    <div style="padding:10px 0;border-bottom:1px solid var(--border);display:flex;justify-content:space-between;align-items:center;">
      <span style="font-size:14px;">${a.text}</span>
      <span style="font-size:12px;color:var(--text-muted);">${new Date(a.date).toLocaleDateString('bn-BD')}</span>
    </div>`).join('') || '<p style="color:var(--text-muted);font-size:14px;text-align:center;padding:20px;">কোনো কার্যক্রম নেই</p>';
}

// ============================================================
// CUSTOMERS
// ============================================================
function loadCustomers() {
  const customers = DB.get('customers') || [];
  const packages = DB.get('packages') || [];
  const areas = DB.get('areas') || [];

  // Populate filters
  const areaFilter = document.getElementById('areaFilter');
  areaFilter.innerHTML = '<option value="">সব এরিয়া</option>' + areas.map(a => `<option value="${a.id}">${a.name}</option>`).join('');
  const pkgFilter = document.getElementById('packageFilter');
  pkgFilter.innerHTML = '<option value="">সব প্যাকেজ</option>' + packages.map(p => `<option value="${p.id}">${p.name}</option>`).join('');

  renderCustomerTable(customers, packages, areas);
}

function filterCustomers() {
  const search = document.getElementById('customerSearch').value.toLowerCase();
  const area = document.getElementById('areaFilter').value;
  const pkg = document.getElementById('packageFilter').value;
  const status = document.getElementById('statusFilter').value;
  let customers = DB.get('customers') || [];
  if (search) customers = customers.filter(c => c.name.includes(search) || c.mobile.includes(search) || c.address.includes(search));
  if (area) customers = customers.filter(c => c.areaId === area);
  if (pkg) customers = customers.filter(c => c.packageId === pkg);
  if (status) customers = customers.filter(c => c.status === status);
  renderCustomerTable(customers, DB.get('packages') || [], DB.get('areas') || []);
}

function renderCustomerTable(customers, packages, areas) {
  document.getElementById('customerCount').textContent = `মোট: ${customers.length}`;
  const statusMap = { active: ['badge-success', 'সক্রিয়'], inactive: ['badge-gray', 'নিষ্ক্রিয়'], suspended: ['badge-danger', 'স্থগিত'] };
  document.getElementById('customerTable').innerHTML = customers.map((c, i) => {
    const pkg = packages.find(p => p.id === c.packageId);
    const area = areas.find(a => a.id === c.areaId);
    const [cls, label] = statusMap[c.status] || ['badge-gray', c.status];
    return `<tr>
      <td>${i+1}</td>
      <td><strong>${c.name}</strong></td>
      <td>${c.mobile}</td>
      <td style="max-width:150px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${c.address}</td>
      <td>${pkg?.name || '-'}</td>
      <td>${area?.name || '-'}</td>
      <td><span class="badge ${cls}">${label}</span></td>
      <td style="white-space:nowrap;">
        <button class="btn btn-sm btn-outline" onclick="editCustomer('${c.id}')">✏️</button>
        <button class="btn btn-sm btn-success" style="margin:0 4px;" onclick="quickCollect('${c.id}')">💰</button>
        <button class="btn btn-sm btn-danger" onclick="deleteCustomer('${c.id}')">🗑️</button>
      </td>
    </tr>`;
  }).join('') || '<tr><td colspan="8"><div class="empty-state"><div class="empty-icon">👤</div><p>কোনো গ্রাহক নেই</p></div></td></tr>';
}

function openAddCustomer() {
  document.getElementById('customerModalTitle').textContent = '➕ নতুন গ্রাহক যোগ করুন';
  document.getElementById('editCustomerId').value = '';
  ['custName','custMobile','custAddress','custNote'].forEach(id => document.getElementById(id).value = '');
  document.getElementById('custStatus').value = 'active';
  document.getElementById('custJoinDate').value = new Date().toISOString().split('T')[0];
  populateSelects();
  openModal('customerModal');
}

function editCustomer(id) {
  const c = (DB.get('customers') || []).find(x => x.id === id);
  if (!c) return;
  document.getElementById('customerModalTitle').textContent = '✏️ গ্রাহক সম্পাদনা';
  document.getElementById('editCustomerId').value = id;
  document.getElementById('custName').value = c.name;
  document.getElementById('custMobile').value = c.mobile;
  document.getElementById('custAddress').value = c.address;
  document.getElementById('custNote').value = c.note || '';
  document.getElementById('custJoinDate').value = c.joinDate;
  document.getElementById('custStatus').value = c.status;
  populateSelects(c.packageId, c.areaId);
  openModal('customerModal');
}

function populateSelects(selPkg = '', selArea = '') {
  const pkgSel = document.getElementById('custPackage');
  pkgSel.innerHTML = (DB.get('packages') || []).map(p => `<option value="${p.id}" ${p.id===selPkg?'selected':''}>${p.name} - ৳${p.price}</option>`).join('');
  const areaSel = document.getElementById('custArea');
  areaSel.innerHTML = (DB.get('areas') || []).map(a => `<option value="${a.id}" ${a.id===selArea?'selected':''}>${a.name}</option>`).join('');
}

function saveCustomer() {
  const name = document.getElementById('custName').value.trim();
  const mobile = document.getElementById('custMobile').value.trim();
  const address = document.getElementById('custAddress').value.trim();
  if (!name || !mobile || !address) { showToast('সব প্রয়োজনীয় তথ্য পূরণ করুন', 'error'); return; }

  const customers = DB.get('customers') || [];
  const editId = document.getElementById('editCustomerId').value;
  const data = {
    id: editId || 'cust' + Date.now(),
    name, mobile, address,
    packageId: document.getElementById('custPackage').value,
    areaId: document.getElementById('custArea').value,
    joinDate: document.getElementById('custJoinDate').value,
    status: document.getElementById('custStatus').value,
    note: document.getElementById('custNote').value,
  };

  if (editId) {
    const idx = customers.findIndex(c => c.id === editId);
    customers[idx] = data;
    showToast('গ্রাহকের তথ্য আপডেট হয়েছে', 'success');
  } else {
    customers.push(data);
    showToast('নতুন গ্রাহক যোগ হয়েছে', 'success');
  }
  DB.set('customers', customers);
  closeModal('customerModal');
  loadCustomers();
}

function deleteCustomer(id) {
  if (!confirm('এই গ্রাহককে মুছে ফেলতে চান?')) return;
  DB.set('customers', (DB.get('customers') || []).filter(c => c.id !== id));
  showToast('গ্রাহক মুছে ফেলা হয়েছে', 'warning');
  loadCustomers();
}

function quickCollect(custId) {
  openCollectBillFor(custId);
}

// ============================================================
// BILLING
// ============================================================
function loadBills() {
  const months = [];
  const now = new Date();
  for (let i = 0; i < 12; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push(`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`);
  }
  const monthFilter = document.getElementById('billMonthFilter');
  monthFilter.innerHTML = '<option value="">সব মাস</option>' + months.map(m => `<option value="${m}">${m}</option>`).join('');
  filterBills();
}

function filterBills() {
  let bills = DB.get('bills') || [];
  const search = document.getElementById('billSearch').value.toLowerCase();
  const status = document.getElementById('billStatusFilter').value;
  const month = document.getElementById('billMonthFilter').value;
  const customers = DB.get('customers') || [];
  const packages = DB.get('packages') || [];

  if (status) bills = bills.filter(b => b.status === status);
  if (month) bills = bills.filter(b => b.month === month);
  if (search) bills = bills.filter(b => {
    const c = customers.find(x => x.id === b.customerId);
    return c?.name.toLowerCase().includes(search) || b.id.includes(search);
  });

  const statusMap = { paid: ['badge-success', '✅ পরিশোধিত'], unpaid: ['badge-danger', '❌ বকেয়া'], partial: ['badge-warning', '⚠️ আংশিক'] };
  document.getElementById('billTable').innerHTML = bills.map(b => {
    const c = customers.find(x => x.id === b.customerId);
    const pkg = packages.find(p => p.id === c?.packageId);
    const [cls, label] = statusMap[b.status] || ['badge-gray', b.status];
    return `<tr>
      <td><strong>${b.id}</strong></td>
      <td>${c?.name || '-'}</td>
      <td>${b.month}</td>
      <td>${pkg?.name || '-'}</td>
      <td><strong>৳${b.amount}</strong></td>
      <td>${b.dueDate}</td>
      <td><span class="badge ${cls}">${label}</span></td>
      <td style="white-space:nowrap;">
        ${b.status === 'unpaid' ? `<button class="btn btn-sm btn-success" onclick="quickCollect('${b.customerId}')">💰 জমা</button>` : ''}
        <button class="btn btn-sm btn-danger" onclick="deleteBill('${b.id}')" style="margin-left:4px;">🗑️</button>
      </td>
    </tr>`;
  }).join('') || '<tr><td colspan="8"><div class="empty-state"><div class="empty-icon">📭</div><p>কোনো বিল নেই</p></div></td></tr>';
}

function generateMonthlyBills() {
  const customers = DB.get('customers') || [];
  const packages = DB.get('packages') || [];
  const bills = DB.get('bills') || [];
  const now = new Date();
  const curMonth = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}`;
  const dueDate = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-10`;
  let count = 0;

  customers.filter(c => c.status === 'active').forEach(c => {
    const existing = bills.find(b => b.customerId === c.id && b.month === curMonth);
    if (!existing) {
      const pkg = packages.find(p => p.id === c.packageId);
      bills.push({ id: 'bill' + Date.now() + Math.random(), customerId: c.id, month: curMonth, amount: pkg?.price || 0, dueDate, status: 'unpaid', desc: 'মাসিক বিল', paidDate: null });
      count++;
    }
  });
  DB.set('bills', bills);
  showToast(`${count}টি মাসিক বিল তৈরি হয়েছে`, 'success');
  filterBills();
}

function openAddBill() {
  const customers = DB.get('customers') || [];
  document.getElementById('billCustomer').innerHTML = customers.map(c => `<option value="${c.id}">${c.name} - ${c.mobile}</option>`).join('');
  document.getElementById('billMonth').value = new Date().toISOString().slice(0, 7);
  document.getElementById('billDueDate').value = new Date().toISOString().split('T')[0];
  fillBillAmount();
  openModal('billModal');
}

function fillBillAmount() {
  const custId = document.getElementById('billCustomer').value;
  const cust = (DB.get('customers') || []).find(c => c.id === custId);
  const pkg = (DB.get('packages') || []).find(p => p.id === cust?.packageId);
  if (pkg) document.getElementById('billAmount').value = pkg.price;
}

function saveBill() {
  const customerId = document.getElementById('billCustomer').value;
  const month = document.getElementById('billMonth').value;
  const amount = parseFloat(document.getElementById('billAmount').value);
  if (!customerId || !month || !amount) { showToast('সব তথ্য পূরণ করুন', 'error'); return; }
  const bills = DB.get('bills') || [];
  bills.push({ id: 'bill' + Date.now(), customerId, month, amount, dueDate: document.getElementById('billDueDate').value, status: 'unpaid', desc: document.getElementById('billDesc').value, paidDate: null });
  DB.set('bills', bills);
  showToast('বিল তৈরি হয়েছে', 'success');
  closeModal('billModal');
  filterBills();
}

function deleteBill(id) {
  if (!confirm('এই বিল মুছে ফেলতে চান?')) return;
  DB.set('bills', (DB.get('bills') || []).filter(b => b.id !== id));
  showToast('বিল মুছে ফেলা হয়েছে', 'warning');
  filterBills();
}

function exportBills() { showToast('এক্সপোর্ট ফিচার Firebase-এ সক্রিয় হবে', 'info'); }

// ============================================================
// COLLECTION
// ============================================================
function loadCollection() {
  const collections = DB.get('collections') || [];
  const customers = DB.get('customers') || [];
  const today = new Date().toISOString().split('T')[0];
  const curMonth = new Date().toISOString().slice(0, 7);

  const todayCol = collections.filter(c => c.date.startsWith(today));
  const monthCol = collections.filter(c => c.date.startsWith(curMonth));

  document.getElementById('todayCollection').textContent = '৳' + todayCol.reduce((s,c) => s+c.amount, 0).toLocaleString('bn-BD');
  document.getElementById('monthCollection').textContent = '৳' + monthCol.reduce((s,c) => s+c.amount, 0).toLocaleString('bn-BD');
  document.getElementById('todayTxCount').textContent = todayCol.length;

  document.getElementById('collectionTable').innerHTML = [...collections].reverse().map(col => {
    const cust = customers.find(c => c.id === col.customerId);
    const methodMap = { cash: 'নগদ 💵', bkash: 'বিকাশ 📱', nagad: 'নগদ 📱', rocket: 'রকেট 🚀', bank: 'ব্যাংক 🏦' };
    return `<tr>
      <td><strong>${col.receiptNo}</strong></td>
      <td>${cust?.name || '-'}</td>
      <td><strong>৳${col.amount}</strong></td>
      <td>${methodMap[col.method] || col.method}</td>
      <td>${col.collector}</td>
      <td>${new Date(col.date).toLocaleString('bn-BD')}</td>
      <td><button class="btn btn-sm btn-outline" onclick="showReceipt('${col.id}')">🧾 রসিদ</button></td>
    </tr>`;
  }).join('') || '<tr><td colspan="7"><div class="empty-state"><div class="empty-icon">💰</div><p>কোনো সংগ্রহ নেই</p></div></td></tr>';
}

function openCollectBill() { openCollectBillFor(''); }

function openCollectBillFor(custId) {
  const customers = DB.get('customers') || [];
  document.getElementById('collectCustomer').innerHTML = customers.map(c => `<option value="${c.id}" ${c.id===custId?'selected':''}>${c.name} - ${c.mobile}</option>`).join('');
  loadCustomerBills();
  openModal('collectModal');
}

function loadCustomerBills() {
  const custId = document.getElementById('collectCustomer').value;
  const bills = (DB.get('bills') || []).filter(b => b.customerId === custId && b.status === 'unpaid');
  const container = document.getElementById('customerBillList');
  if (bills.length === 0) { container.innerHTML = '<p style="color:var(--success);font-size:14px;">✅ কোনো বকেয়া নেই</p>'; return; }
  container.innerHTML = `<div style="background:var(--bg);border-radius:10px;padding:12px;margin-bottom:12px;">
    <p style="font-size:13px;font-weight:600;color:var(--danger);margin-bottom:8px;">⚠️ বকেয়া বিল: ${bills.length}টি</p>
    ${bills.map(b => `<div style="display:flex;justify-content:space-between;font-size:13px;padding:4px 0;border-bottom:1px solid var(--border);">
      <span>${b.month}</span><strong>৳${b.amount}</strong>
    </div>`).join('')}
    <div style="display:flex;justify-content:space-between;font-size:14px;font-weight:700;margin-top:8px;color:var(--primary);">
      <span>মোট বকেয়া</span><span>৳${bills.reduce((s,b)=>s+b.amount,0)}</span>
    </div>
  </div>`;
  document.getElementById('collectAmount').value = bills.reduce((s,b)=>s+b.amount,0);
}

function collectBill() {
  const custId = document.getElementById('collectCustomer').value;
  const amount = parseFloat(document.getElementById('collectAmount').value);
  if (!custId || !amount) { showToast('সব তথ্য পূরণ করুন', 'error'); return; }

  const collections = DB.get('collections') || [];
  const bills = DB.get('bills') || [];
  const receiptNo = 'RCP-' + String(collections.length + 1).padStart(4, '0');
  const colData = { id: 'col' + Date.now(), customerId: custId, billId: null, amount, method: document.getElementById('collectMethod').value, note: document.getElementById('collectNote').value, collector: currentUser.name, date: new Date().toISOString(), receiptNo };

  // Mark bills as paid (most recent first)
  let remaining = amount;
  const custBills = bills.filter(b => b.customerId === custId && b.status === 'unpaid').sort((a,b) => a.month.localeCompare(b.month));
  for (const bill of custBills) {
    if (remaining <= 0) break;
    if (remaining >= bill.amount) { bill.status = 'paid'; bill.paidDate = new Date().toLocaleDateString('bn-BD'); remaining -= bill.amount; }
    else { bill.status = 'partial'; remaining = 0; }
  }

  collections.push(colData);
  DB.set('collections', collections);
  DB.set('bills', bills);
  closeModal('collectModal');
  showToast(`৳${amount} সংগ্রহ সফল! রসিদ: ${receiptNo}`, 'success');
  showReceipt(colData.id);
  loadCollection();
}

function showReceipt(colId) {
  const col = (DB.get('collections') || []).find(c => c.id === colId);
  if (!col) return;
  const cust = (DB.get('customers') || []).find(c => c.id === col.customerId);
  const pkg = (DB.get('packages') || []).find(p => p.id === cust?.packageId);
  const settings = { name: 'XYZ ডিশ নেটওয়ার্ক', mobile: '01XXXXXXXXX' };
  const methodMap = { cash: 'নগদ', bkash: 'বিকাশ', nagad: 'নগদ', rocket: 'রকেট', bank: 'ব্যাংক' };

  document.getElementById('receiptContent').innerHTML = `
    <div class="receipt-header">
      <div style="font-size:28px;">📡</div>
      <h2>${settings.name}</h2>
      <p style="font-size:13px;color:var(--text-muted);">📞 ${settings.mobile}</p>
    </div>
    <hr class="receipt-divider">
    <div class="receipt-row"><span>রসিদ নং:</span><strong>${col.receiptNo}</strong></div>
    <div class="receipt-row"><span>তারিখ:</span><span>${new Date(col.date).toLocaleDateString('bn-BD')}</span></div>
    <div class="receipt-row"><span>সময়:</span><span>${new Date(col.date).toLocaleTimeString('bn-BD')}</span></div>
    <hr class="receipt-divider">
    <div class="receipt-row"><span>গ্রাহকের নাম:</span><strong>${cust?.name || '-'}</strong></div>
    <div class="receipt-row"><span>মোবাইল:</span><span>${cust?.mobile || '-'}</span></div>
    <div class="receipt-row"><span>প্যাকেজ:</span><span>${pkg?.name || '-'}</span></div>
    <div class="receipt-row"><span>পেমেন্ট পদ্ধতি:</span><span>${methodMap[col.method] || col.method}</span></div>
    <div class="receipt-row"><span>সংগ্রহকারী:</span><span>${col.collector}</span></div>
    <hr class="receipt-divider">
    <div class="receipt-row receipt-total"><span>পরিশোধিত পরিমাণ:</span><span>৳${col.amount}</span></div>
    <hr class="receipt-divider">
    <p style="text-align:center;font-size:12px;color:var(--text-muted);margin-top:8px;">ধন্যবাদ আপনাকে! 🙏</p>`;
  openModal('receiptModal');
}

// ============================================================
// PACKAGES
// ============================================================
function loadPackages() {
  const packages = DB.get('packages') || [];
  const customers = DB.get('customers') || [];
  const colors = { blue: '#0f4c81', green: '#38a169', orange: '#dd6b20', red: '#e53e3e' };
  document.getElementById('packageGrid').innerHTML = packages.map(p => {
    const custCount = customers.filter(c => c.packageId === p.id).length;
    return `<div class="stat-card" style="flex-direction:column;align-items:flex-start;border-left:4px solid ${colors[p.color]||colors.blue};">
      <div style="display:flex;justify-content:space-between;width:100%;align-items:center;margin-bottom:12px;">
        <div class="stat-info"><div class="label">${p.name}</div><div class="value" style="color:${colors[p.color]||colors.blue}">৳${p.price}</div></div>
        <div style="font-size:24px;">📦</div>
      </div>
      <p style="font-size:13px;color:var(--text-muted);margin-bottom:8px;">🚀 ${p.speed}</p>
      <p style="font-size:13px;color:var(--text-muted);margin-bottom:12px;">👥 ${custCount} জন গ্রাহক</p>
      <div style="display:flex;gap:8px;">
        <button class="btn btn-sm btn-outline" onclick="editPackage('${p.id}')">✏️ সম্পাদনা</button>
        <button class="btn btn-sm btn-danger" onclick="deletePackage('${p.id}')">🗑️</button>
      </div>
    </div>`;
  }).join('');
}

function openAddPackage() {
  document.getElementById('packageModalTitle').textContent = '➕ নতুন প্যাকেজ';
  document.getElementById('editPackageId').value = '';
  ['pkgName','pkgPrice','pkgSpeed','pkgDesc'].forEach(id => document.getElementById(id).value = '');
  openModal('packageModal');
}

function editPackage(id) {
  const p = (DB.get('packages') || []).find(x => x.id === id);
  if (!p) return;
  document.getElementById('packageModalTitle').textContent = '✏️ প্যাকেজ সম্পাদনা';
  document.getElementById('editPackageId').value = id;
  document.getElementById('pkgName').value = p.name;
  document.getElementById('pkgPrice').value = p.price;
  document.getElementById('pkgSpeed').value = p.speed;
  document.getElementById('pkgDesc').value = p.desc;
  document.getElementById('pkgColor').value = p.color || 'blue';
  openModal('packageModal');
}

function savePackage() {
  const name = document.getElementById('pkgName').value.trim();
  const price = parseFloat(document.getElementById('pkgPrice').value);
  if (!name || !price) { showToast('নাম ও মূল্য পূরণ করুন', 'error'); return; }
  const packages = DB.get('packages') || [];
  const editId = document.getElementById('editPackageId').value;
  const data = { id: editId || 'pkg'+Date.now(), name, price, speed: document.getElementById('pkgSpeed').value, desc: document.getElementById('pkgDesc').value, color: document.getElementById('pkgColor').value };
  if (editId) { const i = packages.findIndex(p => p.id === editId); packages[i] = data; } else packages.push(data);
  DB.set('packages', packages);
  showToast('প্যাকেজ সেভ হয়েছে', 'success');
  closeModal('packageModal');
  loadPackages();
}

function deletePackage(id) {
  if (!confirm('এই প্যাকেজ মুছে ফেলতে চান?')) return;
  DB.set('packages', (DB.get('packages') || []).filter(p => p.id !== id));
  showToast('প্যাকেজ মুছে ফেলা হয়েছে', 'warning');
  loadPackages();
}

// ============================================================
// AREAS
// ============================================================
function loadAreas() {
  const areas = DB.get('areas') || [];
  const customers = DB.get('customers') || [];
  document.getElementById('areaGrid').innerHTML = areas.map(a => {
    const custCount = customers.filter(c => c.areaId === a.id).length;
    const activeCount = customers.filter(c => c.areaId === a.id && c.status === 'active').length;
    return `<div class="stat-card blue" style="flex-direction:column;align-items:flex-start;">
      <div style="display:flex;justify-content:space-between;width:100%;margin-bottom:12px;">
        <div><div class="stat-info"><div class="label">এরিয়া</div><div class="value" style="font-size:20px;">${a.name}</div></div></div>
        <div style="font-size:28px;">🗺️</div>
      </div>
      <p style="font-size:13px;color:var(--text-muted);">🔧 লাইনম্যান: ${a.lineman || 'নির্ধারিত নয়'}</p>
      <p style="font-size:13px;color:var(--text-muted);margin:4px 0;">👥 মোট গ্রাহক: ${custCount}</p>
      <p style="font-size:13px;color:var(--success);">✅ সক্রিয়: ${activeCount}</p>
      <div style="display:flex;gap:8px;margin-top:12px;">
        <button class="btn btn-sm btn-outline" onclick="editArea('${a.id}')">✏️ সম্পাদনা</button>
        <button class="btn btn-sm btn-danger" onclick="deleteArea('${a.id}')">🗑️</button>
      </div>
    </div>`;
  }).join('');
}

function openAddArea() {
  document.getElementById('areaModalTitle').textContent = '➕ নতুন এরিয়া';
  document.getElementById('editAreaId').value = '';
  ['areaName','areaDesc'].forEach(id => document.getElementById(id).value = '');
  openModal('areaModal');
}

function editArea(id) {
  const a = (DB.get('areas') || []).find(x => x.id === id);
  if (!a) return;
  document.getElementById('areaModalTitle').textContent = '✏️ এরিয়া সম্পাদনা';
  document.getElementById('editAreaId').value = id;
  document.getElementById('areaName').value = a.name;
  document.getElementById('areaLineman').value = a.lineman || '';
  document.getElementById('areaDesc').value = a.desc;
  openModal('areaModal');
}

function saveArea() {
  const name = document.getElementById('areaName').value.trim();
  if (!name) { showToast('এরিয়ার নাম দিন', 'error'); return; }
  const areas = DB.get('areas') || [];
  const editId = document.getElementById('editAreaId').value;
  const data = { id: editId || 'area'+Date.now(), name, lineman: document.getElementById('areaLineman').value, desc: document.getElementById('areaDesc').value };
  if (editId) { const i = areas.findIndex(a => a.id === editId); areas[i] = data; } else areas.push(data);
  DB.set('areas', areas);
  showToast('এরিয়া সেভ হয়েছে', 'success');
  closeModal('areaModal');
  loadAreas();
}

function deleteArea(id) {
  if (!confirm('এই এরিয়া মুছে ফেলতে চান?')) return;
  DB.set('areas', (DB.get('areas') || []).filter(a => a.id !== id));
  showToast('এরিয়া মুছে ফেলা হয়েছে', 'warning');
  loadAreas();
}

// ============================================================
// SMS
// ============================================================
function loadSmsPage() {
  updateSmsRecipientCount();
  const smsLog = [...(DB.get('smsLog') || [])].reverse();
  document.getElementById('smsHistory').innerHTML = smsLog.length ? smsLog.map(s => `
    <div style="border:1px solid var(--border);border-radius:10px;padding:12px;margin-bottom:12px;">
      <div style="display:flex;justify-content:space-between;margin-bottom:6px;">
        <span class="badge badge-success">✅ পাঠানো হয়েছে</span>
        <span style="font-size:12px;color:var(--text-muted);">${new Date(s.date).toLocaleString('bn-BD')}</span>
      </div>
      <p style="font-size:13px;color:var(--text-muted);">প্রাপক: ${s.count} জন</p>
      <p style="font-size:14px;margin-top:6px;">${s.message.substring(0,100)}${s.message.length > 100 ? '...' : ''}</p>
    </div>`).join('') : '<div class="empty-state"><div class="empty-icon">📱</div><p>কোনো এসএমএস ইতিহাস নেই</p></div>';
}

function loadSmsTemplate() {
  const templates = {
    due: 'প্রিয় গ্রাহক, আপনার [মাস] মাসের বিল [পরিমাণ] টাকা বকেয়া আছে। অনুগ্রহ করে দ্রুত পরিশোধ করুন। - XYZ ডিশ নেটওয়ার্ক',
    offer: 'বিশেষ অফার! আমাদের প্রিমিয়াম প্যাকেজে যোগ দিন এবং ১ মাস বিনামূল্যে পান। এখনই কল করুন: 01XXXXXXXXX',
    disconnect: 'সতর্কতা: আপনার বকেয়া বিল পরিশোধ না করলে ৭ দিনের মধ্যে সংযোগ বিচ্ছিন্ন করা হবে।',
    welcome: 'স্বাগতম! XYZ ডিশ নেটওয়ার্কে আপনাকে স্বাগত জানাই। আমাদের সেবা নিন এবং আনন্দ উপভোগ করুন।',
  };
  const t = document.getElementById('smsTemplate').value;
  if (templates[t]) { document.getElementById('smsText').value = templates[t]; updateSmsPreview(); }
}

function updateSmsPreview() {
  const text = document.getElementById('smsText').value;
  document.getElementById('smsCharCount').textContent = `${text.length} / ১৬০ অক্ষর`;
}

function updateSmsRecipientCount() {
  const type = document.getElementById('smsRecipient').value;
  const customers = DB.get('customers') || [];
  let count = 0;
  if (type === 'all') count = customers.length;
  else if (type === 'unpaid') {
    const bills = DB.get('bills') || [];
    count = new Set(bills.filter(b => b.status === 'unpaid').map(b => b.customerId)).size;
  } else if (type === 'area') count = Math.floor(customers.length / 2);
  else count = 1;
  document.getElementById('smsRecipientCount').textContent = `প্রাপক: ${count} জন`;
}

function sendSMS() {
  const text = document.getElementById('smsText').value.trim();
  if (!text) { showToast('বার্তা লিখুন', 'error'); return; }
  const type = document.getElementById('smsRecipient').value;
  const customers = DB.get('customers') || [];
  let count = type === 'all' ? customers.length : type === 'unpaid' ? Math.floor(customers.length/2) : 1;
  const smsLog = DB.get('smsLog') || [];
  smsLog.push({ message: text, count, date: new Date().toISOString(), type });
  DB.set('smsLog', smsLog);
  document.getElementById('smsText').value = '';
  showToast(`${count} জনকে এসএমএস পাঠানো হয়েছে (সিমুলেটেড)`, 'success');
  loadSmsPage();
}

// ============================================================
// COMPLAINTS
// ============================================================
function loadComplaints() {
  const complaints = DB.get('complaints') || [];
  const customers = DB.get('customers') || [];
  let filtered = complaints;
  const statusFilter = document.getElementById('complaintStatusFilter').value;
  if (statusFilter) filtered = filtered.filter(c => c.status === statusFilter);

  const statusMap = { open: ['badge-danger', '🔴 খোলা'], inprogress: ['badge-warning', '🟡 প্রক্রিয়াধীন'], resolved: ['badge-success', '🟢 সমাধান'] };
  const typeMap = { signal: 'সিগনাল সমস্যা', billing: 'বিলিং সমস্যা', connection: 'সংযোগ সমস্যা', service: 'সেবা সমস্যা', other: 'অন্যান্য' };

  document.getElementById('complaintTable').innerHTML = filtered.map((c, i) => {
    const cust = customers.find(x => x.id === c.customerId);
    const [cls, label] = statusMap[c.status] || ['badge-gray', c.status];
    return `<tr>
      <td>${i+1}</td>
      <td>${cust?.name || '-'}</td>
      <td>${typeMap[c.type] || c.type}</td>
      <td style="max-width:200px;">${c.desc.substring(0, 60)}${c.desc.length>60?'...':''}</td>
      <td>${new Date(c.date).toLocaleDateString('bn-BD')}</td>
      <td><span class="badge ${cls}">${label}</span></td>
      <td style="white-space:nowrap;">
        ${c.status !== 'resolved' ? `<button class="btn btn-sm btn-success" onclick="resolveComplaint('${c.id}')">✅ সমাধান</button>` : ''}
        <button class="btn btn-sm btn-danger" onclick="deleteComplaint('${c.id}')" style="margin-left:4px;">🗑️</button>
      </td>
    </tr>`;
  }).join('') || '<tr><td colspan="7"><div class="empty-state"><div class="empty-icon">🔔</div><p>কোনো অভিযোগ নেই</p></div></td></tr>';
}

function filterComplaints() { loadComplaints(); }

function openAddComplaint() {
  const customers = DB.get('customers') || [];
  document.getElementById('complaintCustomer').innerHTML = customers.map(c => `<option value="${c.id}">${c.name} - ${c.mobile}</option>`).join('');
  openModal('complaintModal');
}

function saveComplaint() {
  const custId = document.getElementById('complaintCustomer').value;
  const desc = document.getElementById('complaintDesc').value.trim();
  if (!desc) { showToast('বিবরণ লিখুন', 'error'); return; }
  const complaints = DB.get('complaints') || [];
  complaints.push({ id: 'comp'+Date.now(), customerId: custId, type: document.getElementById('complaintType').value, desc, priority: document.getElementById('complaintPriority').value, status: 'open', date: new Date().toISOString() });
  DB.set('complaints', complaints);
  showToast('অভিযোগ দায়ের হয়েছে', 'success');
  closeModal('complaintModal');
  loadComplaints();
  updateNotificationPanel();
}

function resolveComplaint(id) {
  const complaints = DB.get('complaints') || [];
  const c = complaints.find(x => x.id === id);
  if (c) { c.status = 'resolved'; DB.set('complaints', complaints); showToast('অভিযোগ সমাধান চিহ্নিত করা হয়েছে', 'success'); loadComplaints(); updateNotificationPanel(); }
}

function deleteComplaint(id) {
  DB.set('complaints', (DB.get('complaints') || []).filter(c => c.id !== id));
  showToast('অভিযোগ মুছে ফেলা হয়েছে', 'warning');
  loadComplaints();
  updateNotificationPanel();
}

// ============================================================
// REPORTS
// ============================================================
function loadReport() {
  const type = document.getElementById('reportType').value;
  const customers = DB.get('customers') || [];
  const bills = DB.get('bills') || [];
  const collections = DB.get('collections') || [];
  const packages = DB.get('packages') || [];
  const areas = DB.get('areas') || [];

  let html = '';

  if (type === 'monthly') {
    const months = {};
    collections.forEach(c => {
      const m = c.date.slice(0, 7);
      months[m] = (months[m] || 0) + c.amount;
    });
    html = `<div class="report-grid">
      ${Object.entries(months).slice(-6).map(([m, total]) => `
        <div class="report-card">
          <div class="r-label">📅 ${m}</div>
          <div class="r-value">৳${total.toLocaleString('bn-BD')}</div>
          <div class="r-sub">মোট সংগ্রহ</div>
        </div>`).join('')}
    </div>
    <div class="card"><div class="card-header"><span class="card-title">📊 মাসিক আয়ের বিস্তারিত</span></div>
    <div class="table-container"><table><thead><tr><th>মাস</th><th>মোট সংগ্রহ</th><th>লক্ষ্যমাত্রা</th><th>অগ্রগতি</th></tr></thead><tbody>
    ${Object.entries(months).slice(-6).map(([m, total]) => {
      const target = customers.filter(c => c.status === 'active').reduce((s, c) => { const p = packages.find(x => x.id === c.packageId); return s + (p?.price || 0); }, 0);
      const pct = target ? Math.min(100, Math.round(total/target*100)) : 0;
      return `<tr><td>${m}</td><td><strong>৳${total.toLocaleString('bn-BD')}</strong></td><td>৳${target.toLocaleString('bn-BD')}</td><td>
        <div style="display:flex;align-items:center;gap:8px;">
          <div class="progress" style="flex:1;"><div class="progress-bar ${pct>=100?'green':pct>=60?'orange':'red'}" style="width:${pct}%"></div></div>
          <span style="font-size:13px;font-weight:600;">${pct}%</span>
        </div></td></tr>`;
    }).join('')}
    </tbody></table></div></div>`;
  }
  else if (type === 'unpaid') {
    const unpaid = bills.filter(b => b.status === 'unpaid');
    html = `<div class="report-grid">
      <div class="report-card"><div class="r-label">মোট বকেয়া বিল</div><div class="r-value">${unpaid.length}</div></div>
      <div class="report-card"><div class="r-label">মোট বকেয়া পরিমাণ</div><div class="r-value">৳${unpaid.reduce((s,b)=>s+b.amount,0).toLocaleString('bn-BD')}</div></div>
    </div>
    <div class="card"><div class="card-header"><span class="card-title">⚠️ বকেয়া গ্রাহকের তালিকা</span></div>
    <div class="table-container"><table><thead><tr><th>গ্রাহক</th><th>মোবাইল</th><th>প্যাকেজ</th><th>বকেয়া বিল</th><th>মোট পরিমাণ</th></tr></thead><tbody>
    ${customers.map(c => {
      const cBills = unpaid.filter(b => b.customerId === c.id);
      if (!cBills.length) return '';
      const pkg = packages.find(p => p.id === c.packageId);
      return `<tr><td><strong>${c.name}</strong></td><td>${c.mobile}</td><td>${pkg?.name||'-'}</td><td>${cBills.length}</td><td><strong style="color:var(--danger)">৳${cBills.reduce((s,b)=>s+b.amount,0)}</strong></td></tr>`;
    }).filter(Boolean).join('')}
    </tbody></table></div></div>`;
  }
  else if (type === 'area') {
    html = `<div class="report-grid">
    ${areas.map(a => {
      const aC = customers.filter(c => c.areaId === a.id);
      const aBills = bills.filter(b => aC.some(c => c.id === b.customerId) && b.status === 'unpaid');
      const aCol = collections.filter(col => aC.some(c => c.id === col.customerId));
      return `<div class="report-card">
        <div class="r-label">🗺️ ${a.name}</div>
        <div class="r-value">${aC.length}</div>
        <div class="r-sub">গ্রাহক | বকেয়া: ${aBills.length} | আয়: ৳${aCol.reduce((s,c)=>s+c.amount,0)}</div>
      </div>`;
    }).join('')}
    </div>`;
  }
  else {
    const today = new Date().toISOString().split('T')[0];
    const todayCol = collections.filter(c => c.date.startsWith(today));
    html = `<div class="report-grid">
      <div class="report-card"><div class="r-label">আজকের সংগ্রহ</div><div class="r-value">৳${todayCol.reduce((s,c)=>s+c.amount,0).toLocaleString('bn-BD')}</div></div>
      <div class="report-card"><div class="r-label">আজকের ট্রানজেকশন</div><div class="r-value">${todayCol.length}</div></div>
    </div>`;
  }

  document.getElementById('reportContent').innerHTML = html;
}

function printReport() { window.print(); }

// ============================================================
// LINEMAN
// ============================================================
function loadLmDashboard() {
  const customers = DB.get('customers') || [];
  const bills = DB.get('bills') || [];
  const collections = DB.get('collections') || [];
  const today = new Date().toISOString().split('T')[0];
  const myArea = 'area1'; // Lineman's assigned area

  const myCustomers = customers.filter(c => c.areaId === myArea);
  const todayCol = collections.filter(c => c.date.startsWith(today) && myCustomers.some(mc => mc.id === c.customerId));
  const pendingCustomers = myCustomers.filter(c => bills.some(b => b.customerId === c.id && b.status === 'unpaid'));

  document.getElementById('lmTodayCollection').textContent = '৳' + todayCol.reduce((s,c)=>s+c.amount,0).toLocaleString('bn-BD');
  document.getElementById('lmCustomerCount').textContent = myCustomers.length;
  document.getElementById('lmPendingCount').textContent = pendingCustomers.length;

  const packages = DB.get('packages') || [];
  document.getElementById('lmPendingTable').innerHTML = pendingCustomers.map(c => {
    const pkg = packages.find(p => p.id === c.packageId);
    const cBills = bills.filter(b => b.customerId === c.id && b.status === 'unpaid');
    return `<tr>
      <td><strong>${c.name}</strong></td>
      <td>${c.mobile}</td>
      <td>${pkg?.name || '-'}</td>
      <td><strong style="color:var(--danger)">৳${cBills.reduce((s,b)=>s+b.amount,0)}</strong></td>
      <td><button class="btn btn-sm btn-success" onclick="quickCollect('${c.id}')">💰 জমা</button></td>
    </tr>`;
  }).join('') || '<tr><td colspan="5"><div class="empty-state"><div class="empty-icon">✅</div><p>কোনো বকেয়া নেই</p></div></td></tr>';
}

function loadLmArea() {
  const areas = DB.get('areas') || [];
  const customers = DB.get('customers') || [];
  document.getElementById('lmAreaContent').innerHTML = areas.map(a => {
    const ac = customers.filter(c => c.areaId === a.id);
    return `<div class="lineman-area-card">
      <div class="area-title">🗺️ ${a.name}</div>
      <div class="area-stats">
        <div class="area-stat">👥 মোট গ্রাহক: <strong>${ac.length}</strong></div>
        <div class="area-stat">✅ সক্রিয়: <strong>${ac.filter(c=>c.status==='active').length}</strong></div>
        <div class="area-stat">🔧 লাইনম্যান: <strong>${a.lineman||'নির্ধারিত নয়'}</strong></div>
      </div>
    </div>`;
  }).join('');
}

function loadLmCollection() {
  const collections = DB.get('collections') || [];
  const customers = DB.get('customers') || [];
  const today = new Date().toISOString().split('T')[0];
  const todayCol = collections.filter(c => c.date.startsWith(today));
  document.getElementById('lmCollectionTable').innerHTML = todayCol.map(col => {
    const cust = customers.find(c => c.id === col.customerId);
    return `<tr>
      <td><strong>${cust?.name || '-'}</strong></td>
      <td>৳${col.amount}</td>
      <td>${col.method}</td>
      <td>${new Date(col.date).toLocaleTimeString('bn-BD')}</td>
      <td><button class="btn btn-sm btn-outline" onclick="showReceipt('${col.id}')">🧾</button></td>
    </tr>`;
  }).join('') || '<tr><td colspan="5"><div class="empty-state"><div class="empty-icon">💰</div><p>আজকে কোনো সংগ্রহ নেই</p></div></td></tr>';
}

// ============================================================
// CUSTOMER PORTAL
// ============================================================
function loadCustDashboard() {
  const custId = currentUser.customerId;
  const cust = (DB.get('customers') || []).find(c => c.id === custId);
  const pkg = (DB.get('packages') || []).find(p => p.id === cust?.packageId);
  const area = (DB.get('areas') || []).find(a => a.id === cust?.areaId);
  const bills = (DB.get('bills') || []).filter(b => b.customerId === custId);
  const unpaid = bills.filter(b => b.status === 'unpaid');

  document.getElementById('custInfo').innerHTML = `
    <div class="stats-grid">
      <div class="stat-card blue"><div class="stat-icon blue">👤</div><div class="stat-info"><div class="label">আমার প্যাকেজ</div><div class="value" style="font-size:18px;">${pkg?.name||'-'}</div><div class="change">৳${pkg?.price||0}/মাস</div></div></div>
      <div class="stat-card ${unpaid.length?'red':'green'}"><div class="stat-icon ${unpaid.length?'red':'green'}">${unpaid.length?'⚠️':'✅'}</div><div class="stat-info"><div class="label">বকেয়া বিল</div><div class="value">${unpaid.length}</div><div class="change ${unpaid.length?'down':''}">${unpaid.length?'পরিশোধ করুন':'সব ক্লিয়ার'}</div></div></div>
    </div>
    <div class="card"><div class="card-header"><span class="card-title">👤 আমার তথ্য</span></div>
    <div class="card-body">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;">
        <div><p style="color:var(--text-muted);font-size:13px;">নাম</p><p style="font-weight:600;">${cust?.name||'-'}</p></div>
        <div><p style="color:var(--text-muted);font-size:13px;">মোবাইল</p><p style="font-weight:600;">${cust?.mobile||'-'}</p></div>
        <div><p style="color:var(--text-muted);font-size:13px;">ঠিকানা</p><p style="font-weight:600;">${cust?.address||'-'}</p></div>
        <div><p style="color:var(--text-muted);font-size:13px;">এরিয়া</p><p style="font-weight:600;">${area?.name||'-'}</p></div>
        <div><p style="color:var(--text-muted);font-size:13px;">সংযোগের তারিখ</p><p style="font-weight:600;">${cust?.joinDate||'-'}</p></div>
        <div><p style="color:var(--text-muted);font-size:13px;">স্ট্যাটাস</p><p><span class="badge badge-success">সক্রিয়</span></p></div>
      </div>
    </div></div>`;
}

function loadCustBills() {
  const custId = currentUser.customerId;
  const bills = (DB.get('bills') || []).filter(b => b.customerId === custId);
  const statusMap = { paid: ['badge-success', '✅ পরিশোধিত'], unpaid: ['badge-danger', '❌ বকেয়া'], partial: ['badge-warning', '⚠️ আংশিক'] };
  document.getElementById('custBillTable').innerHTML = [...bills].reverse().map(b => {
    const [cls, label] = statusMap[b.status] || ['badge-gray', b.status];
    return `<tr>
      <td>${b.month}</td>
      <td><strong>৳${b.amount}</strong></td>
      <td>${b.dueDate}</td>
      <td><span class="badge ${cls}">${label}</span></td>
      <td>${b.paidDate ? `<span style="font-size:13px;color:var(--success);">${b.paidDate}</span>` : '-'}</td>
    </tr>`;
  }).join('') || '<tr><td colspan="5"><div class="empty-state"><div class="empty-icon">🧾</div><p>কোনো বিল নেই</p></div></td></tr>';
}

// ============================================================
// SETTINGS
// ============================================================
function saveSettings() { showToast('সেটিংস সেভ হয়েছে', 'success'); }
function saveFirebaseConfig() { showToast('Firebase কনফিগ সেভ হয়েছে! পেজ রিলোড করুন।', 'success'); }

// Switch between settings tabs
function switchSettingsTab(tab) {
  ['office', 'users', 'firebase'].forEach(t => {
    document.getElementById('stab-content-' + t).style.display = t === tab ? 'block' : 'none';
    document.getElementById('stab-' + t).classList.toggle('active', t === tab);
  });
  if (tab === 'users') loadSettingsUsers();
}

// Load the users settings tab
function loadSettingsUsers() {
  const cfg = getAuthConfig();
  const areas = DB.get('areas') || [];

  // Populate lineman dropdown
  const sel = document.getElementById('linemanSelect');
  sel.innerHTML = '<option value="">-- নির্বাচন করুন --</option>';
  (cfg.linemen || []).forEach((lm, idx) => {
    const area = areas.find(a => a.id === lm.areaId);
    sel.innerHTML += `<option value="${idx}">${lm.name} (${area?.name || 'কোনো এরিয়া নেই'})</option>`;
  });
  document.getElementById('linemanUsername').value = '';
  document.getElementById('linemanPassword').value = '';

  // Customer login table
  const customers = DB.get('customers') || [];
  const tbody = document.getElementById('customerLoginTable');
  if (!customers.length) {
    tbody.innerHTML = '<tr><td colspan="5"><div class="empty-state"><div class="empty-icon">👤</div><p>কোনো গ্রাহক নেই</p></div></td></tr>';
    return;
  }
  tbody.innerHTML = customers.map(c => {
    const statusCls = c.status === 'active' ? 'badge-success' : c.status === 'suspended' ? 'badge-danger' : 'badge-warning';
    const statusLabel = c.status === 'active' ? 'সক্রিয়' : c.status === 'suspended' ? 'স্থগিত' : 'নিষ্ক্রিয়';
    return `<tr>
      <td><strong>${c.name}</strong></td>
      <td><code style="background:#f0f4f8;padding:2px 8px;border-radius:4px;font-size:13px;">${c.mobile}</code></td>
      <td>
        <input type="password" id="custpass_${c.id}" value="${c.loginPass || '1234'}" style="width:110px;padding:6px 10px;border:2px solid var(--border);border-radius:8px;font-size:13px;outline:none;">
      </td>
      <td><span class="badge ${statusCls}">${statusLabel}</span></td>
      <td>
        <button class="btn btn-sm btn-primary" onclick="saveCustomerPass('${c.id}')">💾 সেভ</button>
      </td>
    </tr>`;
  }).join('');
}

// Save individual customer password
function saveCustomerPass(custId) {
  const newPass = document.getElementById('custpass_' + custId)?.value?.trim();
  if (!newPass || newPass.length < 4) { showToast('পাসওয়ার্ড কমপক্ষে ৪ অক্ষর হতে হবে', 'error'); return; }
  const customers = DB.get('customers') || [];
  const c = customers.find(x => x.id === custId);
  if (c) {
    c.loginPass = newPass;
    DB.set('customers', customers);
    showToast(`${c.name}-এর পাসওয়ার্ড সেভ হয়েছে ✅`, 'success');
  }
}

// Load selected lineman credentials into form
function loadLinemanCreds() {
  const idx = document.getElementById('linemanSelect').value;
  if (idx === '') {
    document.getElementById('linemanUsername').value = '';
    document.getElementById('linemanPassword').value = '';
    return;
  }
  const cfg = getAuthConfig();
  const lm = cfg.linemen[parseInt(idx)];
  if (lm) {
    document.getElementById('linemanUsername').value = lm.username;
    document.getElementById('linemanPassword').value = lm.pass;
  }
}

// Save lineman username+password
function saveLinemanCreds() {
  const idx = document.getElementById('linemanSelect').value;
  if (idx === '') { showToast('লাইনম্যান নির্বাচন করুন', 'error'); return; }
  const newUser = document.getElementById('linemanUsername').value.trim();
  const newPass = document.getElementById('linemanPassword').value.trim();
  if (!newUser) { showToast('ইউজারনেম দিন', 'error'); return; }
  if (!newPass || newPass.length < 4) { showToast('পাসওয়ার্ড কমপক্ষে ৪ অক্ষর হতে হবে', 'error'); return; }

  const cfg = getAuthConfig();
  // Check username not already taken by another lineman
  const taken = (cfg.linemen || []).some((l, i) => l.username === newUser && i !== parseInt(idx));
  if (taken) { showToast('এই ইউজারনেম ইতিমধ্যে ব্যবহৃত হচ্ছে', 'error'); return; }

  cfg.linemen[parseInt(idx)].username = newUser;
  cfg.linemen[parseInt(idx)].pass = newPass;
  DB.set('authConfig', cfg);
  showToast('লাইনম্যানের লগইন তথ্য সেভ হয়েছে ✅', 'success');
  loadSettingsUsers();
}

// Admin password change
function changeAdminPassword() {
  const cur = document.getElementById('adminCurrentPass').value;
  const np  = document.getElementById('adminNewPass').value;
  const cp  = document.getElementById('adminConfirmPass').value;
  const cfg = getAuthConfig();
  if (!cur || !np || !cp) { showToast('সব ঘর পূরণ করুন', 'error'); return; }
  if (cur !== cfg.adminPass) { showToast('বর্তমান পাসওয়ার্ড ভুল', 'error'); return; }
  if (np.length < 4) { showToast('নতুন পাসওয়ার্ড কমপক্ষে ৪ অক্ষর', 'error'); return; }
  if (np !== cp) { showToast('পাসওয়ার্ড মিলছে না', 'error'); return; }
  cfg.adminPass = np;
  DB.set('authConfig', cfg);
  document.getElementById('adminCurrentPass').value = '';
  document.getElementById('adminNewPass').value = '';
  document.getElementById('adminConfirmPass').value = '';
  showToast('অ্যাডমিন পাসওয়ার্ড পরিবর্তন হয়েছে ✅', 'success');
}

// Legacy alias (in case referenced elsewhere)
function changePassword() { changeAdminPassword(); }

// ============================================================
// MODAL & TOAST
// ============================================================
function openModal(id) { document.getElementById(id).classList.add('open'); }
function closeModal(id) { document.getElementById(id).classList.remove('open'); }

document.querySelectorAll('.modal-overlay').forEach(m => {
  m.addEventListener('click', function(e) { if (e.target === this) this.classList.remove('open'); });
});

function showToast(msg, type = 'success') {
  const icons = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' };
  const toast = document.createElement('div');
  toast.className = `toast ${type !== 'success' ? type : ''}`;
  toast.innerHTML = `<span class="toast-icon">${icons[type]||'ℹ️'}</span><span class="toast-msg">${msg}</span>`;
  const container = document.getElementById('toastContainer');
  container.appendChild(toast);
  setTimeout(() => { toast.style.animation = 'toastIn 0.3s ease reverse'; setTimeout(() => toast.remove(), 300); }, 3500);
}

// ============================================================
// INIT
// ============================================================
// Async bootstrap — load from Firebase first, then init UI
(async function bootstrap() {
  await initData();
  setDate();
  updateNotificationPanel();

  // ✅ RESTORE SESSION — if user refreshed page, restore their login
  const savedSession = sessionStorage.getItem('dbs_session');
  if (savedSession) {
    try {
      currentUser = JSON.parse(savedSession);
      document.getElementById('loginPage').style.display = 'none';
      document.getElementById('app').style.display = 'block';
      setupDashboard();
    } catch(e) {
      sessionStorage.removeItem('dbs_session');
    }
  }

  // ============================================================
  // 🔴 REAL-TIME COMPLAINT LISTENER — instant notifications!
  // When ANY user adds/changes a complaint, all devices update.
  // ============================================================
  let isFirstSnapshot = true;
  firestore.collection('complaints').onSnapshot((snapshot) => {
    const complaints = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id }));
    DB._cache['complaints'] = complaints;
    localStorage.setItem('dbs_complaints', JSON.stringify(complaints));

    // Update notification bell instantly
    updateNotificationPanel();

    // Refresh complaints page if it's visible
    const complaintsPage = document.getElementById('page-complaints');
    if (complaintsPage && complaintsPage.classList.contains('active')) {
      loadComplaints();
    }

    // Show toast for NEW complaints (skip the initial load)
    if (!isFirstSnapshot) {
      snapshot.docChanges().forEach(change => {
        if (change.type === 'added') {
          const c = change.doc.data();
          if (c.status === 'open') {
            const cust = (DB.get('customers') || []).find(x => x.id === c.customerId);
            showToast(`🔔 নতুন অভিযোগ: ${cust?.name || 'গ্রাহক'} — ${c.desc.substring(0, 40)}`, 'warning');
          }
        }
      });
    }
    isFirstSnapshot = false;
  }, (error) => {
    console.warn('Complaint listener error:', error);
  });
})();

// Close notification panel when clicking outside
document.addEventListener('click', function(e) {
  const panel = document.getElementById('notificationPanel');
  const btn = document.getElementById('notifBtn');
  if (panel && btn && !panel.contains(e.target) && !btn.contains(e.target)) {
    panel.classList.remove('open');
  }
});

// ============================================================
// NOTIFICATION PANEL
// ============================================================
function toggleNotificationPanel(e) {
  e.stopPropagation();
  const panel = document.getElementById('notificationPanel');
  panel.classList.toggle('open');
  if (panel.classList.contains('open')) {
    updateNotificationPanel();
  }
}

function updateNotificationPanel() {
  const complaints = DB.get('complaints') || [];
  const customers = DB.get('customers') || [];
  const activeComplaints = complaints.filter(c => c.status === 'open' || c.status === 'inprogress');
  
  // Update count badge on bell icon
  const countEl = document.getElementById('notifCount');
  if (countEl) {
    if (activeComplaints.length > 0) {
      countEl.textContent = activeComplaints.length;
      countEl.style.display = 'flex';
    } else {
      countEl.style.display = 'none';
    }
  }
  
  // Update header count
  const headerCount = document.getElementById('notifHeaderCount');
  if (headerCount) {
    headerCount.textContent = activeComplaints.length + 'টি';
  }
  
  // Update complaint badge in sidebar too
  const badgeEl = document.getElementById('complaintBadge');
  if (badgeEl) {
    badgeEl.textContent = activeComplaints.length;
  }
  
  const typeMap = { signal: '📡 সিগনাল সমস্যা', billing: '💰 বিলিং সমস্যা', connection: '🔌 সংযোগ সমস্যা', service: '🛠️ সেবা সমস্যা', other: '📋 অন্যান্য' };
  const typeIcons = { signal: '📡', billing: '💰', connection: '🔌', service: '🛠️', other: '📋' };
  const priorityMap = { high: 'বেশি', medium: 'মধ্যম', low: 'কম' };
  const statusLabels = { open: '🔴 খোলা', inprogress: '🟡 প্রক্রিয়াধীন' };
  
  const body = document.getElementById('notifBody');
  if (!body) return;
  
  if (activeComplaints.length === 0) {
    body.innerHTML = '<div class="notif-empty"><div class="notif-empty-icon">✅</div><p>কোনো সক্রিয় অভিযোগ নেই</p></div>';
    return;
  }
  
  // Sort by date descending (most recent first)
  const sorted = [...activeComplaints].sort((a, b) => new Date(b.date) - new Date(a.date));
  
  body.innerHTML = sorted.map(c => {
    const cust = customers.find(x => x.id === c.customerId);
    const timeAgo = getTimeAgo(new Date(c.date));
    return `<div class="notif-item">
      <div class="notif-icon-wrap ${c.priority}">${typeIcons[c.type] || '📋'}</div>
      <div class="notif-content">
        <div class="notif-title">
          ${cust?.name || 'অজানা গ্রাহক'}
          <span class="notif-priority ${c.priority}">${priorityMap[c.priority] || c.priority}</span>
        </div>
        <div class="notif-desc">${typeMap[c.type] || c.type}: ${c.desc}</div>
        <div class="notif-time">${statusLabels[c.status] || c.status} • ${timeAgo}</div>
        ${c.status !== 'resolved' ? `<button class="notif-resolve-btn" onclick="resolveFromNotif('${c.id}', event)">✅ সমাধান</button>` : ''}
      </div>
    </div>`;
  }).join('');
}

function getTimeAgo(date) {
  const now = new Date();
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);
  
  if (diffMins < 1) return 'এইমাত্র';
  if (diffMins < 60) return diffMins + ' মিনিট আগে';
  if (diffHours < 24) return diffHours + ' ঘণ্টা আগে';
  if (diffDays < 7) return diffDays + ' দিন আগে';
  return date.toLocaleDateString('bn-BD');
}

function resolveFromNotif(id, e) {
  e.stopPropagation();
  const complaints = DB.get('complaints') || [];
  const c = complaints.find(x => x.id === id);
  if (c) {
    c.status = 'resolved';
    DB.set('complaints', complaints);
    showToast('অভিযোগ সমাধান চিহ্নিত করা হয়েছে', 'success');
    updateNotificationPanel();
    // Refresh complaints page if it's currently visible
    const complaintsPage = document.getElementById('page-complaints');
    if (complaintsPage && complaintsPage.classList.contains('active')) {
      loadComplaints();
    }
  }
}

function goToComplaints() {
  document.getElementById('notificationPanel').classList.remove('open');
  showPage('complaints');
  // Also highlight the nav item
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
}

// Populate month filters in reports
const reportMonth = document.getElementById('reportMonth');
const now2 = new Date();
for (let i = 0; i < 12; i++) {
  const d = new Date(now2.getFullYear(), now2.getMonth()-i, 1);
  const v = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
  reportMonth.innerHTML += `<option value="${v}">${v}</option>`;
}

