# MVP Plan: Freight Consolidation & AR/AP Portal

## Description
A B2B web portal that automates freight order consolidation from Excel uploads, displays optimal truck configurations on an interactive dashboard, and manages invoicing with document tracking.

## Tech Stack
- **frontend**: React + Vite + Tailwind CSS
- **backend**: Node.js + Express
- **database**: SQLite (better-sqlite3)
- **testing**: Playwright

## Features
1. Excel Upload & Parsing — Upload weekly order spreadsheets with validation, error reporting, and preview of parsed data before processing
2. Consolidation Engine Dashboard — Apply sample consolidation rules to group orders into optimal truck loads, display interactive dashboard with load configurations and cost summaries
3. One-Click Approval & Invoice PDF — Approve preferred consolidation option and auto-generate a professional invoice PDF with line items, totals, and company branding
4. AR/AP Tracking Panel — Track invoice statuses (Pending, Paid, Overdue), view payment history, flag discrepancies, and upload proof-of-delivery documents
5. Role-Based Auth & Admin View — Simple login system with Customer and Admin roles, each seeing tailored views and controls

## Pages
- Login
- Dashboard
- Upload Orders
- Consolidation Review
- Invoices & Payments
- Admin Panel

## API Endpoints
- POST /api/auth/login
- GET /api/auth/me
- POST /api/orders/upload
- GET /api/orders
- POST /api/consolidation/run
- GET /api/consolidation/:id
- POST /api/consolidation/:id/approve
- GET /api/invoices
- GET /api/invoices/:id/pdf
- PATCH /api/invoices/:id/status
- POST /api/invoices/:id/flag
- POST /api/documents/upload
- GET /api/documents/:id

## Data Models
### User
Fields: id, email, passwordHash, role, companyName, createdAt

### Order
Fields: id, uploadBatchId, orderNumber, origin, destination, weight, pallets, deliveryDate, receiverId, status, createdAt

### UploadBatch
Fields: id, userId, fileName, totalOrders, validOrders, errors, createdAt

### Consolidation
Fields: id, uploadBatchId, status, totalLoads, totalCost, approvedAt, createdAt

### Load
Fields: id, consolidationId, truckType, utilization, stopCount, estimatedCost, route

### Invoice
Fields: id, consolidationId, invoiceNumber, amount, status, dueDate, paidAt, createdAt

### Document
Fields: id, invoiceId, type, fileName, filePath, uploadedBy, createdAt

### Discrepancy
Fields: id, invoiceId, description, status, flaggedBy, resolvedAt, createdAt
