const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const Order = require('../models/Order');
const Consolidation = require('../models/Consolidation');
const Load = require('../models/Load');
const Invoice = require('../models/Invoice');

router.use(authMiddleware);

const TRUCK_TYPES = [
  { name: '53ft Dry Van', maxWeight: 44000, maxPallets: 26, baseCost: 2800 },
  { name: '48ft Flatbed', maxWeight: 48000, maxPallets: 24, baseCost: 3100 },
  { name: '26ft Box Truck', maxWeight: 10000, maxPallets: 12, baseCost: 1800 },
];

function consolidateOrders(orders) {
  const routeGroups = {};
  for (const order of orders) {
    const regionKey = `${order.origin.split(',').pop().trim()}-${order.destination.split(',').pop().trim()}`;
    if (!routeGroups[regionKey]) routeGroups[regionKey] = [];
    routeGroups[regionKey].push(order);
  }

  const loads = [];
  for (const [, groupOrders] of Object.entries(routeGroups)) {
    let remaining = [...groupOrders];

    while (remaining.length > 0) {
      let bestTruck = null;
      let bestFit = [];
      let bestUtil = 0;

      for (const truck of TRUCK_TYPES) {
        const fit = [];
        let totalWeight = 0;
        let totalPallets = 0;

        for (const order of remaining) {
          if (totalWeight + order.weight <= truck.maxWeight && totalPallets + order.pallets <= truck.maxPallets) {
            fit.push(order);
            totalWeight += order.weight;
            totalPallets += order.pallets;
          }
        }

        if (fit.length > 0) {
          const util = Math.max(totalWeight / truck.maxWeight, totalPallets / truck.maxPallets);
          if (util > bestUtil || (util === bestUtil && truck.baseCost < (bestTruck?.baseCost || Infinity))) {
            bestTruck = truck;
            bestFit = fit;
            bestUtil = util;
          }
        }
      }

      if (!bestTruck) break;

      const destinations = [...new Set(bestFit.map(o => o.destination))];
      const origins = [...new Set(bestFit.map(o => o.origin))];
      const routeStr = [...origins, ...destinations].join(' → ');
      const stopCount = destinations.length;
      const costMultiplier = 1 + (stopCount - 1) * 0.15;

      loads.push({
        truckType: bestTruck.name,
        utilization: Math.round(bestUtil * 100) / 100,
        stopCount,
        estimatedCost: Math.round(bestTruck.baseCost * costMultiplier * 100) / 100,
        route: routeStr,
        orderIds: bestFit.map(o => o.id),
      });

      const fitIds = new Set(bestFit.map(o => o.id));
      remaining = remaining.filter(o => !fitIds.has(o.id));
    }
  }

  return loads;
}

router.get('/', (req, res) => {
  try {
    const conModel = new Consolidation(req.app.locals.db);
    const data = conModel.getAll();
    res.json({ data });
  } catch (err) {
    console.error('Get consolidations error:', err);
    res.status(500).json({ error: 'Failed to fetch consolidations' });
  }
});

router.get('/:id', (req, res) => {
  try {
    const db = req.app.locals.db;
    const conModel = new Consolidation(db);
    const loadModel = new Load(db);

    const consolidation = conModel.getById(parseInt(req.params.id));
    if (!consolidation) return res.status(404).json({ error: 'Consolidation not found' });

    const loads = loadModel.getByConsolidationId(consolidation.id);
    res.json({ data: { ...consolidation, loads } });
  } catch (err) {
    console.error('Get consolidation error:', err);
    res.status(500).json({ error: 'Failed to fetch consolidation' });
  }
});

router.post('/run', (req, res) => {
  try {
    const { uploadBatchId } = req.body;
    if (!uploadBatchId) return res.status(400).json({ error: 'uploadBatchId is required' });

    const db = req.app.locals.db;
    const orderModel = new Order(db);
    const conModel = new Consolidation(db);
    const loadModel = new Load(db);

    const orders = orderModel.getByBatchId(parseInt(uploadBatchId));
    const pendingOrders = orders.filter(o => o.status === 'pending');
    if (pendingOrders.length === 0) {
      return res.status(400).json({ error: 'No pending orders found in this batch' });
    }

    const loadConfigs = consolidateOrders(pendingOrders);
    const totalCost = loadConfigs.reduce((sum, l) => sum + l.estimatedCost, 0);

    const consolidation = conModel.create({
      uploadBatchId: parseInt(uploadBatchId),
      totalLoads: loadConfigs.length,
      totalCost
    });

    const loadsToCreate = loadConfigs.map(l => ({
      consolidationId: consolidation.id,
      truckType: l.truckType,
      utilization: l.utilization,
      stopCount: l.stopCount,
      estimatedCost: l.estimatedCost,
      route: l.route,
    }));
    loadModel.bulkCreate(loadsToCreate);

    for (const lc of loadConfigs) {
      for (const orderId of lc.orderIds) {
        orderModel.updateStatus(orderId, 'consolidated');
      }
    }

    const loads = loadModel.getByConsolidationId(consolidation.id);
    const updatedCon = conModel.getById(consolidation.id);

    res.status(201).json({ data: { ...updatedCon, loads } });
  } catch (err) {
    console.error('Run consolidation error:', err);
    res.status(500).json({ error: 'Failed to run consolidation' });
  }
});

router.post('/:id/approve', (req, res) => {
  try {
    const db = req.app.locals.db;
    const conModel = new Consolidation(db);
    const loadModel = new Load(db);
    const invoiceModel = new Invoice(db);

    const consolidation = conModel.getById(parseInt(req.params.id));
    if (!consolidation) return res.status(404).json({ error: 'Consolidation not found' });
    if (consolidation.status !== 'draft') {
      return res.status(400).json({ error: 'Consolidation is already ' + consolidation.status });
    }

    const approved = conModel.approve(consolidation.id);

    const invoiceNumber = invoiceModel.getNextInvoiceNumber();
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + 30);

    const invoice = invoiceModel.create({
      consolidationId: consolidation.id,
      invoiceNumber,
      amount: consolidation.totalCost,
      dueDate: dueDate.toISOString().split('T')[0],
    });

    conModel.updateStatus(consolidation.id, 'invoiced');

    const loads = loadModel.getByConsolidationId(consolidation.id);
    const updatedCon = conModel.getById(consolidation.id);

    res.json({ data: { consolidation: updatedCon, loads, invoice } });
  } catch (err) {
    console.error('Approve consolidation error:', err);
    res.status(500).json({ error: 'Failed to approve consolidation' });
  }
});

module.exports = router;
