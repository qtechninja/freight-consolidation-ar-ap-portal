export default function Badge({ variant = 'primary', children }) {
  const cls =
    variant === 'success'
      ? 'badge-success'
      : variant === 'warning'
      ? 'badge-warning'
      : variant === 'danger'
      ? 'badge-danger'
      : 'badge-primary';

  return <span className={`badge ${cls}`}>{children}</span>;
}
