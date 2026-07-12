// ==========================================
// AssetFlow - Core ERP Logic & State Engine
// ==========================================

// Global state container loaded from localStorage
let state = {
  employees: [],
  departments: [],
  categories: [],
  assets: [],
  transfers: [],
  bookings: [],
  maintenance: [],
  audits: [],
  logs: [],
  notifications: [],
  currentUser: null,
  activeRole: 'Admin' // HACKATHON OVERRIDE ROLE
};

// Initial Mock Data Setup (Fires if localStorage is empty)
const INITIAL_MOCK_DATA = {
  departments: [
    { id: 1, name: 'Information Technology', headId: 2, parentId: null, status: 'Active' },
    { id: 2, name: 'Operations & Logistics', headId: 3, parentId: null, status: 'Active' },
    { id: 3, name: 'Human Resources', headId: null, parentId: null, status: 'Active' }
  ],
  categories: [
    { id: 1, name: 'Electronics', hasWarranty: true },
    { id: 2, name: 'Vehicles', hasWarranty: false },
    { id: 3, name: 'Office Furniture', hasWarranty: false },
    { id: 4, name: 'Shared Spaces', hasWarranty: false }
  ],
  employees: [
    { id: 1, name: 'Jane Admin', email: 'admin@company.com', departmentId: 1, role: 'Admin', status: 'Active', password: 'password' },
    { id: 2, name: 'Priya Sharma', email: 'priya@company.com', departmentId: 1, role: 'Asset Manager', status: 'Active', password: 'password' },
    { id: 3, name: 'Raj Patel', email: 'raj@company.com', departmentId: 2, role: 'Department Head', status: 'Active', password: 'password' },
    { id: 4, name: 'Sarah Jenkins', email: 'sarah@company.com', departmentId: 3, role: 'Employee', status: 'Active', password: 'password' },
    { id: 5, name: 'David Miller', email: 'david@company.com', departmentId: 2, role: 'Employee', status: 'Active', password: 'password' }
  ],
  assets: [
    { id: 1, tag: 'AF-0001', name: 'MacBook Pro 16"', categoryId: 1, serial: 'SN-MBP-9911', cost: 2499, condition: 'New', location: 'HQ Floor 3', isBookable: false, status: 'Allocated', heldBy: 'Employee-2', expectedReturn: '2026-06-15' }, // Overdue return (current date is July 2026)
    { id: 2, tag: 'AF-0002', name: 'Tesla Model Y', categoryId: 2, serial: 'SN-TSLA-3344', cost: 48000, condition: 'Good', location: 'Garage B2', isBookable: true, status: 'Available', heldBy: null, expectedReturn: '' },
    { id: 3, tag: 'AF-0003', name: 'Executive Conference Room', categoryId: 4, serial: 'SN-CONF-A1', cost: 0, condition: 'New', location: 'HQ Floor 2', isBookable: true, status: 'Available', heldBy: null, expectedReturn: '' },
    { id: 4, tag: 'AF-0004', name: 'Ergonomic Desk', categoryId: 3, serial: 'SN-DSK-4422', cost: 750, condition: 'Fair', location: 'HQ Floor 1', isBookable: false, status: 'Under Maintenance', heldBy: null, expectedReturn: '' },
    { id: 5, tag: 'AF-0005', name: 'ThinkPad X1 Carbon', categoryId: 1, serial: 'SN-LEN-4552', cost: 1800, condition: 'Good', location: 'HQ Floor 3', isBookable: false, status: 'Available', heldBy: null, expectedReturn: '' }
  ],
  bookings: [
    { id: 1, assetId: 3, employeeId: 3, date: '2026-07-12', startTime: '09:00', endTime: '10:30', status: 'Upcoming' },
    { id: 2, assetId: 3, employeeId: 4, date: '2026-07-12', startTime: '13:00', endTime: '14:30', status: 'Completed' }
  ],
  maintenance: [
    { id: 1, assetId: 4, reportedBy: 5, description: 'Desk height control motor stuck, won\'t adjust.', priority: 'Medium', status: 'In Progress' }
  ],
  audits: [
    { id: 1, title: 'Q2 Tech Inventory Check', departmentId: 1, assignedAuditors: [2], status: 'Open', results: { '1': 'Verified' } }
  ],
  logs: [
    { timestamp: '2026-07-10 09:00:00', userId: 'Jane Admin', action: 'SYSTEM_INIT', details: 'Preloaded seed databases.' }
  ],
  notifications: [
    { id: 1, userId: 2, text: 'Allocation of Asset AF-0001 is overdue since 2026-06-15.', timestamp: '2026-07-12 08:00', read: false }
  ],
  transfers: []
};

// ==========================================
// CORE STATE ENGINE UTILITIES
// ==========================================

function loadState() {
  const localData = localStorage.getItem('assetflow_state');
  if (localData) {
    state = JSON.parse(localData);
  } else {
    state = {
      ...INITIAL_MOCK_DATA,
      currentUser: null,
      activeRole: 'Admin'
    };
    saveState();
  }

  // Safeguard against missing/stale keys from localStorage or mock data
  const requiredArrays = ['employees', 'departments', 'categories', 'assets', 'transfers', 'bookings', 'maintenance', 'audits', 'logs', 'notifications'];
  requiredArrays.forEach(key => {
    if (!state[key]) {
      state[key] = [];
    }
  });
}

function saveState() {
  localStorage.setItem('assetflow_state', JSON.stringify(state));
}

function logAction(action, details) {
  const user = state.currentUser ? state.currentUser.name : 'Unauthenticated';
  const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 19);
  state.logs.unshift({ timestamp, userId: user, action, details });
  saveState();
}

function dispatchNotification(userId, text) {
  const id = state.notifications.length + 1;
  const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 16);
  state.notifications.unshift({ id, userId, text, timestamp, read: false });
  saveState();
  renderNotifications();
}

// Check role clearances
function checkRole(allowedRoles) {
  return allowedRoles.includes(state.activeRole);
}

// ==========================================
// APP LIFE CYCLE & NAVIGATION ROUTING
// ==========================================

document.addEventListener('DOMContentLoaded', () => {
  loadState();
  initAppRouter();
  setupRoleSwitcher();
  setupNotificationHandlers();
  setupModalDismissals();
  checkAuthSession();

  // Screen Forms Handlers
  setupAuthFormListeners();
  setupRegisterAssetForm();
  setupAllocationForm();
  setupTransferForm();
  setupMaintenanceForm();
  setupBookingForm();
  setupRequestAssetForm(); // Register new request form
  setupAuditForms();
  setupOrgSetupForms();
  
  // Dashboard hookups
  document.getElementById('qaRegisterBtn').onclick = () => openModal('registerAssetModal');
  document.getElementById('qaBookBtn').onclick = () => openModal('bookResourceModal');
  document.getElementById('qaMaintenanceBtn').onclick = () => openModal('raiseMaintenanceModal');

  // Employee Dashboard Hookups
  const empRequestAssetBtn = document.getElementById('empQaRequestAssetBtn');
  if (empRequestAssetBtn) {
    empRequestAssetBtn.onclick = () => triggerEmployeeRequestAsset();
  }
  const empBookBtn = document.getElementById('empQaBookBtn');
  if (empBookBtn) {
    empBookBtn.onclick = () => {
      openModal('bookResourceModal');
      const behalfGroup = document.getElementById('bookOnBehalfGroup');
      if (behalfGroup) behalfGroup.style.display = 'none';
    };
  }
  const empMaintenanceBtn = document.getElementById('empQaMaintenanceBtn');
  if (empMaintenanceBtn) {
    empMaintenanceBtn.onclick = () => openModal('raiseMaintenanceModal');
  }

  // Dept Head Dashboard Hookups
  const deptBookBtn = document.getElementById('deptQaBookBtn');
  if (deptBookBtn) {
    deptBookBtn.onclick = () => {
      openModal('bookResourceModal');
      const behalfGroup = document.getElementById('bookOnBehalfGroup');
      if (behalfGroup) behalfGroup.style.display = 'block';
      const behalfCheck = document.getElementById('bookOnBehalfCheck');
      if (behalfCheck) behalfCheck.checked = true;
    };
  }
});

// Session Validation
function checkAuthSession() {
  if (state.currentUser) {
    showAppLayout();
  } else {
    showAuthLayout();
  }
}

function showAppLayout() {
  document.getElementById('authContainer').style.display = 'none';
  document.getElementById('appLayout').style.display = 'grid';
  document.getElementById('userNameHeader').innerText = state.currentUser.name;
  document.getElementById('userRoleHeader').innerText = state.currentUser.role;
  
  // Set default hackathon switcher role to current user's registered role initially
  state.activeRole = state.currentUser.role;
  document.getElementById('roleSwitcherSelect').value = state.activeRole;
  
  applyRoleUIFilters();
  navigateToSection('dashboardSection');
  refreshViews();
}

function showAuthLayout() {
  document.getElementById('appLayout').style.display = 'none';
  document.getElementById('authContainer').style.display = 'flex';
  populateSignupDepartments();
}

// Page switcher navigation routing
function initAppRouter() {
  const navLinks = document.querySelectorAll('.nav-link[data-target]');
  navLinks.forEach(link => {
    link.addEventListener('click', () => {
      const targetSection = link.getAttribute('data-target');
      navigateToSection(targetSection);
    });
  });

  // Logout Trigger
  document.getElementById('logoutBtn').onclick = () => {
    logAction('LOGOUT', `User ${state.currentUser.email} logged out.`);
    state.currentUser = null;
    saveState();
    showAuthLayout();
  };
}

function navigateToSection(sectionId) {
  document.querySelectorAll('.view-section').forEach(sec => sec.classList.remove('active'));
  document.querySelectorAll('.nav-link').forEach(link => link.classList.remove('active'));
  
  const targetSec = document.getElementById(sectionId);
  const activeLink = document.querySelector(`.nav-link[data-target="${sectionId}"]`);
  
  if (targetSec) {
    targetSec.classList.add('active');
    if (activeLink) activeLink.classList.add('active');
    
    // Set Header
    const formattedTitle = activeLink ? activeLink.innerText.trim() : 'AssetFlow';
    document.getElementById('currentSectionTitle').innerText = formattedTitle;
  }
  
  refreshViews();
}

