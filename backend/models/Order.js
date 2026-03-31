module.exports = (db) => ({
  getAll: () => db.prepare(`
    SELECT o.*, r.name as receiverName, r.city as receiverCity, r.state as receiverState
    FROM orders o
    LEFT JOIN receivers r ON o.receiverId = r.id
  `).all(),
  getById: (id) => db.prepare(`
    SELECT o.*, r.name as receiverName, r.city as receiverCity, r.state as receiverState
    FROM orders o
    LEFT JOIN receivers r ON o.receiverId = r.id
    WHERE o.id = ?
  `).get(id),
  getByBatchId: (uploadBatchId) => db.prepare(`
    SELECT o.*, r.name as receiverName, r.city as receiverCity, r.state as receiverState
    FROM orders o
    LEFT JOIN receivers r ON o.receiverId = r.id
    WHERE o.uploadBatchId = ?
  `).all(uploadBatchId),
  create: ({ uploadBatchId, orderNumber, origin, receiverId, weight, pallets, deliveryDate, rawData }) =>
    db.prepare('INSERT INTO orders (uploadBatchId, orderNumber, origin, receiverId, weight, pallets, deliveryDate, rawData) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(uploadBatchId, orderNumber, origin, receiverId, weight, pallets, deliveryDate, rawData),
  update: (id, { orderNumber, origin, receiverId, weight, pallets, deliveryDate }) =>
    db.prepare('UPDATE orders SET orderNumber = COALESCE(?, orderNumber), origin = COALESCE(?, origin), receiverId = COALESCE(?, receiverId), weight = COALESCE(?, weight), pallets = COALESCE(?, pallets), deliveryDate = COALESCE(?, deliveryDate) WHERE id = ?').run(orderNumber, origin, receiverId, weight, pallets, deliveryDate, id),
  delete: (id) => db.prepare('DELETE FROM orders WHERE id = ?').run(id),
});
