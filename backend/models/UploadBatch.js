class UploadBatch {
  constructor(db) {
    this.db = db;
  }

  getAll(userId) {
    let sql = 'SELECT ub.*, u.companyName FROM upload_batches ub JOIN users u ON ub.userId = u.id';
    const params = [];
    if (userId) { sql += ' WHERE ub.userId = ?'; params.push(userId); }
    sql += ' ORDER BY ub.createdAt DESC';
    return this.db.prepare(sql).all(...params);
  }

  getById(id) {
    return this.db.prepare('SELECT ub.*, u.companyName FROM upload_batches ub JOIN users u ON ub.userId = u.id WHERE ub.id = ?').get(id);
  }

  create({ userId, fileName, totalOrders, validOrders, errors }) {
    const result = this.db.prepare(
      'INSERT INTO upload_batches (userId, fileName, totalOrders, validOrders, errors) VALUES (?, ?, ?, ?, ?)'
    ).run(userId, fileName, totalOrders, validOrders, JSON.stringify(errors || []));
    return this.getById(result.lastInsertRowid);
  }
}

module.exports = UploadBatch;
