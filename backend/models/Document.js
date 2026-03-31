module.exports = (db) => ({
  getAll: () => db.prepare('SELECT * FROM documents ORDER BY createdAt DESC').all(),
  getById: (id) => db.prepare('SELECT * FROM documents WHERE id = ?').get(id),
  getByInvoiceId: (invoiceId) => db.prepare('SELECT * FROM documents WHERE invoiceId = ? ORDER BY createdAt DESC').all(invoiceId),
  create: ({ invoiceId, type, fileName, filePath, uploadedBy }) =>
    db.prepare('INSERT INTO documents (invoiceId, type, fileName, filePath, uploadedBy) VALUES (?, ?, ?, ?, ?)').run(invoiceId, type, fileName, filePath, uploadedBy),
  update: (id, { type, fileName, filePath }) =>
    db.prepare('UPDATE documents SET type = COALESCE(?, type), fileName = COALESCE(?, fileName), filePath = COALESCE(?, filePath) WHERE id = ?').run(type, fileName, filePath, id),
  delete: (id) => db.prepare('DELETE FROM documents WHERE id = ?').run(id),
});
