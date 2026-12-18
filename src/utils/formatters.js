export const formatDate = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

export const formatDateTime = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
};

export const toDateInputValue = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().split('T')[0];
};

export const isTaskOverdue = (task) => {
  if (!task || task.status === 'Completed' || !task.dueDate) return false;
  return new Date(task.dueDate) < new Date();
};

export const getInitials = (name = '') => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'SD';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

export const STATUS_STYLES = {
  'To Do': { dot: 'bg-slate-400', text: 'text-slate-700' },
  'In Progress': { dot: 'bg-indigo-600', text: 'text-indigo-700' },
  'In Review': { dot: 'bg-amber-600', text: 'text-amber-700' },
  Completed: { dot: 'bg-emerald-600', text: 'text-emerald-700' },
  Planning: { dot: 'bg-slate-400', text: 'text-slate-700' },
  Active: { dot: 'bg-emerald-600', text: 'text-emerald-700' },
  'On Hold': { dot: 'bg-amber-600', text: 'text-amber-700' },
  Open: { dot: 'bg-rose-600', text: 'text-rose-700' },
  Resolved: { dot: 'bg-emerald-600', text: 'text-emerald-700' },
  Closed: { dot: 'bg-slate-500', text: 'text-slate-600' },
};

export const PRIORITY_STYLES = {
  Low: { marker: 'bg-slate-400', text: 'text-slate-600' },
  Medium: { marker: 'bg-indigo-600', text: 'text-indigo-700' },
  High: { marker: 'bg-amber-600', text: 'text-amber-700' },
  Critical: { marker: 'bg-red-600', text: 'text-red-700 font-semibold' },
};
