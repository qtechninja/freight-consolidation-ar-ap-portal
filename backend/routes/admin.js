const express = require('express');
const router = express.Router();
const { authMiddleware, adminOnly } = require('../middleware/auth');
const User = require('../models/User');
const Order = require('../models/Order');
const Invoice = require('../models/Invoice');
const Discrepancy = require('../models/Discrepancy');
const Consolidation = require('../models/Consolidation');

router.use(authMiddleware);
router.use(adminOnly);

router.get('/stats', (req, res) => {
  try {
    const db = req.app.locals.db;
    const users = db.prepare('SELECT COUNT(*) as count FROM users').get();
    const orders = db.prepare('SELECT COUNT(*) as count FROM orders').get();
    const pendingOrders = db.prepare("SELECT COUNT(*) as count FROM orders WHERE status = 'pending'").get();
    const invoices = db.prepare('SELECT COUNT(*) as count FROM invoices').get();
    const pendingInvoices = db.prepare("SELECT COUNT(*) as count FROM invoices WHERE status = 'pending'").get();
    const overdueInvoices = db.prepare("SELECT COUNT(*) as count FROM invoices WHERE status = 'overdue'").get();
    const totalRevenue = db.prepare("SELECT COALESCE(SUM(amount), 0) as total FROM invoices WHERE status = 'paid'").get();
    const openDiscrepancies = db.prepare("SELECT COUNT(*) as count FROM discrepancies WHERE status = 'open'").get();
    const consolidations = db.prepare('SELECT COUNT(*) as count FROM consolidations').get();

    res.json({
      data: {
        totalUsers: users.count,
        totalOrders: orders.count,
        pendingOrders: pendingOrders.count,
        totalInvoices: invoices.count,
        pendingInvoices: pendingInvoices.count,
        overdueInvoices: overdueInvoices.count,
        totalRevenue: totalRevenue.total,
        openDiscrepancies: openDiscrepancies.count,
        totalConsolidations: consolidations.count,
      }
    });
  } catch (err) {
    console.error('Admin stats error:', err);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

router.get('/users', (req, res) => {
  try {
    const userModel = new User(req.app.locals.db);
    res.json({ data: userModel.getAll() });
  } catch (err) {
    console.error('Admin get users error:', err);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

router.get('/discrepancies', (req, res) => {
  try {
    const discModel = new Discrepancy(req.app.locals.db);
    res.json({ data: discModel.getAllOpen() });
  } catch (err) {
    console.error('Admin get discrepancies error:', err);
    res.status(500).json({ error: 'Failed to fetch discrepancies' });
  }
});

router.post('/discrepancies/:id/resolve', (req, res) => {
  try {
    const discModel = new Discrepancy(req.app.locals.db);
    const resolved = discModel.resolve(parseInt(req.params.id));
    if (!resolved) return res.status(404).json({ error: 'Discrepancy not found' });
    res.json({ data: resolved });
  } catch (err) {
    console.error('Resolve discrepancy error:', err);
    res.status(500).json({ error: 'Failed to resolve discrepancy' });
  }
});

module.exports = router;
