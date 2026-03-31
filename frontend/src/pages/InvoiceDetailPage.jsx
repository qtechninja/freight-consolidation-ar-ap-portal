import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import {
  FileText,
  Download,
  CheckCircle,
  AlertTriangle,
  Upload,
  Paperclip,
  MessageSquare,
} from 'lucide-react';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Table from '../components/ui/Table';
import Modal from '../components/ui/Modal';
import Input from '../components/ui/Input';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import ErrorState from '../components/ui/ErrorState';

export default function InvoiceDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { addToast } = useToast();
  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [paying, setPaying] = useState(false);
  const [discrepancyModal, setDiscrepancyModal] = useState(false);
  const [discrepancyText, setDiscrepancyText] = useState('');
  const [submittingDiscrepancy, setSubmittingDiscrepancy] = useState(false);
  const [uploadingDoc, setUploadingDoc] = useState(false);

  const isAdmin = user?.role === 'admin';

  const fetchInvoice = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.get(`/invoices/${id}`);
      const inv = data.invoice || data;
      if (data.trucks) inv.trucks = data.trucks;
      if (data.documents) inv.documents = data.documents;
      if (data.discrepancies) inv.discrepancies = data.discrepancies;
      setInvoice(inv);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInvoice();
  }, [id]);

  const handleMarkPaid = async () => {
    setPaying(true);
    try {
      await api.patch(`/invoices/${id}/status`, { status: 'paid' });
      addToast('Invoice marked as paid', 'success');
      fetchInvoice();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setPaying(false);
    }
  };

  const handleDownloadPdf = async () => {
    try {
      const data = await api.get(`/invoices/${id}/pdf`);
      const html = data.html || data;
      const win = window.open('', '_blank');
      win.document.write(html);
      win.document.close();
    } catch (err) {
      addToast('Failed to generate PDF', 'error');
    }
  };

  const handleSubmitDiscrepancy = async () => {
    if (!discrepancyText.trim()) return;
    setSubmittingDiscrepancy(true);
    try {
      await api.post('/discrepancies', {
        invoiceId: Number(id),
        description: discrepancyText,
      });
      addToast('Discrepancy reported successfully', 'success');
      setDiscrepancyModal(false);
      setDiscrepancyText('');
      fetchInvoice();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSubmittingDiscrepancy(false);
    }
  };

  const handleDocUpload = async (file) => {
    if (!file) return;
    setUploadingDoc(true);
    try {
      await api.post('/documents/upload', {
        invoiceId: Number(id),
        type: 'POD',
        fileName: file.name,
      });
      addToast('Document uploaded', 'success');
      fetchInvoice();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setUploadingDoc(false);
    }
  };

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorState message={error} onRetry={fetchInvoice} />;
  if (!invoice) return <ErrorState message="Invoice not found" />;

  const statusVariant =
    invoice.status === 'paid'
      ? 'success'
      : invoice.status === 'overdue'
      ? 'danger'
      : 'warning';

  const trucks = invoice.trucks || [];
  const documents = invoice.documents || [];
  const discrepancies = invoice.discrepancies || [];

  const truckColumns = [
    { key: 'truckNumber', label: 'Truck #', render: (v) => `Truck ${v}` },
    { key: 'route', label: 'Route', render: (v) => v || '-' },
    { key: 'receiver', label: 'Receiver', render: (v) => v || '-' },
    { key: 'totalWeight', label: 'Weight', render: (v) => v ? `${v.toLocaleString()} lbs` : '-' },
    { key: 'totalPallets', label: 'Pallets', render: (v) => v || '-' },
  ];

  return (
    <div className="space-y-6">
      <Card>
        <div className="card-body">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-lg bg-blue-50 flex items-center justify-center flex-shrink-0">
                <FileText size={24} className="text-blue-600" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">
                  {invoice.invoiceNumber || `Invoice #${id}`}
                </h1>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  ${parseFloat(invoice.totalAmount || invoice.amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </p>
                <div className="flex items-center gap-3 mt-2 text-sm text-gray-500">
                  <Badge variant={statusVariant}>
                    {invoice.status?.charAt(0).toUpperCase() + invoice.status?.slice(1)}
                  </Badge>
                  {invoice.dueDate && (
                    <span>Due: {new Date(invoice.dueDate).toLocaleDateString()}</span>
                  )}
                  {invoice.createdAt && (
                    <span>Created: {new Date(invoice.createdAt).toLocaleDateString()}</span>
                  )}
                </div>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" onClick={handleDownloadPdf}>
                <Download size={16} className="mr-2 inline" />
                Download PDF
              </Button>
              {isAdmin && invoice.status !== 'paid' && (
                <Button loading={paying} onClick={handleMarkPaid}>
                  <CheckCircle size={16} className="mr-2 inline" />
                  Mark as Paid
                </Button>
              )}
              <Button
                variant="danger"
                onClick={() => setDiscrepancyModal(true)}
              >
                <AlertTriangle size={16} className="mr-2 inline" />
                Report Discrepancy
              </Button>
            </div>
          </div>
        </div>
      </Card>

      {trucks.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Truck Details</h2>
          <Table columns={truckColumns} data={trucks} />
        </div>
      )}

      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">Documents</h2>
          <label className="cursor-pointer">
            <input
              type="file"
              className="hidden"
              onChange={(e) => handleDocUpload(e.target.files?.[0])}
            />
            <span className="btn-secondary inline-flex items-center gap-2 text-sm">
              <Upload size={16} />
              Upload Document
            </span>
          </label>
        </div>
        {documents.length > 0 ? (
          <Card>
            <div className="divide-y divide-gray-200">
              {documents.map((doc, i) => (
                <div key={doc.id || i} className="card-body flex items-center gap-3">
                  <Paperclip size={16} className="text-gray-400" />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-700">{doc.name || doc.fileName}</p>
                    <p className="text-xs text-gray-500">
                      {doc.createdAt ? new Date(doc.createdAt).toLocaleDateString() : ''}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        ) : (
          <Card>
            <div className="card-body text-center text-sm text-gray-500 py-6">
              No documents attached yet.
            </div>
          </Card>
        )}
      </div>

      <div>
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Discrepancies</h2>
        {discrepancies.length > 0 ? (
          <div className="space-y-3">
            {discrepancies.map((disc, i) => (
              <Card key={disc.id || i}>
                <div className="card-body">
                  <div className="flex items-start gap-3">
                    <MessageSquare size={18} className="text-amber-500 mt-0.5 flex-shrink-0" />
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <Badge variant={disc.status === 'resolved' ? 'success' : 'warning'}>
                          {disc.status || 'open'}
                        </Badge>
                        <span className="text-xs text-gray-500">
                          {disc.createdAt ? new Date(disc.createdAt).toLocaleDateString() : ''}
                        </span>
                      </div>
                      <p className="text-sm text-gray-700">{disc.description}</p>
                      {disc.adminResponse && (
                        <div className="mt-2 pl-3 border-l-2 border-blue-200">
                          <p className="text-sm text-gray-600">
                            <span className="font-medium">Admin:</span> {disc.adminResponse}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <div className="card-body text-center text-sm text-gray-500 py-6">
              No discrepancies reported.
            </div>
          </Card>
        )}
      </div>

      <Modal
        isOpen={discrepancyModal}
        onClose={() => setDiscrepancyModal(false)}
        title="Report Discrepancy"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Describe the issue
            </label>
            <textarea
              className="input-field min-h-[100px]"
              value={discrepancyText}
              onChange={(e) => setDiscrepancyText(e.target.value)}
              placeholder="Describe what seems incorrect with this invoice..."
            />
          </div>
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setDiscrepancyModal(false)}>
              Cancel
            </Button>
            <Button
              loading={submittingDiscrepancy}
              onClick={handleSubmitDiscrepancy}
              disabled={!discrepancyText.trim()}
            >
              Submit Report
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
