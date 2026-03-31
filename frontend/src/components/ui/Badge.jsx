const variants = {
  primary: 'badge-primary',
  success: 'badge-success',
  warning: 'badge-warning',
  danger: 'badge-danger',
};

const statusMap = {
  pending: 'warning',
  paid: 'success',
  overdue: 'danger',
  draft: 'primary',
  approved: 'success',
  invoiced: 'primary',
  consolidated: 'primary',
  shipped: 'warning',
  delivered: 'success',
  open: 'danger',
  resolved: 'success',
};

export default function Badge({ children, variant, status, className = '' }) {
  const v = variant || statusMap[status] || 'primary';
  return (
    <span className={`${variants[v]} ${className}`}>
      {children || status}
    </span>
  );
}
