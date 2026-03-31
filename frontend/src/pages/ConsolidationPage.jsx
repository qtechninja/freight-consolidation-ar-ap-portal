import { useState, useEffect } from 'react';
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
import { Select } from '../components/ui/Input';
import { Layers, Truck, Play, CheckCircle, Eye, DollarSign, MapPin } from 'lucide-react';

export default function ConsolidationPage() {
  const [consolidations, setConsolidations] = useState(null);
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedBatch, setSelectedBatch] = useState('');
  const [running, setRunning] = useState(false);
  const [approving, setApproving] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const { addToast } = useToast();

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [conRes, batchRes] = await Promise.all([
        api.get('/consolidation'),
        api.get('/orders/batches'),
      ]);
      setConsolidations(conRes.data);
      setBatches(batchRes.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const runConsolidation = async () => {
    if (!selectedBatch) return;
    setRunning(true);
    try {
      const res = await api.post('/consolidation/run', { uploadBatchId: parseInt(selectedBatch) });
      addToast(`Consolidation complete: ${res.data.totalLoads} loads, $${res.data.totalCost.toLocaleString()}`, 'success');
      setSelectedBatch('');
      fetchData();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setRunning(false);
    }
  };

  const approveConsolidation = async (id) => {
    setApproving(id);
    try {
      const res = await api.post(`/consolidation/${id}/approve`);
      addToast(`Approved! Invoice ${res.data.invoice.invoiceNumber} generated.`, 'success');
      fetchData();
      if (detail?.id === id) viewDetail(id);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setApproving(null);
    }
  };

  const viewDetail = async (id) => {
    setDetailLoading(true);
    try {
      const res = await api.get(`/consolidation/${id}`);
      setDetail(res.data);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setDetailLoading(false);
    }
  };

  if (loading) return <PageLoading />;
  if (error) return <ErrorState message={error} onRetry={fetchData} />;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Consolidation Engine</h1>
        <p className="text-sm text-gray-500 mt-1">Group orders into optimal truck loads</p>
      </div>

      <Card>
        <CardBody>
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Run New Consolidation</h2>
          <div className="flex flex-col sm:flex-row gap-3">
            <Select
              id="batch"
              value={selectedBatch}
              onChange={e => setSelectedBatch(e.target.value)}
              className="flex-1"
            >
              <option value="">Select an upload batch...</option>
              {batches.map(b => (
                <option key={b.id} value={b.id}>
                  {b.fileName} — {b.validOrders} orders ({b.companyName})
                </option>
              ))}
            </Select>
            <Button onClick={runConsolidation} loading={running} disabled={!selectedBatch}>
              <Play className="w-4 h-4 mr-2" /> Run Consolidation
            </Button>
          </div>
        </CardBody>
      </Card>

      <div>
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Consolidation History</h2>
        {consolidations.length === 0 ? (
          <EmptyState
            icon={Layers}
            title="No consolidations yet"
            message="Select an upload batch and run the consolidation engine"
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {consolidations.map(c => (
              <Card key={c.id} className="hover:shadow-md transition-shadow cursor-pointer" onClick={() => viewDetail(c.id)}>
                <CardBody>
                  <div className="flex items-center justify-between mb-3">
                    <Badge status={c.status} />
                    <span className="text-xs text-gray-400">{new Date(c.createdAt).toLocaleDateString()}</span>
                  </div>
                  <h3 className="text-sm font-semibold text-gray-900 mb-1">{c.fileName}</h3>
                  <p className="text-xs text-gray-500 mb-3">{c.companyName}</p>
                  <div className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-1 text-gray-600">
                      <Truck className="w-4 h-4" /> {c.totalLoads} loads
                    </span>
                    <span className="font-semibold text-gray-900">${c.totalCost.toLocaleString()}</span>
                  </div>
                  {c.status === 'draft' && (
                    <Button
                      className="w-full mt-3 text-xs"
                      loading={approving === c.id}
                      onClick={(e) => { e.stopPropagation(); approveConsolidation(c.id); }}
                    >
                      <CheckCircle className="w-3.5 h-3.5 mr-1" /> Approve & Generate Invoice
                    </Button>
                  )}
                </CardBody>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Modal isOpen={!!detail} onClose={() => setDetail(null)} title="Consolidation Detail" size="xl">
        {detailLoading ? (
          <p className="text-center py-8 text-sm text-gray-500">Loading...</p>
        ) : detail ? (
          <div className="space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="bg-gray-50 rounded-lg p-3 text-center">
                <p className="text-xs text-gray-500">Status</p>
                <Badge status={detail.status} className="mt-1" />
              </div>
              <div className="bg-gray-50 rounded-lg p-3 text-center">
                <p className="text-xs text-gray-500">Total Loads</p>
                <p className="text-lg font-bold text-gray-900">{detail.totalLoads}</p>
              </div>
              <div className="bg-gray-50 rounded-lg p-3 text-center">
                <p className="text-xs text-gray-500">Total Cost</p>
                <p className="text-lg font-bold text-gray-900">${detail.totalCost.toLocaleString()}</p>
              </div>
              <div className="bg-gray-50 rounded-lg p-3 text-center">
                <p className="text-xs text-gray-500">Batch</p>
                <p className="text-sm font-medium text-gray-900 truncate">{detail.fileName}</p>
              </div>
            </div>

            <h3 className="text-sm font-semibold text-gray-900">Load Breakdown</h3>
            <div className="space-y-3">
              {detail.loads?.map((load, i) => (
                <div key={load.id} className="border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Truck className="w-4 h-4 text-primary-600" />
                      <span className="text-sm font-semibold text-gray-900">Load #{i + 1}</span>
                      <span className="text-xs text-gray-500">{load.truckType}</span>
                    </div>
                    <span className="text-sm font-bold text-gray-900">${load.estimatedCost.toLocaleString()}</span>
                  </div>
                  <div className="flex items-center gap-1 text-sm text-gray-600 mb-2">
                    <MapPin className="w-3.5 h-3.5" />
                    {load.route}
                  </div>
                  <div className="flex gap-4 text-xs text-gray-500">
                    <span>Utilization: <span className="font-medium text-gray-700">{Math.round(load.utilization * 100)}%</span></span>
                    <span>Stops: <span className="font-medium text-gray-700">{load.stopCount}</span></span>
                  </div>
                  <div className="mt-2 bg-gray-100 rounded-full h-2">
                    <div
                      className="bg-primary-600 rounded-full h-2 transition-all"
                      style={{ width: `${Math.round(load.utilization * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {detail.status === 'draft' && (
              <Button
                className="w-full"
                loading={approving === detail.id}
                onClick={() => approveConsolidation(detail.id)}
              >
                <CheckCircle className="w-4 h-4 mr-2" /> Approve & Generate Invoice
              </Button>
            )}
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
