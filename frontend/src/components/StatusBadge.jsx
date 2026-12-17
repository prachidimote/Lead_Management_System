const STATUS_COLORS = {
  New: 'bg-primary',
  Contacted: 'bg-info text-dark',
  Interested: 'bg-warning text-dark',
  'Follow-up': 'bg-secondary',
  Converted: 'bg-success',
  'Not Interested': 'bg-danger',
};

export default function StatusBadge({ status }) {
  const color = STATUS_COLORS[status] || 'bg-dark';
  return <span className={`badge ${color}`}>{status || 'Unknown'}</span>;
}