// Setup Role Switcher widget logic
function setupRoleSwitcher() {
  const switcher = document.getElementById('roleSwitcherSelect');
  switcher.addEventListener('change', (e) => {
    state.activeRole = e.target.value;
    document.getElementById('userRoleHeader').innerText = `${state.activeRole} (Simulated)`;
    logAction('ROLE_SIMULATE', `Switched active role capability to ${state.activeRole}`);
    applyRoleUIFilters();
    refreshViews();
  });
}

// Adjust navigation menus and actions based on simulated role clearances
function applyRoleUIFilters() {
  const role = state.activeRole;
  
  const navs = {
    dashboard: document.getElementById('navLinkDashboard'),
    orgSetup: document.getElementById('navLinkOrgSetup'),
    assets: document.getElementById('navLinkAssets'),
    allocations: document.getElementById('navLinkAllocations'),
    bookings: document.getElementById('navLinkBookings'),
    maintenance: document.getElementById('navLinkMaintenance'),
    audits: document.getElementById('navLinkAudits'),
    reports: document.getElementById('navLinkReports'),
    logs: document.getElementById('navLinkLogs')
  };

  const toggleNav = (element, show) => {
    if (!element) return;
    element.style.display = show ? 'block' : 'none';
  };

  if (role === 'Employee') {
    toggleNav(navs.dashboard, true);
    toggleNav(navs.orgSetup, false);
    toggleNav(navs.assets, false);
    toggleNav(navs.allocations, false);
    toggleNav(navs.bookings, false);
    toggleNav(navs.maintenance, false);
    toggleNav(navs.audits, false);
    toggleNav(navs.reports, false);
    toggleNav(navs.logs, false);
  } else if (role === 'Department Head') {
    toggleNav(navs.dashboard, true);
    toggleNav(navs.orgSetup, false);
    toggleNav(navs.assets, true);
    toggleNav(navs.allocations, true);
    toggleNav(navs.bookings, true);
    toggleNav(navs.maintenance, true);
    toggleNav(navs.audits, false);
    toggleNav(navs.reports, false);
    toggleNav(navs.logs, false);
  } else if (role === 'Asset Manager') {
    toggleNav(navs.dashboard, true);
    toggleNav(navs.orgSetup, false);
    toggleNav(navs.assets, true);
    toggleNav(navs.allocations, true);
    toggleNav(navs.bookings, true);
    toggleNav(navs.maintenance, true);
    toggleNav(navs.audits, false);
    toggleNav(navs.reports, true);
    toggleNav(navs.logs, false);
  } else { // Admin
    toggleNav(navs.dashboard, true);
    toggleNav(navs.orgSetup, true);
    toggleNav(navs.assets, true);
    toggleNav(navs.allocations, true);
    toggleNav(navs.bookings, true);
    toggleNav(navs.maintenance, true);
    toggleNav(navs.audits, true);
    toggleNav(navs.reports, true);
    toggleNav(navs.logs, true);
  }

  // Restrict screen action buttons
  const btnRegister = document.getElementById('btnOpenRegisterAssetModal');
  const btnAllocate = document.getElementById('btnOpenAllocateModal');
  const btnAudit = document.getElementById('btnOpenCreateAuditModal');

  if (btnRegister) btnRegister.style.display = (role === 'Admin' || role === 'Asset Manager') ? 'inline-flex' : 'none';
  if (btnAllocate) btnAllocate.style.display = (role === 'Admin' || role === 'Asset Manager') ? 'inline-flex' : 'none';
  if (btnAudit) btnAudit.style.display = (role === 'Admin') ? 'inline-flex' : 'none';
}

// Populate signup dept options
function populateSignupDepartments() {
  const select = document.getElementById('signupDepartment');
  select.innerHTML = '';
  state.departments.forEach(d => {
    if (d.status === 'Active') {
      const opt = document.createElement('option');
      opt.value = d.id;
      opt.innerText = d.name;
      select.appendChild(opt);
    }
  });
}

// ==========================================
// RENDER VIEWS & CONTROLLERS
// ==========================================

function refreshViews() {
  renderDashboardKPIs();
  renderOrgSetupView();
  renderAssetsDirectory();
  renderAllocationsSection();
  renderBookingsSection();
  renderMaintenanceSection();
  renderAuditsSection();
  renderAnalyticsCharts();
  renderLogsTable();
  renderNotifications();
}

// SCREEN 2: Dashboard Render
// SCREEN 2: Dashboard Render
function renderDashboardKPIs() {
  const role = state.activeRole;
  
  const adminView = document.getElementById('adminDashboardView');
  const empView = document.getElementById('employeeDashboardView');
  const deptView = document.getElementById('deptHeadDashboardView');
  
  if (!adminView || !empView || !deptView) return;

  if (role === 'Employee') {
    adminView.style.display = 'none';
    empView.style.display = 'block';
    deptView.style.display = 'none';
    renderEmployeeDashboard();
  } else if (role === 'Department Head') {
    adminView.style.display = 'none';
    empView.style.display = 'none';
    deptView.style.display = 'block';
    renderDeptHeadDashboard();
  } else {
    adminView.style.display = 'block';
    empView.style.display = 'none';
    deptView.style.display = 'none';
    renderAdminDashboardKPIs();
  }
}

function renderAdminDashboardKPIs() {
  const today = new Date().toISOString().substring(0, 10);
  
  const available = state.assets.filter(a => a.status === 'Available').length;
  const allocated = state.assets.filter(a => a.status === 'Allocated').length;
  const inMaint = state.assets.filter(a => a.status === 'Under Maintenance').length;
  
  const activeBookings = state.bookings.filter(b => b.date === today && (b.status === 'Upcoming' || b.status === 'Ongoing')).length;
  
  // Calculate overdue items
  const overdueCount = state.assets.filter(a => {
    return a.status === 'Allocated' && a.expectedReturn && a.expectedReturn < today;
  }).length;

  document.getElementById('kpiAvailable').innerText = available;
  document.getElementById('kpiAllocated').innerText = allocated;
  document.getElementById('kpiActiveBookings').innerText = activeBookings;
  document.getElementById('kpiMaintenance').innerText = inMaint;
  document.getElementById('kpiOverdue').innerText = overdueCount;

  // Render overdue return notifications
  const overdueList = document.getElementById('dashboardOverdueList');
  overdueList.innerHTML = '';
  
  const overdueAssets = state.assets.filter(a => {
    return a.status === 'Allocated' && a.expectedReturn && a.expectedReturn < today;
  });

  if (overdueAssets.length === 0) {
    overdueList.innerHTML = '<div style="color: var(--text-muted); font-size: 0.85rem;">No overdue assets currently.</div>';
  } else {
    overdueAssets.forEach(a => {
      const holder = getHolderName(a.heldBy);
      const div = document.createElement('div');
      div.className = 'overdue-item';
      div.innerHTML = `
        <div style="font-size: 0.85rem;">
          <strong>${a.tag}</strong> - ${a.name} (Held by: ${holder})
          <div style="color: var(--text-muted); font-size: 0.75rem; margin-top: 2px;">Due: ${a.expectedReturn}</div>
        </div>
        <span class="overdue-tag">Overdue</span>
      `;
      overdueList.appendChild(div);
    });
  }
}

