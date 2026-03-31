module.exports = (db) => ({
  getAll: () => db.prepare(`
    SELECT i.*, c.truckCount, c.totalWeight as consolidationWeight, c.utilization
    FROM invoices i
    LEFT JOIN consolidations c ON i.consolidationId = c.id
    ORDER BY i.createdAt DESC
  `).all(),
  getById: (id) => db.prepare(`
    SELECT i.*, c.truckCount, c.totalWeight as consolidationWeight, c.utilization, c.uploadBatchId
    FROM invoices i
    LEFT JOIN consolidations c ON i.consolidationId = c.id
    WHERE i.id = ?
  `).get(id),
  getByConsolidationId: (consolidationId) => db.prepare('SELECT * FROM invoices WHERE consolidationId = ?').all(consolidationId),
  create: ({ consolidationId, invoiceNumber, amount, status, dueDate }) =>
    db.prepare('INSERT INTO invoices (consolidationId, invoiceNumber, amount, status, dueDate) VALUES (?, ?, ?, ?, ?)').run(consolidationId, invoiceNumber, amount, status || 'pending', dueDate),
  update: (id, { status, paidAt }) =>
    db.prepare('UPDATE invoices SET status = COALESCE(?, status), paidAt = COALESCE(?, paidAt) WHERE id = ?').run(status, paidAt, id),
  delete: (id) => db.prepare('DELETE FROM invoices WHERE id = ?').run(id),
});
