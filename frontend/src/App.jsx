import React, { useState, useEffect, useRef } from 'react';

export default function App() {
  // ==========================================
  // 1. STATE INITIALIZATION
  // ==========================================
  const [currentUser, setCurrentUser] = useState(null);
  const [activeRole, setActiveRole] = useState('Admin');
  const [currentSection, setCurrentSection] = useState('dashboardSection');
  
  // Database States
  const [departments, setDepartments] = useState([]);
  const [categories, setCategories] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [assets, setAssets] = useState([]);
  const [transfers, setTransfers] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [maintenance, setMaintenance] = useState([]);
  const [audits, setAudits] = useState([]);
  const [logs, setLogs] = useState([]);
  const [notifications, setNotifications] = useState([]);

  // Auth Forms
  const [isLoginView, setIsLoginView] = useState(true);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [signupName, setSignupName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupDept, setSignupDept] = useState('');
  const [signupPassword, setSignupPassword] = useState('');

  // UI Navigation / Tabs States
  const [orgActiveTab, setOrgActiveTab] = useState('tabDepartments');
  const [allocActiveTab, setAllocActiveTab] = useState('tabActiveAllocations');
  const [bookingSelectedAssetId, setBookingSelectedAssetId] = useState(null);
  const [bookingDate, setBookingDate] = useState('2026-07-12');
  const [activeAuditId, setActiveAuditId] = useState(null);
  const [auditResultsMap, setAuditResultsMap] = useState({}); // assetId -> result

  // Filters State
  const [assetSearch, setAssetSearch] = useState('');
  const [assetCatFilter, setAssetCatFilter] = useState('');
  const [assetStatusFilter, setAssetStatusFilter] = useState('');

  // Modals Visibility States
  const [activeModal, setActiveModal] = useState(null); // 'register' | 'allocate' | 'transfer' | 'maintenance' | 'booking' | 'audit' | 'return' | 'orgDept' | 'orgCategory'
  
  // Selected Objects for Modals
  const [selectedAssetForAllocate, setSelectedAssetForAllocate] = useState(null);
  const [selectedAssetForTransfer, setSelectedAssetForTransfer] = useState(null);
  const [selectedAssetForReturn, setSelectedAssetForReturn] = useState(null);

  // Form Fields
  const [formRegName, setFormRegName] = useState('');
  const [formRegCat, setFormRegCat] = useState('');
  const [formRegSerial, setFormRegSerial] = useState('');
  const [formRegCost, setFormRegCost] = useState('');
  const [formRegLoc, setFormRegLoc] = useState('');
  const [formRegCond, setFormRegCond] = useState('Good');
  const [formRegBookable, setFormRegBookable] = useState(false);

  const [formAllocAsset, setFormAllocAsset] = useState('');
  const [formAllocType, setFormAllocType] = useState('Employee');
  const [formAllocEmp, setFormAllocEmp] = useState('');
  const [formAllocDept, setFormAllocDept] = useState('');
  const [formAllocDate, setFormAllocDate] = useState('');

  const [formTransTarget, setFormTransTarget] = useState('');

  const [formMaintAsset, setFormMaintAsset] = useState('');
  const [formMaintPriority, setFormMaintPriority] = useState('Medium');
  const [formMaintDesc, setFormMaintDesc] = useState('');

  const [formBookAsset, setFormBookAsset] = useState('');
  const [formBookDate, setFormBookDate] = useState('');
  const [formBookStart, setFormBookStart] = useState('');
  const [formBookEnd, setFormBookEnd] = useState('');

  const [formAuditTitle, setFormAuditTitle] = useState('');
  const [formAuditDept, setFormAuditDept] = useState('');
  const [formAuditAuditor, setFormAuditAuditor] = useState('');

  const [formReturnCondition, setFormReturnCondition] = useState('Good');
  const [formReturnNotes, setFormReturnNotes] = useState('');

  const [formDeptName, setFormDeptName] = useState('');
  const [formDeptParent, setFormDeptParent] = useState('');

  const [formCatName, setFormCatName] = useState('');
  const [formCatWarranty, setFormCatWarranty] = useState(false);

  const [showNotificationsList, setShowNotificationsList] = useState(false);

  // Charts references
  const statusChartRef = useRef(null);
  const bookingChartRef = useRef(null);
  const maintChartRef = useRef(null);
  const deptChartRef = useRef(null);

  // ==========================================
  // 2. NETWORK CONTROLLERS (FETCH API HOOKS)
  // ==========================================
  
  const getHeaders = () => {
    return {
      'Content-Type': 'application/json',
      'X-User-Name': currentUser ? currentUser.name : 'System'
    };
  };

  const refreshData = async () => {
    try {
      const [resDepts, resCats, resEmps, resAssets, resTrans, resBooks, resMaint, resAudits, resLogs] = await Promise.all([
        fetch('/api/departments').then(r => r.json()),
        fetch('/api/categories').then(r => r.json()),
        fetch('/api/employees').then(r => r.json()),
        fetch('/api/assets').then(r => r.json()),
        fetch('/api/transfers').then(r => r.json()),
        fetch('/api/bookings').then(r => r.json()),
        fetch('/api/maintenance').then(r => r.json()),
        fetch('/api/audits').then(r => r.json()),
        fetch('/api/logs').then(r => r.json())
      ]);

      setDepartments(resDepts || []);
      setCategories(resCats || []);
      setEmployees(resEmps || []);
      setAssets(resAssets || []);
      setTransfers(resTrans || []);
      setBookings(resBooks || []);
      setMaintenance(resMaint || []);
      setAudits(resAudits || []);
      setLogs(resLogs || []);
      
      // Auto-set selects defaults
      if (resCats?.length > 0) setFormRegCat(resCats[0].id);
      if (resDepts?.length > 0) {
        setSignupDept(resDepts[0].id);
        setFormAllocDept(resDepts[0].id);
        setFormAuditDept(resDepts[0].id);
      }
      if (resEmps?.length > 0) {
        setFormAllocEmp(resEmps[0].id);
        setFormAuditAuditor(resEmps[0].id);
      }

    } catch (err) {
      console.error(`Fetch error: ${err.message}`);
    }
  };

  const refreshAlerts = async () => {
    if (!currentUser) return;
    try {
      const res = await fetch(`/api/notifications?userId=${currentUser.id}`);
      const alerts = await res.json();
      setNotifications(alerts || []);
    } catch (err) {
      console.error(err.message);
    }
  };

  useEffect(() => {
    if (currentUser) {
      refreshData();
      refreshAlerts();
    }
  }, [currentUser]);

  // Handle auto-refreshing alerts timer
  useEffect(() => {
    if (currentUser) {
      const interval = setInterval(refreshAlerts, 10000);
      return () => clearInterval(interval);
    }
  }, [currentUser]);

  // Update reports charts on tab mount
  useEffect(() => {
    if (currentSection === 'reportsSection') {
      setTimeout(renderCharts, 100);
    }
  }, [currentSection, assets, bookings, maintenance]);

  // Pre-select default booking asset
  useEffect(() => {
    const bookable = assets.filter(a => a.is_bookable);
    if (bookable.length > 0 && !bookingSelectedAssetId) {
      setBookingSelectedAssetId(bookable[0].id);
    }
  }, [assets]);

  // ==========================================
  // 3. AUTHENTICATION HANDLERS
  // ==========================================
  
  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail, password: loginPassword })
      });
      const data = await res.json();
      if (res.ok) {
        setCurrentUser(data.user);
        setActiveRole(data.user.role);
      } else {
        alert(data.error);
      }
    } catch (err) {
      alert(err.message);
    }
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: signupName, email: signupEmail, departmentId: signupDept, password: signupPassword })
      });
      const data = await res.json();
      if (res.ok) {
        alert('Employee profile created successfully.');
        setCurrentUser(data);
        setActiveRole(data.role);
        setIsLoginView(true);
      } else {
        alert(data.error);
      }
    } catch (err) {
      alert(err.message);
    }
  };

  // ==========================================
  // 4. ACTION SUBMISSIONS & WORKFLOW ENGINE
  // ==========================================

  // A. Asset Registration
  const submitRegisterAsset = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/assets', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({
          name: formRegName,
          categoryId: parseInt(formRegCat),
          serial: formRegSerial,
          cost: parseFloat(formRegCost) || 0.00,
          location: formRegLoc,
          condition: formRegCond,
          isBookable: formRegBookable
        })
      });
      if (res.ok) {
        alert('Asset successfully registered.');
        setActiveModal(null);
        refreshData();
        // Reset fields
        setFormRegName(''); setFormRegSerial(''); setFormRegCost(''); setFormRegLoc(''); setFormRegBookable(false);
      } else {
        const d = await res.json();
        alert(d.error);
      }
    } catch (err) {
      alert(err.message);
    }
  };

  // B. Asset Allocation
  const submitAllocateAsset = async (e) => {
    e.preventDefault();
    const assetId = formAllocAsset || selectedAssetForAllocate?.id;
    try {
      const res = await fetch('/api/allocations', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({
          assetId,
          type: formAllocType,
          targetId: formAllocType === 'Employee' ? parseInt(formAllocEmp) : parseInt(formAllocDept),
          expectedReturn: formAllocDate
        })
      });
      if (res.ok) {
        alert('Asset allocation complete.');
        setActiveModal(null);
        setSelectedAssetForAllocate(null);
        refreshData();
      } else {
        const d = await res.json();
        alert(d.error);
      }
    } catch (err) {
      alert(err.message);
    }
  };

  // C. Asset Transfer
  const submitTransferRequest = async (e) => {
    e.preventDefault();
    const assetId = selectedAssetForTransfer?.id;
    try {
      const res = await fetch('/api/transfers', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({
          assetId,
          toEmployeeId: parseInt(formTransTarget)
        })
      });
      if (res.ok) {
        alert('Transfer request successfully logged. Awaiting manager approval.');
        setActiveModal(null);
        setSelectedAssetForTransfer(null);
        refreshData();
      } else {
        const d = await res.json();
        alert(d.error);
      }
    } catch (err) {
      alert(err.message);
    }
  };

  const handleApproveTransfer = async (id) => {
    try {
      await fetch(`/api/transfers/${id}/approve`, { method: 'PUT', headers: getHeaders() });
      refreshData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleRejectTransfer = async (id) => {
    try {
      await fetch(`/api/transfers/${id}/reject`, { method: 'PUT', headers: getHeaders() });
      refreshData();
    } catch (err) {
      alert(err.message);
    }
  };

  // D. Asset Return
  const submitReturnAsset = async (e) => {
    e.preventDefault();
    const assetId = selectedAssetForReturn?.id;
    try {
      const res = await fetch('/api/allocations/return', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({
          assetId,
          condition: formReturnCondition,
          notes: formReturnNotes
        })
      });
      if (res.ok) {
        alert('Asset successfully checked in.');
        setActiveModal(null);
        setSelectedAssetForReturn(null);
        setFormReturnNotes('');
        refreshData();
      } else {
        const d = await res.json();
        alert(d.error);
      }
    } catch (err) {
      alert(err.message);
    }
  };

  // E. Resource Booking
  const submitBooking = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({
          assetId: parseInt(formBookAsset),
          employeeId: currentUser.id,
          date: formBookDate,
          startTime: formBookStart + ':00',
          endTime: formBookEnd + ':00'
        })
      });
      if (res.ok) {
        alert('Resource booked successfully.');
        setActiveModal(null);
        refreshData();
      } else {
        const d = await res.json();
        alert(d.error);
      }
    } catch (err) {
      alert(err.message);
    }
  };

  const handleCancelBooking = async (id) => {
    try {
      await fetch(`/api/bookings/${id}/cancel`, { method: 'PUT', headers: getHeaders() });
      refreshData();
    } catch (err) {
      alert(err.message);
    }
  };

  // F. Maintenance Request
  const submitMaintenance = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/maintenance', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({
          assetId: parseInt(formMaintAsset),
          reportedBy: currentUser.id,
          description: formMaintDesc,
          priority: formMaintPriority
        })
      });
      if (res.ok) {
        alert('Maintenance ticket raised.');
        setActiveModal(null);
        setFormMaintDesc('');
        refreshData();
      } else {
        const d = await res.json();
        alert(d.error);
      }
    } catch (err) {
      alert(err.message);
    }
  };

  const handleUpdateMaintenance = async (id, status) => {
    try {
      await fetch(`/api/maintenance/${id}/status`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify({ status })
      });
      refreshData();
    } catch (err) {
      alert(err.message);
    }
  };

  // G. Auditing Flow
  const submitAuditCycle = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/audits', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({
          title: formAuditTitle,
          departmentId: parseInt(formAuditDept),
          auditorId: parseInt(formAuditAuditor)
        })
      });
      if (res.ok) {
        alert('Audit cycle created.');
        setActiveModal(null);
        setFormAuditTitle('');
        refreshData();
      } else {
        const d = await res.json();
        alert(d.error);
      }
    } catch (err) {
      alert(err.message);
    }
  };

  const loadAuditChecklist = async (auditId) => {
    setActiveAuditId(auditId);
    try {
      const res = await fetch(`/api/audits/${auditId}/results`);
      const data = await res.json();
      const results = {};
      data.forEach(item => {
        results[item.asset_id] = item.result;
      });
      setAuditResultsMap(results);
    } catch (err) {
      console.error(err.message);
    }
  };

  const saveAuditResult = async (assetId, result) => {
    try {
      await fetch(`/api/audits/${activeAuditId}/results`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ assetId, result })
      });
      setAuditResultsMap(prev => ({ ...prev, [assetId]: result }));
    } catch (err) {
      alert(err.message);
    }
  };

  const handleCloseAuditCycle = async (auditId) => {
    try {
      await fetch(`/api/audits/${auditId}/close`, { method: 'PUT', headers: getHeaders() });
      alert('Audit cycle finalized. Discrepancies resolved and missing items marked Lost.');
      setActiveAuditId(null);
      refreshData();
    } catch (err) {
      alert(err.message);
    }
  };

  // H. Org Setup Adders
  const submitDept = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/departments', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ name: formDeptName, parentId: parseInt(formDeptParent) || null })
      });
      if (res.ok) {
        alert('Department created.');
        setActiveModal(null);
        setFormDeptName('');
        refreshData();
      }
    } catch (err) {
      alert(err.message);
    }
  };

  const submitCategory = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/categories', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ name: formCatName, hasWarranty: formCatWarranty })
      });
      if (res.ok) {
        alert('Asset category created.');
        setActiveModal(null);
        setFormCatName('');
        refreshData();
      }
    } catch (err) {
      alert(err.message);
    }
  };

  const handlePromoteRole = async (empId, role) => {
    try {
      await fetch(`/api/employees/${empId}/role`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify({ role })
      });
      refreshData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleToggleEmpStatus = async (empId, currentStatus) => {
    const nextStatus = currentStatus === 'Active' ? 'Inactive' : 'Active';
    try {
      await fetch(`/api/employees/${empId}/status`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify({ status: nextStatus })
      });
      refreshData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleToggleDeptStatus = async (deptId, currentStatus) => {
    const nextStatus = currentStatus === 'Active' ? 'Inactive' : 'Active';
    try {
      await fetch(`/api/departments/${deptId}/status`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify({ status: nextStatus })
      });
      refreshData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDeleteCategory = async (catId) => {
    try {
      await fetch(`/api/categories/${catId}`, { method: 'DELETE', headers: getHeaders() });
      refreshData();
    } catch (err) {
      alert(err.message);
    }
  };

  // Helper resolvers
  const getEmployeeName = (id) => employees.find(e => e.id === id)?.name || 'Unknown';
  const getDeptName = (id) => departments.find(d => d.id === id)?.name || 'Unknown';
  const getCategoryName = (id) => categories.find(c => c.id === id)?.name || 'Unknown';
  
  const getHolderName = (heldByStr) => {
    if (!heldByStr) return 'None';
    if (heldByStr.startsWith('Employee-')) {
      return getEmployeeName(parseInt(heldByStr.replace('Employee-', '')));
    } else if (heldByStr.startsWith('Department-')) {
      return getDeptName(parseInt(heldByStr.replace('Department-', '')));
    }
    return heldByStr;
  };

  const clearNotifications = async () => {
    try {
      await fetch('/api/notifications', {
        method: 'DELETE',
        headers: getHeaders(),
        body: JSON.stringify({ userId: currentUser.id })
      });
      refreshAlerts();
    } catch (err) {
      console.error(err.message);
    }
  };

  // ==========================================
  // 5. CHART ENGINE GRAPH CONTROLLERS
  // ==========================================
  const renderCharts = () => {
    if (statusChartRef.current && bookingChartRef.current && maintChartRef.current && deptChartRef.current) {
      // 1. Asset status
      const statusMap = {};
      assets.forEach(a => {
        statusMap[a.status] = (statusMap[a.status] || 0) + 1;
      });
      new Chart(statusChartRef.current, {
        type: 'doughnut',
        data: {
          labels: Object.keys(statusMap),
          datasets: [{
            data: Object.values(statusMap),
            backgroundColor: ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#ec4899', '#6b7280', '#374151']
          }]
        },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { labels: { color: 'white' } } } }
      });

      // 2. Bookings
      const bookMap = {};
      bookings.forEach(b => {
        const asset = assets.find(a => a.id === b.asset_id);
        const name = asset ? asset.name : 'Unknown';
        bookMap[name] = (bookMap[name] || 0) + 1;
      });
      new Chart(bookingChartRef.current, {
        type: 'bar',
        data: {
          labels: Object.keys(bookMap),
          datasets: [{
            data: Object.values(bookMap),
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

      // 3. Maintenance
      const maintMap = {};
      maintenance.forEach(m => {
        const asset = assets.find(a => a.id === m.asset_id);
        const cat = asset ? getCategoryName(asset.category_id) : 'Uncategorized';
        maintMap[cat] = (maintMap[cat] || 0) + 1;
      });
      new Chart(maintChartRef.current, {
        type: 'polarArea',
        data: {
          labels: Object.keys(maintMap),
          datasets: [{
            data: Object.values(maintMap),
            backgroundColor: ['rgba(99, 102, 241, 0.6)', 'rgba(6, 182, 212, 0.6)', 'rgba(245, 158, 11, 0.6)']
          }]
        },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { labels: { color: 'white' } } } }
      });

      // 4. Dept Allocations
      const deptAllocMap = {};
      assets.forEach(a => {
        if (a.status === 'Allocated' && a.held_by?.startsWith('Employee-')) {
          const empId = parseInt(a.held_by.replace('Employee-', ''));
          const emp = employees.find(e => e.id === empId);
          if (emp) {
            const dept = getDeptName(emp.department_id);
            deptAllocMap[dept] = (deptAllocMap[dept] || 0) + 1;
          }
        }
      });
      new Chart(deptChartRef.current, {
        type: 'pie',
        data: {
          labels: Object.keys(deptAllocMap),
          datasets: [{
            data: Object.values(deptAllocMap),
            backgroundColor: ['#6366f1', '#a855f7', '#ec4899']
          }]
        },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { labels: { color: 'white' } } } }
      });
    }
  };

  // ==========================================
  // 6. SCREEN SPECIFIC RENDER VIEWS
  // ==========================================

  // Dashboard calculations
  const today = '2026-07-12';
  const availableCount = assets.filter(a => a.status === 'Available').length;
  const allocatedCount = assets.filter(a => a.status === 'Allocated').length;
  const activeBookings = bookings.filter(b => b.date === today && b.status !== 'Cancelled').length;
  const maintenanceCount = assets.filter(a => a.status === 'Under Maintenance').length;
  
  const overdueAssets = assets.filter(a => {
    return a.status === 'Allocated' && a.expected_return && a.expected_return < today;
  });

  const checkRole = (roles) => roles.includes(activeRole);

  // Filter assets list
  const filteredAssetsList = assets.filter(a => {
    const matchSearch = a.tag.toLowerCase().includes(assetSearch.toLowerCase()) ||
                        a.name.toLowerCase().includes(assetSearch.toLowerCase()) ||
                        a.serial.toLowerCase().includes(assetSearch.toLowerCase()) ||
                        a.location.toLowerCase().includes(assetSearch.toLowerCase());
    const matchCat = assetCatFilter === '' || a.category_id.toString() === assetCatFilter;
    const matchStatus = assetStatusFilter === '' || a.status === assetStatusFilter;
    return matchSearch && matchCat && matchStatus;
  });

  // ==========================================
  // 7. COMPONENT LAYOUT RETURN
  // ==========================================

  if (!currentUser) {
    return (
      <div className="auth-container">
        {isLoginView ? (
          <div className="auth-card">
            <div className="auth-header">
              <i className="fa-solid fa-boxes-stacked"></i>
              <h1>Welcome to AssetFlow</h1>
              <p>React ERP Client Node Dashboard</p>
            </div>
            <form onSubmit={handleLogin}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div className="form-group">
                  <label>Email Address</label>
                  <input type="email" value={loginEmail} onChange={e => setLoginEmail(e.target.value)} className="form-control" placeholder="name@company.com" required />
                </div>
                <div className="form-group">
                  <label>Password</label>
                  <input type="password" value={loginPassword} onChange={e => setLoginPassword(e.target.value)} className="form-control" placeholder="••••••••" required />
                </div>
                <button type="submit" className="btn btn-primary" style={{ marginTop: '10px' }}>Sign In</button>
              </div>
            </form>
            <div className="auth-toggle">
              Don't have an account? <span onClick={() => setIsLoginView(false)}>Create Employee Account</span>
            </div>
          </div>
        ) : (
          <div className="auth-card">
            <div className="auth-header">
              <i className="fa-solid fa-boxes-stacked"></i>
              <h1>Create Employee Account</h1>
              <p>Register as a staff member</p>
            </div>
            <form onSubmit={handleSignup}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div className="form-group">
                  <label>Full Name</label>
                  <input type="text" value={signupName} onChange={e => setSignupName(e.target.value)} className="form-control" placeholder="Jane Doe" required />
                </div>
                <div className="form-group">
                  <label>Work Email Address</label>
                  <input type="email" value={signupEmail} onChange={e => setSignupEmail(e.target.value)} className="form-control" placeholder="name@company.com" required />
                </div>
                <div className="form-group">
                  <label>Department</label>
                  <select value={signupDept} onChange={e => setSignupDept(e.target.value)} className="form-control" required>
                    {departments.filter(d => d.status === 'Active').map(d => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>Password</label>
                  <input type="password" value={signupPassword} onChange={e => setSignupPassword(e.target.value)} className="form-control" placeholder="••••••••" required />
                </div>
                <button type="submit" className="btn btn-primary" style={{ marginTop: '10px' }}>Sign Up</button>
              </div>
            </form>
            <div className="auth-toggle">
              Already have an account? <span onClick={() => setIsLoginView(true)}>Log In</span>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="app-layout">
      {/* SIDEBAR NAVIGATION */}
      <aside className="sidebar">
        <div className="sidebar-logo">
          <i className="fa-solid fa-boxes-stacked"></i>
          <h1>AssetFlow</h1>
        </div>
        <nav className="sidebar-nav">
          <button className={`nav-link ${currentSection === 'dashboardSection' ? 'active' : ''}`} onClick={() => setCurrentSection('dashboardSection')}>
            <i className="fa-solid fa-chart-line"></i> Dashboard
          </button>
          {checkRole(['Admin']) && (
            <button className={`nav-link ${currentSection === 'orgSetupSection' ? 'active' : ''}`} onClick={() => setCurrentSection('orgSetupSection')}>
              <i className="fa-solid fa-sitemap"></i> Organization Setup
            </button>
          )}
          <button className={`nav-link ${currentSection === 'assetsSection' ? 'active' : ''}`} onClick={() => setCurrentSection('assetsSection')}>
            <i className="fa-solid fa-folder-open"></i> Assets Directory
          </button>
          <button className={`nav-link ${currentSection === 'allocationsSection' ? 'active' : ''}`} onClick={() => setCurrentSection('allocationsSection')}>
            <i className="fa-solid fa-handshake"></i> Allocations & Transfers
          </button>
          <button className={`nav-link ${currentSection === 'bookingsSection' ? 'active' : ''}`} onClick={() => setCurrentSection('bookingsSection')}>
            <i className="fa-solid fa-calendar-check"></i> Book Shared Resources
          </button>
          <button className={`nav-link ${currentSection === 'maintenanceSection' ? 'active' : ''}`} onClick={() => setCurrentSection('maintenanceSection')}>
            <i className="fa-solid fa-screwdriver-wrench"></i> Maintenance
          </button>
          <button className={`nav-link ${currentSection === 'auditsSection' ? 'active' : ''}`} onClick={() => setCurrentSection('auditsSection')}>
            <i className="fa-solid fa-clipboard-check"></i> Asset Audits
          </button>
          <button className={`nav-link ${currentSection === 'reportsSection' ? 'active' : ''}`} onClick={() => setCurrentSection('reportsSection')}>
            <i className="fa-solid fa-chart-pie"></i> Reports & Analytics
          </button>
          <button className={`nav-link ${currentSection === 'logsSection' ? 'active' : ''}`} onClick={() => setCurrentSection('logsSection')}>
            <i className="fa-solid fa-receipt"></i> System Logs
          </button>
        </nav>
        <div style={{ padding: '20px', borderTop: '1px solid var(--border-color)' }}>
          <button className="nav-link" onClick={() => setCurrentUser(null)} style={{ color: 'var(--status-maintenance)' }}>
            <i className="fa-solid fa-right-from-bracket"></i> Sign Out
          </button>
        </div>
      </aside>

      {/* MAIN CONTAINER */}
      <main className="main-wrapper">
        <header className="top-header">
          <div className="header-title">
            <h2>{currentSection.replace('Section', '').replace(/^\w/, c => c.toUpperCase())}</h2>
          </div>
          <div className="header-actions">
            {/* ROLE SWITCHER */}
            <div className="role-switcher-container">
              <label>Role Switcher:</label>
              <select value={activeRole} onChange={e => {
                setActiveRole(e.target.value);
                logAction(currentUser.name, 'ROLE_SIMULATE', `Switched active capability role to: ${e.target.value}`);
              }} className="role-select">
                <option value="Admin">Admin</option>
                <option value="Asset Manager">Asset Manager</option>
                <option value="Department Head">Dept Head</option>
                <option value="Employee">Employee</option>
              </select>
            </div>

            {/* Notifications Trigger */}
            <button className="notifications-trigger" onClick={() => setShowNotificationsList(!showNotificationsList)}>
              <i className="fa-solid fa-bell"></i>
              {notifications.filter(n => !n.is_read).length > 0 && (
                <span className="notifications-badge">{notifications.filter(n => !n.is_read).length}</span>
              )}
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <i className="fa-solid fa-circle-user" style={{ fontSize: '1.8rem', color: 'var(--accent-primary)' }}></i>
              <div style={{ fontSize: '0.85rem', textAlign: 'left' }}>
                <div style={{ fontWeight: '600' }}>{currentUser.name}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{activeRole}</div>
              </div>
            </div>
          </div>

          {/* Notifications List overlay dropdown */}
          {showNotificationsList && (
            <div className="notifications-panel" style={{ display: 'flex' }}>
              <div className="panel-header">
                <h3>Notifications</h3>
                <button className="btn btn-secondary btn-sm" onClick={clearNotifications}>Clear All</button>
              </div>
              <div className="panel-body">
                {notifications.length === 0 ? (
                  <div style={{ padding: '20px', color: 'var(--text-muted)', fontSize: '0.85rem', textAlign: 'center' }}>No new notifications.</div>
                ) : (
                  notifications.map(n => (
                    <div key={n.id} className="noti-item">
                      <div>{n.text}</div>
                      <div className="noti-time">{n.timestamp}</div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </header>

        {/* CONTAINER ROUTED VIEWS */}
        <div className="view-container">
          
          {/* ========================================== */}
          // VIEW A: DASHBOARD
          {/* ========================================== */}
          {currentSection === 'dashboardSection' && (
            <div className="view-section active">
              <div className="dashboard-kpi-grid">
                <div className="kpi-card">
                  <div className="kpi-icon green"><i className="fa-solid fa-circle-check"></i></div>
                  <div className="kpi-info">
                    <h4>Available Assets</h4>
                    <div className="kpi-value">{availableCount}</div>
                  </div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-icon blue"><i className="fa-solid fa-user-tag"></i></div>
                  <div className="kpi-info">
                    <h4>Allocated</h4>
                    <div className="kpi-value">{allocatedCount}</div>
                  </div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-icon orange"><i className="fa-solid fa-business-time"></i></div>
                  <div className="kpi-info">
                    <h4>Active Bookings</h4>
                    <div className="kpi-value">{activeBookings}</div>
                  </div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-icon red"><i className="fa-solid fa-screwdriver-wrench"></i></div>
                  <div className="kpi-info">
                    <h4>In Maintenance</h4>
                    <div className="kpi-value">{maintenanceCount}</div>
                  </div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-icon pink"><i className="fa-solid fa-triangle-exclamation"></i></div>
                  <div className="kpi-info">
                    <h4>Overdue Returns</h4>
                    <div className="kpi-value">{overdueAssets.length}</div>
                  </div>
                </div>
              </div>

              <div className="dashboard-actions-row">
                <div className="card">
                  <div className="card-title" style={{ color: 'var(--status-maintenance)' }}>
                    <i className="fa-solid fa-circle-exclamation"></i> Overdue Return Alerts
                  </div>
                  <div className="overdue-list">
                    {overdueAssets.length === 0 ? (
                      <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>No overdue items.</div>
                    ) : (
                      overdueAssets.map(a => (
                        <div key={a.id} className="overdue-item">
                          <div style={{ fontSize: '0.85rem' }}>
                            <strong>{a.tag}</strong> - {a.name} (Held by: {getHolderName(a.held_by)})
                            <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: '2px' }}>Due: {a.expected_return}</div>
                          </div>
                          <span className="overdue-tag">Overdue</span>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="card">
                  <div className="card-title"><i className="fa-solid fa-bolt"></i> Quick Actions</div>
                  <div className="quick-actions-box">
                    <button className="btn btn-primary" onClick={() => {
                      if (checkRole(['Admin', 'Asset Manager'])) setActiveModal('register');
                      else alert('Access Denied: Managers only.');
                    }}><i className="fa-solid fa-plus"></i> Register Asset</button>
                    <button className="btn btn-secondary" onClick={() => {
                      // Preload assets in booking select
                      const bookable = assets.filter(a => a.is_bookable);
                      if (bookable.length > 0) setFormBookAsset(bookable[0].id);
                      setActiveModal('booking');
                    }}><i className="fa-solid fa-calendar-plus"></i> Book Shared Resource</button>
                    <button className="btn btn-secondary" onClick={() => {
                      if (assets.length > 0) setFormMaintAsset(assets[0].id);
                      setActiveModal('maintenance');
                    }}><i className="fa-solid fa-screwdriver-wrench"></i> Raise Repair Request</button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ========================================== */}
          // VIEW B: ORG SETUP (ADMIN ONLY)
          {/* ========================================== */}
          {currentSection === 'orgSetupSection' && checkRole(['Admin']) && (
            <div className="view-section active">
              <div className="tabs-nav">
                <button className={`tab-btn ${orgActiveTab === 'tabDepartments' ? 'active' : ''}`} onClick={() => setOrgActiveTab('tabDepartments')}>Departments</button>
                <button className={`tab-btn ${orgActiveTab === 'tabCategories' ? 'active' : ''}`} onClick={() => setOrgActiveTab('tabCategories')}>Asset Categories</button>
                <button className={`tab-btn ${orgActiveTab === 'tabEmployeeDirectory' ? 'active' : ''}`} onClick={() => setOrgActiveTab('tabEmployeeDirectory')}>Employee Directory</button>
              </div>

              {orgActiveTab === 'tabDepartments' && (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
                    <h3>Department Registry</h3>
                    <button className="btn btn-primary btn-sm" onClick={() => setActiveModal('orgDept')}><i className="fa-solid fa-plus"></i> Create Department</button>
                  </div>
                  <div className="table-responsive">
                    <table>
                      <thead>
                        <tr>
                          <th>Department Name</th>
                          <th>Department Head</th>
                          <th>Parent Hierarchy</th>
                          <th>Status</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {departments.map(d => (
                          <tr key={d.id}>
                            <td><strong>{d.name}</strong></td>
                            <td>{d.head_id ? getEmployeeName(d.head_id) : 'Unassigned'}</td>
                            <td>{d.parent_id ? getDeptName(d.parent_id) : 'None'}</td>
                            <td><span className={`badge ${d.status === 'Active' ? 'badge-available' : 'badge-retired'}`}>{d.status}</span></td>
                            <td>
                              <button className="btn btn-secondary btn-sm" onClick={() => handleToggleDeptStatus(d.id, d.status)}>{d.status === 'Active' ? 'Deactivate' : 'Activate'}</button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {orgActiveTab === 'tabCategories' && (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
                    <h3>Category Parameters</h3>
                    <button className="btn btn-primary btn-sm" onClick={() => setActiveModal('orgCategory')}><i className="fa-solid fa-plus"></i> Create Category</button>
                  </div>
                  <div className="table-responsive">
                    <table>
                      <thead>
                        <tr>
                          <th>Category Name</th>
                          <th>Warranty Tracking?</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {categories.map(c => (
                          <tr key={c.id}>
                            <td><strong>{c.name}</strong></td>
                            <td>{c.has_warranty ? 'Yes' : 'No'}</td>
                            <td>
                              <button className="btn btn-secondary btn-sm" onClick={() => handleDeleteCategory(c.id)}><i className="fa-solid fa-trash"></i></button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {orgActiveTab === 'tabEmployeeDirectory' && (
                <div>
                  <div className="table-responsive">
                    <table>
                      <thead>
                        <tr>
                          <th>Name</th>
                          <th>Email</th>
                          <th>Department</th>
                          <th>Role</th>
                          <th>Status</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {employees.map(emp => (
                          <tr key={emp.id}>
                            <td>{emp.name}</td>
                            <td>{emp.email}</td>
                            <td>{getDeptName(emp.department_id)}</td>
                            <td>
                              <select value={emp.role} onChange={e => handlePromoteRole(emp.id, e.target.value)} className="form-control" style={{ padding: '4px', fontSize: '0.8rem' }}>
                                <option value="Employee">Employee</option>
                                <option value="Department Head">Department Head</option>
                                <option value="Asset Manager">Asset Manager</option>
                                <option value="Admin">Admin</option>
                              </select>
                            </td>
                            <td><span className="badge badge-available">{emp.status}</span></td>
                            <td>
                              <button className="btn btn-secondary btn-sm" onClick={() => handleToggleEmpStatus(emp.id, emp.status)}><i className="fa-solid fa-ban"></i></button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ========================================== */}
          // VIEW C: ASSETS DIRECTORY
          {/* ========================================== */}
          {currentSection === 'assetsSection' && (
            <div className="view-section active">
              <div className="section-header">
                <h2>Enterprise Asset Directory</h2>
                {checkRole(['Admin', 'Asset Manager']) && (
                  <button className="btn btn-primary" onClick={() => setActiveModal('register')}><i className="fa-solid fa-plus"></i> Register New Asset</button>
                )}
              </div>

              <div className="filters-header">
                <input type="text" value={assetSearch} onChange={e => setAssetSearch(e.target.value)} className="form-control" placeholder="Search Tag, Serial, Location..." style={{ maxWidth: '300px' }} />
                <select value={assetCatFilter} onChange={e => setAssetCatFilter(e.target.value)} className="form-control" style={{ maxWidth: '180px' }}>
                  <option value="">All Categories</option>
                  {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <select value={assetStatusFilter} onChange={e => setAssetStatusFilter(e.target.value)} className="form-control" style={{ maxWidth: '180px' }}>
                  <option value="">All Statuses</option>
                  <option value="Available">Available</option>
                  <option value="Allocated">Allocated</option>
                  <option value="Reserved">Reserved</option>
                  <option value="Under Maintenance">Under Maintenance</option>
                  <option value="Lost">Lost</option>
                  <option value="Retired">Retired</option>
                  <option value="Disposed">Disposed</option>
                </select>
              </div>

              <div className="table-responsive">
                <table>
                  <thead>
                    <tr>
                      <th>Asset Tag</th>
                      <th>Name</th>
                      <th>Category</th>
                      <th>Serial</th>
                      <th>Location</th>
                      <th>Bookable?</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredAssetsList.map(a => (
                      <tr key={a.id}>
                        <td><strong>{a.tag}</strong></td>
                        <td>{a.name}</td>
                        <td>{getCategoryName(a.category_id)}</td>
                        <td>{a.serial}</td>
                        <td>{a.location}</td>
                        <td>{a.is_bookable ? 'Yes' : 'No'}</td>
                        <td><span className={`badge badge-${a.status.toLowerCase().replace(' ', '')}`}>{a.status}</span></td>
                        <td>
                          <div style={{ display: 'flex', gap: '8px' }}>
                            {checkRole(['Admin', 'Asset Manager']) && a.status === 'Available' && (
                              <button className="btn btn-primary btn-sm" onClick={() => {
                                setSelectedAssetForAllocate(a);
                                setFormAllocAsset(a.id);
                                setActiveModal('allocate');
                              }}>Allocate</button>
                            )}
                            {checkRole(['Admin', 'Asset Manager']) && a.status === 'Allocated' && (
                              <button className="btn btn-secondary btn-sm" onClick={() => {
                                setSelectedAssetForReturn(a);
                                setActiveModal('return');
                              }}>Return</button>
                            )}
                            <button className="btn btn-secondary btn-sm" onClick={() => {
                              const history = logs.filter(l => l.details.includes(a.tag));
                              if (history.length === 0) alert(`No logs found for ${a.tag}`);
                              else alert(history.map(h => `[${h.timestamp}] ${h.action}: ${h.details}`).join('\n\n'));
                            }}><i className="fa-solid fa-history"></i></button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ========================================== */}
          // VIEW D: ALLOCATIONS & TRANSFERS
          {/* ========================================== */}
          {currentSection === 'allocationsSection' && (
            <div className="view-section active">
              <div className="tabs-nav">
                <button className={`tab-btn ${allocActiveTab === 'tabActiveAllocations' ? 'active' : ''}`} onClick={() => setAllocActiveTab('tabActiveAllocations')}>Active Allocations</button>
                <button className={`tab-btn ${allocActiveTab === 'tabTransferRequests' ? 'active' : ''}`} onClick={() => setAllocActiveTab('tabTransferRequests')}>Transfer Requests</button>
              </div>

              {allocActiveTab === 'tabActiveAllocations' && (
                <div>
                  {checkRole(['Admin', 'Asset Manager']) && (
                    <div style={{ marginBottom: '20px' }}>
                      <button className="btn btn-primary btn-sm" onClick={() => {
                        const av = assets.filter(a => a.status === 'Available');
                        if (av.length > 0) setFormAllocAsset(av[0].id);
                        setActiveModal('allocate');
                      }}><i className="fa-solid fa-handshake"></i> Allocate Asset</button>
                    </div>
                  )}
                  <div className="table-responsive">
                    <table>
                      <thead>
                        <tr>
                          <th>Asset Tag</th>
                          <th>Asset Name</th>
                          <th>Held By</th>
                          <th>Expected Return</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {assets.filter(a => a.status === 'Allocated').map(a => (
                          <tr key={a.id}>
                            <td><strong>{a.tag}</strong></td>
                            <td>{a.name}</td>
                            <td>{getHolderName(a.held_by)}</td>
                            <td>{a.expected_return || 'Indefinite'}</td>
                            <td>
                              {checkRole(['Admin', 'Asset Manager']) ? (
                                <button className="btn btn-secondary btn-sm" onClick={() => {
                                  setSelectedAssetForReturn(a);
                                  setActiveModal('return');
                                }}>Return</button>
                              ) : (
                                <button className="btn btn-primary btn-sm" onClick={() => {
                                  setSelectedAssetForTransfer(a);
                                  setFormTransTarget(employees[0]?.id || '');
                                  setActiveModal('transfer');
                                }}>Request Transfer</button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {allocActiveTab === 'tabTransferRequests' && (
                <div className="table-responsive">
                  <table>
                    <thead>
                      <tr>
                        <th>Asset Target</th>
                        <th>From Employee</th>
                        <th>Requested To</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {transfers.map(t => {
                        const asset = assets.find(a => a.id === t.asset_id);
                        return (
                          <tr key={t.id}>
                            <td><strong>{asset?.tag}</strong> - {asset?.name}</td>
                            <td>{getEmployeeName(t.from_employee_id)}</td>
                            <td>{getEmployeeName(t.to_employee_id)}</td>
                            <td><span className={`badge badge-${t.status.toLowerCase()}`}>{t.status}</span></td>
                            <td>
                              {t.status === 'Pending' && checkRole(['Admin', 'Asset Manager', 'Department Head']) ? (
                                <div style={{ display: 'flex', gap: '8px' }}>
                                  <button className="btn btn-primary btn-sm" onClick={() => handleApproveTransfer(t.id)}>Approve</button>
                                  <button className="btn btn-danger btn-sm" onClick={() => handleRejectTransfer(t.id)}>Reject</button>
                                </div>
                              ) : (
                                <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>{t.status}</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* ========================================== */}
          // VIEW E: RESOURCE BOOKINGS
          {/* ========================================== */}
          {currentSection === 'bookingsSection' && (
            <div className="view-section active">
              <div className="section-header">
                <h2>Shared Resource Time-slot Booking</h2>
                <button className="btn btn-primary" onClick={() => {
                  const bookable = assets.filter(a => a.is_bookable);
                  if (bookable.length > 0) setFormBookAsset(bookable[0].id);
                  setActiveModal('booking');
                }}><i className="fa-solid fa-calendar-plus"></i> Reserve Slot</button>
              </div>

              <div className="calendar-layout">
                <div>
                  <h3 style={{ fontSize: '0.95rem', marginBottom: '12px', color: 'var(--text-muted)' }}>Shared Resources</h3>
                  <div className="resource-selector-list">
                    {assets.filter(a => a.is_bookable).map(a => (
                      <div key={a.id} className={`resource-card ${bookingSelectedAssetId === a.id ? 'active' : ''}`} onClick={() => setBookingSelectedAssetId(a.id)}>
                        <div style={{ fontWeight: '600', fontSize: '0.9rem' }}>{a.name}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Tag: {a.tag} • {a.location}</div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="card">
                  <div className="calendar-header">
                    <h3>{assets.find(a => a.id === bookingSelectedAssetId)?.name || 'Resource'} Schedule</h3>
                    <input type="date" value={bookingDate} onChange={e => setBookingDate(e.target.value)} className="form-control" style={{ width: '170px' }} />
                  </div>
                  <div className="calendar-grid">
                    <div className="time-column">
                      {['09:00 AM', '10:00 AM', '11:00 AM', '12:00 PM', '01:00 PM', '02:00 PM', '03:00 PM', '04:00 PM', '05:00 PM', '06:00 PM', '07:00 PM', '08:00 PM'].map(t => (
                        <div key={t} className="time-slot-label">{t}</div>
                      ))}
                    </div>
                    <div className="slots-column">
                      {bookings.filter(b => b.asset_id === bookingSelectedAssetId && b.date.substring(0, 10) === bookingDate && b.status !== 'Cancelled').map(b => {
                        const startDec = parseTimeToDecimal(b.start_time);
                        const endDec = parseTimeToDecimal(b.end_time);
                        if (startDec >= 9 && endDec <= 20) {
                          const top = (startDec - 9) * 50;
                          const height = (endDec - startDec) * 50;
                          return (
                            <div key={b.id} className="booking-item-block" style={{ top: `${top}px`, height: `${height}px` }}>
                              {checkRole(['Admin', 'Asset Manager']) || b.employee_id === currentUser.id ? (
                                <button className="btn btn-danger btn-sm" style={{ position: 'absolute', right: '10px', padding: '2px 6px', fontSize: '0.65rem' }} onClick={() => handleCancelBooking(b.id)}>
                                  <i className="fa-solid fa-trash"></i>
                                </button>
                              ) : null}
                              <div className="booking-item-title">Reserved by: {getEmployeeName(b.employee_id)}</div>
                              <div className="booking-item-time">{b.start_time.substring(0, 5)} - {b.end_time.substring(0, 5)}</div>
                            </div>
                          );
                        }
                        return null;
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ========================================== */}
          // VIEW F: MAINTENANCE
          {/* ========================================== */}
          {currentSection === 'maintenanceSection' && (
            <div className="view-section active">
              <div className="section-header">
                <h2>Asset Maintenance Workflows</h2>
                <button className="btn btn-primary" onClick={() => {
                  if (assets.length > 0) setFormMaintAsset(assets[0].id);
                  setActiveModal('maintenance');
                }}><i className="fa-solid fa-triangle-exclamation"></i> Raise Request</button>
              </div>

              <div className="table-responsive">
                <table>
                  <thead>
                    <tr>
                      <th>Asset</th>
                      <th>Priority</th>
                      <th>Description</th>
                      <th>Reported By</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {maintenance.map(m => {
                      const asset = assets.find(a => a.id === m.asset_id);
                      return (
                        <tr key={m.id}>
                          <td><strong>{asset?.tag}</strong> - {asset?.name}</td>
                          <td><span style={{ color: m.priority === 'High' || m.priority === 'Critical' ? 'var(--status-maintenance)' : 'inherit', fontWeight: 'bold' }}>{m.priority}</span></td>
                          <td>{m.description}</td>
                          <td>{getEmployeeName(m.reported_by)}</td>
                          <td><span className={`badge badge-${m.status === 'Resolved' ? 'available' : m.status === 'Pending' ? 'reserved' : 'maintenance'}`}>{m.status}</span></td>
                          <td>
                            {checkRole(['Admin', 'Asset Manager']) ? (
                              <div>
                                {m.status === 'Pending' && (
                                  <div style={{ display: 'flex', gap: '8px' }}>
                                    <button className="btn btn-primary btn-sm" onClick={() => handleUpdateMaintenance(m.id, 'Approved')}>Approve</button>
                                    <button className="btn btn-danger btn-sm" onClick={() => handleUpdateMaintenance(m.id, 'Rejected')}>Reject</button>
                                  </div>
                                )}
                                {m.status === 'Approved' && (
                                  <button className="btn btn-secondary btn-sm" onClick={() => handleUpdateMaintenance(m.id, 'In Progress')}>Start Work</button>
                                )}
                                {m.status === 'In Progress' && (
                                  <button className="btn btn-primary btn-sm" onClick={() => handleUpdateMaintenance(m.id, 'Resolved')}>Mark Resolved</button>
                                )}
                              </div>
                            ) : (
                              <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>{m.status}</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ========================================== */}
          // VIEW G: ASSET AUDITS
          {/* ========================================== */}
          {currentSection === 'auditsSection' && (
            <div className="view-section active">
              <div className="section-header">
                <h2>Asset Audit Cycles</h2>
                {checkRole(['Admin']) && (
                  <button className="btn btn-primary" onClick={() => setActiveModal('audit')}><i className="fa-solid fa-plus-circle"></i> Create Audit Cycle</button>
                )}
              </div>

              <div className="dashboard-actions-row">
                <div className="card">
                  <div className="card-title">Active Audit Cycles</div>
                  <div className="table-responsive">
                    <table>
                      <thead>
                        <tr>
                          <th>Title</th>
                          <th>Scope (Dept)</th>
                          <th>Status</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {audits.map(au => (
                          <tr key={au.id}>
                            <td><strong>{au.title}</strong></td>
                            <td>{getDeptName(au.department_id)}</td>
                            <td><span className={`badge ${au.status === 'Open' ? 'badge-reserved' : 'badge-available'}`}>{au.status}</span></td>
                            <td>
                              {au.status === 'Open' && (
                                <button className="btn btn-primary btn-sm" onClick={() => loadAuditChecklist(au.id)}>Log Findings</button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {activeAuditId && (
                  <div className="card">
                    <div className="card-title" style={{ justifyContent: 'space-between' }}>
                      <span>Audit Verification Checklist</span>
                      <span style={{ fontSize: '0.8rem', fontWeight: 'normal' }}>{audits.find(a => a.id === activeAuditId)?.title}</span>
                    </div>
                    <div className="audit-checklist">
                      {assets.filter(a => {
                        // Demo fallback check: show assets in dept
                        if (a.held_by?.startsWith('Employee-')) {
                          const empId = parseInt(a.held_by.replace('Employee-', ''));
                          const emp = employees.find(e => e.id === empId);
                          return emp?.department_id === audits.find(au => au.id === activeAuditId)?.department_id;
                        }
                        return false;
                      }).map(a => (
                        <div key={a.id} className="audit-check-item">
                          <div>
                            <div style={{ fontWeight: '600', fontSize: '0.9rem' }}>{a.tag} - {a.name}</div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Status: {a.status}</div>
                          </div>
                          <div className="audit-actions">
                            <button className={`audit-action-btn ${auditResultsMap[a.id] === 'Verified' ? 'active-verified' : ''}`} onClick={() => saveAuditResult(a.id, 'Verified')}>Verified</button>
                            <button className={`audit-action-btn ${auditResultsMap[a.id] === 'Missing' ? 'active-missing' : ''}`} onClick={() => saveAuditResult(a.id, 'Missing')}>Missing</button>
                            <button className={`audit-action-btn ${auditResultsMap[a.id] === 'Damaged' ? 'active-damaged' : ''}`} onClick={() => saveAuditResult(a.id, 'Damaged')}>Damaged</button>
                          </div>
                        </div>
                      ))}
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '15px' }}>
                      <button className="btn btn-primary btn-sm" onClick={() => handleCloseAuditCycle(activeAuditId)}>Close Audit Cycle</button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ========================================== */}
          // VIEW H: ANALYTICS REPORTS
          {/* ========================================== */}
          {currentSection === 'reportsSection' && (
            <div className="view-section active">
              <div className="charts-grid">
                <div className="card">
                  <div className="card-title">Asset Lifecycle Distribution</div>
                  <div className="chart-wrapper">
                    <canvas ref={statusChartRef}></canvas>
                  </div>
                </div>
                <div className="card">
                  <div className="card-title">Resource Bookings Usage Heatmap</div>
                  <div className="chart-wrapper">
                    <canvas ref={bookingChartRef}></canvas>
                  </div>
                </div>
                <div className="card">
                  <div className="card-title">Maintenance Events by Category</div>
                  <div className="chart-wrapper">
                    <canvas ref={maintChartRef}></canvas>
                  </div>
                </div>
                <div className="card">
                  <div className="card-title">Department Asset Allocations</div>
                  <div className="chart-wrapper">
                    <canvas ref={deptChartRef}></canvas>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ========================================== */}
          // VIEW I: SYSTEM LOGS
          {/* ========================================== */}
          {currentSection === 'logsSection' && (
            <div className="view-section active">
              <div className="table-responsive">
                <table>
                  <thead>
                    <tr>
                      <th>Timestamp</th>
                      <th>Action</th>
                      <th>Performed By</th>
                      <th>Details</th>
                    </tr>
                  </thead>
                  <tbody>
                    {logs.map(l => (
                      <tr key={l.id}>
                        <td style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>{l.timestamp}</td>
                        <td><span style={{ fontWeight: 600 }}>{l.action}</span></td>
                        <td>{l.user_id}</td>
                        <td>{l.details}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

        </div>
      </main>

      {/* ========================================== */}
      // MODAL DRAWERS RENDERING
      {/* ========================================== */}

      {/* MODAL: REGISTER */}
      {activeModal === 'register' && (
        <div className="modal-overlay active">
          <div className="modal-content">
            <div className="modal-header">
              <h3>Register New Asset</h3>
              <button className="modal-close" onClick={() => setActiveModal(null)}><i className="fa-solid fa-xmark"></i></button>
            </div>
            <form onSubmit={submitRegisterAsset}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label>Asset Name *</label>
                    <input type="text" value={formRegName} onChange={e => setFormRegName(e.target.value)} className="form-control" placeholder="MacBook Pro" required />
                  </div>
                  <div className="form-group">
                    <label>Category *</label>
                    <select value={formRegCat} onChange={e => setFormRegCat(e.target.value)} className="form-control" required>
                      {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Serial Number *</label>
                    <input type="text" value={formRegSerial} onChange={e => setFormRegSerial(e.target.value)} className="form-control" placeholder="S/N: 2212FF" required />
                  </div>
                  <div className="form-group">
                    <label>Cost ($)</label>
                    <input type="number" value={formRegCost} onChange={e => setFormRegCost(e.target.value)} className="form-control" placeholder="1200" />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Location *</label>
                    <input type="text" value={formRegLoc} onChange={e => setFormRegLoc(e.target.value)} className="form-control" placeholder="HQ Floor 3" required />
                  </div>
                  <div className="form-group">
                    <label>Condition *</label>
                    <select value={formRegCond} onChange={e => setFormRegCond(e.target.value)} className="form-control">
                      <option value="New">New</option>
                      <option value="Good">Good</option>
                      <option value="Fair">Fair</option>
                      <option value="Poor">Poor</option>
                    </select>
                  </div>
                </div>
                <div className="checkbox-group">
                  <input type="checkbox" id="bookableCheck" checked={formRegBookable} onChange={e => setFormRegBookable(e.target.checked)} />
                  <label htmlFor="bookableCheck">Flag as shared bookable resource</label>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setActiveModal(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save Asset</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ALLOCATE */}
      {activeModal === 'allocate' && (
        <div className="modal-overlay active">
          <div className="modal-content">
            <div className="modal-header">
              <h3>Allocate Asset</h3>
              <button className="modal-close" onClick={() => setActiveModal(null)}><i className="fa-solid fa-xmark"></i></button>
            </div>
            <form onSubmit={submitAllocateAsset}>
              <div className="modal-body">
                <div className="form-group">
                  <label>Asset Selected</label>
                  <input type="text" value={selectedAssetForAllocate ? `${selectedAssetForAllocate.tag} - ${selectedAssetForAllocate.name}` : ''} className="form-control" readOnly />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Allocation Target *</label>
                    <select value={formAllocType} onChange={e => setFormAllocType(e.target.value)} className="form-control">
                      <option value="Employee">Employee Checkout</option>
                      <option value="Department">Department Assignment</option>
                    </select>
                  </div>
                  {formAllocType === 'Employee' ? (
                    <div className="form-group">
                      <label>Select Employee *</label>
                      <select value={formAllocEmp} onChange={e => setFormAllocEmp(e.target.value)} className="form-control" required>
                        {employees.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
                      </select>
                    </div>
                  ) : (
                    <div className="form-group">
                      <label>Select Department *</label>
                      <select value={formAllocDept} onChange={e => setFormAllocDept(e.target.value)} className="form-control" required>
                        {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                      </select>
                    </div>
                  )}
                </div>
                <div className="form-group">
                  <label>Expected Return Date</label>
                  <input type="date" value={formAllocDate} onChange={e => setFormAllocDate(e.target.value)} className="form-control" />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setActiveModal(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Allocate</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: TRANSFER */}
      {activeModal === 'transfer' && (
        <div className="modal-overlay active">
          <div className="modal-content">
            <div className="modal-header">
              <h3>Request Asset Transfer</h3>
              <button className="modal-close" onClick={() => setActiveModal(null)}><i className="fa-solid fa-xmark"></i></button>
            </div>
            <form onSubmit={submitTransferRequest}>
              <div className="modal-body">
                <div className="form-group">
                  <label>Asset Requested</label>
                  <input type="text" value={selectedAssetForTransfer ? `${selectedAssetForTransfer.tag} - ${selectedAssetForTransfer.name}` : ''} className="form-control" readOnly />
                </div>
                <div className="form-group">
                  <label>Current Holder</label>
                  <input type="text" value={selectedAssetForTransfer ? getHolderName(selectedAssetForTransfer.held_by) : ''} className="form-control" readOnly />
                </div>
                <div className="form-group">
                  <label>Transfer Destination Employee *</label>
                  <select value={formTransTarget} onChange={e => setFormTransTarget(e.target.value)} className="form-control" required>
                    {employees.filter(e => e.id !== (selectedAssetForTransfer?.held_by && parseInt(selectedAssetForTransfer.held_by.replace('Employee-', '')))).map(emp => (
                      <option key={emp.id} value={emp.id}>{emp.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setActiveModal(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Request Transfer</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: RETURN */}
      {activeModal === 'return' && (
        <div className="modal-overlay active">
          <div className="modal-content">
            <div className="modal-header">
              <h3>Log Asset Return Check-in</h3>
              <button className="modal-close" onClick={() => setActiveModal(null)}><i className="fa-solid fa-xmark"></i></button>
            </div>
            <form onSubmit={submitReturnAsset}>
              <div className="modal-body">
                <div className="form-group">
                  <label>Asset Target</label>
                  <input type="text" value={selectedAssetForReturn ? `${selectedAssetForReturn.tag} - ${selectedAssetForReturn.name}` : ''} className="form-control" readOnly />
                </div>
                <div className="form-group">
                  <label>Condition Check-In *</label>
                  <select value={formReturnCondition} onChange={e => setFormReturnCondition(e.target.value)} className="form-control">
                    <option value="New">New</option>
                    <option value="Good">Good</option>
                    <option value="Fair">Fair</option>
                    <option value="Poor">Poor</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Check-in Return Notes *</label>
                  <textarea value={formReturnNotes} onChange={e => setFormReturnNotes(e.target.value)} className="form-control" rows={3} placeholder="Provide return detail notes..." required></textarea>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setActiveModal(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Submit Return</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: BOOKING */}
      {activeModal === 'booking' && (
        <div className="modal-overlay active">
          <div className="modal-content">
            <div className="modal-header">
              <h3>Book Shared Resource</h3>
              <button className="modal-close" onClick={() => setActiveModal(null)}><i className="fa-solid fa-xmark"></i></button>
            </div>
            <form onSubmit={submitBooking}>
              <div className="modal-body">
                <div className="form-group">
                  <label>Select Resource *</label>
                  <select value={formBookAsset} onChange={e => setFormBookAsset(e.target.value)} className="form-control" required>
                    {assets.filter(a => a.is_bookable).map(a => <option key={a.id} value={a.id}>{a.tag} - {a.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Date *</label>
                  <input type="date" value={formBookDate} onChange={e => setFormBookDate(e.target.value)} className="form-control" required />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Start Time *</label>
                    <input type="time" value={formBookStart} onChange={e => setFormBookStart(e.target.value)} className="form-control" required />
                  </div>
                  <div className="form-group">
                    <label>End Time *</label>
                    <input type="time" value={formBookEnd} onChange={e => setFormBookEnd(e.target.value)} className="form-control" required />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setActiveModal(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Reserve Slot</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: MAINTENANCE */}
      {activeModal === 'maintenance' && (
        <div className="modal-overlay active">
          <div className="modal-content">
            <div className="modal-header">
              <h3>Raise Repair Request</h3>
              <button className="modal-close" onClick={() => setActiveModal(null)}><i className="fa-solid fa-xmark"></i></button>
            </div>
            <form onSubmit={submitMaintenance}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label>Select Asset *</label>
                    <select value={formMaintAsset} onChange={e => setFormMaintAsset(e.target.value)} className="form-control" required>
                      {assets.map(a => <option key={a.id} value={a.id}>{a.tag} - {a.name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Priority *</label>
                    <select value={formMaintPriority} onChange={e => setFormMaintPriority(e.target.value)} className="form-control">
                      <option value="Low">Low</option>
                      <option value="Medium">Medium</option>
                      <option value="High">High</option>
                      <option value="Critical">Critical</option>
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label>Describe Issue Symptoms *</label>
                  <textarea value={formMaintDesc} onChange={e => setFormMaintDesc(e.target.value)} className="form-control" rows={3} placeholder="Details of hardware/software failure..." required></textarea>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setActiveModal(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Submit Ticket</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: AUDIT */}
      {activeModal === 'audit' && (
        <div className="modal-overlay active">
          <div className="modal-content">
            <div className="modal-header">
              <h3>Create Audit Cycle</h3>
              <button className="modal-close" onClick={() => setActiveModal(null)}><i className="fa-solid fa-xmark"></i></button>
            </div>
            <form onSubmit={submitAuditCycle}>
              <div className="modal-body">
                <div className="form-group">
                  <label>Audit Title *</label>
                  <input type="text" value={formAuditTitle} onChange={e => setFormAuditTitle(e.target.value)} className="form-control" placeholder="Annual Q3 Inventory Check" required />
                </div>
                <div className="form-group">
                  <label>Target Scope (Dept) *</label>
                  <select value={formAuditDept} onChange={e => setFormAuditDept(e.target.value)} className="form-control" required>
                    {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Assign Lead Auditor *</label>
                  <select value={formAuditAuditor} onChange={e => setFormAuditAuditor(e.target.value)} className="form-control" required>
                    {employees.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setActiveModal(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Start Audit</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ORG DEPT */}
      {activeModal === 'orgDept' && (
        <div className="modal-overlay active">
          <div className="modal-content">
            <div className="modal-header">
              <h3>Create Department</h3>
              <button className="modal-close" onClick={() => setActiveModal(null)}><i className="fa-solid fa-xmark"></i></button>
            </div>
            <form onSubmit={submitDept}>
              <div className="modal-body">
                <div className="form-group">
                  <label>Department Name *</label>
                  <input type="text" value={formDeptName} onChange={e => setFormDeptName(e.target.value)} className="form-control" placeholder="Operations & Logistics" required />
                </div>
                <div className="form-group">
                  <label>Parent Hierarchy (Optional)</label>
                  <select value={formDeptParent} onChange={e => setFormDeptParent(e.target.value)} className="form-control">
                    <option value="">None (Top Level)</option>
                    {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setActiveModal(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save Department</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ORG CATEGORY */}
      {activeModal === 'orgCategory' && (
        <div className="modal-overlay active">
          <div className="modal-content">
            <div className="modal-header">
              <h3>Create Asset Category</h3>
              <button className="modal-close" onClick={() => setActiveModal(null)}><i className="fa-solid fa-xmark"></i></button>
            </div>
            <form onSubmit={submitCategory}>
              <div className="modal-body">
                <div className="form-group">
                  <label>Category Name *</label>
                  <input type="text" value={formCatName} onChange={e => setFormCatName(e.target.value)} className="form-control" placeholder="Heavy Machinery" required />
                </div>
                <div className="checkbox-group">
                  <input type="checkbox" id="catWarrantyCheck" checked={formCatWarranty} onChange={e => setFormCatWarranty(e.target.checked)} />
                  <label htmlFor="catWarrantyCheck">Track warranty options for this category</label>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setActiveModal(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save Category</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function parseTimeToDecimal(timeStr) {
  const parts = timeStr.split(':');
  return parseInt(parts[0]) + (parseInt(parts[1]) / 60);
}
