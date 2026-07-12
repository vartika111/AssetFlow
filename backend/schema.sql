-- ===================================================
-- AssetFlow ERP Database Schema & Seed Script (MySQL)
-- ===================================================

CREATE DATABASE IF NOT EXISTS assetflow;
USE assetflow;

-- 1. Departments Table
CREATE TABLE IF NOT EXISTS departments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    head_id INT DEFAULT NULL,
    parent_id INT DEFAULT NULL,
    status VARCHAR(20) DEFAULT 'Active'
);

-- 2. Asset Categories Table
CREATE TABLE IF NOT EXISTS categories (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    has_warranty BOOLEAN DEFAULT FALSE
);

-- 3. Employees Table
CREATE TABLE IF NOT EXISTS employees (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    department_id INT NOT NULL,
    role VARCHAR(50) DEFAULT 'Employee',
    status VARCHAR(20) DEFAULT 'Active',
    password VARCHAR(100) NOT NULL,
    FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE RESTRICT
);

-- Circular Head assignment link back to employees
ALTER TABLE departments ADD CONSTRAINT fk_dept_head 
    FOREIGN KEY (head_id) REFERENCES employees(id) ON DELETE SET NULL;
ALTER TABLE departments ADD CONSTRAINT fk_dept_parent 
    FOREIGN KEY (parent_id) REFERENCES departments(id) ON DELETE SET NULL;

-- 4. Assets Inventory Table
CREATE TABLE IF NOT EXISTS assets (
    id INT AUTO_INCREMENT PRIMARY KEY,
    tag VARCHAR(20) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    category_id INT NOT NULL,
    serial VARCHAR(100) NOT NULL,
    cost DECIMAL(10,2) DEFAULT 0.00,
    location VARCHAR(100) NOT NULL,
    condition_state VARCHAR(50) DEFAULT 'Good',
    is_bookable BOOLEAN DEFAULT FALSE,
    status VARCHAR(50) DEFAULT 'Available',
    held_by VARCHAR(50) DEFAULT NULL, -- Format 'Employee-X' or 'Department-Y'
    expected_return DATE DEFAULT NULL,
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT
);

-- 5. Asset Transfer Workflow Table
CREATE TABLE IF NOT EXISTS transfers (
    id INT AUTO_INCREMENT PRIMARY KEY,
    asset_id INT NOT NULL,
    from_employee_id INT DEFAULT NULL,
    to_employee_id INT NOT NULL,
    status VARCHAR(20) DEFAULT 'Pending',
    FOREIGN KEY (asset_id) REFERENCES assets(id) ON DELETE CASCADE,
    FOREIGN KEY (from_employee_id) REFERENCES employees(id) ON DELETE SET NULL,
    FOREIGN KEY (to_employee_id) REFERENCES employees(id) ON DELETE CASCADE
);

-- 6. Shared Resource Bookings Table
CREATE TABLE IF NOT EXISTS bookings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    asset_id INT NOT NULL,
    employee_id INT NOT NULL,
    department_id INT DEFAULT NULL,
    date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    status VARCHAR(20) DEFAULT 'Upcoming',
    FOREIGN KEY (asset_id) REFERENCES assets(id) ON DELETE CASCADE,
    FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE,
    FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL
);

-- 7. Maintenance Management Table
CREATE TABLE IF NOT EXISTS maintenance (
    id INT AUTO_INCREMENT PRIMARY KEY,
    asset_id INT NOT NULL,
    reported_by INT NOT NULL,
    description TEXT NOT NULL,
    priority VARCHAR(20) DEFAULT 'Medium',
    status VARCHAR(50) DEFAULT 'Pending',
    FOREIGN KEY (asset_id) REFERENCES assets(id) ON DELETE CASCADE,
    FOREIGN KEY (reported_by) REFERENCES employees(id) ON DELETE CASCADE
);

-- 8. Audit Cycles Table
CREATE TABLE IF NOT EXISTS audits (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(100) NOT NULL,
    department_id INT NOT NULL,
    status VARCHAR(20) DEFAULT 'Open',
    FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE CASCADE
);

-- 9. Audit Checklists/Results Table
CREATE TABLE IF NOT EXISTS audit_results (
    id INT AUTO_INCREMENT PRIMARY KEY,
    audit_id INT NOT NULL,
    asset_id INT NOT NULL,
    result VARCHAR(50) NOT NULL, -- Verified, Missing, Damaged
    FOREIGN KEY (audit_id) REFERENCES audits(id) ON DELETE CASCADE,
    FOREIGN KEY (asset_id) REFERENCES assets(id) ON DELETE CASCADE
);

