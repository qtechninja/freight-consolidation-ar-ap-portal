const express = require('express');
const router = express.Router();
const OrderModel = require('../models/Order');
const UploadBatchModel = require('../models/UploadBatch');
const { authenticate } = require('../middleware/auth');

// POST /api/orders/upload
router.post('/upload', authenticate, (req, res) => {
  try {
    const { fileName, orders } = req.body;
    if (!fileName || !orders || !Array.isArray(orders) || orders.length === 0) {
      return res.status(400).json({ error: 'fileName and orders array are required.' });
    }

    const db = req.app.locals.db;
    const Order = OrderModel(db);
    const UploadBatch = UploadBatchModel(db);

    const batchResult = UploadBatch.create({
      userId: req.user.id,
      fileName,
      orderCount: orders.length,
      status: 'completed',
    });

    const batchId = batchResult.lastInsertRowid;
    const insertedOrders = [];

    for (const order of orders) {
      const result = Order.create({
        uploadBatchId: batchId,
        orderNumber: order.orderNumber,
        origin: order.origin,
        receiverId: order.receiverId || null,
        weight: order.weight,
        pallets: order.pallets,
        deliveryDate: order.deliveryDate,
        rawData: order.rawData ? JSON.stringify(order.rawData) : null,
      });
      insertedOrders.push({
        id: result.lastInsertRowid,
        ...order,
        uploadBatchId: batchId,
      });
    }

    const batch = UploadBatch.getById(batchId);

    res.status(201).json({
      data: {
        batch,
        orders: insertedOrders,
      },
    });
  } catch (err) {
    console.error('Upload orders error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

// GET /api/orders
router.get('/', authenticate, (req, res) => {
  try {
    const db = req.app.locals.db;
    const Order = OrderModel(db);
    const orders = Order.getAll();
    res.json({ data: orders });
  } catch (err) {
    console.error('Get orders error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

// GET /api/orders/batch/:batchId
router.get('/batch/:batchId', authenticate, (req, res) => {
  try {
    const db = req.app.locals.db;
    const Order = OrderModel(db);
    const orders = Order.getByBatchId(Number(req.params.batchId));
    res.json({ data: orders });
  } catch (err) {
    console.error('Get orders by batch error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

module.exports = router;
