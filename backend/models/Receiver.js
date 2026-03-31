module.exports = (db) => ({
  getAll: () => db.prepare('SELECT * FROM receivers').all(),
  getById: (id) => db.prepare('SELECT * FROM receivers WHERE id = ?').get(id),
  create: ({ name, address, city, state, zip, contactName, contactPhone, deliveryNotes }) =>
    db.prepare('INSERT INTO receivers (name, address, city, state, zip, contactName, contactPhone, deliveryNotes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(name, address, city, state, zip, contactName, contactPhone, deliveryNotes),
  update: (id, { name, address, city, state, zip, contactName, contactPhone, deliveryNotes }) =>
    db.prepare('UPDATE receivers SET name = COALESCE(?, name), address = COALESCE(?, address), city = COALESCE(?, city), state = COALESCE(?, state), zip = COALESCE(?, zip), contactName = COALESCE(?, contactName), contactPhone = COALESCE(?, contactPhone), deliveryNotes = COALESCE(?, deliveryNotes) WHERE id = ?').run(name, address, city, state, zip, contactName, contactPhone, deliveryNotes, id),
  delete: (id) => db.prepare('DELETE FROM receivers WHERE id = ?').run(id),
});
