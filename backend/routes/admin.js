const express = require('express');
const router = express.Router();
const InvoiceModel = require('../models/Invoice');
const UserModel = require('../models/User');
const { authenticate, requireRole } = require('../middleware/auth');

// GET /api/admin/dashboard
router.get('/dashboard', authenticate, requireRole('admin'), (req, res) => {
  try {
    const db = req.app.locals.db;

    const totalInvoices = db.prepare('SELECT COUNT(*) as count FROM invoices').get().count;
    const totalRevenue = db.prepare("SELECT COALESCE(SUM(amount), 0) as total FROM invoices WHERE status = 'paid'").get().total;
    const outstandingAmount = db.prepare("SELECT COALESCE(SUM(amount), 0) as total FROM invoices WHERE status IN ('pending', 'overdue')").get().total;
    const overdueCount = db.prepare("SELECT COUNT(*) as count FROM invoices WHERE status = 'overdue'").get().count;
    const pendingConsolidations = db.prepare("SELECT COUNT(*) as count FROM consolidations WHERE status = 'pending'").get().count;
    const totalOrders = db.prepare('SELECT COUNT(*) as count FROM orders').get().count;
    const openDiscrepancies = db.prepare("SELECT COUNT(*) as count FROM discrepancies WHERE status = 'open'").get().count;

    const recentInvoices = db.prepare(`
      SELECT i.*, c.truckCount
      FROM invoices i
      LEFT JOIN consolidations c ON i.consolidationId = c.id
      ORDER BY i.createdAt DESC
      LIMIT 5
    `).all();

    const recentDiscrepancies = db.prepare(`
      SELECT d.*, i.invoiceNumber, u.email as reportedByEmail
      FROM discrepancies d
      LEFT JOIN invoices i ON d.invoiceId = i.id
      LEFT JOIN users u ON d.reportedBy = u.id
      ORDER BY d.createdAt DESC
      LIMIT 5
    `).all();

    res.json({
      data: {
        stats: {
          totalInvoices,
          totalRevenue: Math.round(totalRevenue * 100) / 100,
          outstandingAmount: Math.round(outstandingAmount * 100) / 100,
          overdueCount,
          pendingConsolidations,
          totalOrders,
          openDiscrepancies,
        },
        recentInvoices,
        recentDiscrepancies,
      },
    });
  } catch (err) {
    console.error('Admin dashboard error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

// GET /api/admin/users
router.get('/users', authenticate, requireRole('admin'), (req, res) => {
  try {
    const db = req.app.locals.db;
    const User = UserModel(db);
    const users = User.getAll();
    res.json({ data: users });
  } catch (err) {
    console.error('Admin get users error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

// PATCH /api/admin/invoices/:id
router.patch('/invoices/:id', authenticate, requireRole('admin'), (req, res) => {
  try {
    const { status } = req.body;
    if (!status || !['pending', 'paid', 'overdue', 'draft'].includes(status)) {
      return res.status(400).json({ error: 'Valid status required: pending, paid, overdue, draft.' });
    }

    const db = req.app.locals.db;
    const Invoice = InvoiceModel(db);

    const invoice = Invoice.getById(Number(req.params.id));
    if (!invoice) {
      return res.status(404).json({ error: 'Invoice not found.' });
    }

    const paidAt = status === 'paid' ? new Date().toISOString() : null;
    Invoice.update(invoice.id, { status, paidAt });

    const updated = Invoice.getById(invoice.id);
    res.json({ data: updated });
  } catch (err) {
    console.error('Admin update invoice error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

module.exports = router;
