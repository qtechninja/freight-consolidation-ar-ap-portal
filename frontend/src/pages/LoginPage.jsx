import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Truck, Mail, Lock } from 'lucide-react';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const validate = () => {
    const e = {};
    if (!email.trim()) e.email = 'Email is required';
    else if (!email.includes('@')) e.email = 'Invalid email address';
    if (!password) e.password = 'Password is required';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      await login(email, password);
      addToast('Welcome back!', 'success');
      navigate('/');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-primary-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Truck className="w-9 h-9 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">FreightHub Portal</h1>
          <p className="text-sm text-gray-500 mt-1">Freight consolidation & AR/AP management</p>
        </div>

        <div className="card">
          <div className="card-body">
            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                id="email"
                label="Email"
                type="email"
                placeholder="you@company.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                error={errors.email}
              />
              <Input
                id="password"
                label="Password"
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                error={errors.password}
              />
              <Button type="submit" loading={loading} className="w-full">
                Sign In
              </Button>
            </form>
          </div>
        </div>

        <div className="mt-6 card">
          <div className="card-body">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Demo Accounts</p>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between items-center py-1.5 px-3 bg-gray-50 rounded-lg">
                <div>
                  <span className="font-medium text-gray-700">Admin</span>
                  <span className="text-gray-400 ml-2">admin@freightportal.com</span>
                </div>
                <span className="text-xs text-gray-400">admin123</span>
              </div>
              <div className="flex justify-between items-center py-1.5 px-3 bg-gray-50 rounded-lg">
                <div>
                  <span className="font-medium text-gray-700">Customer</span>
                  <span className="text-gray-400 ml-2">sarah@acmefreight.com</span>
                </div>
                <span className="text-xs text-gray-400">pass123</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
