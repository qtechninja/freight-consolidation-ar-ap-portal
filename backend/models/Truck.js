module.exports = (db) => ({
  getAll: () => db.prepare('SELECT * FROM trucks').all(),
  getById: (id) => db.prepare('SELECT * FROM trucks WHERE id = ?').get(id),
  getByConsolidationId: (consolidationId) => db.prepare('SELECT * FROM trucks WHERE consolidationId = ? ORDER BY truckNumber').all(consolidationId),
  create: ({ consolidationId, truckNumber, orders, totalWeight, totalPallets, receiver, route }) =>
    db.prepare('INSERT INTO trucks (consolidationId, truckNumber, orders, totalWeight, totalPallets, receiver, route) VALUES (?, ?, ?, ?, ?, ?, ?)').run(consolidationId, truckNumber, orders, totalWeight, totalPallets, receiver, route),
  update: (id, { orders, totalWeight, totalPallets, receiver, route }) =>
    db.prepare('UPDATE trucks SET orders = COALESCE(?, orders), totalWeight = COALESCE(?, totalWeight), totalPallets = COALESCE(?, totalPallets), receiver = COALESCE(?, receiver), route = COALESCE(?, route) WHERE id = ?').run(orders, totalWeight, totalPallets, receiver, route, id),
  delete: (id) => db.prepare('DELETE FROM trucks WHERE id = ?').run(id),
});
