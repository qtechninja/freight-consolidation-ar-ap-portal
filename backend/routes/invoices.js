const express = require('express');
const router = express.Router();
const InvoiceModel = require('../models/Invoice');
const TruckModel = require('../models/Truck');
const DocumentModel = require('../models/Document');
const DiscrepancyModel = require('../models/Discrepancy');
const { authenticate } = require('../middleware/auth');

// GET /api/invoices
router.get('/', authenticate, (req, res) => {
  try {
    const db = req.app.locals.db;
    const Invoice = InvoiceModel(db);
    const invoices = Invoice.getAll();
    res.json({ data: invoices });
  } catch (err) {
    console.error('Get invoices error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

// GET /api/invoices/:id
router.get('/:id', authenticate, (req, res) => {
  try {
    const db = req.app.locals.db;
    const Invoice = InvoiceModel(db);
    const Truck = TruckModel(db);
    const Document = DocumentModel(db);
    const Discrepancy = DiscrepancyModel(db);

    const invoice = Invoice.getById(Number(req.params.id));
    if (!invoice) {
      return res.status(404).json({ error: 'Invoice not found.' });
    }

    const trucks = invoice.consolidationId ? Truck.getByConsolidationId(invoice.consolidationId) : [];
    const documents = Document.getByInvoiceId(invoice.id);
    const discrepancies = Discrepancy.getByInvoiceId(invoice.id);

    res.json({
      data: {
        invoice,
        trucks,
        documents,
        discrepancies,
      },
    });
  } catch (err) {
    console.error('Get invoice detail error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

// GET /api/invoices/:id/pdf
router.get('/:id/pdf', authenticate, (req, res) => {
  try {
    const db = req.app.locals.db;
    const Invoice = InvoiceModel(db);
    const Truck = TruckModel(db);

    const invoice = Invoice.getById(Number(req.params.id));
    if (!invoice) {
      return res.status(404).json({ error: 'Invoice not found.' });
    }

    const trucks = invoice.consolidationId ? Truck.getByConsolidationId(invoice.consolidationId) : [];

    const statusColor = {
      paid: '#16a34a',
      pending: '#ca8a04',
      overdue: '#dc2626',
      draft: '#6b7280',
    };

    const truckRows = trucks.map((t) => `
      <tr>
        <td style="padding: 10px 12px; border-bottom: 1px solid #e5e7eb;">Truck #${t.truckNumber}</td>
        <td style="padding: 10px 12px; border-bottom: 1px solid #e5e7eb;">${t.route || '-'}</td>
        <td style="padding: 10px 12px; border-bottom: 1px solid #e5e7eb;">${t.receiver || '-'}</td>
        <td style="padding: 10px 12px; border-bottom: 1px solid #e5e7eb; text-align: right;">${(t.totalWeight || 0).toLocaleString()} lbs</td>
        <td style="padding: 10px 12px; border-bottom: 1px solid #e5e7eb; text-align: right;">${t.totalPallets || 0}</td>
        <td style="padding: 10px 12px; border-bottom: 1px solid #e5e7eb; text-align: right;">$${(invoice.amount / Math.max(trucks.length, 1)).toFixed(2)}</td>
      </tr>
    `).join('');

    const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Invoice ${invoice.invoiceNumber}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #1f2937; background: #fff; }
  </style>
</head>
<body style="padding: 40px; max-width: 800px; margin: 0 auto;">
  <!-- Header -->
  <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 40px; border-bottom: 3px solid #1e40af; padding-bottom: 20px;">
    <div>
      <h1 style="font-size: 28px; color: #1e40af; margin-bottom: 4px;">FreightCo Logistics</h1>
      <p style="color: #6b7280; font-size: 13px;">1200 Industrial Parkway, Suite 400</p>
      <p style="color: #6b7280; font-size: 13px;">Chicago, IL 60607</p>
      <p style="color: #6b7280; font-size: 13px;">Tel: (312) 555-0100 | billing@freightco.com</p>
    </div>
    <div style="text-align: right;">
      <h2 style="font-size: 36px; color: #1e40af; letter-spacing: 2px;">INVOICE</h2>
      <p style="font-size: 15px; margin-top: 8px;"><strong>${invoice.invoiceNumber}</strong></p>
      <p style="display: inline-block; padding: 4px 12px; border-radius: 12px; font-size: 12px; font-weight: 600; color: white; background: ${statusColor[invoice.status] || '#6b7280'}; text-transform: uppercase;">${invoice.status}</p>
    </div>
  </div>

  <!-- Dates & Details -->
  <div style="display: flex; justify-content: space-between; margin-bottom: 30px;">
    <div>
      <p style="color: #6b7280; font-size: 12px; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 4px;">Issue Date</p>
      <p style="font-size: 15px; font-weight: 600;">${invoice.createdAt ? new Date(invoice.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : '-'}</p>
    </div>
    <div>
      <p style="color: #6b7280; font-size: 12px; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 4px;">Due Date</p>
      <p style="font-size: 15px; font-weight: 600;">${invoice.dueDate ? new Date(invoice.dueDate).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : '-'}</p>
    </div>
    <div>
      <p style="color: #6b7280; font-size: 12px; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 4px;">Trucks</p>
      <p style="font-size: 15px; font-weight: 600;">${trucks.length}</p>
    </div>
    <div>
      <p style="color: #6b7280; font-size: 12px; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 4px;">Total Weight</p>
      <p style="font-size: 15px; font-weight: 600;">${(invoice.consolidationWeight || 0).toLocaleString()} lbs</p>
    </div>
  </div>

  <!-- Line Items Table -->
  <table style="width: 100%; border-collapse: collapse; margin-bottom: 30px;">
    <thead>
      <tr style="background: #f1f5f9;">
        <th style="padding: 10px 12px; text-align: left; font-size: 12px; text-transform: uppercase; letter-spacing: 1px; color: #475569;">Unit</th>
        <th style="padding: 10px 12px; text-align: left; font-size: 12px; text-transform: uppercase; letter-spacing: 1px; color: #475569;">Route</th>
        <th style="padding: 10px 12px; text-align: left; font-size: 12px; text-transform: uppercase; letter-spacing: 1px; color: #475569;">Receiver</th>
        <th style="padding: 10px 12px; text-align: right; font-size: 12px; text-transform: uppercase; letter-spacing: 1px; color: #475569;">Weight</th>
        <th style="padding: 10px 12px; text-align: right; font-size: 12px; text-transform: uppercase; letter-spacing: 1px; color: #475569;">Pallets</th>
        <th style="padding: 10px 12px; text-align: right; font-size: 12px; text-transform: uppercase; letter-spacing: 1px; color: #475569;">Amount</th>
      </tr>
    </thead>
    <tbody>
      ${truckRows || '<tr><td colspan="6" style="padding: 20px; text-align: center; color: #9ca3af;">No truck details available</td></tr>'}
    </tbody>
  </table>

  <!-- Totals -->
  <div style="display: flex; justify-content: flex-end; margin-bottom: 40px;">
    <div style="width: 280px;">
      <div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb;">
        <span style="color: #6b7280;">Subtotal</span>
        <span>$${invoice.amount.toFixed(2)}</span>
      </div>
      <div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb;">
        <span style="color: #6b7280;">Fuel Surcharge (0%)</span>
        <span>$0.00</span>
      </div>
      <div style="display: flex; justify-content: space-between; padding: 12px 0; border-top: 2px solid #1e40af; margin-top: 4px;">
        <span style="font-size: 18px; font-weight: 700; color: #1e40af;">Total Due</span>
        <span style="font-size: 18px; font-weight: 700; color: #1e40af;">$${invoice.amount.toFixed(2)}</span>
      </div>
    </div>
  </div>

  <!-- Payment Terms -->
  <div style="background: #f8fafc; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
    <h3 style="font-size: 13px; text-transform: uppercase; letter-spacing: 1px; color: #475569; margin-bottom: 8px;">Payment Terms</h3>
    <p style="font-size: 13px; color: #6b7280; line-height: 1.6;">
      Payment is due within 30 days of invoice date. Please remit payment via ACH to:<br>
      <strong>FreightCo Logistics LLC</strong> | Routing: 071000013 | Account: 9876543210<br>
      Reference: ${invoice.invoiceNumber}
    </p>
  </div>

  <!-- Footer -->
  <div style="text-align: center; color: #9ca3af; font-size: 11px; padding-top: 20px; border-top: 1px solid #e5e7eb;">
    <p>FreightCo Logistics LLC | EIN: 84-1234567 | MC#: 987654 | DOT#: 3456789</p>
    <p>Thank you for your business.</p>
  </div>
</body>
</html>`;

    res.json({ data: { html } });
  } catch (err) {
    console.error('Generate invoice PDF error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

// PATCH /api/invoices/:id/status
router.patch('/:id/status', authenticate, (req, res) => {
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
    console.error('Update invoice status error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

module.exports = router;
