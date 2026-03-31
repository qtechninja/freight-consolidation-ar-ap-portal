# MVP Plan: Freight Consolidation & AR/AP Portal

## Description
A B2B web portal demo showcasing Excel order upload, automated freight consolidation with interactive truck configuration dashboard, and invoice generation with AR/AP tracking.

## Tech Stack
- **frontend**: React + Vite + Tailwind CSS
- **backend**: Node.js + Express
- **database**: SQLite (better-sqlite3)
- **testing**: Playwright

## Features
1. Excel Upload & Parsing — Upload weekly order spreadsheets with validation, preview parsed orders in a data table with error highlighting
2. Consolidation Engine Dashboard — Apply rule-based consolidation logic to group orders into optimal truck configurations, display interactive dashboard with multiple options
3. One-Click Approval & Invoice PDF — Approve a consolidation option and auto-generate a professional invoice PDF with line items, totals, and company branding
4. AR/AP Tracking Portal — Track invoice statuses (Pending, Paid, Overdue), view payment history, upload proof-of-delivery documents, and flag discrepancies
5. Admin & Customer Views — Role-based login with admin panel for marking payments and customer portal for reviewing invoices and uploading documents

## Pages
- Login
- Dashboard
- Upload Orders
- Consolidation Review
- Invoice Detail
- Payment History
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
- GET /api/invoices/:id
- GET /api/invoices/:id/pdf
- PATCH /api/invoices/:id/status
- POST /api/documents/upload
- GET /api/documents/:id
- POST /api/discrepancies
- PATCH /api/discrepancies/:id

## Data Models
### User
Fields: id, email, passwordHash, role, companyName, createdAt

### Order
Fields: id, uploadBatchId, orderNumber, origin, receiverId, weight, pallets, deliveryDate, rawData, createdAt

### UploadBatch
Fields: id, userId, fileName, orderCount, status, createdAt

### Consolidation
Fields: id, uploadBatchId, optionIndex, truckCount, totalWeight, utilization, status, approvedAt, createdAt

### Truck
Fields: id, consolidationId, truckNumber, orders, totalWeight, totalPallets, receiver, route

### Invoice
Fields: id, consolidationId, invoiceNumber, amount, status, dueDate, paidAt, createdAt

### Document
Fields: id, invoiceId, type, fileName, filePath, uploadedBy, createdAt

### Discrepancy
Fields: id, invoiceId, reportedBy, description, status, adminResponse, createdAt

### Receiver
Fields: id, name, address, city, state, zip, contactName, contactPhone, deliveryNotes
