const express = require('express');
const router = express.Router();
const DiscrepancyModel = require('../models/Discrepancy');
const { authenticate, requireRole } = require('../middleware/auth');

// GET /api/discrepancies
router.get('/', authenticate, (req, res) => {
  try {
    const db = req.app.locals.db;
    const Discrepancy = DiscrepancyModel(db);
    const discrepancies = Discrepancy.getAll();
    res.json({ data: discrepancies });
  } catch (err) {
    console.error('Get discrepancies error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

// POST /api/discrepancies
router.post('/', authenticate, (req, res) => {
  try {
    const { invoiceId, description } = req.body;
    if (!invoiceId || !description) {
      return res.status(400).json({ error: 'invoiceId and description are required.' });
    }

    const db = req.app.locals.db;
    const Discrepancy = DiscrepancyModel(db);

    const result = Discrepancy.create({
      invoiceId: Number(invoiceId),
      reportedBy: req.user.id,
      description,
    });

    const discrepancy = Discrepancy.getById(result.lastInsertRowid);
    res.status(201).json({ data: discrepancy });
  } catch (err) {
    console.error('Create discrepancy error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

// PATCH /api/discrepancies/:id
router.patch('/:id', authenticate, (req, res) => {
  try {
    const { status, adminResponse } = req.body;

    const db = req.app.locals.db;
    const Discrepancy = DiscrepancyModel(db);

    const discrepancy = Discrepancy.getById(Number(req.params.id));
    if (!discrepancy) {
      return res.status(404).json({ error: 'Discrepancy not found.' });
    }

    Discrepancy.update(discrepancy.id, {
      status: status || null,
      adminResponse: adminResponse || null,
    });

    const updated = Discrepancy.getById(discrepancy.id);
    res.json({ data: updated });
  } catch (err) {
    console.error('Update discrepancy error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

module.exports = router;