-- 10. System Logs (Audit Trail) Table
CREATE TABLE IF NOT EXISTS logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    user_id VARCHAR(100) NOT NULL, -- User Name
    action VARCHAR(50) NOT NULL,
    details TEXT NOT NULL
);

-- 11. System Notifications Table
CREATE TABLE IF NOT EXISTS notifications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    text TEXT NOT NULL,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    is_read BOOLEAN DEFAULT FALSE,
    FOREIGN KEY (user_id) REFERENCES employees(id) ON DELETE CASCADE
);

-- ===================================================
-- SEED INITIAL DATA
-- ===================================================

-- Initial Departments
INSERT INTO departments (id, name, parent_id, status) VALUES 
(1, 'Information Technology', NULL, 'Active'),
(2, 'Operations & Logistics', NULL, 'Active'),
(3, 'Human Resources', NULL, 'Active');

-- Initial Categories
INSERT INTO categories (id, name, has_warranty) VALUES 
(1, 'Electronics', TRUE),
(2, 'Vehicles', FALSE),
(3, 'Office Furniture', FALSE),
(4, 'Shared Spaces', FALSE);

-- Initial Employees (Password is 'password')
INSERT INTO employees (id, name, email, department_id, role, status, password) VALUES 
(1, 'Jane Admin', 'admin@company.com', 1, 'Admin', 'Active', 'password'),
(2, 'Priya Sharma', 'priya@company.com', 1, 'Asset Manager', 'Active', 'password'),
(3, 'Raj Patel', 'raj@company.com', 2, 'Department Head', 'Active', 'password'),
(4, 'Sarah Jenkins', 'sarah@company.com', 3, 'Employee', 'Active', 'password'),
(5, 'David Miller', 'david@company.com', 2, 'Employee', 'Active', 'password');

-- Update Heads
UPDATE departments SET head_id = 2 WHERE id = 1;
UPDATE departments SET head_id = 3 WHERE id = 2;

-- Initial Assets
INSERT INTO assets (id, tag, name, category_id, serial, cost, location, condition_state, is_bookable, status, held_by, expected_return) VALUES 
(1, 'AF-0001', 'MacBook Pro 16"', 1, 'SN-MBP-9911', 2499.00, 'HQ Floor 3', 'New', FALSE, 'Allocated', 'Employee-2', '2026-06-15'),
(2, 'AF-0002', 'Tesla Model Y', 2, 'SN-TSLA-3344', 48000.00, 'Garage B2', 'Good', TRUE, 'Available', NULL, NULL),
(3, 'AF-0003', 'Executive Conference Room', 4, 'SN-CONF-A1', 0.00, 'HQ Floor 2', 'New', TRUE, 'Available', NULL, NULL),
(4, 'AF-0004', 'Ergonomic Desk', 3, 'SN-DSK-4422', 750.00, 'HQ Floor 1', 'Fair', FALSE, 'Under Maintenance', NULL, NULL),
(5, 'AF-0005', 'ThinkPad X1 Carbon', 1, 'SN-LEN-4552', 1800.00, 'HQ Floor 3', 'Good', FALSE, 'Available', NULL, NULL);

-- Initial Bookings
INSERT INTO bookings (id, asset_id, employee_id, date, start_time, end_time, status) VALUES 
(1, 3, 3, '2026-07-12', '09:00:00', '10:30:00', 'Upcoming'),
(2, 3, 4, '2026-07-12', '13:00:00', '14:30:00', 'Completed');

-- Initial Maintenance requests
INSERT INTO maintenance (id, asset_id, reported_by, description, priority, status) VALUES 
(1, 4, 5, 'Desk height control motor stuck, won\'t adjust.', 'Medium', 'In Progress');

-- Initial Audits
INSERT INTO audits (id, title, department_id, status) VALUES 
(1, 'Q2 Tech Inventory Check', 1, 'Open');

INSERT INTO audit_results (id, audit_id, asset_id, result) VALUES 
(1, 1, 1, 'Verified');

-- Initial Logs
INSERT INTO logs (id, timestamp, user_id, action, details) VALUES 
(1, '2026-07-10 09:00:00', 'Jane Admin', 'SYSTEM_INIT', 'Preloaded seed MySQL databases.');

-- Initial Notifications
INSERT INTO notifications (id, user_id, text, timestamp, is_read) VALUES 
(1, 2, 'Allocation of Asset AF-0001 is overdue since 2026-06-15.', '2026-07-12 08:00:00', FALSE);