function renderEmployeeDashboard() {
  const empId = state.currentUser ? state.currentUser.id : null;
  if (!empId) return;

  const today = new Date().toISOString().substring(0, 10);

  // My Assets
  const myAssets = state.assets.filter(a => a.heldBy === `Employee-${empId}`);
  document.getElementById('empKpiAllocated').innerText = myAssets.length;

  // My Bookings
  const myBookings = state.bookings.filter(b => b.employeeId === empId && b.status !== 'Cancelled');
  document.getElementById('empKpiBookings').innerText = myBookings.length;

  // My Maintenance Requests
  const myMaint = state.maintenance.filter(m => m.reportedBy === empId && m.status !== 'Resolved');
  document.getElementById('empKpiMaintenance').innerText = myMaint.length;

  // Render My Assets table
  const myAssetsBody = document.getElementById('empAllocatedAssetsTableBody');
  myAssetsBody.innerHTML = '';
  if (myAssets.length === 0) {
    myAssetsBody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: var(--text-muted);">No assets allocated to you.</td></tr>`;
  } else {
    myAssets.forEach(a => {
      const isOverdue = a.expectedReturn && a.expectedReturn < today;
      const returnCol = a.expectedReturn ? `
        <span style="color: ${isOverdue ? 'var(--status-maintenance)' : 'inherit'}; font-weight: ${isOverdue ? 'bold' : 'normal'};">
          ${a.expectedReturn} ${isOverdue ? '(Overdue)' : ''}
        </span>
      ` : '<span style="color: var(--text-muted);">Indefinite</span>';

      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><strong>${a.tag}</strong></td>
        <td>${a.name}</td>
        <td>${a.serial}</td>
        <td>${a.location}</td>
        <td>${returnCol}</td>
        <td>
          <div style="display: flex; gap: 8px;">
            <button class="btn btn-secondary btn-sm" onclick="triggerAssetReturn(${a.id})">Return</button>
            <button class="btn btn-secondary btn-sm" onclick="triggerConflictTransfer(${a.id})">Transfer</button>
            <button class="btn btn-secondary btn-sm" onclick="triggerMaintenanceFromDashboard(${a.id})">Report Problem</button>
          </div>
        </td>
      `;
      myAssetsBody.appendChild(tr);
    });
  }

  // Render My Bookings table
  const myBookingsBody = document.getElementById('empBookingsTableBody');
  myBookingsBody.innerHTML = '';
  const myAllBookings = state.bookings.filter(b => b.employeeId === empId);
  if (myAllBookings.length === 0) {
    myBookingsBody.innerHTML = `<tr><td colspan="5" style="text-align: center; color: var(--text-muted);">No resource bookings.</td></tr>`;
  } else {
    myAllBookings.forEach(b => {
      const asset = state.assets.find(a => a.id === b.assetId);
      const isUpcoming = b.status === 'Upcoming';
      const actionBtn = isUpcoming ? `<button class="btn btn-danger btn-sm" onclick="cancelBooking(${b.id})">Cancel</button>` : '';
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><strong>${asset ? asset.name : 'Shared Resource'}</strong></td>
        <td>${b.date}</td>
        <td>${b.startTime} - ${b.endTime}</td>
        <td><span class="badge badge-${b.status.toLowerCase()}">${b.status}</span></td>
        <td>${actionBtn}</td>
      `;
      myBookingsBody.appendChild(tr);
    });
  }

  // Render My Maintenance table
  const myMaintBody = document.getElementById('empMaintenanceTableBody');
  myMaintBody.innerHTML = '';
  const myAllMaint = state.maintenance.filter(m => m.reportedBy === empId);
  if (myAllMaint.length === 0) {
    myMaintBody.innerHTML = `<tr><td colspan="4" style="text-align: center; color: var(--text-muted);">No maintenance tickets.</td></tr>`;
  } else {
    myAllMaint.forEach(m => {
      const asset = state.assets.find(a => a.id === m.assetId);
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><strong>${asset ? asset.tag : 'AF-XXXX'}</strong></td>
        <td><span class="badge badge-${m.priority.toLowerCase()}">${m.priority}</span></td>
        <td><span class="badge badge-${m.status.toLowerCase().replace(' ', '')}">${m.status}</span></td>
        <td style="max-width: 200px; text-overflow: ellipsis; overflow: hidden; white-space: nowrap;">${m.description}</td>
      `;
      myMaintBody.appendChild(tr);
    });
  }

  // Render My Requests table (checkout or transfers initiated by me/to me)
  const myRequestsBody = document.getElementById('empRequestsTableBody');
  myRequestsBody.innerHTML = '';
  const myRequests = state.transfers.filter(t => t.toEmployeeId === empId);
  if (myRequests.length === 0) {
    myRequestsBody.innerHTML = `<tr><td colspan="4" style="text-align: center; color: var(--text-muted);">No checkout or transfer requests.</td></tr>`;
  } else {
    myRequests.forEach(t => {
      const asset = state.assets.find(a => a.id === t.assetId);
      const fromName = t.fromEmployeeId ? getEmployeeName(t.fromEmployeeId) : '<span style="color: var(--accent-secondary);">Available Inventory</span>';
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><strong>${asset ? asset.tag : 'AF-XXXX'}</strong> - ${asset ? asset.name : 'Unknown'}</td>
        <td>${fromName}</td>
        <td><span class="badge badge-${t.status.toLowerCase()}">${t.status}</span></td>
        <td>
          ${t.status === 'Pending' ? '<span style="color: var(--text-muted); font-size: 0.8rem;">Waiting Approval</span>' : ''}
        </td>
      `;
      myRequestsBody.appendChild(tr);
    });
  }
}

