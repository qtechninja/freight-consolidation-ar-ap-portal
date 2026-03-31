class Order {
  constructor(db) {
    this.db = db;
  }

  getAll({ uploadBatchId, status } = {}) {
    let sql = 'SELECT * FROM orders WHERE 1=1';
    const params = [];
    if (uploadBatchId) { sql += ' AND uploadBatchId = ?'; params.push(uploadBatchId); }
    if (status) { sql += ' AND status = ?'; params.push(status); }
    sql += ' ORDER BY createdAt DESC';
    return this.db.prepare(sql).all(...params);
  }

  getById(id) {
    return this.db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
  }

  create({ uploadBatchId, orderNumber, origin, destination, weight, pallets, deliveryDate, receiverId }) {
    const result = this.db.prepare(
      'INSERT INTO orders (uploadBatchId, orderNumber, origin, destination, weight, pallets, deliveryDate, receiverId) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(uploadBatchId, orderNumber, origin, destination, weight, pallets, deliveryDate, receiverId || null);
    return this.getById(result.lastInsertRowid);
  }

  bulkCreate(orders) {
    const insert = this.db.prepare(
      'INSERT INTO orders (uploadBatchId, orderNumber, origin, destination, weight, pallets, deliveryDate, receiverId) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    );
    const insertMany = this.db.transaction((items) => {
      const created = [];
      for (const o of items) {
        const result = insert.run(o.uploadBatchId, o.orderNumber, o.origin, o.destination, o.weight, o.pallets, o.deliveryDate, o.receiverId || null);
        created.push(result.lastInsertRowid);
      }
      return created;
    });
    return insertMany(orders);
  }

  updateStatus(id, status) {
    this.db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, id);
    return this.getById(id);
  }

  getByBatchId(batchId) {
    return this.db.prepare('SELECT * FROM orders WHERE uploadBatchId = ? ORDER BY id').all(batchId);
  }
}

module.exports = Order;
