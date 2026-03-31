class Invoice {
  constructor(db) {
    this.db = db;
  }

  getAll({ status } = {}) {
    let sql = `
      SELECT i.*, c.uploadBatchId, u.companyName
      FROM invoices i
      JOIN consolidations c ON i.consolidationId = c.id
      JOIN upload_batches ub ON c.uploadBatchId = ub.id
      JOIN users u ON ub.userId = u.id
      WHERE 1=1
    `;
    const params = [];
    if (status) { sql += ' AND i.status = ?'; params.push(status); }
    sql += ' ORDER BY i.createdAt DESC';
    return this.db.prepare(sql).all(...params);
  }

  getById(id) {
    return this.db.prepare(`
      SELECT i.*, c.uploadBatchId, u.companyName
      FROM invoices i
      JOIN consolidations c ON i.consolidationId = c.id
      JOIN upload_batches ub ON c.uploadBatchId = ub.id
      JOIN users u ON ub.userId = u.id
      WHERE i.id = ?
    `).get(id);
  }

  create({ consolidationId, invoiceNumber, amount, dueDate }) {
    const result = this.db.prepare(
      'INSERT INTO invoices (consolidationId, invoiceNumber, amount, dueDate) VALUES (?, ?, ?, ?)'
    ).run(consolidationId, invoiceNumber, amount, dueDate);
    return this.getById(result.lastInsertRowid);
  }

  updateStatus(id, status) {
    const updates = ['status = ?'];
    const params = [status];
    if (status === 'paid') {
      updates.push("paidAt = datetime('now')");
    }
    params.push(id);
    this.db.prepare(`UPDATE invoices SET ${updates.join(', ')} WHERE id = ?`).run(...params);
    return this.getById(id);
  }

  getNextInvoiceNumber() {
    const last = this.db.prepare("SELECT invoiceNumber FROM invoices ORDER BY id DESC LIMIT 1").get();
    if (!last) return 'INV-2026-0001';
    const num = parseInt(last.invoiceNumber.split('-').pop()) + 1;
    return `INV-2026-${String(num).padStart(4, '0')}`;
  }
}

module.exports = Invoice;
