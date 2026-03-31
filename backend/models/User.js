module.exports = (db) => ({
  getAll: () => db.prepare('SELECT id, email, role, companyName, createdAt FROM users').all(),
  getById: (id) => db.prepare('SELECT id, email, role, companyName, createdAt FROM users WHERE id = ?').get(id),
  getByEmail: (email) => db.prepare('SELECT * FROM users WHERE email = ?').get(email),
  create: ({ email, passwordHash, role, companyName }) =>
    db.prepare('INSERT INTO users (email, passwordHash, role, companyName) VALUES (?, ?, ?, ?)').run(email, passwordHash, role || 'customer', companyName),
  update: (id, { email, role, companyName }) =>
    db.prepare('UPDATE users SET email = COALESCE(?, email), role = COALESCE(?, role), companyName = COALESCE(?, companyName) WHERE id = ?').run(email, role, companyName, id),
  delete: (id) => db.prepare('DELETE FROM users WHERE id = ?').run(id),
});
