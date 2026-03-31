import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import { useToast } from '../contexts/ToastContext';
import { Upload, FileSpreadsheet, PlayCircle, AlertCircle } from 'lucide-react';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Table from '../components/ui/Table';

const SAMPLE_ORDERS = [
  {
    orderNumber: 'ORD-2026-001',
    origin: 'Los Angeles, CA',
    destination: 'Phoenix, AZ',
    receiverName: 'Desert Distribution Co',
    weight: 12500,
    pallets: 8,
    deliveryDate: '2026-04-05',
  },
  {
    orderNumber: 'ORD-2026-002',
    origin: 'Los Angeles, CA',
    destination: 'Phoenix, AZ',
    receiverName: 'Southwest Logistics',
    weight: 8200,
    pallets: 5,
    deliveryDate: '2026-04-05',
  },
  {
    orderNumber: 'ORD-2026-003',
    origin: 'San Francisco, CA',
    destination: 'Seattle, WA',
    receiverName: 'Pacific Northwest Supply',
    weight: 15000,
    pallets: 12,
    deliveryDate: '2026-04-06',
  },
  {
    orderNumber: 'ORD-2026-004',
    origin: 'San Francisco, CA',
    destination: 'Seattle, WA',
    receiverName: 'Emerald City Imports',
    weight: 6800,
    pallets: 4,
    deliveryDate: '2026-04-06',
  },
  {
    orderNumber: 'ORD-2026-005',
    origin: 'Los Angeles, CA',
    destination: 'Phoenix, AZ',
    receiverName: 'Cactus Wholesale',
    weight: 9400,
    pallets: 6,
    deliveryDate: '2026-04-05',
  },
  {
    orderNumber: 'ORD-2026-006',
    origin: 'San Diego, CA',
    destination: 'Las Vegas, NV',
    receiverName: 'Vegas Warehouse Inc',
    weight: 11000,
    pallets: 7,
    deliveryDate: '2026-04-07',
  },
  {
    orderNumber: 'ORD-2026-007',
    origin: 'San Diego, CA',
    destination: 'Las Vegas, NV',
    receiverName: 'Silver State Freight',
    weight: 7500,
    pallets: 5,
    deliveryDate: '2026-04-07',
  },
  {
    orderNumber: 'ORD-2026-008',
    origin: 'Portland, OR',
    destination: 'Denver, CO',
    receiverName: 'Rocky Mountain Goods',
    weight: 18000,
    pallets: 14,
    deliveryDate: '2026-04-08',
  },
];

export default function UploadOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [consolidating, setConsolidating] = useState(false);
  const [batchId, setBatchId] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const [invalidRows, setInvalidRows] = useState(new Set());
  const fileRef = useRef(null);
  const navigate = useNavigate();
  const { addToast } = useToast();

  const handleFileUpload = async (file) => {
    if (!file) return;
    addToast('File detected. For this demo, using sample data instead.', 'info');
    await loadSampleData();
  };

  const loadSampleData = async () => {
    setUploading(true);
    try {
      const res = await api.post('/orders/upload', { fileName: 'sample_orders.xlsx', orders: SAMPLE_ORDERS });
      if (res.batch) setBatchId(res.batch.id);
      const uploaded = res.orders || SAMPLE_ORDERS;
      setOrders(Array.isArray(uploaded) ? uploaded : SAMPLE_ORDERS);

      const bad = new Set();
      (Array.isArray(uploaded) ? uploaded : SAMPLE_ORDERS).forEach((o, i) => {
        if (!o.weight || o.weight <= 0) bad.add(i);
        if (!o.deliveryDate) bad.add(i);
      });
      setInvalidRows(bad);

      addToast(`${SAMPLE_ORDERS.length} orders uploaded successfully`, 'success');
    } catch (err) {
      addToast(err.message || 'Upload failed', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleConsolidate = async () => {
    if (!batchId) {
      addToast('Please upload orders first', 'error');
      return;
    }
    setConsolidating(true);
    try {
      const res = await api.post('/consolidation/run', { uploadBatchId: batchId });
      const first = Array.isArray(res) ? res[0] : res;
      addToast('Consolidation complete!', 'success');
      navigate(`/consolidation/${first?.consolidation?.id || ''}`);
    } catch (err) {
      addToast(err.message || 'Consolidation failed', 'error');
    } finally {
      setConsolidating(false);
    }
  };

  const columns = [
    {
      key: 'orderNumber',
      label: 'Order #',
      render: (v) => <span className="font-mono font-medium text-gray-900">{v}</span>,
    },
    { key: 'origin', label: 'Origin' },
    { key: 'receiverName', label: 'Receiver', render: (v, row) => v || row.destination },
    {
      key: 'weight',
      label: 'Weight (lbs)',
      render: (v) => (v ? v.toLocaleString() : '-'),
    },
    { key: 'pallets', label: 'Pallets' },
    {
      key: 'deliveryDate',
      label: 'Delivery Date',
      render: (v) => (v ? new Date(v).toLocaleDateString() : '-'),
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Upload Orders</h1>
        <p className="text-sm text-gray-500 mt-1">
          Import shipping orders for freight consolidation
        </p>
      </div>

      <Card>
        <div className="card-body">
          <div
            className={`border-2 border-dashed rounded-xl p-12 text-center transition-colors ${
              dragOver
                ? 'border-blue-400 bg-blue-50'
                : 'border-gray-300 hover:border-gray-400'
            }`}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              const file = e.dataTransfer.files?.[0];
              handleFileUpload(file);
            }}
          >
            <div className="flex flex-col items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-blue-50 flex items-center justify-center">
                <Upload size={28} className="text-blue-500" />
              </div>
              <div>
                <p className="text-base font-medium text-gray-700">
                  Drag and drop your Excel file here
                </p>
                <p className="text-sm text-gray-500 mt-1">
                  Supports .xlsx and .csv files
                </p>
              </div>
              <div className="flex items-center gap-4">
                <input
                  ref={fileRef}
                  type="file"
                  className="hidden"
                  accept=".xlsx,.csv"
                  onChange={(e) => handleFileUpload(e.target.files?.[0])}
                />
                <Button
                  variant="secondary"
                  onClick={() => fileRef.current?.click()}
                >
                  Browse Files
                </Button>
                <span className="text-gray-400 text-sm">or</span>
                <Button loading={uploading} onClick={loadSampleData}>
                  <FileSpreadsheet size={16} className="mr-2 inline" />
                  Load Sample Data
                </Button>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {orders.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">
                Parsed Orders ({orders.length})
              </h2>
              {invalidRows.size > 0 && (
                <div className="flex items-center gap-1 mt-1 text-sm text-red-600">
                  <AlertCircle size={14} />
                  <span>{invalidRows.size} row(s) have validation issues</span>
                </div>
              )}
            </div>
            <Button loading={consolidating} onClick={handleConsolidate}>
              <PlayCircle size={16} className="mr-2 inline" />
              Run Consolidation
            </Button>
          </div>

          <Table columns={columns} data={orders} />
        </div>
      )}
    </div>
  );
}
