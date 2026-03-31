function createTables(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      passwordHash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'customer' CHECK(role IN ('customer', 'admin')),
      companyName TEXT NOT NULL,
      createdAt TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS upload_batches (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId INTEGER NOT NULL,
      fileName TEXT NOT NULL,
      totalOrders INTEGER NOT NULL DEFAULT 0,
      validOrders INTEGER NOT NULL DEFAULT 0,
      errors TEXT DEFAULT '[]',
      createdAt TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (userId) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      uploadBatchId INTEGER NOT NULL,
      orderNumber TEXT NOT NULL,
      origin TEXT NOT NULL,
      destination TEXT NOT NULL,
      weight REAL NOT NULL,
      pallets INTEGER NOT NULL,
      deliveryDate TEXT NOT NULL,
      receiverId TEXT,
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'consolidated', 'shipped', 'delivered')),
      createdAt TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (uploadBatchId) REFERENCES upload_batches(id)
    );

    CREATE TABLE IF NOT EXISTS consolidations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      uploadBatchId INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft', 'approved', 'invoiced')),
      totalLoads INTEGER NOT NULL DEFAULT 0,
      totalCost REAL NOT NULL DEFAULT 0,
      approvedAt TEXT,
      createdAt TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (uploadBatchId) REFERENCES upload_batches(id)
    );

    CREATE TABLE IF NOT EXISTS loads (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      consolidationId INTEGER NOT NULL,
      truckType TEXT NOT NULL,
      utilization REAL NOT NULL,
      stopCount INTEGER NOT NULL DEFAULT 1,
      estimatedCost REAL NOT NULL,
      route TEXT NOT NULL,
      createdAt TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (consolidationId) REFERENCES consolidations(id)
    );

    CREATE TABLE IF NOT EXISTS invoices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      consolidationId INTEGER NOT NULL,
      invoiceNumber TEXT NOT NULL UNIQUE,
      amount REAL NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'paid', 'overdue')),
      dueDate TEXT NOT NULL,
      paidAt TEXT,
      createdAt TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (consolidationId) REFERENCES consolidations(id)
    );

    CREATE TABLE IF NOT EXISTS documents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      invoiceId INTEGER NOT NULL,
      type TEXT NOT NULL,
      fileName TEXT NOT NULL,
      filePath TEXT NOT NULL,
      uploadedBy INTEGER NOT NULL,
      createdAt TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (invoiceId) REFERENCES invoices(id),
      FOREIGN KEY (uploadedBy) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS discrepancies (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      invoiceId INTEGER NOT NULL,
      description TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open', 'resolved')),
      flaggedBy INTEGER NOT NULL,
      resolvedAt TEXT,
      createdAt TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (invoiceId) REFERENCES invoices(id),
      FOREIGN KEY (flaggedBy) REFERENCES users(id)
    );
  `);
}

module.exports = { createTables };
