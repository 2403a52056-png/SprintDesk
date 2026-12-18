import { PRIORITY_STYLES, STATUS_STYLES } from '../utils/formatters.js';

export function StatusText({ status }) {
  const style = STATUS_STYLES[status] || { dot: 'bg-slate-400', text: 'text-slate-700' };
  return (
    <span className={`inline-flex items-center gap-2 text-xs font-medium whitespace-nowrap ${style.text}`}>
      <span className={`h-2 w-2 rounded-xs shrink-0 ${style.dot}`} aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}

export function PriorityText({ level }) {
  const style = PRIORITY_STYLES[level] || { marker: 'bg-slate-400', text: 'text-slate-700' };
  return (
    <span className={`inline-flex items-center gap-2 text-xs font-medium whitespace-nowrap ${style.text}`}>
      <span className={`h-2 w-2 rotate-45 shrink-0 ${style.marker}`} aria-hidden="true" />
      <span>{level}</span>
    </span>
  );
}
