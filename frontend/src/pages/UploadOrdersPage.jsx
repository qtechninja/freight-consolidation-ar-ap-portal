import { useState, useEffect, useRef } from 'react';
import { api } from '../lib/api';
import { useToast } from '../context/ToastContext';
import Card, { CardBody } from '../components/ui/Card';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import Table, { TableRow, TableCell } from '../components/ui/Table';
import { PageLoading } from '../components/ui/Loading';
import ErrorState from '../components/ui/ErrorState';
import EmptyState from '../components/ui/EmptyState';
import Modal from '../components/ui/Modal';
import { Upload, FileSpreadsheet, CheckCircle, XCircle, AlertTriangle, Eye } from 'lucide-react';

function parseCSV(text) {
  const lines = text.trim().split('\n');
  if (lines.length < 2) return [];
  const headers = lines[0].split(',').map(h => h.trim().toLowerCase().replace(/\s+/g, ''));
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(',').map(v => v.trim());
    const row = {};
    headers.forEach((h, idx) => { row[h] = values[idx] || ''; });
    rows.push(row);
  }
  return rows;
}

function mapRow(row) {
  return {
    orderNumber: row.ordernumber || row.order || row.orderno || row['order#'] || '',
    origin: row.origin || row.from || row.pickup || '',
    destination: row.destination || row.to || row.delivery || row.dest || '',
    weight: row.weight || row.wt || '0',
    pallets: row.pallets || row.pallet || row.plt || '0',
    deliveryDate: row.deliverydate || row.delivery || row.date || row.duedate || '',
    receiverId: row.receiverid || row.receiver || '',
  };
}

