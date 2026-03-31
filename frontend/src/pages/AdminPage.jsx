import { useState, useEffect } from 'react';
import { api } from '../lib/api';
import { useToast } from '../context/ToastContext';
import Card, { CardBody } from '../components/ui/Card';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import Table, { TableRow, TableCell } from '../components/ui/Table';
import { PageLoading } from '../components/ui/Loading';
import ErrorState from '../components/ui/ErrorState';
import {
  Users, Package, FileText, DollarSign, AlertTriangle,
  Layers, ShieldCheck, CheckCircle
} from 'lucide-react';

function StatCard({ icon: Icon, label, value, color }) {
  const colors = {
    primary: 'bg-primary-50 text-primary-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    red: 'bg-red-50 text-red-600',
  };
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4 flex items-center gap-3">
      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${colors[color]}`}>
        <Icon className="w-5 h-5" />
      </div>
      <div>
        <p className="text-xs text-gray-500">{label}</p>
        <p className="text-xl font-bold text-gray-900">{value}</p>
      </div>
    </div>
  );
}

export default function AdminPage() {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState(null);
  const [discrepancies, setDiscrepancies] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [resolving, setResolving] = useState(null);
  const { addToast } = useToast();

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [statsRes, usersRes, discRes] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/users'),
        api.get('/admin/discrepancies'),
      ]);
      setStats(statsRes.data);
      setUsers(usersRes.data);
      setDiscrepancies(discRes.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const resolveDiscrepancy = async (id) => {
    setResolving(id);
    try {
      await api.post(`/admin/discrepancies/${id}/resolve`);
      addToast('Discrepancy resolved', 'success');
      fetchData();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setResolving(null);
    }
  };

  if (loading) return <PageLoading />;
  if (error) return <ErrorState message={error} onRetry={fetchData} />;

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-primary-100 rounded-xl flex items-center justify-center">
          <ShieldCheck className="w-5 h-5 text-primary-600" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Admin Panel</h1>
          <p className="text-sm text-gray-500">System overview and management</p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <StatCard icon={Users} label="Users" value={stats.totalUsers} color="primary" />
        <StatCard icon={Package} label="Orders" value={stats.totalOrders} color="primary" />
        <StatCard icon={Layers} label="Consolidations" value={stats.totalConsolidations} color="emerald" />
        <StatCard icon={FileText} label="Invoices" value={stats.totalInvoices} color="amber" />
        <StatCard icon={DollarSign} label="Revenue" value={`$${stats.totalRevenue.toLocaleString()}`} color="emerald" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Card className="border-amber-200 bg-amber-50">
          <CardBody>
            <div className="flex items-center gap-2">
              <Package className="w-5 h-5 text-amber-600" />
              <span className="text-sm font-medium text-amber-800">{stats.pendingOrders} pending orders</span>
            </div>
          </CardBody>
        </Card>
        <Card className="border-amber-200 bg-amber-50">
          <CardBody>
            <div className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-amber-600" />
              <span className="text-sm font-medium text-amber-800">{stats.pendingInvoices} pending invoices</span>
            </div>
          </CardBody>
        </Card>
        <Card className="border-red-200 bg-red-50">
          <CardBody>
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-red-600" />
              <span className="text-sm font-medium text-red-800">{stats.overdueInvoices} overdue, {stats.openDiscrepancies} open flags</span>
            </div>
          </CardBody>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardBody>
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Users</h2>
            <Table headers={['Email', 'Company', 'Role', 'Joined']}>
              {users.map(u => (
                <TableRow key={u.id}>
                  <TableCell className="font-medium">{u.email}</TableCell>
                  <TableCell>{u.companyName}</TableCell>
                  <TableCell>
                    <Badge variant={u.role === 'admin' ? 'primary' : 'success'}>
                      {u.role}
                    </Badge>
                  </TableCell>
                  <TableCell>{new Date(u.createdAt).toLocaleDateString()}</TableCell>
                </TableRow>
              ))}
            </Table>
          </CardBody>
        </Card>

        <Card>
          <CardBody>
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Open Discrepancies</h2>
            {discrepancies.length === 0 ? (
              <div className="text-center py-8">
                <CheckCircle className="w-10 h-10 text-emerald-400 mx-auto mb-2" />
                <p className="text-sm text-gray-500">No open discrepancies</p>
              </div>
            ) : (
              <div className="space-y-3">
                {discrepancies.map(d => (
                  <div key={d.id} className="border border-gray-200 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-medium text-primary-600">{d.invoiceNumber}</span>
                      <span className="text-xs text-gray-400">{new Date(d.createdAt).toLocaleDateString()}</span>
                    </div>
                    <p className="text-sm text-gray-700 mb-2">{d.description}</p>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-gray-400">By {d.flaggedByEmail}</span>
                      <Button
                        variant="secondary"
                        className="text-xs"
                        loading={resolving === d.id}
                        onClick={() => resolveDiscrepancy(d.id)}
                      >
                        <CheckCircle className="w-3.5 h-3.5 mr-1" /> Resolve
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