function renderDeptHeadDashboard() {
  const deptId = state.currentUser ? state.currentUser.departmentId : null;
  if (!deptId) return;

  // Filter department employees
  const deptEmps = state.employees.filter(e => e.departmentId === deptId);
  const deptEmpIds = deptEmps.map(e => e.id);

  // Department Assets: held by 'Department-{deptId}' or held by an employee in the department
  const deptAssets = state.assets.filter(a => {
    if (!a.heldBy) return false;
    if (a.heldBy === `Department-${deptId}`) return true;
    if (a.heldBy.startsWith('Employee-')) {
      const empId = parseInt(a.heldBy.replace('Employee-', ''));
      return deptEmpIds.includes(empId);
    }
    return false;
  });
  document.getElementById('deptKpiAssets').innerText = deptAssets.length;

  // Pending Requests (Dept): transfers where target employee is in department
  const deptPending = state.transfers.filter(t => {
    if (t.status !== 'Pending') return false;
    const toEmpUser = state.employees.find(e => e.id === t.toEmployeeId);
    return toEmpUser && toEmpUser.departmentId === deptId;
  });
  document.getElementById('deptKpiPending').innerText = deptPending.length;

  // Department Bookings: bookings where department_id is deptId OR employee is in department
  const deptBookings = state.bookings.filter(b => {
    if (b.departmentId === deptId) return true;
    const empUser = state.employees.find(e => e.id === b.employeeId);
    return empUser && empUser.departmentId === deptId;
  });
  document.getElementById('deptKpiBookings').innerText = deptBookings.length;

  // Render pending requests
  const pendingBody = document.getElementById('deptPendingTableBody');
  pendingBody.innerHTML = '';
  if (deptPending.length === 0) {
    pendingBody.innerHTML = `<tr><td colspan="5" style="text-align: center; color: var(--text-muted);">No pending requests requiring approval.</td></tr>`;
  } else {
    deptPending.forEach(t => {
      const asset = state.assets.find(a => a.id === t.assetId);
      const fromName = t.fromEmployeeId ? getEmployeeName(t.fromEmployeeId) : 'Available Inventory';
      const toName = getEmployeeName(t.toEmployeeId);
      
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><strong>${asset ? asset.tag : 'AF-XXXX'}</strong> - ${asset ? asset.name : 'Unknown'}</td>
        <td>${fromName}</td>
        <td>${toName}</td>
        <td><span class="badge badge-${t.status.toLowerCase()}">${t.status}</span></td>
        <td>
          <div style="display: flex; gap: 8px;">
            <button class="btn btn-primary btn-sm" onclick="approveTransfer(${t.id})">Approve</button>
            <button class="btn btn-danger btn-sm" onclick="rejectTransfer(${t.id})">Reject</button>
          </div>
        </td>
      `;
      pendingBody.appendChild(tr);
    });
  }

  // Render department assets
  const assetsBody = document.getElementById('deptAssetsTableBody');
  assetsBody.innerHTML = '';
  if (deptAssets.length === 0) {
    assetsBody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: var(--text-muted);">No assets allocated to department.</td></tr>`;
  } else {
    deptAssets.forEach(a => {
      const holder = getHolderName(a.heldBy);
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><strong>${a.tag}</strong></td>
        <td>${a.name}</td>
        <td>${holder}</td>
        <td>${a.location}</td>
        <td>${a.condition}</td>
        <td><span class="badge badge-${a.status.toLowerCase().replace(' ', '')}">${a.status}</span></td>
      `;
      assetsBody.appendChild(tr);
    });
  }
}

// SCREEN 3: Org Setup Tabs Render
function renderOrgSetupView() {
  // Setup tabs routing
  const tabBtns = document.querySelectorAll('.tab-btn[data-tab]');
  tabBtns.forEach(btn => {
    btn.onclick = () => {
      tabBtns.forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(btn.getAttribute('data-tab')).classList.add('active');
    };
  });

  // Render Departments
  const deptTbody = document.getElementById('orgDeptTableBody');
  deptTbody.innerHTML = '';
  state.departments.forEach(d => {
    const head = d.headId ? getEmployeeName(d.headId) : 'Unassigned';
    const parent = d.parentId ? getDepartmentName(d.parentId) : 'None';
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><strong>${d.name}</strong></td>
      <td>${head}</td>
      <td>${parent}</td>
      <td><span class="badge ${d.status === 'Active' ? 'badge-available' : 'badge-retired'}">${d.status}</span></td>
      <td>
        <button class="btn btn-secondary btn-sm" onclick="toggleDeptStatus(${d.id})">${d.status === 'Active' ? 'Deactivate' : 'Activate'}</button>
      </td>
    `;
    deptTbody.appendChild(tr);
  });

  // Render Categories
  const catTbody = document.getElementById('orgCategoryTableBody');
  catTbody.innerHTML = '';
  state.categories.forEach(c => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><strong>${c.name}</strong></td>
      <td>${c.hasWarranty ? 'Yes' : 'No'}</td>
      <td>${c.hasWarranty ? 'Warranty Duration' : 'None'}</td>
      <td>
        <button class="btn btn-secondary btn-sm" onclick="deleteCategory(${c.id})"><i class="fa-solid fa-trash"></i></button>
      </td>
    `;
    catTbody.appendChild(tr);
  });

  // Render Employee directory
  const empTbody = document.getElementById('orgEmployeeTableBody');
  empTbody.innerHTML = '';
  state.employees.forEach(e => {
    const dept = getDepartmentName(e.departmentId);
    
    // Dynamic Role promotions drop-down selector
    let roleSelect = '';
    if (checkRole(['Admin'])) {
      roleSelect = `
        <select class="form-control" style="padding: 4px; font-size: 0.8rem;" onchange="promoteEmployee(${e.id}, this.value)">
          <option value="Employee" ${e.role === 'Employee' ? 'selected' : ''}>Employee</option>
          <option value="Department Head" ${e.role === 'Department Head' ? 'selected' : ''}>Department Head</option>
          <option value="Asset Manager" ${e.role === 'Asset Manager' ? 'selected' : ''}>Asset Manager</option>
          <option value="Admin" ${e.role === 'Admin' ? 'selected' : ''}>Admin</option>
        </select>
      `;
    } else {
      roleSelect = `<span style="font-weight: 600;">${e.role}</span>`;
    }

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${e.name}</td>
      <td>${e.email}</td>
      <td>${dept}</td>
      <td>${roleSelect}</td>
      <td><span class="badge badge-available">${e.status}</span></td>
      <td>
        <button class="btn btn-secondary btn-sm" onclick="deactivateEmployee(${e.id})"><i class="fa-solid fa-ban"></i></button>
      </td>
    `;
    empTbody.appendChild(tr);
  });
}

// SCREEN 4: Asset Directory Render
function renderAssetsDirectory() {
  const searchVal = document.getElementById('assetSearchInput').value.toLowerCase();
  const catFilter = document.getElementById('assetCategoryFilter').value;
  const statusFilter = document.getElementById('assetStatusFilter').value;

  // Build filter selections inside modal dropdowns as well
  const regCat = document.getElementById('regAssetCategory');
  regCat.innerHTML = '';
  state.categories.forEach(c => {
    const opt = document.createElement('option');
    opt.value = c.id;
    opt.innerText = c.name;
    regCat.appendChild(opt);
  });

  const catFilterEl = document.getElementById('assetCategoryFilter');
  // Populate category filter dropdown
  if (catFilterEl.options.length <= 1) {
    state.categories.forEach(c => {
      const opt = document.createElement('option');
      opt.value = c.id;
      opt.innerText = c.name;
      catFilterEl.appendChild(opt);
    });
  }

  const tbody = document.getElementById('assetTableBody');
  tbody.innerHTML = '';

  const filteredAssets = state.assets.filter(a => {
    const matchesSearch = a.tag.toLowerCase().includes(searchVal) || 
                          a.name.toLowerCase().includes(searchVal) || 
                          a.serial.toLowerCase().includes(searchVal) ||
                          a.location.toLowerCase().includes(searchVal);
    const matchesCategory = catFilter === '' || a.categoryId.toString() === catFilter;
    const matchesStatus = statusFilter === '' || a.status === statusFilter;

    let matchesDept = true;
    if (state.activeRole === 'Department Head' && state.currentUser) {
      const deptId = state.currentUser.departmentId;
      const deptEmps = state.employees.filter(e => e.departmentId === deptId);
      const deptEmpIds = deptEmps.map(e => e.id);
      
      if (a.heldBy) {
        if (a.heldBy === `Department-${deptId}`) {
          matchesDept = true;
        } else if (a.heldBy.startsWith('Employee-')) {
          const empId = parseInt(a.heldBy.replace('Employee-', ''));
          matchesDept = deptEmpIds.includes(empId);
        } else {
          matchesDept = false;
        }
      } else {
        matchesDept = false; // Available assets are not allocated to their department yet
      }
    }

    return matchesSearch && matchesCategory && matchesStatus && matchesDept;
  });

  filteredAssets.forEach(a => {
    const category = getCategoryName(a.categoryId);
    const isBookableTag = a.isBookable ? '<span style="color: var(--accent-secondary);"><i class="fa-solid fa-circle-check"></i> Yes</span>' : 'No';
    
    // Actions based on role clearances
    let actions = ``;
    if (checkRole(['Admin', 'Asset Manager'])) {
      if (a.status === 'Available') {
        actions = `<button class="btn btn-primary btn-sm" onclick="triggerDirectAllocation(${a.id})">Allocate</button>`;
      } else if (a.status === 'Allocated') {
        actions = `<button class="btn btn-secondary btn-sm" onclick="triggerAssetReturn(${a.id})">Return Check-in</button>`;
      }
    } else {
      // Employees can request a checkout if it's available
      if (a.status === 'Available') {
        actions = `<button class="btn btn-primary btn-sm" onclick="triggerDirectAllocation(${a.id})">Checkout</button>`;
      }
    }

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><strong>${a.tag}</strong></td>
      <td>${a.name}</td>
      <td>${category}</td>
      <td>${a.acquisitionDate || '2026-01-10'}</td>
      <td>${a.condition}</td>
      <td>${a.location}</td>
      <td>${isBookableTag}</td>
      <td><span class="badge badge-${a.status.toLowerCase().replace(' ', '')}">${a.status}</span></td>
      <td>
        <div style="display: flex; gap: 8px;">
          ${actions}
          <button class="btn btn-secondary btn-sm" onclick="showAssetHistoryModal(${a.id})" title="View History"><i class="fa-solid fa-history"></i></button>
        </div>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

// SCREEN 5: Allocations & Transfers Render
function renderAllocationsSection() {
  const allocBody = document.getElementById('allocationTableBody');
  allocBody.innerHTML = '';

  const today = new Date().toISOString().substring(0, 10);
  const allocatedAssets = state.assets.filter(a => a.status === 'Allocated');

  allocatedAssets.forEach(a => {
    const holder = getHolderName(a.heldBy);
    const isOverdue = a.expectedReturn && a.expectedReturn < today;
    const returnCol = a.expectedReturn ? a.expectedReturn : 'Indefinite';
    
    let actions = '';
    if (checkRole(['Admin', 'Asset Manager'])) {
      actions = `<button class="btn btn-secondary btn-sm" onclick="triggerAssetReturn(${a.id})">Return Check-in</button>`;
    } else if (state.currentUser && a.heldBy === `Employee-${state.currentUser.id}`) {
      actions = `<button class="btn btn-secondary btn-sm" onclick="triggerSelfTransfer(${a.id})">Transfer Request</button>`;
    } else {
      actions = `<button class="btn btn-primary btn-sm" onclick="triggerConflictTransfer(${a.id})">Request Transfer</button>`;
    }

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><strong>${a.tag}</strong></td>
      <td>${a.name}</td>
      <td>${holder}</td>
      <td>${returnCol}</td>
      <td><span class="badge ${isOverdue ? 'badge-maintenance' : 'badge-available'}">${isOverdue ? 'Overdue' : 'Good Standing'}</span></td>
      <td>
        <div style="display: flex; gap: 8px;">
          ${actions}
        </div>
      </td>
    `;
    allocBody.appendChild(tr);
  });

  // Render Transfer workflows
  const transBody = document.getElementById('transferTableBody');
  transBody.innerHTML = '';
  
  state.transfers.forEach(t => {
    const asset = state.assets.find(a => a.id === t.assetId);
    const fromEmp = getEmployeeName(t.fromEmployeeId);
    const toEmp = getEmployeeName(t.toEmployeeId);
    
    let actions = '';
    if (t.status === 'Pending') {
      if (checkRole(['Admin', 'Asset Manager', 'Department Head'])) {
        actions = `
          <button class="btn btn-primary btn-sm" onclick="approveTransfer(${t.id})">Approve</button>
          <button class="btn btn-danger btn-sm" onclick="rejectTransfer(${t.id})">Reject</button>
        `;
      } else {
        actions = `<span style="color: var(--text-muted); font-size: 0.8rem;">Waiting Approval</span>`;
      }
    } else {
      actions = `<span style="color: var(--text-muted); font-size: 0.8rem;">Completed</span>`;
    }

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><strong>${asset ? asset.tag : 'AF-XXXX'}</strong> - ${asset ? asset.name : 'Unknown'}</td>
      <td>${fromEmp}</td>
      <td>${toEmp}</td>
      <td><span class="badge badge-${t.status.toLowerCase()}">${t.status}</span></td>
      <td>
        <div style="display: flex; gap: 8px;">
          ${actions}
        </div>
      </td>
    `;
    transBody.appendChild(tr);
  });
}

// SCREEN 6: Resource Bookings Render (Scheduler)
function renderBookingsSection() {
  // Populate resource selection sidebar
  const list = document.getElementById('bookingResourceList');
  list.innerHTML = '';

  const bookableAssets = state.assets.filter(a => a.isBookable);
  
  if (bookableAssets.length === 0) {
    list.innerHTML = '<div style="color: var(--text-muted); font-size: 0.85rem;">No bookable shared assets registered.</div>';
    return;
  }

  // Set default calendar date input if empty
  const calendarDateInput = document.getElementById('calendarDateSelect');
  if (!calendarDateInput.value) {
    calendarDateInput.value = '2026-07-12'; // Default mock data date
  }

  let selectedAssetId = list.dataset.selectedId ? parseInt(list.dataset.selectedId) : bookableAssets[0].id;
  
  bookableAssets.forEach(a => {
    const item = document.createElement('div');
    item.className = `resource-card ${a.id === selectedAssetId ? 'active' : ''}`;
    item.innerHTML = `
      <div style="font-weight: 600; font-size: 0.9rem;">${a.name}</div>
      <div style="font-size: 0.75rem; color: var(--text-muted); margin-top: 4px;">Tag: ${a.tag} • Location: ${a.location}</div>
    `;
    item.onclick = () => {
      list.dataset.selectedId = a.id;
      renderBookingsSection();
    };
    list.appendChild(item);
  });

  const selectedAsset = state.assets.find(a => a.id === selectedAssetId);
  document.getElementById('calendarSelectedResourceTitle').innerText = `${selectedAsset.name} (${selectedAsset.tag})`;

  // Render Time-slot blocks in calendar column
  const dateVal = calendarDateInput.value;
  const slotsCol = document.getElementById('calendarSlotsColumn');
  slotsCol.innerHTML = '';

  // Listen to date switch
  calendarDateInput.onchange = () => {
    renderBookingsSection();
  };

  const dayBookings = state.bookings.filter(b => b.assetId === selectedAssetId && b.date === dateVal && b.status !== 'Cancelled');
  
  dayBookings.forEach(b => {
    // Math coordinates for start & end time
    // Base 09:00 AM -> 600px height corresponds to 11 hours (9:00 to 20:00 is 11 hours)
    // 1 hour = 50px
    const startHour = parseTimeToDecimal(b.startTime);
    const endHour = parseTimeToDecimal(b.endTime);

    if (startHour >= 9 && endHour <= 20) {
      const topPos = (startHour - 9) * 50;
      const heightVal = (endHour - startHour) * 50;

      const block = document.createElement('div');
      block.className = 'booking-item-block';
      block.style.top = `${topPos}px`;
      block.style.height = `${heightVal}px`;
      
      const booker = getEmployeeName(b.employeeId);
      
      let cancelBtn = '';
      // Only booker or Admin/Manager can cancel
      if (checkRole(['Admin', 'Asset Manager']) || (state.currentUser && b.employeeId === state.currentUser.id)) {
        cancelBtn = `
          <button class="btn btn-danger btn-sm" style="position: absolute; right: 10px; padding: 2px 6px; font-size: 0.65rem;" onclick="cancelBooking(${b.id})">
            <i class="fa-solid fa-trash"></i>
          </button>
        `;
      }

      block.innerHTML = `
        ${cancelBtn}
        <div class="booking-item-title">Booked by: ${booker}</div>
        <div class="booking-item-time">${b.startTime} - ${b.endTime}</div>
      `;
      slotsCol.appendChild(block);
    }
  });
}

function parseTimeToDecimal(timeStr) {
  const parts = timeStr.split(':');
  return parseInt(parts[0]) + (parseInt(parts[1]) / 60);
}

// SCREEN 7: Maintenance Management Render
function renderMaintenanceSection() {
  const tbody = document.getElementById('maintenanceTableBody');
  tbody.innerHTML = '';

  state.maintenance.forEach(m => {
    const asset = state.assets.find(a => a.id === m.assetId);
    const reporter = getEmployeeName(m.reportedBy);
    
    // Status color badge
    let badgeClass = 'badge-maintenance';
    if (m.status === 'Resolved') badgeClass = 'badge-available';
    else if (m.status === 'Pending') badgeClass = 'badge-reserved';

    // Actions workflow router
    let actions = '';
    if (checkRole(['Admin', 'Asset Manager'])) {
      if (m.status === 'Pending') {
        actions = `
          <button class="btn btn-primary btn-sm" onclick="updateMaintenanceStatus(${m.id}, 'Approved')">Approve Request</button>
          <button class="btn btn-danger btn-sm" onclick="updateMaintenanceStatus(${m.id}, 'Rejected')">Reject</button>
        `;
      } else if (m.status === 'Approved') {
        actions = `<button class="btn btn-secondary btn-sm" onclick="updateMaintenanceStatus(${m.id}, 'In Progress')">Assign Tech & Start</button>`;
      } else if (m.status === 'In Progress') {
        actions = `<button class="btn btn-primary btn-sm" onclick="updateMaintenanceStatus(${m.id}, 'Resolved')">Mark Resolved</button>`;
      } else {
        actions = `<span style="color: var(--text-muted); font-size: 0.8rem;">Resolution Logged</span>`;
      }
    } else {
      actions = `<span style="color: var(--text-muted); font-size: 0.8rem;">${m.status}</span>`;
    }

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><strong>${asset ? asset.tag : 'AF-XXXX'}</strong> - ${asset ? asset.name : 'Unknown Asset'}</td>
      <td><span style="color: ${m.priority === 'Critical' || m.priority === 'High' ? 'var(--status-maintenance)' : 'inherit'}; font-weight: bold;">${m.priority}</span></td>
      <td>${m.description}</td>
      <td>${reporter}</td>
      <td><span class="badge ${badgeClass}">${m.status}</span></td>
      <td>
        <div style="display: flex; gap: 8px;">
          ${actions}
        </div>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

// SCREEN 8: Asset Audit Cycles Render
function renderAuditsSection() {
  const tbody = document.getElementById('auditCyclesTableBody');
  tbody.innerHTML = '';

  state.audits.forEach(au => {
    const dept = getDepartmentName(au.departmentId);
    const auditorsList = au.assignedAuditors.map(a => getEmployeeName(a)).join(', ');
    
    let actionBtn = '';
    if (au.status === 'Open') {
      actionBtn = `<button class="btn btn-primary btn-sm" onclick="startAuditChecklist(${au.id})">Log Findings</button>`;
    } else {
      actionBtn = `<span style="color: var(--text-muted); font-size: 0.85rem;"><i class="fa-solid fa-lock"></i> Closed</span>`;
    }

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><strong>${au.title}</strong></td>
      <td>${dept}</td>
      <td>${auditorsList}</td>
      <td><span class="badge ${au.status === 'Open' ? 'badge-reserved' : 'badge-available'}">${au.status}</span></td>
      <td>${actionBtn}</td>
    `;
    tbody.appendChild(tr);
  });
}

// Load verification checklist in right panel
function startAuditChecklist(auditId) {
  const au = state.audits.find(a => a.id === auditId);
  if (!au) return;

  const card = document.getElementById('auditChecklistCard');
  card.style.display = 'flex';
  card.dataset.auditId = auditId;
  document.getElementById('activeAuditTitleLabel').innerText = au.title;

  const checklistBody = document.getElementById('auditChecklistBody');
  checklistBody.innerHTML = '';

  // Get all assets matching department scope
  const deptAssets = state.assets.filter(a => {
    // If allocated to a user inside department, or allocated to department directly
    if (a.heldBy && a.heldBy.startsWith('Employee-')) {
      const empId = parseInt(a.heldBy.replace('Employee-', ''));
      const emp = state.employees.find(e => e.id === empId);
      return emp && emp.departmentId === au.departmentId;
    }
    return false;
  });

  if (deptAssets.length === 0) {
    // Check fallback of location or all assets for demo
    checklistBody.innerHTML = '<div style="color: var(--text-muted); font-size: 0.85rem;">No assets currently allocated within this department scope. Let\'s check general assets:</div>';
    // Show all available/allocated items for checklist demo safety
    state.assets.slice(0, 3).forEach(a => renderChecklistItem(au, a, checklistBody));
  } else {
    deptAssets.forEach(a => renderChecklistItem(au, a, checklistBody));
  }

  // Save/Close Audit action hookup
  document.getElementById('btnCloseAuditCycleBtn').onclick = () => {
    closeAuditCycle(auditId);
  };
}

function renderChecklistItem(audit, asset, container) {
  const currentStatusVal = audit.results[asset.id] || '';
  
  const div = document.createElement('div');
  div.className = 'audit-check-item';
  div.innerHTML = `
    <div>
      <div style="font-weight:600; font-size:0.9rem;">${asset.tag} - ${asset.name}</div>
      <div style="font-size:0.75rem; color:var(--text-muted); margin-top:2px;">S/N: ${asset.serial} • Status: ${asset.status}</div>
    </div>
    <div class="audit-actions">
      <button class="audit-action-btn ${currentStatusVal === 'Verified' ? 'active-verified' : ''}" onclick="logAuditResult(${audit.id}, ${asset.id}, 'Verified')">Verified</button>
      <button class="audit-action-btn ${currentStatusVal === 'Missing' ? 'active-missing' : ''}" onclick="logAuditResult(${audit.id}, ${asset.id}, 'Missing')">Missing</button>
      <button class="audit-action-btn ${currentStatusVal === 'Damaged' ? 'active-damaged' : ''}" onclick="logAuditResult(${audit.id}, ${asset.id}, 'Damaged')">Damaged</button>
    </div>
  `;
  container.appendChild(div);
}

function logAuditResult(auditId, assetId, result) {
  const audit = state.audits.find(a => a.id === auditId);
  if (audit) {
    audit.results[assetId] = result;
    saveState();
    startAuditChecklist(auditId);
  }
}

// SCREEN 9: Reports & Analytics (Chart.js)
let charts = {};
function renderAnalyticsCharts() {
  // Clean old instances
  const chartIds = ['assetStatusChart', 'resourceBookingChart', 'maintenanceCategoryChart', 'departmentAllocationChart'];
  chartIds.forEach(id => {
    if (charts[id]) {
      charts[id].destroy();
    }
  });

  // Chart A: Asset Lifecycle status distribution
  const statusCounts = {};
  state.assets.forEach(a => {
    statusCounts[a.status] = (statusCounts[a.status] || 0) + 1;
  });
  
  const ctxStatus = document.getElementById('assetStatusChart').getContext('2d');
  charts['assetStatusChart'] = new Chart(ctxStatus, {
    type: 'doughnut',
    data: {
      labels: Object.keys(statusCounts),
      datasets: [{
        data: Object.values(statusCounts),
        backgroundColor: ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#ec4899', '#6b7280', '#374151']
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { labels: { color: 'white' } } }
    }
  });

  // Chart B: Resource Booking frequency
  const bookingMap = {};
  state.bookings.forEach(b => {
    const asset = state.assets.find(a => a.id === b.assetId);
    const name = asset ? asset.name : 'Unknown';
    bookingMap[name] = (bookingMap[name] || 0) + 1;
  });

  const ctxBook = document.getElementById('resourceBookingChart').getContext('2d');
  charts['resourceBookingChart'] = new Chart(ctxBook, {
    type: 'bar',
    data: {
      labels: Object.keys(bookingMap),
      datasets: [{
        label: 'Bookings Count',
        data: Object.values(bookingMap),
        backgroundColor: '#06b6d4'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        x: { ticks: { color: 'white' } },
        y: { ticks: { color: 'white' } }
      },
      plugins: { legend: { display: false } }
    }
  });

  // Chart C: Maintenance requests by category
  const maintMap = {};
  state.maintenance.forEach(m => {
    const asset = state.assets.find(a => a.id === m.assetId);
    const catName = asset ? getCategoryName(asset.categoryId) : 'Uncategorized';
    maintMap[catName] = (maintMap[catName] || 0) + 1;
  });

  const ctxMaint = document.getElementById('maintenanceCategoryChart').getContext('2d');
  charts['maintenanceCategoryChart'] = new Chart(ctxMaint, {
    type: 'polarArea',
    data: {
      labels: Object.keys(maintMap),
      datasets: [{
        data: Object.values(maintMap),
        backgroundColor: ['rgba(99, 102, 241, 0.6)', 'rgba(6, 182, 212, 0.6)', 'rgba(245, 158, 11, 0.6)']
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { labels: { color: 'white' } } }
    }
  });

  // Chart D: Department Allocations count
  const deptAllocMap = {};
  state.assets.forEach(a => {
    if (a.status === 'Allocated' && a.heldBy) {
      if (a.heldBy.startsWith('Employee-')) {
        const empId = parseInt(a.heldBy.replace('Employee-', ''));
        const emp = state.employees.find(e => e.id === empId);
        if (emp) {
          const deptName = getDepartmentName(emp.departmentId);
          deptAllocMap[deptName] = (deptAllocMap[deptName] || 0) + 1;
        }
      }
    }
  });

  const ctxDept = document.getElementById('departmentAllocationChart').getContext('2d');
  charts['departmentAllocationChart'] = new Chart(ctxDept, {
    type: 'pie',
    data: {
      labels: Object.keys(deptAllocMap),
      datasets: [{
        data: Object.values(deptAllocMap),
        backgroundColor: ['#6366f1', '#a855f7', '#ec4899']
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { labels: { color: 'white' } } }
    }
  });
}

// SCREEN 10: System Logs Render
function renderLogsTable() {
  const tbody = document.getElementById('logsTableBody');
  tbody.innerHTML = '';
  state.logs.forEach(l => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td style="color: var(--text-muted); font-size: 0.8rem;">${l.timestamp}</td>
      <td><span style="font-weight:600;">${l.action}</span></td>
      <td>${l.userId}</td>
      <td>${l.details}</td>
    `;
    tbody.appendChild(tr);
  });
}

// ==========================================
// NOTIFICATIONS CONTROLLER
// ==========================================

function setupNotificationHandlers() {
  const btn = document.getElementById('notiBellBtn');
  const panel = document.getElementById('notificationsPanel');

  btn.onclick = (e) => {
    e.stopPropagation();
    const isShowing = panel.style.display === 'flex';
    panel.style.display = isShowing ? 'none' : 'flex';
  };

  document.body.addEventListener('click', () => {
    panel.style.display = 'none';
  });

  panel.onclick = (e) => e.stopPropagation();

  document.getElementById('clearNotisBtn').onclick = () => {
    state.notifications = [];
    saveState();
    renderNotifications();
  };
}

function renderNotifications() {
  const badge = document.getElementById('notiBadgeCount');
  const list = document.getElementById('notificationsList');

  const unreadCount = state.notifications.filter(n => !n.read).length;
  badge.innerText = unreadCount;
  badge.style.display = unreadCount > 0 ? 'inline-block' : 'none';

  list.innerHTML = '';
  if (state.notifications.length === 0) {
    list.innerHTML = '<div style="padding: 20px; color: var(--text-muted); font-size: 0.85rem; text-align: center;">No new alerts.</div>';
    return;
  }

  state.notifications.forEach(n => {
    const div = document.createElement('div');
    div.className = `noti-item ${!n.read ? 'unread' : ''}`;
    div.innerHTML = `
      <div>${n.text}</div>
      <div class="noti-time">${n.timestamp}</div>
    `;
    div.onclick = () => {
      n.read = true;
      saveState();
      renderNotifications();
    };
    list.appendChild(div);
  });
}

// ==========================================
// BUSINESS WORKFLOW ACTIONS & VALIDATORS
// ==========================================

// Auth Workflow (Login / Signup)
function setupAuthFormListeners() {
  const toSignup = document.getElementById('toSignupBtn');
  const toLogin = document.getElementById('toLoginBtn');
  const loginCard = document.getElementById('loginCard');
  const signupCard = document.getElementById('signupCard');

  toSignup.onclick = () => {
    loginCard.style.display = 'none';
    signupCard.style.display = 'block';
    populateSignupDepartments();
  };

  toLogin.onclick = () => {
    signupCard.style.display = 'none';
    loginCard.style.display = 'block';
  };

  // Sign In
  document.getElementById('loginForm').onsubmit = (e) => {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value;
    const pass = document.getElementById('loginPassword').value;

    const user = state.employees.find(emp => emp.email === email && emp.password === pass);
    
    if (user) {
      state.currentUser = user;
      saveState();
      logAction('LOGIN_SUCCESS', `Logged in email: ${email}`);
      showAppLayout();
    } else {
      alert('Authentication failed. Check your email or password credentials.');
    }
  };

  // Sign Up
  document.getElementById('signupForm').onsubmit = (e) => {
    e.preventDefault();
    const name = document.getElementById('signupName').value;
    const email = document.getElementById('signupEmail').value;
    const deptId = parseInt(document.getElementById('signupDepartment').value);
    const pass = document.getElementById('signupPassword').value;

    // Email collision check
    if (state.employees.find(emp => emp.email === email)) {
      alert('Email address already registered.');
      return;
    }

    const newEmp = {
      id: state.employees.length + 1,
      name,
      email,
      departmentId: deptId,
      role: 'Employee', // ALWAYS creates Employee account
      status: 'Active',
      password: pass
    };

    state.employees.push(newEmp);
    state.currentUser = newEmp;
    saveState();
    logAction('EMPLOYEE_SIGNUP', `Created new employee profile: ${email}`);
    showAppLayout();
  };
}

// Asset Registration
function setupRegisterAssetForm() {
  document.getElementById('registerAssetForm').onsubmit = (e) => {
    e.preventDefault();
    
    if (!checkRole(['Admin', 'Asset Manager'])) {
      alert('Only Admins or Asset Managers can register assets.');
      return;
    }

    const name = document.getElementById('regAssetName').value;
    const catId = parseInt(document.getElementById('regAssetCategory').value);
    const serial = document.getElementById('regAssetSerial').value;
    const cost = parseFloat(document.getElementById('regAssetCost').value) || 0;
    const location = document.getElementById('regAssetLocation').value;
    const condition = document.getElementById('regAssetCondition').value;
    const isBookable = document.getElementById('regAssetIsBookable').checked;

    const nextId = state.assets.length + 1;
    const tag = `AF-${nextId.toString().padStart(4, '0')}`;

    const newAsset = {
      id: nextId,
      tag,
      name,
      categoryId: catId,
      serial,
      cost,
      location,
      condition,
      isBookable,
      status: 'Available',
      heldBy: null,
      expectedReturn: ''
    };

    state.assets.push(newAsset);
    saveState();
    logAction('ASSET_REGISTER', `Created asset: ${tag} (${name})`);
    closeAllModals();
    refreshViews();
  };
}

// Asset Allocation Conflict Rules
function triggerDirectAllocation(assetId) {
  const asset = state.assets.find(a => a.id === assetId);
  if (!asset) return;

  if (asset.status !== 'Available') {
    const holder = getHolderName(asset.heldBy);
    const triggerBtn = confirm(`CONFLICT: Asset ${asset.tag} is currently held by ${holder}.\n\nWould you like to raise a Transfer Request instead?`);
    if (triggerBtn) {
      triggerConflictTransfer(assetId);
    }
    return;
  }

  // Pre-fill selection inside modal
  openModal('allocateAssetModal');
  const select = document.getElementById('allocAssetSelect');
  select.innerHTML = `<option value="${asset.id}">${asset.tag} - ${asset.name}</option>`;
  select.value = asset.id;

  // Build employee/dept selectors
  populateAllocationSelectors();
}

function populateAllocationSelectors() {
  const empSelect = document.getElementById('allocTargetEmployee');
  empSelect.innerHTML = '';
  state.employees.forEach(e => {
    const opt = document.createElement('option');
    opt.value = e.id;
    opt.innerText = `${e.name} (${e.role})`;
    empSelect.appendChild(opt);
  });

  const deptSelect = document.getElementById('allocTargetDept');
  deptSelect.innerHTML = '';
  state.departments.forEach(d => {
    const opt = document.createElement('option');
    opt.value = d.id;
    opt.innerText = d.name;
    deptSelect.appendChild(opt);
  });
}

function setupAllocationForm() {
  const targetType = document.getElementById('allocTargetType');
  const empGroup = document.getElementById('allocTargetEmployeeGroup');
  const deptGroup = document.getElementById('allocTargetDeptGroup');

  targetType.onchange = () => {
    if (targetType.value === 'Employee') {
      empGroup.style.display = 'block';
      deptGroup.style.display = 'none';
    } else {
      empGroup.style.display = 'none';
      deptGroup.style.display = 'block';
    }
  };

  document.getElementById('btnOpenAllocateModal').onclick = () => {
    openModal('allocateAssetModal');
    
    // Fill with all Available assets
    const select = document.getElementById('allocAssetSelect');
    select.innerHTML = '';
    state.assets.filter(a => a.status === 'Available').forEach(a => {
      const opt = document.createElement('option');
      opt.value = a.id;
      opt.innerText = `${a.tag} - ${a.name}`;
      select.appendChild(opt);
    });

    populateAllocationSelectors();
  };

  document.getElementById('allocateAssetForm').onsubmit = (e) => {
    e.preventDefault();

    const assetId = parseInt(document.getElementById('allocAssetSelect').value);
    const asset = state.assets.find(a => a.id === assetId);

    if (!asset || asset.status !== 'Available') {
      alert('Asset is not available for checkout.');
      return;
    }

    const type = targetType.value;
    let heldBy = '';
    let targetName = '';

    if (type === 'Employee') {
      const empId = parseInt(document.getElementById('allocTargetEmployee').value);
      heldBy = `Employee-${empId}`;
      targetName = getEmployeeName(empId);
    } else {
      const deptId = parseInt(document.getElementById('allocTargetDept').value);
      heldBy = `Department-${deptId}`;
      targetName = getDepartmentName(deptId);
    }

    const returnDate = document.getElementById('allocReturnDate').value;

    asset.status = 'Allocated';
    asset.heldBy = heldBy;
    asset.expectedReturn = returnDate;

    saveState();
    logAction('ASSET_ALLOCATE', `Allocated ${asset.tag} to ${targetName}. Due: ${returnDate || 'Indefinite'}`);
    
    // Dispatch alert if employee targeted
    if (type === 'Employee') {
      const targetEmpId = parseInt(document.getElementById('allocTargetEmployee').value);
      dispatchNotification(targetEmpId, `Asset ${asset.tag} (${asset.name}) has been allocated to you.`);
    }

    closeAllModals();
    refreshViews();
  };
}

// Transfer Workflow
function triggerSelfTransfer(assetId) {
  triggerConflictTransfer(assetId);
}

function triggerConflictTransfer(assetId) {
  const asset = state.assets.find(a => a.id === assetId);
  if (!asset) return;

  openModal('transferAssetModal');
  document.getElementById('transAssetId').value = asset.id;
  document.getElementById('transAssetNameDisplay').value = `${asset.tag} - ${asset.name}`;
  document.getElementById('transAssetHolderDisplay').value = getHolderName(asset.heldBy);

  // Load destination employee selector (exclude current holder)
  const select = document.getElementById('transTargetEmployeeSelect');
  select.innerHTML = '';
  
  const currentHolderId = asset.heldBy && asset.heldBy.startsWith('Employee-') ? parseInt(asset.heldBy.replace('Employee-', '')) : null;

  state.employees.forEach(e => {
    if (e.id !== currentHolderId) {
      const opt = document.createElement('option');
      opt.value = e.id;
      opt.innerText = e.name;
      select.appendChild(opt);
    }
  });
}

function setupTransferForm() {
  document.getElementById('transferAssetForm').onsubmit = (e) => {
    e.preventDefault();

    const assetId = parseInt(document.getElementById('transAssetId').value);
    const toEmpId = parseInt(document.getElementById('transTargetEmployeeSelect').value);
    const asset = state.assets.find(a => a.id === assetId);

    const fromEmpId = asset.heldBy && asset.heldBy.startsWith('Employee-') ? parseInt(asset.heldBy.replace('Employee-', '')) : null;

    const nextId = state.transfers.length + 1;
    const transferReq = {
      id: nextId,
      assetId,
      fromEmployeeId: fromEmpId,
      toEmployeeId: toEmpId,
      status: 'Pending'
    };

    state.transfers.push(transferReq);
    saveState();
    logAction('TRANSFER_REQUEST', `Requested transfer of ${asset.tag} to ${getEmployeeName(toEmpId)}`);
    
    // Notify managers
    const managers = state.employees.filter(emp => emp.role === 'Asset Manager' || emp.role === 'Admin');
    managers.forEach(mgr => {
      dispatchNotification(mgr.id, `New Transfer Request raised for Asset ${asset.tag}.`);
    });

    closeAllModals();
    refreshViews();
  };
}

function approveTransfer(transId) {
  const t = state.transfers.find(x => x.id === transId);
  if (!t) return;

  const asset = state.assets.find(a => a.id === t.assetId);
  if (asset) {
    asset.status = 'Allocated';
    asset.heldBy = `Employee-${t.toEmployeeId}`;
    
    t.status = 'Approved';
    saveState();
    
    logAction('TRANSFER_APPROVE', `Approved transfer of ${asset.tag} to ${getEmployeeName(t.toEmployeeId)}`);
    dispatchNotification(t.toEmployeeId, `Transfer Request Approved: Asset ${asset.tag} has been re-allocated to you.`);
    refreshViews();
  }
}

function rejectTransfer(transId) {
  const t = state.transfers.find(x => x.id === transId);
  if (t) {
    t.status = 'Rejected';
    saveState();
    logAction('TRANSFER_REJECT', `Rejected transfer of asset.`);
    refreshViews();
  }
}

// Return Flow
function triggerAssetReturn(assetId) {
  const asset = state.assets.find(a => a.id === assetId);
  if (!asset) return;

  openModal('returnAssetModal');
  document.getElementById('returnAssetId').value = asset.id;
  document.getElementById('returnAssetNameDisplay').value = `${asset.tag} - ${asset.name}`;
}

function setupAllocationForm() {
  // Overwritten or bound inside document setup
}

function setupTransferForm() {
  // Configured above
}

function setupMaintenanceForm() {
  document.getElementById('btnOpenRaiseMaintenanceModal').onclick = () => {
    openModal('raiseMaintenanceModal');
  };

  document.getElementById('raiseMaintenanceForm').onsubmit = (e) => {
    e.preventDefault();

    const assetId = parseInt(document.getElementById('maintAssetSelect').value);
    const priority = document.getElementById('maintPriority').value;
    const desc = document.getElementById('maintDescription').value;

    const newMaint = {
      id: state.maintenance.length + 1,
      assetId,
      reportedBy: state.currentUser ? state.currentUser.id : 1,
      description: desc,
      priority,
      status: 'Pending'
    };

    state.maintenance.push(newMaint);
    saveState();
    
    const asset = state.assets.find(a => a.id === assetId);
    logAction('MAINT_REQUEST', `Raised maintenance request for ${asset ? asset.tag : 'asset'}`);
    
    // Notify managers
    const managers = state.employees.filter(emp => emp.role === 'Asset Manager');
    managers.forEach(mgr => {
      dispatchNotification(mgr.id, `New maintenance request raised for ${asset ? asset.tag : 'asset'}.`);
    });

    closeAllModals();
    refreshViews();
  };
}

function updateMaintenanceStatus(maintId, newStatus) {
  const m = state.maintenance.find(x => x.id === maintId);
  if (!m) return;

  const asset = state.assets.find(a => a.id === m.assetId);

  m.status = newStatus;
  
  if (newStatus === 'Approved') {
    if (asset) asset.status = 'Under Maintenance';
  } else if (newStatus === 'Resolved') {
    if (asset) asset.status = 'Available';
  }

  saveState();
  logAction('MAINT_UPDATE', `Updated maintenance status of ${asset ? asset.tag : 'asset'} to ${newStatus}`);
  
  if (m.reportedBy) {
    dispatchNotification(m.reportedBy, `Maintenance request for Asset ${asset ? asset.tag : ''} is now: ${newStatus}`);
  }
  
  refreshViews();
}

// Resource Time-slot Booking Overlap Verification Rules
function setupBookingForm() {
  document.getElementById('btnOpenBookingModal').onclick = () => {
    openModal('bookResourceModal');

    const isDeptHead = state.activeRole === 'Department Head';
    const behalfGroup = document.getElementById('bookOnBehalfGroup');
    if (behalfGroup) behalfGroup.style.display = isDeptHead ? 'block' : 'none';
    const behalfCheck = document.getElementById('bookOnBehalfCheck');
    if (behalfCheck) behalfCheck.checked = false;
  };

  document.getElementById('bookResourceForm').onsubmit = (e) => {
    e.preventDefault();

    const assetId = parseInt(document.getElementById('bookResourceSelect').value);
    const date = document.getElementById('bookDate').value;
    const start = document.getElementById('bookStart').value;
    const end = document.getElementById('bookEnd').value;
    
    const behalfCheck = document.getElementById('bookOnBehalfCheck');
    const bookDept = behalfCheck && behalfCheck.checked && state.activeRole === 'Department Head';

    if (start >= end) {
      alert('Error: Start time must precede end time.');
      return;
    }

    // CHECK OVERLAP
    const overlaps = state.bookings.filter(b => {
      return b.assetId === assetId && 
             b.date === date && 
             b.status !== 'Cancelled' &&
             (start < b.endTime && end > b.startTime);
    });

    if (overlaps.length > 0) {
      alert('CONFLICT: The selected time slot overlaps with an existing booking. Please pick another timing window.');
      return;
    }

    const newBooking = {
      id: state.bookings.length + 1,
      assetId,
      employeeId: state.currentUser ? state.currentUser.id : 1,
      departmentId: bookDept ? state.currentUser.departmentId : null,
      date,
      startTime: start,
      endTime: end,
      status: 'Upcoming'
    };

    state.bookings.push(newBooking);
    saveState();
    
    const asset = state.assets.find(a => a.id === assetId);
    logAction('RESOURCE_BOOK', `Booked resource ${asset ? asset.tag : ''} for date ${date} [${start}-${end}]${bookDept ? ' on behalf of Department' : ''}`);
    closeAllModals();
    refreshViews();
  };
}

function cancelBooking(bookingId) {
  const b = state.bookings.find(x => x.id === bookingId);
  if (b) {
    b.status = 'Cancelled';
    saveState();
    logAction('BOOKING_CANCEL', `Cancelled booking slot on ${b.date}.`);
    refreshViews();
  }
}

// Audit Flow Engine
function setupAuditForms() {
  document.getElementById('btnOpenCreateAuditModal').onclick = () => {
    openModal('createAuditModal');
    
    // Fill depts
    const deptSel = document.getElementById('auditDeptSelect');
    deptSel.innerHTML = '';
    state.departments.forEach(d => {
      const opt = document.createElement('option');
      opt.value = d.id;
      opt.innerText = d.name;
      deptSel.appendChild(opt);
    });

    // Fill auditors
    const audSel = document.getElementById('auditAuditorSelect');
    audSel.innerHTML = '';
    state.employees.forEach(emp => {
      const opt = document.createElement('option');
      opt.value = emp.id;
      opt.innerText = emp.name;
      audSel.appendChild(opt);
    });
  };

  document.getElementById('createAuditForm').onsubmit = (e) => {
    e.preventDefault();

    const title = document.getElementById('auditTitleInput').value;
    const deptId = parseInt(document.getElementById('auditDeptSelect').value);
    const auditorId = parseInt(document.getElementById('auditAuditorSelect').value);

    const newAudit = {
      id: state.audits.length + 1,
      title,
      departmentId: deptId,
      assignedAuditors: [auditorId],
      status: 'Open',
      results: {}
    };

    state.audits.push(newAudit);
    saveState();
    logAction('AUDIT_START', `Began new audit cycle: "${title}"`);
    
    dispatchNotification(auditorId, `You have been assigned to lead Audit Cycle: "${title}".`);
    closeAllModals();
    refreshViews();
  };
}

function closeAuditCycle(auditId) {
  const au = state.audits.find(a => a.id === auditId);
  if (!au) return;

  au.status = 'Closed';
  
  // SCAN DISCREPANCIES (Mark confirmed missing items as Lost)
  let missingCount = 0;
  for (const assetId in au.results) {
    if (au.results[assetId] === 'Missing') {
      const asset = state.assets.find(a => a.id === parseInt(assetId));
      if (asset) {
        asset.status = 'Lost';
        missingCount++;
        logAction('AUDIT_DISCREPANCY', `Asset ${asset.tag} confirmed missing during audit. Marked: Lost.`);
      }
    }
  }

  saveState();
  logAction('AUDIT_CLOSE', `Closed audit cycle: ${au.title}. Flagged ${missingCount} discrepancies.`);
  
  // Clear checklist card
  document.getElementById('auditChecklistCard').style.display = 'none';
  refreshViews();
}

// Master Organization Settings Adders
function setupOrgSetupForms() {
  document.getElementById('btnCreateDept').onclick = () => {
    openModal('orgDeptModal');
    const select = document.getElementById('orgDeptParentSelect');
    select.innerHTML = '<option value="">None (Top Level)</option>';
    state.departments.forEach(d => {
      const opt = document.createElement('option');
      opt.value = d.id;
      opt.innerText = d.name;
      select.appendChild(opt);
    });
  };

  document.getElementById('orgDeptForm').onsubmit = (e) => {
    e.preventDefault();
    const name = document.getElementById('orgDeptNameInput').value;
    const parentIdVal = document.getElementById('orgDeptParentSelect').value;
    const parentId = parentIdVal === '' ? null : parseInt(parentIdVal);

    const newDept = {
      id: state.departments.length + 1,
      name,
      headId: null,
      parentId,
      status: 'Active'
    };

    state.departments.push(newDept);
    saveState();
    logAction('DEPT_CREATE', `Created department: ${name}`);
    closeAllModals();
    refreshViews();
  };

  document.getElementById('btnCreateCategory').onclick = () => {
    openModal('orgCategoryModal');
  };

  document.getElementById('orgCategoryForm').onsubmit = (e) => {
    e.preventDefault();
    const name = document.getElementById('orgCategoryNameInput').value;
    const warrant = document.getElementById('orgCategoryWarrantyTracking').checked;

    const newCat = {
      id: state.categories.length + 1,
      name,
      hasWarranty: warrant
    };

    state.categories.push(newCat);
    saveState();
    logAction('CATEGORY_CREATE', `Created category: ${name}`);
    closeAllModals();
    refreshViews();
  };
}

// Status triggers
function toggleDeptStatus(id) {
  const d = state.departments.find(x => x.id === id);
  if (d) {
    d.status = d.status === 'Active' ? 'Inactive' : 'Active';
    saveState();
    logAction('DEPT_TOGGLE', `Toggled department ${d.name} status to ${d.status}`);
    refreshViews();
  }
}

function promoteEmployee(id, newRole) {
  const e = state.employees.find(x => x.id === id);
  if (e) {
    e.role = newRole;
    saveState();
    logAction('ROLE_PROMOTION', `Assigned employee ${e.name} to role: ${newRole}`);
    
    // Auto-update department head link if role head
    if (newRole === 'Department Head') {
      const dept = state.departments.find(d => d.id === e.departmentId);
      if (dept) {
        dept.headId = e.id;
        saveState();
      }
    }
    
    refreshViews();
  }
}

function deactivateEmployee(id) {
  const e = state.employees.find(x => x.id === id);
  if (e) {
    e.status = e.status === 'Active' ? 'Inactive' : 'Active';
    saveState();
    logAction('EMPLOYEE_DEACTIVATE', `Toggled employee ${e.name} status to ${e.status}`);
    refreshViews();
  }
}

// Return submission log
document.getElementById('returnAssetForm').onsubmit = (e) => {
  e.preventDefault();

  const assetId = parseInt(document.getElementById('returnAssetId').value);
  const condition = document.getElementById('returnConditionSelect').value;
  const notes = document.getElementById('returnNotes').value;

  const asset = state.assets.find(a => a.id === assetId);
  if (asset) {
    asset.status = 'Available';
    asset.condition = condition;
    asset.heldBy = null;
    asset.expectedReturn = '';

    saveState();
    logAction('ASSET_RETURN', `Returned asset ${asset.tag}. Status: Available. Condition check: ${condition}. Notes: ${notes}`);
    closeAllModals();
    refreshViews();
  }
};

// ==========================================
// FORM DIALOG MODAL CONTROLLERS
// ==========================================

function populateMaintenanceAssetSelect() {
  const select = document.getElementById('maintAssetSelect');
  if (!select) return;
  select.innerHTML = '';
  state.assets.forEach(a => {
    const opt = document.createElement('option');
    opt.value = a.id;
    opt.innerText = `${a.tag} - ${a.name} (${a.status})`;
    select.appendChild(opt);
  });
}

function populateBookingResourceSelect() {
  const select = document.getElementById('bookResourceSelect');
  if (!select) return;
  select.innerHTML = '';
  state.assets.filter(a => a.isBookable).forEach(a => {
    const opt = document.createElement('option');
    opt.value = a.id;
    opt.innerText = `${a.tag} - ${a.name}`;
    select.appendChild(opt);
  });
}

function openModal(modalId) {
  document.getElementById(modalId).classList.add('active');
  if (modalId === 'raiseMaintenanceModal') {
    populateMaintenanceAssetSelect();
  } else if (modalId === 'bookResourceModal') {
    populateBookingResourceSelect();
  }
}

function closeAllModals() {
  document.querySelectorAll('.modal-overlay').forEach(modal => {
    modal.classList.remove('active');
  });
}

function setupModalDismissals() {
  document.querySelectorAll('.modal-close, .modal-close-btn').forEach(btn => {
    btn.onclick = () => closeAllModals();
  });
  
  window.onclick = (e) => {
    if (e.target.classList.contains('modal-overlay')) {
      closeAllModals();
    }
  };
}

// ==========================================
// DATA RETRIEVAL HELPERS
// ==========================================

function getEmployeeName(id) {
  const e = state.employees.find(x => x.id === id);
  return e ? e.name : 'Unknown';
}

function getDepartmentName(id) {
  const d = state.departments.find(x => x.id === id);
  return d ? d.name : 'Unknown';
}

function getCategoryName(id) {
  const c = state.categories.find(x => x.id === id);
  return c ? c.name : 'Unknown';
}

function getHolderName(heldByStr) {
  if (!heldByStr) return 'None';
  if (heldByStr.startsWith('Employee-')) {
    return getEmployeeName(parseInt(heldByStr.replace('Employee-', '')));
  } else if (heldByStr.startsWith('Department-')) {
    return getDepartmentName(parseInt(heldByStr.replace('Department-', '')));
  }
  return heldByStr;
}

function showAssetHistoryModal(assetId) {
  const asset = state.assets.find(a => a.id === assetId);
  if (!asset) return;
  const history = state.logs.filter(l => l.details.includes(asset.tag));
  if (history.length === 0) {
    alert(`No history logs recorded for Asset ${asset.tag} (${asset.name}).`);
    return;
  }
  const historyStr = history.map(h => `[${h.timestamp}] ${h.action}: ${h.details}`).join('\n\n');
  alert(`Asset Audit History for ${asset.tag} - ${asset.name}:\n\n${historyStr}`);
}

function triggerMaintenanceFromDashboard(assetId) {
  const asset = state.assets.find(a => a.id === assetId);
  if (!asset) return;

  openModal('raiseMaintenanceModal');
  const select = document.getElementById('maintAssetSelect');
  select.value = asset.id;
}

function triggerEmployeeRequestAsset() {
  openModal('requestAssetModal');
  
  const catSelect = document.getElementById('reqAssetCategorySelect');
  catSelect.innerHTML = '';
  
  state.categories.forEach(c => {
    const opt = document.createElement('option');
    opt.value = c.id;
    opt.innerText = c.name;
    catSelect.appendChild(opt);
  });

  const assetSelect = document.getElementById('reqAssetSelect');
  
  const updateAvailableAssets = () => {
    assetSelect.innerHTML = '';
    const selectedCatId = parseInt(catSelect.value);
    const availAssets = state.assets.filter(a => a.categoryId === selectedCatId && a.status === 'Available');
    
    if (availAssets.length === 0) {
      const opt = document.createElement('option');
      opt.value = '';
      opt.innerText = '-- No Available Assets --';
      assetSelect.appendChild(opt);
      assetSelect.disabled = true;
    } else {
      availAssets.forEach(a => {
        const opt = document.createElement('option');
        opt.value = a.id;
        opt.innerText = `${a.tag} - ${a.name}`;
        assetSelect.appendChild(opt);
      });
      assetSelect.disabled = false;
    }
  };

  catSelect.onchange = updateAvailableAssets;
  updateAvailableAssets();
}

function setupRequestAssetForm() {
  const form = document.getElementById('requestAssetForm');
  if (!form) return;

  form.onsubmit = (e) => {
    e.preventDefault();

    const assetId = parseInt(document.getElementById('reqAssetSelect').value);
    if (!assetId) {
      alert('Please select a valid available asset.');
      return;
    }

    const reason = document.getElementById('reqAssetReason').value;
    const returnDate = document.getElementById('reqAssetReturnDate').value;
    const asset = state.assets.find(a => a.id === assetId);

    const nextId = state.transfers.length + 1;
    const request = {
      id: nextId,
      assetId: asset.id,
      fromEmployeeId: null,
      toEmployeeId: state.currentUser.id,
      status: 'Pending',
      reason: reason,
      expectedReturn: returnDate
    };

    state.transfers.push(request);
    saveState();

    logAction('TRANSFER_REQUEST', `Requested allocation of ${asset.tag} (${asset.name})`);
    
    // Notify managers & department head
    const managers = state.employees.filter(emp => emp.role === 'Asset Manager' || emp.role === 'Admin');
    const deptId = state.currentUser.departmentId;
    const deptHead = state.employees.find(emp => emp.departmentId === deptId && emp.role === 'Department Head');
    
    managers.forEach(mgr => {
      dispatchNotification(mgr.id, `New Checkout Request raised for Asset ${asset.tag}.`);
    });
    if (deptHead) {
      dispatchNotification(deptHead.id, `New Checkout Request raised by employee ${state.currentUser.name} for Asset ${asset.tag}.`);
    }

    closeAllModals();
    refreshViews();
  };
}

function cancelBooking(bookingId) {
  const b = state.bookings.find(x => x.id === bookingId);
  if (b) {
    b.status = 'Cancelled';
    saveState();
    const asset = state.assets.find(a => a.id === b.assetId);
    logAction('BOOKING_CANCEL', `Cancelled booking slot for resource ${asset ? asset.tag : ''}`);
    refreshViews();
  }
}
