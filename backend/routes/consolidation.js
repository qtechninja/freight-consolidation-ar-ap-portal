const express = require('express');
const router = express.Router();
const OrderModel = require('../models/Order');
const ConsolidationModel = require('../models/Consolidation');
const TruckModel = require('../models/Truck');
const InvoiceModel = require('../models/Invoice');
const { authenticate } = require('../middleware/auth');

const MAX_TRUCK_WEIGHT = 44000;
const MAX_TRUCK_PALLETS = 26;

function packTrucks(orders, strategy) {
  const trucks = [];
  let remaining = [...orders];

  if (strategy === 'weight') {
    // Sort by weight descending - heaviest first for better packing
    remaining.sort((a, b) => b.weight - a.weight);
  } else if (strategy === 'route') {
    // Group by receiver first, then by origin
    remaining.sort((a, b) => {
      if (a.receiverId !== b.receiverId) return a.receiverId - b.receiverId;
      return (a.origin || '').localeCompare(b.origin || '');
    });
  } else {
    // Balanced: group by delivery date, then receiver
    remaining.sort((a, b) => {
      if (a.deliveryDate !== b.deliveryDate) return (a.deliveryDate || '').localeCompare(b.deliveryDate || '');
      if (a.receiverId !== b.receiverId) return a.receiverId - b.receiverId;
      return b.weight - a.weight;
    });
  }

  let truckNumber = 1;

  while (remaining.length > 0) {
    let currentWeight = 0;
    let currentPallets = 0;
    const truckOrders = [];
    const origins = new Set();
    const receivers = new Set();

    const toRemove = [];

    for (let i = 0; i < remaining.length; i++) {
      const order = remaining[i];
      const orderWeight = order.weight || 0;
      const orderPallets = order.pallets || 0;

      if (currentWeight + orderWeight <= MAX_TRUCK_WEIGHT && currentPallets + orderPallets <= MAX_TRUCK_PALLETS) {
        truckOrders.push(order);
        currentWeight += orderWeight;
        currentPallets += orderPallets;
        origins.add(order.origin || 'Unknown');
        receivers.add(order.receiverName || `Receiver ${order.receiverId}`);
        toRemove.push(i);
      }
    }

    // If nothing fits (shouldn't happen but safety), force the first item
    if (truckOrders.length === 0 && remaining.length > 0) {
      const order = remaining[0];
      truckOrders.push(order);
      currentWeight = order.weight || 0;
      currentPallets = order.pallets || 0;
      origins.add(order.origin || 'Unknown');
      receivers.add(order.receiverName || `Receiver ${order.receiverId}`);
      toRemove.push(0);
    }

    // Remove packed orders (reverse to keep indices stable)
    for (let i = toRemove.length - 1; i >= 0; i--) {
      remaining.splice(toRemove[i], 1);
    }

    const route = [...origins].join(' -> ') + ' -> ' + [...receivers].join(' / ');

    trucks.push({
      truckNumber,
      orders: truckOrders.map((o) => o.orderNumber),
      totalWeight: currentWeight,
      totalPallets: currentPallets,
      receiver: [...receivers].join(' / '),
      route,
    });

    truckNumber++;
  }

  return trucks;
}

