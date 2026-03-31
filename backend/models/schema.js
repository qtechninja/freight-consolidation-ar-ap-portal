function initializeDatabase(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      passwordHash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'customer',
      companyName TEXT,
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS receivers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      address TEXT,
      city TEXT,
      state TEXT,
      zip TEXT,
      contactName TEXT,
      contactPhone TEXT,
      deliveryNotes TEXT
    );

    CREATE TABLE IF NOT EXISTS upload_batches (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId INTEGER REFERENCES users(id),
      fileName TEXT NOT NULL,
      orderCount INTEGER DEFAULT 0,
      status TEXT DEFAULT 'pending',
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      uploadBatchId INTEGER REFERENCES upload_batches(id),
      orderNumber TEXT NOT NULL,
      origin TEXT,
      receiverId INTEGER REFERENCES receivers(id),
      weight REAL,
      pallets INTEGER,
      deliveryDate TEXT,
      rawData TEXT,
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS consolidations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      uploadBatchId INTEGER REFERENCES upload_batches(id),
      optionIndex INTEGER,
      truckCount INTEGER,
      totalWeight REAL,
      utilization REAL,
      status TEXT DEFAULT 'pending',
      approvedAt TEXT,
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS trucks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      consolidationId INTEGER REFERENCES consolidations(id),
      truckNumber INTEGER,
      orders TEXT,
      totalWeight REAL,
      totalPallets INTEGER,
      receiver TEXT,
      route TEXT
    );

    CREATE TABLE IF NOT EXISTS invoices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      consolidationId INTEGER REFERENCES consolidations(id),
      invoiceNumber TEXT UNIQUE NOT NULL,
      amount REAL NOT NULL,
      status TEXT DEFAULT 'pending',
      dueDate TEXT,
      paidAt TEXT,
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS documents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      invoiceId INTEGER REFERENCES invoices(id),
      type TEXT NOT NULL,
      fileName TEXT NOT NULL,
      filePath TEXT,
      uploadedBy INTEGER REFERENCES users(id),
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS discrepancies (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      invoiceId INTEGER REFERENCES invoices(id),
      reportedBy INTEGER REFERENCES users(id),
      description TEXT NOT NULL,
      status TEXT DEFAULT 'open',
      adminResponse TEXT,
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);
}

module.exports = { initializeDatabase };
