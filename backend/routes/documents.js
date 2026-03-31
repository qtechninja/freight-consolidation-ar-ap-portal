const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const Document = require('../models/Document');

router.use(authMiddleware);

router.post('/upload', (req, res) => {
  try {
    const { invoiceId, type, fileName } = req.body;
    if (!invoiceId || !type || !fileName) {
      return res.status(400).json({ error: 'invoiceId, type, and fileName are required' });
    }

    if (!['proof_of_delivery', 'bill_of_lading', 'rate_confirmation', 'other'].includes(type)) {
      return res.status(400).json({ error: 'Invalid document type' });
    }

    const docModel = new Document(req.app.locals.db);
    const doc = docModel.create({
      invoiceId: parseInt(invoiceId),
      type,
      fileName,
      filePath: `/uploads/${fileName}`,
      uploadedBy: req.user.userId,
    });

    res.status(201).json({ data: doc });
  } catch (err) {
    console.error('Upload document error:', err);
    res.status(500).json({ error: 'Failed to upload document' });
  }
});

router.get('/:id', (req, res) => {
  try {
    const docModel = new Document(req.app.locals.db);
    const doc = docModel.getById(parseInt(req.params.id));
    if (!doc) return res.status(404).json({ error: 'Document not found' });
    res.json({ data: doc });
  } catch (err) {
    console.error('Get document error:', err);
    res.status(500).json({ error: 'Failed to fetch document' });
  }
});

module.exports = router;
