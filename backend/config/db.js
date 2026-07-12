// ===================================================
// AssetFlow DB Adapter - Dual Mode (MySQL & Memory Fallback)
// ===================================================

const mysql = require('mysql2/promise');
const dotenv = require('dotenv');

dotenv.config();

let pool = null;
let isFallback = false;

// Seed Mock Data in memory (matching MySQL database schema properties)
let memoryState = {
  departments: [
    { id: 1, name: 'Information Technology', head_id: 2, parent_id: null, status: 'Active' },
    { id: 2, name: 'Operations & Logistics', head_id: 3, parent_id: null, status: 'Active' },
    { id: 3, name: 'Human Resources', head_id: null, parent_id: null, status: 'Active' }
  ],
  categories: [
    { id: 1, name: 'Electronics', has_warranty: 1 },
    { id: 2, name: 'Vehicles', has_warranty: 0 },
    { id: 3, name: 'Office Furniture', has_warranty: 0 },
    { id: 4, name: 'Shared Spaces', has_warranty: 0 }
  ],
  employees: [
    { id: 1, name: 'Jane Admin', email: 'admin@company.com', department_id: 1, role: 'Admin', status: 'Active', password: 'password' },
    { id: 2, name: 'Priya Sharma', email: 'priya@company.com', department_id: 1, role: 'Asset Manager', status: 'Active', password: 'password' },
    { id: 3, name: 'Raj Patel', email: 'raj@company.com', department_id: 2, role: 'Department Head', status: 'Active', password: 'password' },
    { id: 4, name: 'Sarah Jenkins', email: 'sarah@company.com', department_id: 3, role: 'Employee', status: 'Active', password: 'password' },
    { id: 5, name: 'David Miller', email: 'david@company.com', department_id: 2, role: 'Employee', status: 'Active', password: 'password' }
  ],
  assets: [
    { id: 1, tag: 'AF-0001', name: 'MacBook Pro 16"', category_id: 1, serial: 'SN-MBP-9911', cost: 2499.00, location: 'HQ Floor 3', condition_state: 'New', is_bookable: 0, status: 'Allocated', held_by: 'Employee-2', expected_return: '2026-06-15' },
    { id: 2, tag: 'AF-0002', name: 'Tesla Model Y', category_id: 2, serial: 'SN-TSLA-3344', cost: 48000.00, location: 'Garage B2', is_bookable: 1, status: 'Available', held_by: null, expected_return: null },
    { id: 3, tag: 'AF-0003', name: 'Executive Conference Room', category_id: 4, serial: 'SN-CONF-A1', cost: 0.00, location: 'HQ Floor 2', condition_state: 'New', is_bookable: 1, status: 'Available', held_by: null, expected_return: null },
    { id: 4, tag: 'AF-0004', name: 'Ergonomic Desk', category_id: 3, serial: 'SN-DSK-4422', cost: 750.00, location: 'HQ Floor 1', condition_state: 'Fair', is_bookable: 0, status: 'Under Maintenance', held_by: null, expected_return: null },
    { id: 5, tag: 'AF-0005', name: 'ThinkPad X1 Carbon', category_id: 1, serial: 'SN-LEN-4552', cost: 1800.00, location: 'HQ Floor 3', condition_state: 'Good', is_bookable: 0, status: 'Available', held_by: null, expected_return: null }
  ],
  transfers: [],
  bookings: [
    { id: 1, asset_id: 3, employee_id: 3, department_id: null, date: '2026-07-12', start_time: '09:00:00', end_time: '10:30:00', status: 'Upcoming' },
    { id: 2, asset_id: 3, employee_id: 4, department_id: null, date: '2026-07-12', start_time: '13:00:00', end_time: '14:30:00', status: 'Completed' }
  ],
  maintenance: [
    { id: 1, asset_id: 4, reported_by: 5, description: 'Desk height control motor stuck, won\'t adjust.', priority: 'Medium', status: 'In Progress' }
  ],
  audits: [
    { id: 1, title: 'Q2 Tech Inventory Check', department_id: 1, status: 'Open' }
  ],
  audit_results: [
    { id: 1, audit_id: 1, asset_id: 1, result: 'Verified' }
  ],
  logs: [
    { id: 1, timestamp: '2026-07-12 09:00:00', user_id: 'Jane Admin', action: 'SYSTEM_INIT', details: 'Preloaded seed JSON local database.' }
  ],
  notifications: [
    { id: 1, user_id: 2, text: 'Allocation of Asset AF-0001 is overdue since 2026-06-15.', timestamp: '2026-07-12 08:00:00', is_read: 0 }
  ]
};

