class Discrepancy {
  constructor(db) {
    this.db = db;
  }

  getByInvoiceId(invoiceId) {
    return this.db.prepare(`
      SELECT d.*, u.email as flaggedByEmail
      FROM discrepancies d
      JOIN users u ON d.flaggedBy = u.id
      WHERE d.invoiceId = ?
      ORDER BY d.createdAt DESC
    `).all(invoiceId);
  }

  create({ invoiceId, description, flaggedBy }) {
    const result = this.db.prepare(
      'INSERT INTO discrepancies (invoiceId, description, flaggedBy) VALUES (?, ?, ?)'
    ).run(invoiceId, description, flaggedBy);
    return this.db.prepare('SELECT * FROM discrepancies WHERE id = ?').get(result.lastInsertRowid);
  }

  resolve(id) {
    this.db.prepare("UPDATE discrepancies SET status = 'resolved', resolvedAt = datetime('now') WHERE id = ?").run(id);
    return this.db.prepare('SELECT * FROM discrepancies WHERE id = ?').get(id);
  }

  getAllOpen() {
    return this.db.prepare(`
      SELECT d.*, u.email as flaggedByEmail, i.invoiceNumber
      FROM discrepancies d
      JOIN users u ON d.flaggedBy = u.id
      JOIN invoices i ON d.invoiceId = i.id
      WHERE d.status = 'open'
      ORDER BY d.createdAt DESC
    `).all();
  }
}

module.exports = Discrepancy;
