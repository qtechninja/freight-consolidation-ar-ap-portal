class Document {
  constructor(db) {
    this.db = db;
  }

  getByInvoiceId(invoiceId) {
    return this.db.prepare(`
      SELECT d.*, u.email as uploaderEmail
      FROM documents d
      JOIN users u ON d.uploadedBy = u.id
      WHERE d.invoiceId = ?
      ORDER BY d.createdAt DESC
    `).all(invoiceId);
  }

  getById(id) {
    return this.db.prepare('SELECT * FROM documents WHERE id = ?').get(id);
  }

  create({ invoiceId, type, fileName, filePath, uploadedBy }) {
    const result = this.db.prepare(
      'INSERT INTO documents (invoiceId, type, fileName, filePath, uploadedBy) VALUES (?, ?, ?, ?, ?)'
    ).run(invoiceId, type, fileName, filePath, uploadedBy);
    return this.getById(result.lastInsertRowid);
  }
}

module.exports = Document;