// Try opening connection pool to MySQL
async function initDatabase() {
  const config = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'assetflow',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
  };

  try {
    pool = mysql.createPool(config);
    // Ping to verify connection
    const conn = await pool.getConnection();
    console.log(`[DATABASE] Successfully connected to MySQL database: ${config.database} on ${config.host}`);
    conn.release();
  } catch (err) {
    console.warn(`[DATABASE WARNING] MySQL connection failed: ${err.message}`);
    console.log(`[DATABASE INFO] Falling back to high-fidelity in-memory Mock DB layer. State resets on restart.`);
    isFallback = true;
  }
}

// Call initialization immediately
initDatabase();

/**
 * Executes queries and returns results, dynamically routing requests
 * based on whether MySQL is active or in fallback mode.
 */
async function query(sql, params = []) {
  if (!isFallback) {
    try {
      const [rows] = await pool.execute(sql, params);
      return rows;
    } catch (err) {
      console.error(`[DATABASE ERROR] MySQL Query failed: ${err.message}. SQL: ${sql}`);
      throw err;
    }
  } else {
    return simulateSQLQuery(sql, params);
  }
}

// ===================================================
// IN-MEMORY SQL QUERY SIMULATOR
// ===================================================

function simulateSQLQuery(sql, params) {
  const cleanSql = sql.replace(/\s+/g, ' ').trim();
  const lowerSql = cleanSql.toLowerCase();

  // 1. SELECT QUERIES
  if (lowerSql.startsWith('select')) {
    // SELECT * FROM tables
    if (lowerSql.includes('from departments')) {
      return memoryState.departments;
    }
    if (lowerSql.includes('from categories')) {
      return memoryState.categories;
    }
    if (lowerSql.includes('from employees')) {
      if (lowerSql.includes('where email =')) {
        const emailVal = params[0] || '';
        return memoryState.employees.filter(e => e.email === emailVal);
      }
      return memoryState.employees;
    }
    if (lowerSql.includes('from assets')) {
      return memoryState.assets;
    }
    if (lowerSql.includes('from transfers')) {
      return memoryState.transfers;
    }
    if (lowerSql.includes('from bookings')) {
      return memoryState.bookings;
    }
    if (lowerSql.includes('from maintenance')) {
      return memoryState.maintenance;
    }
    if (lowerSql.includes('from audits')) {
      return memoryState.audits;
    }
    if (lowerSql.includes('from audit_results')) {
      if (lowerSql.includes('where audit_id =')) {
        const auditId = params[0];
        return memoryState.audit_results.filter(ar => ar.audit_id === auditId);
      }
      return memoryState.audit_results;
    }
    if (lowerSql.includes('from logs')) {
      return memoryState.logs;
    }
    if (lowerSql.includes('from notifications')) {
      if (lowerSql.includes('where user_id =')) {
        const userId = params[0];
        return memoryState.notifications.filter(n => n.user_id === userId);
      }
      return memoryState.notifications;
    }
  }

  // 2. INSERT QUERIES
  if (lowerSql.startsWith('insert into')) {
    const table = cleanSql.split(' ')[2].split('(')[0].trim().toLowerCase();
    
    if (table === 'employees') {
      // params: [name, email, department_id, role, status, password]
      const nextId = memoryState.employees.length + 1;
      const newEmp = {
        id: nextId,
        name: params[0],
        email: params[1],
        department_id: params[2],
        role: params[3] || 'Employee',
        status: params[4] || 'Active',
        password: params[5]
      };
      memoryState.employees.push(newEmp);
      return { insertId: nextId };
    }

    if (table === 'departments') {
      const nextId = memoryState.departments.length + 1;
      const newDept = {
        id: nextId,
        name: params[0],
        head_id: null,
        parent_id: params[1] || null,
        status: 'Active'
      };
      memoryState.departments.push(newDept);
      return { insertId: nextId };
    }

    if (table === 'categories') {
      const nextId = memoryState.categories.length + 1;
      const newCat = {
        id: nextId,
        name: params[0],
        has_warranty: params[1] ? 1 : 0
      };
      memoryState.categories.push(newCat);
      return { insertId: nextId };
    }

    if (table === 'assets') {
      // params: [tag, name, category_id, serial, cost, location, condition_state, is_bookable, status, held_by, expected_return]
      const nextId = memoryState.assets.length + 1;
      const newAsset = {
        id: nextId,
        tag: params[0],
        name: params[1],
        category_id: params[2],
        serial: params[3],
        cost: params[4] || 0.00,
        location: params[5],
        condition_state: params[6] || 'Good',
        is_bookable: params[7] ? 1 : 0,
        status: params[8] || 'Available',
        held_by: params[9] || null,
        expected_return: params[10] || null
      };
      memoryState.assets.push(newAsset);
      return { insertId: nextId };
    }

    if (table === 'bookings') {
      // params: [asset_id, employee_id, department_id, date, start_time, end_time, status]
      const nextId = memoryState.bookings.length + 1;
      const newBook = {
        id: nextId,
        asset_id: params[0],
        employee_id: params[1],
        department_id: params[2] || null,
        date: params[3],
        start_time: params[4],
        end_time: params[5],
        status: params[6] || 'Upcoming'
      };
      memoryState.bookings.push(newBook);
      return { insertId: nextId };
    }

    if (table === 'transfers') {
      // params: [asset_id, from_employee_id, to_employee_id, status]
      const nextId = memoryState.transfers.length + 1;
      const newTrans = {
        id: nextId,
        asset_id: params[0],
        from_employee_id: params[1],
        to_employee_id: params[2],
        status: params[3] || 'Pending'
      };
      memoryState.transfers.push(newTrans);
      return { insertId: nextId };
    }

    if (table === 'maintenance') {
      // params: [asset_id, reported_by, description, priority, status]
      const nextId = memoryState.maintenance.length + 1;
      const newMaint = {
        id: nextId,
        asset_id: params[0],
        reported_by: params[1],
        description: params[2],
        priority: params[3] || 'Medium',
        status: params[4] || 'Pending'
      };
      memoryState.maintenance.push(newMaint);
      return { insertId: nextId };
    }

    if (table === 'audits') {
      // params: [title, department_id, status]
      const nextId = memoryState.audits.length + 1;
      const newAudit = {
        id: nextId,
        title: params[0],
        department_id: params[1],
        status: params[2] || 'Open'
      };
      memoryState.audits.push(newAudit);
      return { insertId: nextId };
    }

    if (table === 'audit_results') {
      // params: [audit_id, asset_id, result]
      const nextId = memoryState.audit_results.length + 1;
      const newResult = {
        id: nextId,
        audit_id: params[0],
        asset_id: params[1],
        result: params[2]
      };
      memoryState.audit_results.push(newResult);
      return { insertId: nextId };
    }

    if (table === 'logs') {
      // params: [user_id, action, details]
      const nextId = memoryState.logs.length + 1;
      const now = new Date().toISOString().replace('T', ' ').substring(0, 19);
      const newLog = {
        id: nextId,
        timestamp: now,
        user_id: params[0],
        action: params[1],
        details: params[2]
      };
      memoryState.logs.unshift(newLog);
      return { insertId: nextId };
    }

    if (table === 'notifications') {
      // params: [user_id, text, is_read]
      const nextId = memoryState.notifications.length + 1;
      const now = new Date().toISOString().replace('T', ' ').substring(0, 19);
      const newNoti = {
        id: nextId,
        user_id: params[0],
        text: params[1],
        timestamp: now,
        is_read: params[2] ? 1 : 0
      };
      memoryState.notifications.unshift(newNoti);
      return { insertId: nextId };
    }
  }

  // 3. UPDATE QUERIES
  if (lowerSql.startsWith('update')) {
    const table = cleanSql.split(' ')[1].toLowerCase();

    if (table === 'assets') {
      // Handle checkins, checkouts, and audits
      if (lowerSql.includes('set status = ?, held_by = ?, expected_return = ? where id = ?')) {
        const idVal = params[3];
        const asset = memoryState.assets.find(a => a.id === idVal);
        if (asset) {
          asset.status = params[0];
          asset.held_by = params[1];
          asset.expected_return = params[2];
        }
        return { affectedRows: 1 };
      }
      if (lowerSql.includes('set status = ? where id = ?')) {
        const idVal = params[1];
        const asset = memoryState.assets.find(a => a.id === idVal);
        if (asset) {
          asset.status = params[0];
        }
        return { affectedRows: 1 };
      }
      if (lowerSql.includes('set status = ?, condition_state = ?, held_by = ?, expected_return = ? where id = ?')) {
        const idVal = params[4];
        const asset = memoryState.assets.find(a => a.id === idVal);
        if (asset) {
          asset.status = params[0];
          asset.condition_state = params[1];
          asset.held_by = params[2];
          asset.expected_return = params[3];
        }
        return { affectedRows: 1 };
      }
    }

    if (table === 'employees') {
      if (lowerSql.includes('set role = ? where id = ?')) {
        const idVal = params[1];
        const emp = memoryState.employees.find(e => e.id === idVal);
        if (emp) {
          emp.role = params[0];
          // If promoted to head, link head_id
          if (params[0] === 'Department Head') {
            const dept = memoryState.departments.find(d => d.id === emp.department_id);
            if (dept) dept.head_id = emp.id;
          }
        }
        return { affectedRows: 1 };
      }
      if (lowerSql.includes('set status = ? where id = ?')) {
        const idVal = params[1];
        const emp = memoryState.employees.find(e => e.id === idVal);
        if (emp) emp.status = params[0];
        return { affectedRows: 1 };
      }
    }

    if (table === 'departments') {
      if (lowerSql.includes('set status = ? where id = ?')) {
        const idVal = params[1];
        const dept = memoryState.departments.find(d => d.id === idVal);
        if (dept) dept.status = params[0];
        return { affectedRows: 1 };
      }
    }

    if (table === 'transfers') {
      if (lowerSql.includes('set status = ? where id = ?')) {
        const idVal = params[1];
        const trans = memoryState.transfers.find(t => t.id === idVal);
        if (trans) trans.status = params[0];
        return { affectedRows: 1 };
      }
    }

    if (table === 'bookings') {
      if (lowerSql.includes('set status = ? where id = ?')) {
        const idVal = params[1];
        const book = memoryState.bookings.find(b => b.id === idVal);
        if (book) book.status = params[0];
        return { affectedRows: 1 };
      }
    }

    if (table === 'maintenance') {
      if (lowerSql.includes('set status = ? where id = ?')) {
        const idVal = params[1];
        const maint = memoryState.maintenance.find(m => m.id === idVal);
        if (maint) maint.status = params[0];
        return { affectedRows: 1 };
      }
    }

    if (table === 'audits') {
      if (lowerSql.includes('set status = ? where id = ?')) {
        const idVal = params[1];
        const audit = memoryState.audits.find(a => a.id === idVal);
        if (audit) audit.status = params[0];
        return { affectedRows: 1 };
      }
    }

    if (table === 'notifications') {
      if (lowerSql.includes('set is_read = 1 where user_id = ?')) {
        const idVal = params[0];
        memoryState.notifications.filter(n => n.user_id === idVal).forEach(n => n.is_read = 1);
        return { affectedRows: 1 };
      }
    }
  }

  // 4. DELETE QUERIES
  if (lowerSql.startsWith('delete')) {
    const table = cleanSql.split(' ')[2].toLowerCase();
    
    if (table === 'categories') {
      const idVal = params[0];
      memoryState.categories = memoryState.categories.filter(c => c.id !== idVal);
      return { affectedRows: 1 };
    }
    
    if (table === 'notifications') {
      const userIdVal = params[0];
      memoryState.notifications = memoryState.notifications.filter(n => n.user_id !== userIdVal);
      return { affectedRows: 1 };
    }
  }

  return [];
}

module.exports = {
  query,
  isFallback: () => isFallback
};
