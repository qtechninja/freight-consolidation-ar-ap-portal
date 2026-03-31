import { useState, useEffect } from 'react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Card, { CardBody } from '../components/ui/Card';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import Table, { TableRow, TableCell } from '../components/ui/Table';
import { PageLoading } from '../components/ui/Loading';
import ErrorState from '../components/ui/ErrorState';
import EmptyState from '../components/ui/EmptyState';
import Modal from '../components/ui/Modal';
import { Textarea } from '../components/ui/Input';
import Input, { Select } from '../components/ui/Input';
import {
  FileText, Download, AlertTriangle, CheckCircle, Clock,
  DollarSign, Flag, Upload, ExternalLink, Eye, Paperclip
} from 'lucide-react';

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState('all');
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [flagModal, setFlagModal] = useState(null);
  const [flagDescription, setFlagDescription] = useState('');
  const [flagging, setFlagging] = useState(false);
  const [docModal, setDocModal] = useState(null);
  const [docName, setDocName] = useState('');
  const [docType, setDocType] = useState('proof_of_delivery');
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const { isAdmin } = useAuth();
  const { addToast } = useToast();

  const fetchInvoices = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/invoices');
      setInvoices(res.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchInvoices(); }, []);

  const viewDetail = async (id) => {
    setDetailLoading(true);
    try {
      const res = await api.get(`/invoices/${id}`);
      setDetail(res.data);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setDetailLoading(false);
    }
  };

  const updateStatus = async (id, status) => {
    try {
      await api.patch(`/invoices/${id}/status`, { status });
      addToast(`Invoice marked as ${status}`, 'success');
      fetchInvoices();
      if (detail?.id === id) viewDetail(id);
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const flagInvoice = async () => {
    if (!flagDescription.trim()) return;
    setFlagging(true);
    try {
      await api.post(`/invoices/${flagModal}/flag`, { description: flagDescription });
      addToast('Discrepancy flagged', 'success');
      setFlagModal(null);
      setFlagDescription('');
      if (detail?.id === flagModal) viewDetail(flagModal);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setFlagging(false);
    }
  };

  const uploadDocument = async () => {
    if (!docName.trim()) return;
    setUploadingDoc(true);
    try {
      await api.post('/documents/upload', { invoiceId: docModal, type: docType, fileName: docName });
      addToast('Document uploaded', 'success');
      setDocModal(null);
      setDocName('');
      if (detail?.id === docModal) viewDetail(docModal);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setUploadingDoc(false);
    }
  };

  const openPdf = (id) => {
    const token = localStorage.getItem('auth_token');
    window.open(`/api/invoices/${id}/pdf`, '_blank');
  };

  if (loading) return <PageLoading />;
  if (error) return <ErrorState message={error} onRetry={fetchInvoices} />;

  const filtered = filter === 'all' ? invoices : invoices.filter(i => i.status === filter);

  const statusCounts = {
    all: invoices.length,
    pending: invoices.filter(i => i.status === 'pending').length,
    paid: invoices.filter(i => i.status === 'paid').length,
    overdue: invoices.filter(i => i.status === 'overdue').length,
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Invoices & Payments</h1>
        <p className="text-sm text-gray-500 mt-1">Track invoice statuses, payments, and discrepancies</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { key: 'all', label: 'All', icon: FileText, color: 'text-gray-600 bg-gray-100' },
          { key: 'pending', label: 'Pending', icon: Clock, color: 'text-amber-600 bg-amber-50' },
          { key: 'paid', label: 'Paid', icon: CheckCircle, color: 'text-emerald-600 bg-emerald-50' },
          { key: 'overdue', label: 'Overdue', icon: AlertTriangle, color: 'text-red-600 bg-red-50' },
        ].map(f => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`flex items-center gap-3 p-3 rounded-xl border transition-all ${
              filter === f.key ? 'border-primary-300 bg-primary-50 ring-1 ring-primary-200' : 'border-gray-200 bg-white hover:bg-gray-50'
            }`}
          >
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${f.color}`}>
              <f.icon className="w-5 h-5" />
            </div>
            <div className="text-left">
              <p className="text-xs text-gray-500">{f.label}</p>
              <p className="text-lg font-bold text-gray-900">{statusCounts[f.key]}</p>
            </div>
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={FileText}
          title={`No ${filter === 'all' ? '' : filter + ' '}invoices`}
          message="Invoices are generated when consolidations are approved"
        />
      ) : (
        <Card>
          <Table headers={['Invoice #', 'Company', 'Amount', 'Status', 'Due Date', 'Paid', '']}>
            {filtered.map(inv => (
              <TableRow key={inv.id}>
                <TableCell className="font-medium">{inv.invoiceNumber}</TableCell>
                <TableCell>{inv.companyName}</TableCell>
                <TableCell className="font-semibold">${inv.amount.toLocaleString()}</TableCell>
                <TableCell><Badge status={inv.status} /></TableCell>
                <TableCell>{new Date(inv.dueDate).toLocaleDateString()}</TableCell>
                <TableCell>{inv.paidAt ? new Date(inv.paidAt).toLocaleDateString() : '-'}</TableCell>
                <TableCell>
                  <div className="flex items-center gap-1">
                    <button onClick={() => viewDetail(inv.id)} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 transition-colors" title="View details">
                      <Eye className="w-4 h-4" />
                    </button>
                    <button onClick={() => openPdf(inv.id)} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 transition-colors" title="View PDF">
                      <Download className="w-4 h-4" />
                    </button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </Table>
        </Card>
      )}

      {/* Invoice Detail Modal */}
      <Modal isOpen={!!detail} onClose={() => setDetail(null)} title={`Invoice ${detail?.invoiceNumber || ''}`} size="xl">
        {detailLoading ? (
          <p className="text-center py-8 text-sm text-gray-500">Loading...</p>
        ) : detail ? (
          <div className="space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-xs text-gray-500">Amount</p>
                <p className="text-lg font-bold text-gray-900">${detail.amount.toLocaleString()}</p>
              </div>
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-xs text-gray-500">Status</p>
                <Badge status={detail.status} className="mt-1" />
              </div>
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-xs text-gray-500">Due Date</p>
                <p className="text-sm font-medium text-gray-900">{new Date(detail.dueDate).toLocaleDateString()}</p>
              </div>
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-xs text-gray-500">Company</p>
                <p className="text-sm font-medium text-gray-900">{detail.companyName}</p>
              </div>
            </div>

            {isAdmin && (
              <div className="flex gap-2">
                <Button variant="secondary" onClick={() => updateStatus(detail.id, 'paid')} disabled={detail.status === 'paid'}>
                  <CheckCircle className="w-4 h-4 mr-1" /> Mark Paid
                </Button>
                <Button variant="secondary" onClick={() => updateStatus(detail.id, 'overdue')} disabled={detail.status === 'overdue'}>
                  <AlertTriangle className="w-4 h-4 mr-1" /> Mark Overdue
                </Button>
                <Button variant="secondary" onClick={() => updateStatus(detail.id, 'pending')} disabled={detail.status === 'pending'}>
                  <Clock className="w-4 h-4 mr-1" /> Mark Pending
                </Button>
              </div>
            )}

            {detail.loads?.length > 0 && (
              <>
                <h4 className="text-sm font-semibold text-gray-900">Line Items</h4>
                <Table headers={['Load', 'Truck', 'Route', 'Cost']}>
                  {detail.loads.map((l, i) => (
                    <TableRow key={l.id}>
                      <TableCell>Load #{i + 1}</TableCell>
                      <TableCell>{l.truckType}</TableCell>
                      <TableCell>{l.route}</TableCell>
                      <TableCell className="font-medium">${l.estimatedCost.toLocaleString()}</TableCell>
                    </TableRow>
                  ))}
                </Table>
              </>
            )}

            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold text-gray-900">Documents ({detail.documents?.length || 0})</h4>
              <Button variant="secondary" onClick={() => setDocModal(detail.id)} className="text-xs">
                <Upload className="w-3.5 h-3.5 mr-1" /> Upload Document
              </Button>
            </div>
            {detail.documents?.length > 0 ? (
              <div className="space-y-2">
                {detail.documents.map(doc => (
                  <div key={doc.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-2">
                      <Paperclip className="w-4 h-4 text-gray-400" />
                      <div>
                        <p className="text-sm font-medium text-gray-900">{doc.fileName}</p>
                        <p className="text-xs text-gray-500">{doc.type.replace(/_/g, ' ')} — uploaded by {doc.uploaderEmail}</p>
                      </div>
                    </div>
                    <span className="text-xs text-gray-400">{new Date(doc.createdAt).toLocaleDateString()}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-gray-400">No documents uploaded yet.</p>
            )}

            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold text-gray-900">Discrepancies ({detail.discrepancies?.length || 0})</h4>
              <Button variant="danger" onClick={() => setFlagModal(detail.id)} className="text-xs">
                <Flag className="w-3.5 h-3.5 mr-1" /> Flag Issue
              </Button>
            </div>
            {detail.discrepancies?.length > 0 ? (
              <div className="space-y-2">
                {detail.discrepancies.map(d => (
                  <div key={d.id} className="p-3 border border-gray-200 rounded-lg">
                    <div className="flex items-center justify-between mb-1">
                      <Badge status={d.status} />
                      <span className="text-xs text-gray-400">{new Date(d.createdAt).toLocaleDateString()}</span>
                    </div>
                    <p className="text-sm text-gray-700">{d.description}</p>
                    <p className="text-xs text-gray-400 mt-1">Flagged by {d.flaggedByEmail}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-gray-400">No discrepancies flagged.</p>
            )}

            <Button variant="secondary" onClick={() => openPdf(detail.id)} className="w-full">
              <ExternalLink className="w-4 h-4 mr-2" /> View Invoice PDF
            </Button>
          </div>
        ) : null}
      </Modal>

      {/* Flag Modal */}
      <Modal isOpen={!!flagModal} onClose={() => { setFlagModal(null); setFlagDescription(''); }} title="Flag Discrepancy">
        <div className="space-y-4">
          <Textarea
            id="flag-desc"
            label="Describe the issue"
            placeholder="e.g., Invoice amount doesn't match agreed rate..."
            value={flagDescription}
            onChange={e => setFlagDescription(e.target.value)}
          />
          <div className="flex gap-2 justify-end">
            <Button variant="secondary" onClick={() => { setFlagModal(null); setFlagDescription(''); }}>Cancel</Button>
            <Button variant="danger" loading={flagging} onClick={flagInvoice} disabled={!flagDescription.trim()}>
              <Flag className="w-4 h-4 mr-1" /> Submit Flag
            </Button>
          </div>
        </div>
      </Modal>

      {/* Document Upload Modal */}
      <Modal isOpen={!!docModal} onClose={() => { setDocModal(null); setDocName(''); }} title="Upload Document">
        <div className="space-y-4">
          <Select
            id="doc-type"
            label="Document Type"
            value={docType}
            onChange={e => setDocType(e.target.value)}
          >
            <option value="proof_of_delivery">Proof of Delivery</option>
            <option value="bill_of_lading">Bill of Lading</option>
            <option value="rate_confirmation">Rate Confirmation</option>
            <option value="other">Other</option>
          </Select>
          <Input
            id="doc-name"
            label="File Name"
            placeholder="e.g., POD_INV2026001.pdf"
            value={docName}
            onChange={e => setDocName(e.target.value)}
          />
          <div className="flex gap-2 justify-end">
            <Button variant="secondary" onClick={() => { setDocModal(null); setDocName(''); }}>Cancel</Button>
            <Button loading={uploadingDoc} onClick={uploadDocument} disabled={!docName.trim()}>
              <Upload className="w-4 h-4 mr-1" /> Upload
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