// GET /api/consolidation
router.get('/', authenticate, (req, res) => {
  try {
    const db = req.app.locals.db;
    const Consolidation = ConsolidationModel(db);
    const consolidations = Consolidation.getAll();
    res.json({ data: consolidations });
  } catch (err) {
    console.error('Get consolidations error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

// POST /api/consolidation/run
router.post('/run', authenticate, (req, res) => {
  try {
    const { uploadBatchId } = req.body;
    if (!uploadBatchId) {
      return res.status(400).json({ error: 'uploadBatchId is required.' });
    }

    const db = req.app.locals.db;
    const Order = OrderModel(db);
    const Consolidation = ConsolidationModel(db);
    const Truck = TruckModel(db);

    const orders = Order.getByBatchId(Number(uploadBatchId));
    if (orders.length === 0) {
      return res.status(404).json({ error: 'No orders found for this batch.' });
    }

    const totalWeight = orders.reduce((sum, o) => sum + (o.weight || 0), 0);
    const strategies = ['weight', 'route', 'balanced'];
    const options = [];

    for (let i = 0; i < strategies.length; i++) {
      const trucks = packTrucks(orders, strategies[i]);
      const truckTotalWeight = trucks.reduce((sum, t) => sum + t.totalWeight, 0);
      const maxCapacity = trucks.length * MAX_TRUCK_WEIGHT;
      const utilization = maxCapacity > 0 ? Math.round((truckTotalWeight / maxCapacity) * 100) / 100 : 0;

      const consResult = Consolidation.create({
        uploadBatchId: Number(uploadBatchId),
        optionIndex: i + 1,
        truckCount: trucks.length,
        totalWeight: truckTotalWeight,
        utilization,
        status: 'pending',
      });

      const consolidationId = consResult.lastInsertRowid;

      for (const truck of trucks) {
        Truck.create({
          consolidationId,
          truckNumber: truck.truckNumber,
          orders: JSON.stringify(truck.orders),
          totalWeight: truck.totalWeight,
          totalPallets: truck.totalPallets,
          receiver: truck.receiver,
          route: truck.route,
        });
      }

      const savedTrucks = Truck.getByConsolidationId(consolidationId);
      const consolidation = Consolidation.getById(consolidationId);

      options.push({
        consolidation,
        trucks: savedTrucks,
        strategy: strategies[i],
      });
    }

    res.status(201).json({ data: options });
  } catch (err) {
    console.error('Run consolidation error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

// GET /api/consolidation/:id
router.get('/:id', authenticate, (req, res) => {
  try {
    const db = req.app.locals.db;
    const Consolidation = ConsolidationModel(db);
    const Truck = TruckModel(db);

    const consolidation = Consolidation.getById(Number(req.params.id));
    if (!consolidation) {
      return res.status(404).json({ error: 'Consolidation not found.' });
    }

    const trucks = Truck.getByConsolidationId(consolidation.id);

    res.json({ data: { consolidation, trucks } });
  } catch (err) {
    console.error('Get consolidation error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

// POST /api/consolidation/:id/approve
router.post('/:id/approve', authenticate, (req, res) => {
  try {
    const db = req.app.locals.db;
    const Consolidation = ConsolidationModel(db);
    const Truck = TruckModel(db);
    const Invoice = InvoiceModel(db);

    const consolidation = Consolidation.getById(Number(req.params.id));
    if (!consolidation) {
      return res.status(404).json({ error: 'Consolidation not found.' });
    }

    if (consolidation.status === 'approved') {
      return res.status(400).json({ error: 'Consolidation is already approved.' });
    }

    Consolidation.update(consolidation.id, {
      status: 'approved',
      approvedAt: new Date().toISOString(),
    });

    // Generate invoice
    const trucks = Truck.getByConsolidationId(consolidation.id);
    const baseRate = 2.50; // $ per mile equivalent based on weight
    const amount = Math.round((consolidation.totalWeight * baseRate / 100 + trucks.length * 500) * 100) / 100;

    const existingInvoices = db.prepare('SELECT COUNT(*) as count FROM invoices').get();
    const invoiceNum = String(existingInvoices.count + 1).padStart(3, '0');
    const invoiceNumber = `INV-2026-${invoiceNum}`;

    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + 30);

    const invoiceResult = Invoice.create({
      consolidationId: consolidation.id,
      invoiceNumber,
      amount,
      status: 'pending',
      dueDate: dueDate.toISOString().split('T')[0],
    });

    const updatedConsolidation = Consolidation.getById(consolidation.id);
    const invoice = Invoice.getById(invoiceResult.lastInsertRowid);

    res.json({
      data: {
        consolidation: updatedConsolidation,
        invoice,
        trucks,
      },
    });
  } catch (err) {
    console.error('Approve consolidation error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

module.exports = router;
