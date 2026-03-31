module.exports = (db) => ({
  getAll: () => db.prepare('SELECT * FROM upload_batches ORDER BY createdAt DESC').all(),
  getById: (id) => db.prepare('SELECT * FROM upload_batches WHERE id = ?').get(id),
  create: ({ userId, fileName, orderCount, status }) =>
    db.prepare('INSERT INTO upload_batches (userId, fileName, orderCount, status) VALUES (?, ?, ?, ?)').run(userId, fileName, orderCount || 0, status || 'pending'),
  update: (id, { orderCount, status }) =>
    db.prepare('UPDATE upload_batches SET orderCount = COALESCE(?, orderCount), status = COALESCE(?, status) WHERE id = ?').run(orderCount, status, id),
  delete: (id) => db.prepare('DELETE FROM upload_batches WHERE id = ?').run(id),
});
