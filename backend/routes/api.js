// ===================================================
// AssetFlow Backend API Routing (Express JS Router)
// ===================================================

const express = require('express');
const router = express.Router();
const db = require('../config/db');

// Helper to log audit trail
async function logAction(user, action, details) {
  try {
    await db.query('INSERT INTO logs (user_id, action, details) VALUES (?, ?, ?)', [
      user, action, details
    ]);
  } catch (err) {
    console.error(`[LOG FAILURE] Failed to write audit log: ${err.message}`);
  }
}

// Helper to dispatch alerts
async function dispatchNotification(userId, text) {
  try {
    await db.query('INSERT INTO notifications (user_id, text, is_read) VALUES (?, ?, 0)', [
      userId, text
    ]);
  } catch (err) {
    console.error(`[ALERT FAILURE] Failed to dispatch alert: ${err.message}`);
  }
}

// ==========================================
// 1. AUTHENTICATION MODULE
// ==========================================

router.post('/auth/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const employees = await db.query('SELECT * FROM employees WHERE email = ?', [email]);
    const emp = employees[0];
    
    if (emp && emp.password === password) {
      if (emp.status !== 'Active') {
        return res.status(403).json({ error: 'This employee account is deactivated.' });
      }
      await logAction(emp.name, 'LOGIN_SUCCESS', `Logged in email: ${email}`);
      res.json({ user: { id: emp.id, name: emp.name, email: emp.email, role: emp.role, departmentId: emp.department_id } });
    } else {
      res.status(401).json({ error: 'Invalid login email or password credentials.' });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/auth/signup', async (req, res) => {
  const { name, email, departmentId, password } = req.body;
  try {
    // Collision check
    const check = await db.query('SELECT * FROM employees WHERE email = ?', [email]);
    if (check.length > 0) {
      return res.status(400).json({ error: 'Email address already exists.' });
    }

    const result = await db.query(
      'INSERT INTO employees (name, email, department_id, role, status, password) VALUES (?, ?, ?, ?, ?, ?)',
      [name, email, departmentId, 'Employee', 'Active', password]
    );

    await logAction(name, 'EMPLOYEE_SIGNUP', `Created new employee profile: ${email}`);
    res.json({ id: result.insertId, name, email, role: 'Employee', departmentId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 2. DEPARTMENTS & MASTER SETUP MODULE
// ==========================================

router.get('/departments', async (req, res) => {
  try {
    const depts = await db.query('SELECT * FROM departments');
    res.json(depts);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/departments', async (req, res) => {
  const { name, parentId } = req.body;
  try {
    const result = await db.query('INSERT INTO departments (name, parent_id, status) VALUES (?, ?, ?)', [
      name, parentId || null, 'Active'
    ]);
    await logAction(req.headers['x-user-name'] || 'Admin', 'DEPT_CREATE', `Created department: ${name}`);
    res.json({ id: result.insertId, name, parentId, status: 'Active' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/departments/:id/status', async (req, res) => {
  const { id } = req.params;
  const { status } = req.body; // Active / Inactive
  try {
    await db.query('UPDATE departments SET status = ? WHERE id = ?', [status, id]);
    await logAction(req.headers['x-user-name'] || 'Admin', 'DEPT_TOGGLE', `Toggled department ID ${id} status to ${status}`);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 3. CATEGORIES MODULE
// ==========================================

router.get('/categories', async (req, res) => {
  try {
    const cats = await db.query('SELECT * FROM categories');
    res.json(cats);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/categories', async (req, res) => {
  const { name, hasWarranty } = req.body;
  try {
    const result = await db.query('INSERT INTO categories (name, has_warranty) VALUES (?, ?)', [
      name, hasWarranty ? 1 : 0
    ]);
    await logAction(req.headers['x-user-name'] || 'Admin', 'CATEGORY_CREATE', `Created category: ${name}`);
    res.json({ id: result.insertId, name, hasWarranty });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/categories/:id', async (req, res) => {
  const { id } = req.params;
  try {
    await db.query('DELETE FROM categories WHERE id = ?', [id]);
    await logAction(req.headers['x-user-name'] || 'Admin', 'CATEGORY_DELETE', `Deleted category ID: ${id}`);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 4. EMPLOYEE DIRECTORY & ROLE PROMOTIONS
// ==========================================

router.get('/employees', async (req, res) => {
  try {
    const employees = await db.query('SELECT id, name, email, department_id, role, status FROM employees');
    res.json(employees);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/employees/:id/role', async (req, res) => {
  const { id } = req.params;
  const { role } = req.body;
  try {
    await db.query('UPDATE employees SET role = ? WHERE id = ?', [role, id]);
    await logAction(req.headers['x-user-name'] || 'Admin', 'ROLE_PROMOTION', `Assigned employee ID ${id} to role: ${role}`);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/employees/:id/status', async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  try {
    await db.query('UPDATE employees SET status = ? WHERE id = ?', [status, id]);
    await logAction(req.headers['x-user-name'] || 'Admin', 'EMPLOYEE_DEACTIVATE', `Toggled employee ID ${id} status to ${status}`);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 5. ASSET INVENTORY MODULE
// ==========================================

router.get('/assets', async (req, res) => {
  try {
    const assets = await db.query('SELECT * FROM assets');
    res.json(assets);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/assets', async (req, res) => {
  const { name, categoryId, serial, cost, location, condition, isBookable } = req.body;
  try {
    const countCheck = await db.query('SELECT COUNT(*) as total FROM assets');
    const nextId = (countCheck[0] ? countCheck[0].total : 0) + 1;
    const tag = `AF-${nextId.toString().padStart(4, '0')}`;

    const result = await db.query(
      'INSERT INTO assets (tag, name, category_id, serial, cost, location, condition_state, is_bookable, status, held_by, expected_return) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [tag, name, categoryId, serial, cost, location, condition, isBookable ? 1 : 0, 'Available', null, null]
    );

    await logAction(req.headers['x-user-name'] || 'Admin', 'ASSET_REGISTER', `Created asset: ${tag} (${name})`);
    res.json({ id: result.insertId, tag, name, status: 'Available' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 6. ASSET ALLOCATIONS & RETURN FLOWS
// ==========================================

router.post('/allocations', async (req, res) => {
  const { assetId, type, targetId, expectedReturn } = req.body;
  try {
    // Availability verification
    const assets = await db.query('SELECT * FROM assets WHERE id = ?', [assetId]);
    const asset = assets[0];

    if (!asset || asset.status !== 'Available') {
      return res.status(409).json({ error: 'Asset is not currently available for checkout.' });
    }

    const heldBy = `${type}-${targetId}`; // Employee-X or Department-Y
    await db.query('UPDATE assets SET status = ?, held_by = ?, expected_return = ? WHERE id = ?', [
      'Allocated', heldBy, expectedReturn || null, assetId
    ]);

    const targetName = type === 'Employee' ? 'Staff' : 'Department';
    await logAction(req.headers['x-user-name'] || 'Admin', 'ASSET_ALLOCATE', `Allocated ${asset.tag} to ${targetName} ID ${targetId}. Due: ${expectedReturn || 'Indefinite'}`);

    if (type === 'Employee') {
      await dispatchNotification(targetId, `Asset ${asset.tag} (${asset.name}) has been allocated to you.`);
    }

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/allocations/return', async (req, res) => {
  const { assetId, condition, notes } = req.body;
  try {
    const assets = await db.query('SELECT * FROM assets WHERE id = ?', [assetId]);
    const asset = assets[0];

    if (asset) {
      await db.query('UPDATE assets SET status = ?, condition_state = ?, held_by = ?, expected_return = ? WHERE id = ?', [
        'Available', condition, null, null, assetId
      ]);
      await logAction(req.headers['x-user-name'] || 'Admin', 'ASSET_RETURN', `Returned asset ${asset.tag}. Status: Available. Condition check: ${condition}. Notes: ${notes}`);
      res.json({ success: true });
    } else {
      res.status(404).json({ error: 'Asset record not found.' });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 7. TRANSFERS WORKFLOW MODULE
// ==========================================

router.get('/transfers', async (req, res) => {
  try {
    const transfers = await db.query('SELECT * FROM transfers');
    res.json(transfers);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/transfers', async (req, res) => {
  const { assetId, toEmployeeId } = req.body;
  try {
    const assets = await db.query('SELECT * FROM assets WHERE id = ?', [assetId]);
    const asset = assets[0];

    if (!asset) return res.status(404).json({ error: 'Asset not found.' });

    let fromEmpId = null;
    if (asset.held_by && asset.held_by.startsWith('Employee-')) {
      fromEmpId = parseInt(asset.held_by.replace('Employee-', ''));
    }

    const result = await db.query('INSERT INTO transfers (asset_id, from_employee_id, to_employee_id, status) VALUES (?, ?, ?, ?)', [
      assetId, fromEmpId, toEmployeeId, 'Pending'
    ]);

    await logAction(req.headers['x-user-name'] || 'Employee', 'TRANSFER_REQUEST', `Requested transfer of ${asset.tag} to Employee ID ${toEmployeeId}`);
    
    // Dispatch alert to admins
    const admins = await db.query("SELECT id FROM employees WHERE role = 'Admin' OR role = 'Asset Manager'");
    for (const admin of admins) {
      await dispatchNotification(admin.id, `New Transfer Request raised for Asset ${asset.tag}.`);
    }

    res.json({ id: result.insertId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/transfers/:id/approve', async (req, res) => {
  const { id } = req.params;
  try {
    const transfers = await db.query('SELECT * FROM transfers WHERE id = ?', [id]);
    const trans = transfers[0];

    if (!trans) return res.status(404).json({ error: 'Transfer not found.' });

    const assetCheck = await db.query('SELECT * FROM assets WHERE id = ?', [trans.asset_id]);
    const asset = assetCheck[0];

    if (asset) {
      await db.query('UPDATE assets SET status = ?, held_by = ? WHERE id = ?', [
        'Allocated', `Employee-${trans.to_employee_id}`, trans.asset_id
      ]);
      await db.query('UPDATE transfers SET status = ? WHERE id = ?', ['Approved', id]);
      await logAction(req.headers['x-user-name'] || 'Admin', 'TRANSFER_APPROVE', `Approved transfer of ${asset.tag} to Employee ID ${trans.to_employee_id}`);
      await dispatchNotification(trans.to_employee_id, `Transfer Request Approved: Asset ${asset.tag} has been re-allocated to you.`);
      res.json({ success: true });
    } else {
      res.status(404).json({ error: 'Asset not found.' });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/transfers/:id/reject', async (req, res) => {
  const { id } = req.params;
  try {
    await db.query("UPDATE transfers SET status = 'Rejected' WHERE id = ?", [id]);
    await logAction(req.headers['x-user-name'] || 'Admin', 'TRANSFER_REJECT', `Rejected transfer ID: ${id}`);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 8. TIME-SLOT BOOKINGS MODULE (SHARED RESOURCES)
// ==========================================

router.get('/bookings', async (req, res) => {
  try {
    const bookings = await db.query('SELECT * FROM bookings');
    res.json(bookings);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/bookings', async (req, res) => {
  const { assetId, employeeId, date, startTime, endTime, departmentId } = req.body;
  try {
    if (startTime >= endTime) {
      return res.status(400).json({ error: 'Start time must precede end time.' });
    }

    // OVERLAP INTERSECT VALIDATION
    const overlaps = await db.query(
      "SELECT * FROM bookings WHERE asset_id = ? AND date = ? AND status != 'Cancelled' AND (? < end_time AND ? > start_time)",
      [assetId, date, startTime, endTime]
    );

    if (overlaps.length > 0) {
      return res.status(409).json({ error: 'CONFLICT: Time slot overlaps with an existing booking.' });
    }

    const result = await db.query('INSERT INTO bookings (asset_id, employee_id, department_id, date, start_time, end_time, status) VALUES (?, ?, ?, ?, ?, ?, ?)', [
      assetId, employeeId, departmentId || null, date, startTime, endTime, 'Upcoming'
    ]);

    const assetCheck = await db.query('SELECT tag FROM assets WHERE id = ?', [assetId]);
    await logAction(req.headers['x-user-name'] || 'Employee', 'RESOURCE_BOOK', `Booked resource ${assetCheck[0] ? assetCheck[0].tag : ''} for ${date} [${startTime}-${endTime}]`);
    res.json({ id: result.insertId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/bookings/:id/cancel', async (req, res) => {
  const { id } = req.params;
  try {
    const check = await db.query('SELECT date FROM bookings WHERE id = ?', [id]);
    await db.query("UPDATE bookings SET status = 'Cancelled' WHERE id = ?", [id]);
    await logAction(req.headers['x-user-name'] || 'Employee', 'BOOKING_CANCEL', `Cancelled booking slot on ${check[0] ? check[0].date : ''}`);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 9. MAINTENANCE PIPELINE MODULE
// ==========================================

router.get('/maintenance', async (req, res) => {
  try {
    const list = await db.query('SELECT * FROM maintenance');
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/maintenance', async (req, res) => {
  const { assetId, reportedBy, description, priority } = req.body;
  try {
    const result = await db.query('INSERT INTO maintenance (asset_id, reported_by, description, priority, status) VALUES (?, ?, ?, ?, ?)', [
      assetId, reportedBy, description, priority, 'Pending'
    ]);

    const assetCheck = await db.query('SELECT tag FROM assets WHERE id = ?', [assetId]);
    await logAction(req.headers['x-user-name'] || 'Employee', 'MAINT_REQUEST', `Raised maintenance request for ${assetCheck[0] ? assetCheck[0].tag : 'asset'}`);
    
    // Notify managers
    const managers = await db.query("SELECT id FROM employees WHERE role = 'Asset Manager'");
    for (const mgr of managers) {
      await dispatchNotification(mgr.id, `New maintenance request raised for ${assetCheck[0] ? assetCheck[0].tag : 'asset'}.`);
    }

    res.json({ id: result.insertId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/maintenance/:id/status', async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  try {
    const maintCheck = await db.query('SELECT * FROM maintenance WHERE id = ?', [id]);
    const m = maintCheck[0];

    if (!m) return res.status(404).json({ error: 'Maintenance ticket not found.' });

    const assetCheck = await db.query('SELECT tag FROM assets WHERE id = ?', [m.asset_id]);
    const asset = assetCheck[0];

    await db.query('UPDATE maintenance SET status = ? WHERE id = ?', [status, id]);
    
    if (status === 'Approved') {
      await db.query("UPDATE assets SET status = 'Under Maintenance' WHERE id = ?", [m.asset_id]);
    } else if (status === 'Resolved') {
      await db.query("UPDATE assets SET status = 'Available' WHERE id = ?", [m.asset_id]);
    }

    await logAction(req.headers['x-user-name'] || 'Admin', 'MAINT_UPDATE', `Updated maintenance status of ${asset ? asset.tag : 'asset'} to ${status}`);
    
    if (m.reported_by) {
      await dispatchNotification(m.reported_by, `Maintenance request for Asset ${asset ? asset.tag : ''} is now: ${status}`);
    }

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 10. AUDITS MODULE
// ==========================================

router.get('/audits', async (req, res) => {
  try {
    const audits = await db.query('SELECT * FROM audits');
    res.json(audits);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/audits', async (req, res) => {
  const { title, departmentId, auditorId } = req.body;
  try {
    const result = await db.query('INSERT INTO audits (title, department_id, status) VALUES (?, ?, ?)', [
      title, departmentId, 'Open'
    ]);
    
    await logAction(req.headers['x-user-name'] || 'Admin', 'AUDIT_START', `Began new audit cycle: "${title}"`);
    await dispatchNotification(auditorId, `You have been assigned to lead Audit Cycle: "${title}".`);
    res.json({ id: result.insertId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/audits/:id/results', async (req, res) => {
  const { id } = req.params;
  try {
    const results = await db.query('SELECT * FROM audit_results WHERE audit_id = ?', [id]);
    res.json(results);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/audits/:id/results', async (req, res) => {
  const { id } = req.params;
  const { assetId, result } = req.body;
  try {
    // Delete existing checking log first to maintain unique keys
    await db.query('DELETE FROM audit_results WHERE audit_id = ? AND asset_id = ?', [id, assetId]);
    const r = await db.query('INSERT INTO audit_results (audit_id, asset_id, result) VALUES (?, ?, ?)', [
      id, assetId, result
    ]);
    res.json({ id: r.insertId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/audits/:id/close', async (req, res) => {
  const { id } = req.params;
  try {
    const audits = await db.query('SELECT * FROM audits WHERE id = ?', [id]);
    const au = audits[0];

    if (!au) return res.status(404).json({ error: 'Audit cycle not found.' });

    await db.query("UPDATE audits SET status = 'Closed' WHERE id = ?", [id]);
    
    // Scan discrepancies (Mark confirmed missing items as Lost)
    const results = await db.query('SELECT * FROM audit_results WHERE audit_id = ?', [id]);
    let missingCount = 0;

    for (const item of results) {
      if (item.result === 'Missing') {
        const assetCheck = await db.query('SELECT tag FROM assets WHERE id = ?', [item.asset_id]);
        const asset = assetCheck[0];
        if (asset) {
          await db.query("UPDATE assets SET status = 'Lost' WHERE id = ?", [item.asset_id]);
          missingCount++;
          await logAction(req.headers['x-user-name'] || 'Admin', 'AUDIT_DISCREPANCY', `Asset ${asset.tag} confirmed missing during audit. Marked: Lost.`);
        }
      }
    }

    await logAction(req.headers['x-user-name'] || 'Admin', 'AUDIT_CLOSE', `Closed audit cycle: ${au.title}. Flagged ${missingCount} discrepancies.`);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 11. AUDIT TRAIL LOGS & ALERTS
// ==========================================

router.get('/logs', async (req, res) => {
  try {
    const logs = await db.query('SELECT * FROM logs ORDER BY id DESC');
    res.json(logs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/notifications', async (req, res) => {
  const userId = req.query.userId;
  try {
    const alerts = await db.query('SELECT * FROM notifications WHERE user_id = ? ORDER BY id DESC', [userId]);
    res.json(alerts);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/notifications/read', async (req, res) => {
  const { userId } = req.body;
  try {
    await db.query('UPDATE notifications SET is_read = 1 WHERE user_id = ?', [userId]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/notifications', async (req, res) => {
  const { userId } = req.body;
  try {
    await db.query('DELETE FROM notifications WHERE user_id = ?', [userId]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
