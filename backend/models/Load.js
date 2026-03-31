class Load {
  constructor(db) {
    this.db = db;
  }

  getByConsolidationId(consolidationId) {
    return this.db.prepare('SELECT * FROM loads WHERE consolidationId = ? ORDER BY id').all(consolidationId);
  }

  create({ consolidationId, truckType, utilization, stopCount, estimatedCost, route }) {
    const result = this.db.prepare(
      'INSERT INTO loads (consolidationId, truckType, utilization, stopCount, estimatedCost, route) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(consolidationId, truckType, utilization, stopCount, estimatedCost, route);
    return this.db.prepare('SELECT * FROM loads WHERE id = ?').get(result.lastInsertRowid);
  }

  bulkCreate(loads) {
    const insert = this.db.prepare(
      'INSERT INTO loads (consolidationId, truckType, utilization, stopCount, estimatedCost, route) VALUES (?, ?, ?, ?, ?, ?)'
    );
    const insertMany = this.db.transaction((items) => {
      for (const l of items) {
        insert.run(l.consolidationId, l.truckType, l.utilization, l.stopCount, l.estimatedCost, l.route);
      }
    });
    insertMany(loads);
  }
}

module.exports = Load;
