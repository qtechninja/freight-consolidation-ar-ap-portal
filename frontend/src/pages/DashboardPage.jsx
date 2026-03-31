import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { PageLoading } from '../components/ui/Loading';
import ErrorState from '../components/ui/ErrorState';
import Card, { CardBody } from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Table, { TableRow, TableCell } from '../components/ui/Table';
import { Package, Truck, FileText, AlertTriangle, DollarSign, Upload, ArrowRight } from 'lucide-react';
import Button from '../components/ui/Button';

function StatCard({ icon: Icon, label, value, color = 'primary', subtext }) {
  const colors = {
    primary: 'bg-primary-50 text-primary-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    red: 'bg-red-50 text-red-600',
  };
  return (
    <Card>
      <CardBody>
        <div className="flex items-center gap-4">
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${colors[color]}`}>
            <Icon className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm text-gray-500">{label}</p>
            <p className="text-2xl font-bold text-gray-900">{value}</p>
            {subtext && <p className="text-xs text-gray-400 mt-0.5">{subtext}</p>}
          </div>
        </div>
      </CardBody>
    </Card>
  );
}

export default function DashboardPage() {
  const [orders, setOrders] = useState(null);
  const [invoices, setInvoices] = useState(null);
  const [consolidations, setConsolidations] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [ordersRes, invoicesRes, conRes] = await Promise.all([
        api.get('/orders'),
        api.get('/invoices'),
        api.get('/consolidation'),
      ]);
      setOrders(ordersRes.data);
      setInvoices(invoicesRes.data);
      setConsolidations(conRes.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  if (loading) return <PageLoading />;
  if (error) return <ErrorState message={error} onRetry={fetchData} />;

  const pendingOrders = orders.filter(o => o.status === 'pending').length;
  const totalOrders = orders.length;
  const pendingInvoices = invoices.filter(i => i.status === 'pending').length;
  const overdueInvoices = invoices.filter(i => i.status === 'overdue').length;
  const totalRevenue = invoices.filter(i => i.status === 'paid').reduce((sum, i) => sum + i.amount, 0);
  const draftConsolidations = consolidations.filter(c => c.status === 'draft').length;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-sm text-gray-500 mt-1">Welcome back, {user?.companyName}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Package} label="Total Orders" value={totalOrders} subtext={`${pendingOrders} pending`} />
        <StatCard icon={Truck} label="Consolidations" value={consolidations.length} color="emerald" subtext={`${draftConsolidations} draft`} />
        <StatCard icon={FileText} label="Invoices" value={invoices.length} color="amber" subtext={`${pendingInvoices} pending, ${overdueInvoices} overdue`} />
        <StatCard icon={DollarSign} label="Revenue Collected" value={`$${totalRevenue.toLocaleString()}`} color="emerald" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardBody>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900">Recent Orders</h2>
              <Button variant="secondary" onClick={() => navigate('/upload')} className="text-xs">
                <Upload className="w-3.5 h-3.5 mr-1" /> Upload
              </Button>
            </div>
            {orders.length === 0 ? (
              <p className="text-sm text-gray-500 text-center py-8">No orders yet. Upload a spreadsheet to get started.</p>
            ) : (
              <Table headers={['Order #', 'Route', 'Weight', 'Status']}>
                {orders.slice(0, 6).map(o => (
                  <TableRow key={o.id}>
                    <TableCell className="font-medium">{o.orderNumber}</TableCell>
                    <TableCell>{o.origin.split(',')[0]} → {o.destination.split(',')[0]}</TableCell>
                    <TableCell>{o.weight.toLocaleString()} lbs</TableCell>
                    <TableCell><Badge status={o.status} /></TableCell>
                  </TableRow>
                ))}
              </Table>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardBody>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900">Recent Invoices</h2>
              <Button variant="secondary" onClick={() => navigate('/invoices')} className="text-xs">
                View All <ArrowRight className="w-3.5 h-3.5 ml-1" />
              </Button>
            </div>
            {invoices.length === 0 ? (
              <p className="text-sm text-gray-500 text-center py-8">No invoices yet.</p>
            ) : (
              <Table headers={['Invoice #', 'Company', 'Amount', 'Status']}>
                {invoices.slice(0, 6).map(inv => (
                  <TableRow key={inv.id}>
                    <TableCell className="font-medium">{inv.invoiceNumber}</TableCell>
                    <TableCell>{inv.companyName}</TableCell>
                    <TableCell>${inv.amount.toLocaleString()}</TableCell>
                    <TableCell><Badge status={inv.status} /></TableCell>
                  </TableRow>
                ))}
              </Table>
            )}
          </CardBody>
        </Card>
      </div>

      {overdueInvoices > 0 && (
        <Card className="border-red-200 bg-red-50">
          <CardBody>
            <div className="flex items-center gap-3">
              <AlertTriangle className="w-5 h-5 text-red-600" />
              <div>
                <p className="text-sm font-semibold text-red-800">
                  {overdueInvoices} overdue invoice{overdueInvoices > 1 ? 's' : ''} require attention
                </p>
                <p className="text-xs text-red-600 mt-0.5">
                  Total overdue: ${invoices.filter(i => i.status === 'overdue').reduce((s, i) => s + i.amount, 0).toLocaleString()}
                </p>
              </div>
              <Button variant="danger" onClick={() => navigate('/invoices')} className="ml-auto text-xs">
                Review
              </Button>
            </div>
          </CardBody>
        </Card>
      )}
    </div>
  );
}
