module.exports = (db) => ({
  getAll: () => db.prepare(`
    SELECT c.*, ub.fileName as batchFileName
    FROM consolidations c
    LEFT JOIN upload_batches ub ON c.uploadBatchId = ub.id
    ORDER BY c.createdAt DESC
  `).all(),
  getById: (id) => db.prepare(`
    SELECT c.*, ub.fileName as batchFileName
    FROM consolidations c
    LEFT JOIN upload_batches ub ON c.uploadBatchId = ub.id
    WHERE c.id = ?
  `).get(id),
  getByBatchId: (uploadBatchId) => db.prepare('SELECT * FROM consolidations WHERE uploadBatchId = ?').all(uploadBatchId),
  create: ({ uploadBatchId, optionIndex, truckCount, totalWeight, utilization, status }) =>
    db.prepare('INSERT INTO consolidations (uploadBatchId, optionIndex, truckCount, totalWeight, utilization, status) VALUES (?, ?, ?, ?, ?, ?)').run(uploadBatchId, optionIndex, truckCount, totalWeight, utilization, status || 'pending'),
  update: (id, { status, approvedAt }) =>
    db.prepare('UPDATE consolidations SET status = COALESCE(?, status), approvedAt = COALESCE(?, approvedAt) WHERE id = ?').run(status, approvedAt, id),
  delete: (id) => db.prepare('DELETE FROM consolidations WHERE id = ?').run(id),
});
