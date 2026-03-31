module.exports = (db) => ({
  getAll: () => db.prepare(`
    SELECT d.*, i.invoiceNumber, u.email as reportedByEmail
    FROM discrepancies d
    LEFT JOIN invoices i ON d.invoiceId = i.id
    LEFT JOIN users u ON d.reportedBy = u.id
    ORDER BY d.createdAt DESC
  `).all(),
  getById: (id) => db.prepare(`
    SELECT d.*, i.invoiceNumber, u.email as reportedByEmail
    FROM discrepancies d
    LEFT JOIN invoices i ON d.invoiceId = i.id
    LEFT JOIN users u ON d.reportedBy = u.id
    WHERE d.id = ?
  `).get(id),
  getByInvoiceId: (invoiceId) => db.prepare(`
    SELECT d.*, u.email as reportedByEmail
    FROM discrepancies d
    LEFT JOIN users u ON d.reportedBy = u.id
    WHERE d.invoiceId = ?
    ORDER BY d.createdAt DESC
  `).all(invoiceId),
  create: ({ invoiceId, reportedBy, description }) =>
    db.prepare('INSERT INTO discrepancies (invoiceId, reportedBy, description) VALUES (?, ?, ?)').run(invoiceId, reportedBy, description),
  update: (id, { status, adminResponse }) =>
    db.prepare('UPDATE discrepancies SET status = COALESCE(?, status), adminResponse = COALESCE(?, adminResponse) WHERE id = ?').run(status, adminResponse, id),
  delete: (id) => db.prepare('DELETE FROM discrepancies WHERE id = ?').run(id),
});
