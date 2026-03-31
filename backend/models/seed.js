const crypto = require('crypto');

function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

function seedDatabase(db) {
  const existingUsers = db.prepare('SELECT COUNT(*) as count FROM users').get();
  if (existingUsers.count > 0) return;

  // Users
  const insertUser = db.prepare('INSERT INTO users (email, passwordHash, role, companyName, createdAt) VALUES (?, ?, ?, ?, ?)');
  const users = [
    ['admin@freightportal.com', hashPassword('admin123'), 'admin', 'FreightHub Logistics', '2026-01-15T08:00:00Z'],
    ['sarah@acmefreight.com', hashPassword('pass123'), 'customer', 'Acme Freight Co', '2026-02-01T10:30:00Z'],
    ['mike@swiftcargo.com', hashPassword('pass123'), 'customer', 'Swift Cargo Inc', '2026-02-10T14:15:00Z'],
    ['lisa@globalship.com', hashPassword('pass123'), 'customer', 'Global Shipping Ltd', '2026-02-20T09:00:00Z'],
    ['tom@pacificlog.com', hashPassword('pass123'), 'customer', 'Pacific Logistics', '2026-03-01T11:45:00Z'],
  ];
  users.forEach(u => insertUser.run(...u));

  // Upload Batches
  const insertBatch = db.prepare('INSERT INTO upload_batches (userId, fileName, totalOrders, validOrders, errors, createdAt) VALUES (?, ?, ?, ?, ?, ?)');
  const batches = [
    [2, 'acme_orders_week12.xlsx', 15, 14, JSON.stringify([{ row: 8, message: 'Missing destination' }]), '2026-03-17T09:30:00Z'],
    [2, 'acme_orders_week13.xlsx', 20, 20, '[]', '2026-03-24T10:00:00Z'],
    [3, 'swift_march_orders.xlsx', 12, 11, JSON.stringify([{ row: 5, message: 'Invalid weight value' }]), '2026-03-18T14:00:00Z'],
    [4, 'global_weekly_batch.xlsx', 18, 18, '[]', '2026-03-20T08:00:00Z'],
    [5, 'pacific_orders_q1.xlsx', 10, 10, '[]', '2026-03-25T11:30:00Z'],
  ];
  batches.forEach(b => insertBatch.run(...b));

  // Orders
  const insertOrder = db.prepare('INSERT INTO orders (uploadBatchId, orderNumber, origin, destination, weight, pallets, deliveryDate, receiverId, status, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
  const orders = [
    [1, 'ACM-2026-001', 'Los Angeles, CA', 'Phoenix, AZ', 12500, 6, '2026-03-22', 'RCV-101', 'consolidated', '2026-03-17T09:30:00Z'],
    [1, 'ACM-2026-002', 'Los Angeles, CA', 'Tucson, AZ', 8200, 4, '2026-03-22', 'RCV-102', 'consolidated', '2026-03-17T09:30:00Z'],
    [1, 'ACM-2026-003', 'San Diego, CA', 'Phoenix, AZ', 15000, 8, '2026-03-23', 'RCV-103', 'shipped', '2026-03-17T09:30:00Z'],
    [1, 'ACM-2026-004', 'San Diego, CA', 'Las Vegas, NV', 6800, 3, '2026-03-23', 'RCV-104', 'shipped', '2026-03-17T09:30:00Z'],
    [1, 'ACM-2026-005', 'Los Angeles, CA', 'Las Vegas, NV', 9500, 5, '2026-03-24', 'RCV-105', 'delivered', '2026-03-17T09:30:00Z'],
    [2, 'ACM-2026-010', 'Los Angeles, CA', 'Denver, CO', 18000, 10, '2026-03-29', 'RCV-110', 'pending', '2026-03-24T10:00:00Z'],
    [2, 'ACM-2026-011', 'Los Angeles, CA', 'Salt Lake City, UT', 11000, 6, '2026-03-29', 'RCV-111', 'pending', '2026-03-24T10:00:00Z'],
    [2, 'ACM-2026-012', 'San Francisco, CA', 'Denver, CO', 7500, 4, '2026-03-30', 'RCV-112', 'pending', '2026-03-24T10:00:00Z'],
    [2, 'ACM-2026-013', 'San Francisco, CA', 'Portland, OR', 13200, 7, '2026-03-30', 'RCV-113', 'pending', '2026-03-24T10:00:00Z'],
    [3, 'SWF-2026-001', 'Chicago, IL', 'Detroit, MI', 9800, 5, '2026-03-25', 'RCV-201', 'consolidated', '2026-03-18T14:00:00Z'],
    [3, 'SWF-2026-002', 'Chicago, IL', 'Indianapolis, IN', 7200, 4, '2026-03-25', 'RCV-202', 'consolidated', '2026-03-18T14:00:00Z'],
    [3, 'SWF-2026-003', 'Milwaukee, WI', 'Detroit, MI', 11500, 6, '2026-03-26', 'RCV-203', 'shipped', '2026-03-18T14:00:00Z'],
    [4, 'GLB-2026-001', 'New York, NY', 'Boston, MA', 8900, 5, '2026-03-27', 'RCV-301', 'delivered', '2026-03-20T08:00:00Z'],
    [4, 'GLB-2026-002', 'New York, NY', 'Philadelphia, PA', 14200, 7, '2026-03-27', 'RCV-302', 'delivered', '2026-03-20T08:00:00Z'],
    [4, 'GLB-2026-003', 'Newark, NJ', 'Boston, MA', 6500, 3, '2026-03-28', 'RCV-303', 'shipped', '2026-03-20T08:00:00Z'],
    [5, 'PAC-2026-001', 'Seattle, WA', 'Portland, OR', 10200, 5, '2026-03-31', 'RCV-401', 'pending', '2026-03-25T11:30:00Z'],
    [5, 'PAC-2026-002', 'Seattle, WA', 'Sacramento, CA', 16800, 9, '2026-04-01', 'RCV-402', 'pending', '2026-03-25T11:30:00Z'],
    [5, 'PAC-2026-003', 'Tacoma, WA', 'Portland, OR', 5400, 3, '2026-03-31', 'RCV-403', 'pending', '2026-03-25T11:30:00Z'],
  ];
  orders.forEach(o => insertOrder.run(...o));

  // Consolidations
  const insertCon = db.prepare('INSERT INTO consolidations (uploadBatchId, status, totalLoads, totalCost, approvedAt, createdAt) VALUES (?, ?, ?, ?, ?, ?)');
  const consolidations = [
    [1, 'invoiced', 3, 8450.00, '2026-03-18T11:00:00Z', '2026-03-17T10:00:00Z'],
    [3, 'approved', 2, 5200.00, '2026-03-19T09:00:00Z', '2026-03-18T15:00:00Z'],
    [4, 'invoiced', 2, 6100.00, '2026-03-21T10:00:00Z', '2026-03-20T09:00:00Z'],
  ];
  consolidations.forEach(c => insertCon.run(...c));

  // Loads
  const insertLoad = db.prepare('INSERT INTO loads (consolidationId, truckType, utilization, stopCount, estimatedCost, route) VALUES (?, ?, ?, ?, ?, ?)');
  const loads = [
    [1, '53ft Dry Van', 0.85, 2, 3200.00, 'Los Angeles → Phoenix → Tucson'],
    [1, '48ft Flatbed', 0.72, 2, 2950.00, 'San Diego → Phoenix → Las Vegas'],
    [1, '26ft Box Truck', 0.65, 1, 2300.00, 'Los Angeles → Las Vegas'],
    [2, '53ft Dry Van', 0.78, 2, 2800.00, 'Chicago → Detroit → Indianapolis'],
    [2, '48ft Flatbed', 0.68, 1, 2400.00, 'Milwaukee → Detroit'],
    [3, '53ft Dry Van', 0.82, 2, 3400.00, 'New York → Philadelphia → Boston'],
    [3, '26ft Box Truck', 0.58, 1, 2700.00, 'Newark → Boston'],
  ];
  loads.forEach(l => insertLoad.run(...l));

  // Invoices
  const insertInvoice = db.prepare('INSERT INTO invoices (consolidationId, invoiceNumber, amount, status, dueDate, paidAt, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)');
  const invoices = [
    [1, 'INV-2026-0001', 8450.00, 'paid', '2026-04-17', '2026-04-10T14:00:00Z', '2026-03-18T11:30:00Z'],
    [3, 'INV-2026-0002', 6100.00, 'pending', '2026-04-20', null, '2026-03-21T10:30:00Z'],
    [1, 'INV-2026-0003', 1200.00, 'overdue', '2026-03-25', null, '2026-03-11T09:00:00Z'],
    [3, 'INV-2026-0004', 3500.00, 'paid', '2026-04-05', '2026-04-02T16:00:00Z', '2026-03-06T08:00:00Z'],
    [1, 'INV-2026-0005', 4800.00, 'pending', '2026-04-15', null, '2026-03-16T13:00:00Z'],
  ];
  invoices.forEach(i => insertInvoice.run(...i));

  // Documents
  const insertDoc = db.prepare('INSERT INTO documents (invoiceId, type, fileName, filePath, uploadedBy, createdAt) VALUES (?, ?, ?, ?, ?, ?)');
  const documents = [
    [1, 'proof_of_delivery', 'POD_ACM2026001.pdf', '/uploads/POD_ACM2026001.pdf', 2, '2026-03-25T10:00:00Z'],
    [1, 'bill_of_lading', 'BOL_ACM2026001.pdf', '/uploads/BOL_ACM2026001.pdf', 1, '2026-03-18T12:00:00Z'],
    [2, 'bill_of_lading', 'BOL_GLB2026001.pdf', '/uploads/BOL_GLB2026001.pdf', 4, '2026-03-22T09:00:00Z'],
    [4, 'proof_of_delivery', 'POD_GLB2026002.pdf', '/uploads/POD_GLB2026002.pdf', 4, '2026-04-03T11:00:00Z'],
  ];
  documents.forEach(d => insertDoc.run(...d));

  // Discrepancies
  const insertDisc = db.prepare('INSERT INTO discrepancies (invoiceId, description, status, flaggedBy, resolvedAt, createdAt) VALUES (?, ?, ?, ?, ?, ?)');
  const discrepancies = [
    [3, 'Invoice amount does not match agreed rate card — overcharged by $150 on fuel surcharge', 'open', 2, null, '2026-03-26T09:00:00Z'],
    [1, 'Weight discrepancy on Load #2 — actual weight 200lbs more than invoiced', 'resolved', 1, '2026-04-05T14:00:00Z', '2026-03-28T11:00:00Z'],
    [2, 'Missing accessorial charge for liftgate delivery at Boston stop', 'open', 4, null, '2026-03-29T15:30:00Z'],
  ];
  discrepancies.forEach(d => insertDisc.run(...d));

  console.log('Database seeded successfully');
}

module.exports = { seedDatabase, hashPassword };
