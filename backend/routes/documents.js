const express = require('express');
const router = express.Router();
const DocumentModel = require('../models/Document');
const { authenticate } = require('../middleware/auth');

// POST /api/documents/upload
router.post('/upload', authenticate, (req, res) => {
  try {
    const { invoiceId, type, fileName } = req.body;
    if (!invoiceId || !type || !fileName) {
      return res.status(400).json({ error: 'invoiceId, type, and fileName are required.' });
    }

    const validTypes = ['POD', 'BOL', 'RATE_CONFIRMATION', 'CUSTOMS', 'OTHER'];
    if (!validTypes.includes(type)) {
      return res.status(400).json({ error: `Invalid type. Must be one of: ${validTypes.join(', ')}` });
    }

    const db = req.app.locals.db;
    const Document = DocumentModel(db);

    const filePath = `/uploads/${Date.now()}_${fileName}`;

    const result = Document.create({
      invoiceId: Number(invoiceId),
      type,
      fileName,
      filePath,
      uploadedBy: req.user.id,
    });

    const doc = Document.getById(result.lastInsertRowid);
    res.status(201).json({ data: doc });
  } catch (err) {
    console.error('Upload document error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

// GET /api/documents/:id
router.get('/:id', authenticate, (req, res) => {
  try {
    const db = req.app.locals.db;
    const Document = DocumentModel(db);

    const doc = Document.getById(Number(req.params.id));
    if (!doc) {
      return res.status(404).json({ error: 'Document not found.' });
    }

    res.json({ data: doc });
  } catch (err) {
    console.error('Get document error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

module.exports = router;
