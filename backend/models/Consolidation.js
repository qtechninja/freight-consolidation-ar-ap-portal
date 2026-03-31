class Consolidation {
  constructor(db) {
    this.db = db;
  }

  getAll() {
    return this.db.prepare(`
      SELECT c.*, ub.fileName, u.companyName
      FROM consolidations c
      JOIN upload_batches ub ON c.uploadBatchId = ub.id
      JOIN users u ON ub.userId = u.id
      ORDER BY c.createdAt DESC
    `).all();
  }

  getById(id) {
    return this.db.prepare(`
      SELECT c.*, ub.fileName, u.companyName
      FROM consolidations c
      JOIN upload_batches ub ON c.uploadBatchId = ub.id
      JOIN users u ON ub.userId = u.id
      WHERE c.id = ?
    `).get(id);
  }

  create({ uploadBatchId, totalLoads, totalCost }) {
    const result = this.db.prepare(
      'INSERT INTO consolidations (uploadBatchId, totalLoads, totalCost) VALUES (?, ?, ?)'
    ).run(uploadBatchId, totalLoads, totalCost);
    return this.getById(result.lastInsertRowid);
  }

  approve(id) {
    this.db.prepare("UPDATE consolidations SET status = 'approved', approvedAt = datetime('now') WHERE id = ?").run(id);
    return this.getById(id);
  }

  updateStatus(id, status) {
    this.db.prepare('UPDATE consolidations SET status = ? WHERE id = ?').run(status, id);
    return this.getById(id);
  }
}

module.exports = Consolidation;
