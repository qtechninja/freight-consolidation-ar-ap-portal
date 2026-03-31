class User {
  constructor(db) {
    this.db = db;
  }

  getAll() {
    return this.db.prepare('SELECT id, email, role, companyName, createdAt FROM users ORDER BY createdAt DESC').all();
  }

  getById(id) {
    return this.db.prepare('SELECT id, email, role, companyName, createdAt FROM users WHERE id = ?').get(id);
  }

  getByEmail(email) {
    return this.db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  }

  create({ email, passwordHash, role, companyName }) {
    const result = this.db.prepare('INSERT INTO users (email, passwordHash, role, companyName) VALUES (?, ?, ?, ?)').run(email, passwordHash, role || 'customer', companyName);
    return this.getById(result.lastInsertRowid);
  }

  update(id, { email, role, companyName }) {
    const fields = [];
    const values = [];
    if (email) { fields.push('email = ?'); values.push(email); }
    if (role) { fields.push('role = ?'); values.push(role); }
    if (companyName) { fields.push('companyName = ?'); values.push(companyName); }
    if (fields.length === 0) return this.getById(id);
    values.push(id);
    this.db.prepare(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`).run(...values);
    return this.getById(id);
  }

  delete(id) {
    return this.db.prepare('DELETE FROM users WHERE id = ?').run(id);
  }
}

module.exports = User;
