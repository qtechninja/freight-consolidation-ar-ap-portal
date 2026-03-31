const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const Order = require('../models/Order');
const UploadBatch = require('../models/UploadBatch');

router.use(authMiddleware);

router.get('/', (req, res) => {
  try {
    const orderModel = new Order(req.app.locals.db);
    const { uploadBatchId, status } = req.query;
    const data = orderModel.getAll({ uploadBatchId: uploadBatchId ? parseInt(uploadBatchId) : undefined, status });
    res.json({ data });
  } catch (err) {
    console.error('Get orders error:', err);
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
});

router.get('/batches', (req, res) => {
  try {
    const batchModel = new UploadBatch(req.app.locals.db);
    const userId = req.user.role === 'admin' ? undefined : req.user.userId;
    const data = batchModel.getAll(userId);
    res.json({ data });
  } catch (err) {
    console.error('Get batches error:', err);
    res.status(500).json({ error: 'Failed to fetch upload batches' });
  }
});

router.post('/upload', (req, res) => {
  try {
    const { fileName, orders: orderRows } = req.body;
    if (!fileName || !orderRows || !Array.isArray(orderRows) || orderRows.length === 0) {
      return res.status(400).json({ error: 'fileName and orders array are required' });
    }

    const db = req.app.locals.db;
    const batchModel = new UploadBatch(db);
    const orderModel = new Order(db);

    const errors = [];
    const validOrders = [];

    orderRows.forEach((row, index) => {
      const rowErrors = [];
      if (!row.orderNumber) rowErrors.push('Missing order number');
      if (!row.origin) rowErrors.push('Missing origin');
      if (!row.destination) rowErrors.push('Missing destination');
      if (!row.weight || isNaN(parseFloat(row.weight)) || parseFloat(row.weight) <= 0) rowErrors.push('Invalid weight');
      if (!row.pallets || isNaN(parseInt(row.pallets)) || parseInt(row.pallets) <= 0) rowErrors.push('Invalid pallets count');
      if (!row.deliveryDate) rowErrors.push('Missing delivery date');

      if (rowErrors.length > 0) {
        errors.push({ row: index + 2, messages: rowErrors });
      } else {
        validOrders.push({
          orderNumber: row.orderNumber,
          origin: row.origin,
          destination: row.destination,
          weight: parseFloat(row.weight),
          pallets: parseInt(row.pallets),
          deliveryDate: row.deliveryDate,
          receiverId: row.receiverId || null
        });
      }
    });

    const batch = batchModel.create({
      userId: req.user.userId,
      fileName,
      totalOrders: orderRows.length,
      validOrders: validOrders.length,
      errors
    });

    if (validOrders.length > 0) {
      const ordersWithBatch = validOrders.map(o => ({ ...o, uploadBatchId: batch.id }));
      orderModel.bulkCreate(ordersWithBatch);
    }

    const createdOrders = orderModel.getByBatchId(batch.id);

    res.status(201).json({
      data: {
        batch,
        orders: createdOrders,
        errors
      }
    });
  } catch (err) {
    console.error('Upload error:', err);
    res.status(500).json({ error: 'Failed to process upload' });
  }
});

module.exports = router;
