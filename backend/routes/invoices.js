const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const Invoice = require('../models/Invoice');
const Load = require('../models/Load');
const Discrepancy = require('../models/Discrepancy');
const Document = require('../models/Document');

router.use(authMiddleware);

router.get('/', (req, res) => {
  try {
    const invoiceModel = new Invoice(req.app.locals.db);
    const { status } = req.query;
    const data = invoiceModel.getAll({ status });
    res.json({ data });
  } catch (err) {
    console.error('Get invoices error:', err);
    res.status(500).json({ error: 'Failed to fetch invoices' });
  }
});

router.get('/:id', (req, res) => {
  try {
    const db = req.app.locals.db;
    const invoiceModel = new Invoice(db);
    const loadModel = new Load(db);
    const discModel = new Discrepancy(db);
    const docModel = new Document(db);

    const invoice = invoiceModel.getById(parseInt(req.params.id));
    if (!invoice) return res.status(404).json({ error: 'Invoice not found' });

    const loads = loadModel.getByConsolidationId(invoice.consolidationId);
    const discrepancies = discModel.getByInvoiceId(invoice.id);
    const documents = docModel.getByInvoiceId(invoice.id);

    res.json({ data: { ...invoice, loads, discrepancies, documents } });
  } catch (err) {
    console.error('Get invoice error:', err);
    res.status(500).json({ error: 'Failed to fetch invoice' });
  }
});

router.get('/:id/pdf', (req, res) => {
  try {
    const db = req.app.locals.db;
    const invoiceModel = new Invoice(db);
    const loadModel = new Load(db);

    const invoice = invoiceModel.getById(parseInt(req.params.id));
    if (!invoice) return res.status(404).json({ error: 'Invoice not found' });

    const loads = loadModel.getByConsolidationId(invoice.consolidationId);

    // Generate a simple HTML invoice for PDF printing
    const html = `
<!DOCTYPE html>
<html>
<head>
  <title>Invoice ${invoice.invoiceNumber}</title>
  <style>
    body { font-family: Arial, sans-serif; margin: 40px; color: #333; }
    .header { display: flex; justify-content: space-between; border-bottom: 3px solid #2563EB; padding-bottom: 20px; margin-bottom: 30px; }
    .logo { font-size: 24px; font-weight: bold; color: #2563EB; }
    .invoice-info { text-align: right; }
    .invoice-number { font-size: 20px; font-weight: bold; }
    .status { display: inline-block; padding: 4px 12px; border-radius: 12px; font-size: 12px; font-weight: 600; text-transform: uppercase; }
    .status-pending { background: #FEF3C7; color: #92400E; }
    .status-paid { background: #D1FAE5; color: #065F46; }
    .status-overdue { background: #FEE2E2; color: #991B1B; }
    .bill-to { margin-bottom: 30px; }
    .bill-to h3 { color: #666; font-size: 12px; text-transform: uppercase; margin-bottom: 5px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 30px; }
    th { background: #F3F4F6; padding: 12px; text-align: left; font-size: 12px; text-transform: uppercase; color: #666; }
    td { padding: 12px; border-bottom: 1px solid #E5E7EB; }
    .total-row { font-weight: bold; font-size: 18px; }
    .total-row td { border-top: 2px solid #333; }
    .footer { margin-top: 40px; padding-top: 20px; border-top: 1px solid #E5E7EB; color: #666; font-size: 12px; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="logo">FreightHub Logistics</div>
      <div>123 Logistics Way, Suite 100</div>
      <div>San Francisco, CA 94105</div>
    </div>
    <div class="invoice-info">
      <div class="invoice-number">${invoice.invoiceNumber}</div>
      <div>Date: ${new Date(invoice.createdAt).toLocaleDateString()}</div>
      <div>Due: ${new Date(invoice.dueDate).toLocaleDateString()}</div>
      <div><span class="status status-${invoice.status}">${invoice.status}</span></div>
    </div>
  </div>
  <div class="bill-to">
    <h3>Bill To</h3>
    <div style="font-weight:bold">${invoice.companyName}</div>
  </div>
  <table>
    <thead>
      <tr>
        <th>Load</th>
        <th>Truck Type</th>
        <th>Route</th>
        <th>Stops</th>
        <th>Utilization</th>
        <th style="text-align:right">Cost</th>
      </tr>
    </thead>
    <tbody>
      ${loads.map((l, i) => `
      <tr>
        <td>Load #${i + 1}</td>
        <td>${l.truckType}</td>
        <td>${l.route}</td>
        <td>${l.stopCount}</td>
        <td>${Math.round(l.utilization * 100)}%</td>
        <td style="text-align:right">$${l.estimatedCost.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
      </tr>`).join('')}
      <tr class="total-row">
        <td colspan="5">Total</td>
        <td style="text-align:right">$${invoice.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
      </tr>
    </tbody>
  </table>
  <div class="footer">
    <p>Payment Terms: Net 30 | Please reference invoice number ${invoice.invoiceNumber} with payment.</p>
    <p>Thank you for your business!</p>
  </div>
</body>
</html>`;

    res.setHeader('Content-Type', 'text/html');
    res.send(html);
  } catch (err) {
    console.error('Generate PDF error:', err);
    res.status(500).json({ error: 'Failed to generate invoice PDF' });
  }
});

router.patch('/:id/status', (req, res) => {
  try {
    const { status } = req.body;
    if (!status || !['pending', 'paid', 'overdue'].includes(status)) {
      return res.status(400).json({ error: 'Valid status required: pending, paid, overdue' });
    }

    const invoiceModel = new Invoice(req.app.locals.db);
    const invoice = invoiceModel.getById(parseInt(req.params.id));
    if (!invoice) return res.status(404).json({ error: 'Invoice not found' });

    const updated = invoiceModel.updateStatus(invoice.id, status);
    res.json({ data: updated });
  } catch (err) {
    console.error('Update invoice status error:', err);
    res.status(500).json({ error: 'Failed to update invoice status' });
  }
});

router.post('/:id/flag', (req, res) => {
  try {
    const { description } = req.body;
    if (!description || description.trim().length === 0) {
      return res.status(400).json({ error: 'Description is required' });
    }

    const db = req.app.locals.db;
    const invoiceModel = new Invoice(db);
    const discModel = new Discrepancy(db);

    const invoice = invoiceModel.getById(parseInt(req.params.id));
    if (!invoice) return res.status(404).json({ error: 'Invoice not found' });

    const discrepancy = discModel.create({
      invoiceId: invoice.id,
      description: description.trim(),
      flaggedBy: req.user.userId,
    });

    res.status(201).json({ data: discrepancy });
  } catch (err) {
    console.error('Flag invoice error:', err);
    res.status(500).json({ error: 'Failed to flag discrepancy' });
  }
});

module.exports = router;