export default function UploadOrdersPage() {
  const [batches, setBatches] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [parsedRows, setParsedRows] = useState(null);
  const [fileName, setFileName] = useState('');
  const [previewErrors, setPreviewErrors] = useState([]);
  const [detailBatch, setDetailBatch] = useState(null);
  const [batchOrders, setBatchOrders] = useState([]);
  const fileRef = useRef();
  const { addToast } = useToast();

  const fetchBatches = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/orders/batches');
      setBatches(res.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchBatches(); }, []);

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);

    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const text = ev.target.result;
        const raw = parseCSV(text);
        const mapped = raw.map(mapRow);
        const errs = [];
        mapped.forEach((row, i) => {
          const issues = [];
          if (!row.orderNumber) issues.push('Missing order number');
          if (!row.origin) issues.push('Missing origin');
          if (!row.destination) issues.push('Missing destination');
          if (!row.weight || isNaN(parseFloat(row.weight)) || parseFloat(row.weight) <= 0) issues.push('Invalid weight');
          if (!row.pallets || isNaN(parseInt(row.pallets)) || parseInt(row.pallets) <= 0) issues.push('Invalid pallets');
          if (!row.deliveryDate) issues.push('Missing delivery date');
          if (issues.length > 0) errs.push({ row: i + 2, messages: issues });
        });
        setParsedRows(mapped);
        setPreviewErrors(errs);
      } catch {
        addToast('Failed to parse file. Please use CSV format.', 'error');
      }
    };
    reader.readAsText(file);
  };

  const handleUpload = async () => {
    if (!parsedRows || parsedRows.length === 0) return;
    setUploading(true);
    try {
      const res = await api.post('/orders/upload', { fileName, orders: parsedRows });
      addToast(`Uploaded ${res.data.batch.validOrders} orders successfully`, 'success');
      setParsedRows(null);
      setFileName('');
      setPreviewErrors([]);
      if (fileRef.current) fileRef.current.value = '';
      fetchBatches();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setUploading(false);
    }
  };

  const viewBatchDetail = async (batch) => {
    try {
      const res = await api.get(`/orders?uploadBatchId=${batch.id}`);
      setBatchOrders(res.data);
      setDetailBatch(batch);
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  if (loading) return <PageLoading />;
  if (error) return <ErrorState message={error} onRetry={fetchBatches} />;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Upload Orders</h1>
        <p className="text-sm text-gray-500 mt-1">Upload weekly order spreadsheets in CSV format</p>
      </div>

      <Card>
        <CardBody>
          <div className="flex flex-col items-center justify-center py-8 border-2 border-dashed border-gray-300 rounded-xl hover:border-primary-400 transition-colors">
            <FileSpreadsheet className="w-12 h-12 text-gray-400 mb-3" />
            <p className="text-sm font-medium text-gray-700 mb-1">Select a CSV file to upload</p>
            <p className="text-xs text-gray-400 mb-4">
              Required columns: OrderNumber, Origin, Destination, Weight, Pallets, DeliveryDate
            </p>
            <input
              ref={fileRef}
              type="file"
              accept=".csv,.txt"
              onChange={handleFileSelect}
              className="hidden"
              id="file-upload"
            />
            <Button variant="secondary" onClick={() => fileRef.current?.click()}>
              <Upload className="w-4 h-4 mr-2" /> Choose File
            </Button>
          </div>

          {parsedRows && (
            <div className="mt-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">Preview: {fileName}</h3>
                  <div className="flex items-center gap-4 mt-1">
                    <span className="flex items-center gap-1 text-sm text-emerald-600">
                      <CheckCircle className="w-4 h-4" /> {parsedRows.length - previewErrors.length} valid
                    </span>
                    {previewErrors.length > 0 && (
                      <span className="flex items-center gap-1 text-sm text-red-600">
                        <XCircle className="w-4 h-4" /> {previewErrors.length} errors
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button variant="secondary" onClick={() => { setParsedRows(null); setFileName(''); if (fileRef.current) fileRef.current.value = ''; }}>
                    Cancel
                  </Button>
                  <Button loading={uploading} onClick={handleUpload}>
                    <Upload className="w-4 h-4 mr-2" /> Upload {parsedRows.length - previewErrors.length} Orders
                  </Button>
                </div>
              </div>

              {previewErrors.length > 0 && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                  <p className="text-sm font-semibold text-red-800 mb-2">Validation Errors</p>
                  <div className="space-y-1 max-h-32 overflow-y-auto">
                    {previewErrors.map((err, i) => (
                      <p key={i} className="text-xs text-red-600">Row {err.row}: {err.messages.join(', ')}</p>
                    ))}
                  </div>
                </div>
              )}

              <div className="overflow-x-auto max-h-64 overflow-y-auto">
                <Table headers={['#', 'Order #', 'Origin', 'Destination', 'Weight', 'Pallets', 'Delivery Date']}>
                  {parsedRows.slice(0, 20).map((row, i) => {
                    const hasError = previewErrors.some(e => e.row === i + 2);
                    return (
                      <TableRow key={i} className={hasError ? 'bg-red-50' : ''}>
                        <TableCell>{i + 1}</TableCell>
                        <TableCell className="font-medium">{row.orderNumber || '-'}</TableCell>
                        <TableCell>{row.origin || '-'}</TableCell>
                        <TableCell>{row.destination || '-'}</TableCell>
                        <TableCell>{row.weight || '-'}</TableCell>
                        <TableCell>{row.pallets || '-'}</TableCell>
                        <TableCell>{row.deliveryDate || '-'}</TableCell>
                      </TableRow>
                    );
                  })}
                </Table>
                {parsedRows.length > 20 && (
                  <p className="text-xs text-gray-400 text-center py-2">Showing 20 of {parsedRows.length} rows</p>
                )}
              </div>
            </div>
          )}
        </CardBody>
      </Card>

      <div>
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Upload History</h2>
        {batches.length === 0 ? (
          <EmptyState
            icon={FileSpreadsheet}
            title="No uploads yet"
            message="Upload your first order spreadsheet to get started"
          />
        ) : (
          <Card>
            <Table headers={['File', 'Company', 'Total', 'Valid', 'Errors', 'Uploaded', '']}>
              {batches.map(b => {
                const errors = JSON.parse(b.errors || '[]');
                return (
                  <TableRow key={b.id}>
                    <TableCell className="font-medium">{b.fileName}</TableCell>
                    <TableCell>{b.companyName}</TableCell>
                    <TableCell>{b.totalOrders}</TableCell>
                    <TableCell>
                      <span className="text-emerald-600 font-medium">{b.validOrders}</span>
                    </TableCell>
                    <TableCell>
                      {errors.length > 0 ? (
                        <span className="flex items-center gap-1 text-red-600">
                          <AlertTriangle className="w-3.5 h-3.5" /> {errors.length}
                        </span>
                      ) : (
                        <span className="text-emerald-600">None</span>
                      )}
                    </TableCell>
                    <TableCell>{new Date(b.createdAt).toLocaleDateString()}</TableCell>
                    <TableCell>
                      <button onClick={() => viewBatchDetail(b)} className="text-primary-600 hover:text-primary-800 transition-colors">
                        <Eye className="w-4 h-4" />
                      </button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </Table>
          </Card>
        )}
      </div>

      <Modal isOpen={!!detailBatch} onClose={() => setDetailBatch(null)} title={`Orders: ${detailBatch?.fileName}`} size="xl">
        {batchOrders.length === 0 ? (
          <p className="text-sm text-gray-500 text-center py-8">No orders in this batch.</p>
        ) : (
          <Table headers={['Order #', 'Origin', 'Destination', 'Weight', 'Pallets', 'Date', 'Status']}>
            {batchOrders.map(o => (
              <TableRow key={o.id}>
                <TableCell className="font-medium">{o.orderNumber}</TableCell>
                <TableCell>{o.origin}</TableCell>
                <TableCell>{o.destination}</TableCell>
                <TableCell>{o.weight.toLocaleString()} lbs</TableCell>
                <TableCell>{o.pallets}</TableCell>
                <TableCell>{new Date(o.deliveryDate).toLocaleDateString()}</TableCell>
                <TableCell><Badge status={o.status} /></TableCell>
              </TableRow>
            ))}
          </Table>
        )}
      </Modal>
    </div>
  );
}
