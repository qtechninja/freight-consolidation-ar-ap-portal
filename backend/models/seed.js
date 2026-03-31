function seedDatabase(db) {
  const existing = db.prepare('SELECT COUNT(*) as count FROM users').get();
  if (existing.count > 0) return;

  const toHash = (pw) => Buffer.from(pw).toString('base64');

  // Users
  const insertUser = db.prepare('INSERT INTO users (email, passwordHash, role, companyName) VALUES (?, ?, ?, ?)');
  insertUser.run('admin@freightco.com', toHash('admin123'), 'admin', 'FreightCo Logistics');
  insertUser.run('ops@acmeshipping.com', toHash('ops123'), 'customer', 'Acme Shipping Corp');
  insertUser.run('billing@globallogistics.com', toHash('billing123'), 'customer', 'Global Logistics Inc');

  // Receivers
  const insertReceiver = db.prepare('INSERT INTO receivers (name, address, city, state, zip, contactName, contactPhone, deliveryNotes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
  insertReceiver.run('Walmart DC #4523', '2701 S Industrial Blvd', 'Dallas', 'TX', '75207', 'Mike Johnson', '214-555-0142', 'Dock 12-18, appointment required 24hr advance');
  insertReceiver.run('Target Distribution Center', '3500 Rider Trail South', 'Memphis', 'TN', '38118', 'Sarah Chen', '901-555-0198', 'MABD strict, no early deliveries');
  insertReceiver.run('Costco Regional Hub', '7300 NE Killingsworth St', 'Portland', 'OR', '97218', 'Dave Miller', '503-555-0167', 'Lumper service available, bring BOL copies');
  insertReceiver.run('Amazon Fulfillment SEA3', '1901 SE 4th Ave', 'Seattle', 'WA', '98134', 'Priya Patel', '206-555-0231', 'Carrier ID required at gate, 2hr window');
  insertReceiver.run('Home Depot RDC', '4000 Northeast Expy NE', 'Atlanta', 'GA', '30340', 'Tom Brooks', '404-555-0189', 'Must have ASN uploaded before arrival');
  insertReceiver.run('Kroger Fresh DC', '1014 Vine St', 'Cincinnati', 'OH', '45202', 'Linda Martinez', '513-555-0276', 'Temp-controlled dock B, reefer only');

  // Upload Batches
  const insertBatch = db.prepare('INSERT INTO upload_batches (userId, fileName, orderCount, status, createdAt) VALUES (?, ?, ?, ?, ?)');
  insertBatch.run(2, 'acme_orders_march_2026.xlsx', 8, 'completed', '2026-03-28T10:15:00.000Z');
  insertBatch.run(3, 'global_shipments_q1.xlsx', 4, 'processing', '2026-03-30T14:30:00.000Z');

  // Orders - Batch 1 (Acme Shipping, 8 orders)
  const insertOrder = db.prepare('INSERT INTO orders (uploadBatchId, orderNumber, origin, receiverId, weight, pallets, deliveryDate, rawData) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
  insertOrder.run(1, 'ACM-2026-0341', 'Chicago, IL', 1, 6500, 8, '2026-04-02', JSON.stringify({ po: 'PO-88341', commodity: 'Consumer Electronics' }));
  insertOrder.run(1, 'ACM-2026-0342', 'Chicago, IL', 1, 3200, 4, '2026-04-02', JSON.stringify({ po: 'PO-88342', commodity: 'Household Goods' }));
  insertOrder.run(1, 'ACM-2026-0343', 'Detroit, MI', 2, 7800, 10, '2026-04-03', JSON.stringify({ po: 'PO-88343', commodity: 'Auto Parts' }));
  insertOrder.run(1, 'ACM-2026-0344', 'Indianapolis, IN', 2, 4100, 6, '2026-04-03', JSON.stringify({ po: 'PO-88344', commodity: 'Paper Products' }));
  insertOrder.run(1, 'ACM-2026-0345', 'Chicago, IL', 3, 5500, 7, '2026-04-04', JSON.stringify({ po: 'PO-88345', commodity: 'Food & Beverage' }));
  insertOrder.run(1, 'ACM-2026-0346', 'Detroit, MI', 4, 2800, 3, '2026-04-04', JSON.stringify({ po: 'PO-88346', commodity: 'Apparel' }));
  insertOrder.run(1, 'ACM-2026-0347', 'Indianapolis, IN', 5, 8000, 12, '2026-04-05', JSON.stringify({ po: 'PO-88347', commodity: 'Building Materials' }));
  insertOrder.run(1, 'ACM-2026-0348', 'Chicago, IL', 6, 1500, 2, '2026-04-05', JSON.stringify({ po: 'PO-88348', commodity: 'Perishable Goods' }));

  // Orders - Batch 2 (Global Logistics, 4 orders)
  insertOrder.run(2, 'GLB-2026-1101', 'Columbus, OH', 1, 5200, 6, '2026-04-06', JSON.stringify({ po: 'PO-GL-201', commodity: 'Industrial Equipment' }));
  insertOrder.run(2, 'GLB-2026-1102', 'Louisville, KY', 5, 7200, 9, '2026-04-06', JSON.stringify({ po: 'PO-GL-202', commodity: 'Construction Materials' }));
  insertOrder.run(2, 'GLB-2026-1103', 'Columbus, OH', 2, 3800, 5, '2026-04-07', JSON.stringify({ po: 'PO-GL-203', commodity: 'Medical Supplies' }));
  insertOrder.run(2, 'GLB-2026-1104', 'Louisville, KY', 6, 900, 1, '2026-04-07', JSON.stringify({ po: 'PO-GL-204', commodity: 'Pharmaceuticals' }));

  // Consolidations
  const insertConsolidation = db.prepare('INSERT INTO consolidations (uploadBatchId, optionIndex, truckCount, totalWeight, utilization, status, approvedAt, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
  insertConsolidation.run(1, 1, 3, 39400, 0.87, 'approved', '2026-03-28T12:00:00.000Z', '2026-03-28T11:30:00.000Z');
  insertConsolidation.run(1, 2, 2, 39400, 0.92, 'approved', '2026-03-28T12:05:00.000Z', '2026-03-28T11:30:00.000Z');
  insertConsolidation.run(2, 1, 2, 17100, 0.78, 'pending', null, '2026-03-30T15:00:00.000Z');

  // Trucks - Consolidation 1 (3 trucks, weight-optimized)
  const insertTruck = db.prepare('INSERT INTO trucks (consolidationId, truckNumber, orders, totalWeight, totalPallets, receiver, route) VALUES (?, ?, ?, ?, ?, ?, ?)');
  insertTruck.run(1, 1, JSON.stringify(['ACM-2026-0341', 'ACM-2026-0342']), 9700, 12, 'Walmart DC #4523', 'Chicago IL -> Dallas TX');
  insertTruck.run(1, 2, JSON.stringify(['ACM-2026-0343', 'ACM-2026-0344', 'ACM-2026-0346']), 14700, 19, 'Target Distribution Center / Amazon SEA3', 'Detroit MI -> Memphis TN -> Seattle WA');
  insertTruck.run(1, 3, JSON.stringify(['ACM-2026-0345', 'ACM-2026-0347', 'ACM-2026-0348']), 15000, 21, 'Costco Portland / Home Depot Atlanta / Kroger Cincinnati', 'Chicago IL -> Cincinnati OH -> Atlanta GA -> Portland OR');

  // Trucks - Consolidation 2 (2 trucks, route-optimized)
  insertTruck.run(2, 1, JSON.stringify(['ACM-2026-0341', 'ACM-2026-0342', 'ACM-2026-0345', 'ACM-2026-0348']), 16700, 21, 'Walmart DC #4523 / Costco Portland / Kroger Cincinnati', 'Chicago IL -> Dallas TX -> Portland OR -> Cincinnati OH');
  insertTruck.run(2, 2, JSON.stringify(['ACM-2026-0343', 'ACM-2026-0344', 'ACM-2026-0346', 'ACM-2026-0347']), 22700, 31, 'Target Memphis / Amazon SEA3 / Home Depot Atlanta', 'Detroit MI -> Indianapolis IN -> Memphis TN -> Atlanta GA -> Seattle WA');

  // Trucks - Consolidation 3 (2 trucks, pending)
  insertTruck.run(3, 1, JSON.stringify(['GLB-2026-1101', 'GLB-2026-1103']), 9000, 11, 'Walmart DC #4523 / Target Memphis', 'Columbus OH -> Dallas TX -> Memphis TN');
  insertTruck.run(3, 2, JSON.stringify(['GLB-2026-1102', 'GLB-2026-1104']), 8100, 10, 'Home Depot Atlanta / Kroger Cincinnati', 'Louisville KY -> Atlanta GA -> Cincinnati OH');

  // Invoices
  const insertInvoice = db.prepare('INSERT INTO invoices (consolidationId, invoiceNumber, amount, status, dueDate, paidAt, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)');
  insertInvoice.run(1, 'INV-2026-001', 8750.00, 'paid', '2026-04-15', '2026-04-10T09:30:00.000Z', '2026-03-28T12:10:00.000Z');
  insertInvoice.run(1, 'INV-2026-002', 12400.00, 'paid', '2026-04-15', '2026-04-12T14:20:00.000Z', '2026-03-28T12:15:00.000Z');
  insertInvoice.run(2, 'INV-2026-003', 15200.00, 'pending', '2026-04-20', null, '2026-03-28T12:20:00.000Z');
  insertInvoice.run(2, 'INV-2026-004', 6800.00, 'overdue', '2026-03-25', null, '2026-03-10T08:00:00.000Z');
  insertInvoice.run(3, 'INV-2026-005', 4350.00, 'draft', '2026-04-30', null, '2026-03-30T15:10:00.000Z');

  // Documents
  const insertDoc = db.prepare('INSERT INTO documents (invoiceId, type, fileName, filePath, uploadedBy, createdAt) VALUES (?, ?, ?, ?, ?, ?)');
  insertDoc.run(1, 'POD', 'pod_inv001_truck1.pdf', '/uploads/pod_inv001_truck1.pdf', 2, '2026-04-02T16:00:00.000Z');
  insertDoc.run(1, 'BOL', 'bol_inv001_truck1.pdf', '/uploads/bol_inv001_truck1.pdf', 2, '2026-03-28T13:00:00.000Z');
  insertDoc.run(2, 'POD', 'pod_inv002_truck2.pdf', '/uploads/pod_inv002_truck2.pdf', 2, '2026-04-04T11:00:00.000Z');

  // Discrepancies
  const insertDisc = db.prepare('INSERT INTO discrepancies (invoiceId, reportedBy, description, status, adminResponse, createdAt) VALUES (?, ?, ?, ?, ?, ?)');
  insertDisc.run(4, 3, 'Invoice amount does not match agreed rate. Contracted rate was $6,200 for this lane but invoiced $6,800. Please review and adjust.', 'open', null, '2026-03-26T10:00:00.000Z');
  insertDisc.run(1, 2, 'Delivery was 2 hours late to Walmart DC. Requested $200 credit for detention charges.', 'resolved', 'Credit of $200 applied to account. Adjusted on next billing cycle. Reference: CR-2026-0045', '2026-04-05T09:00:00.000Z');
}

module.exports = { seedDatabase };
