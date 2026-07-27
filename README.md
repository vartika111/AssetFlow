# 🔄 Basic Workflow

The Enterprise Asset & Resource Management System follows a structured workflow to ensure efficient asset tracking, secure resource allocation, maintenance management, and audit compliance.

---

## Step 1: System Setup

The **Administrator** initializes the system by:

- Creating departments
- Managing asset categories
- Adding employees
- Assigning roles
- Promoting selected employees as:
  - Department Head
  - Asset Manager

This establishes the organizational structure required for managing enterprise resources.

---

## Step 2: Asset Registration

The **Asset Manager** registers newly acquired assets by providing details such as:

- Asset Name
- Asset ID
- Category
- Department
- Purchase Information
- Serial Number

After registration, every new asset is automatically assigned the status:

```
Available
```

The asset is now ready for allocation or booking.

---

## Step 3: Asset Allocation

Assets can be assigned to:

- Employees
- Departments

Before allocation, the system verifies that the asset is currently **Available**.

If the asset is already allocated:

- Double allocation is prevented.
- A transfer request must be initiated instead.

Assets can also be marked as **Shared Resources**, allowing multiple users to reserve them through the booking module.

---

## Step 4: Resource Booking

Employees can reserve shared resources such as:

- Meeting Rooms
- Projectors
- Company Vehicles
- Lab Equipment

Features include:

- Time-slot based booking
- Automatic overlap detection
- Conflict prevention
- Booking approval (if required)

Any overlapping booking requests are automatically rejected to ensure resource availability.

---

## Step 5: Maintenance Workflow

If an asset develops an issue, the assigned employee raises a maintenance request.

### Maintenance Process

```
Employee
      │
      ▼
Raise Maintenance Request
      │
      ▼
Pending Approval
      │
      ▼
Approved
      │
      ▼
Asset Status → Under Maintenance
      │
      ▼
Repair Completed
      │
      ▼
Asset Status → Available
```

Repair work cannot begin until the maintenance request has been approved.

---

## Step 6: Asset Return & Transfer

As organizational needs change, assets may be:

- Returned
- Reallocated
- Transferred to another employee or department

The system automatically:

- Updates ownership records
- Maintains allocation history
- Flags overdue returns
- Sends notifications for pending returns

---

## Step 7: Audit Management

The organization conducts periodic asset audits.

During each audit cycle:

- Auditors are assigned
- Assets are physically verified
- Allocation records are validated
- Missing or damaged assets are identified

The system automatically generates discrepancy reports before closing the audit.

Example discrepancies include:

- Missing Assets
- Incorrect Allocation
- Damaged Equipment
- Unauthorized Usage

---

## Step 8: Notifications & Reporting

All important activities are continuously monitored.

The system generates notifications for:

- Asset allocation
- Asset returns
- Overdue returns
- Maintenance approvals
- Booking confirmations
- Audit schedules
- Audit discrepancies

Administrators can also access reports and dashboards for real-time insights into asset utilization and operational performance.

---

# 📌 Workflow Summary

```text
Administrator Setup
        │
        ▼
Asset Registration
        │
        ▼
Asset Available
        │
        ├──────────────► Shared Resource Booking
        │                     │
        │                     ▼
        │               Booking Confirmed
        │
        ▼
Asset Allocation
        │
        ▼
Employee Uses Asset
        │
        ├──────────────► Maintenance Request
        │                     │
        │                     ▼
        │              Approval Workflow
        │                     │
        │                     ▼
        │           Under Maintenance
        │                     │
        │                     ▼
        │               Available Again
        │
        ▼
Return / Transfer
        │
        ▼
Periodic Audit
        │
        ▼
Reports & Notifications
```

---

# ✅ Key Workflow Highlights

- Administrator configures departments, employees, and asset categories.
- Asset Managers register assets, which are initially marked as **Available**.
- Assets are allocated only if available, preventing duplicate assignments.
- Shared resources are booked through a time-slot system with overlap validation.
- Maintenance requests require approval before repairs begin.
- Assets can be returned or transferred, with overdue returns tracked automatically.
- Scheduled audits verify assets and generate discrepancy reports.
- Notifications, logs, and reports provide complete visibility into all system activities.
