import { getInitials } from '../utils/formatters.js';

export function Avatar({ name, color = '#4F46E5', size = 'md' }) {
  const sizeClasses = {
    sm: 'h-6 w-6 text-[11px]',
    md: 'h-8 w-8 text-xs',
    lg: 'h-12 w-12 text-sm',
  };

  return (
    <span
      className={`inline-flex items-center justify-center rounded-md font-semibold text-white shrink-0 select-none ${
        sizeClasses[size] || sizeClasses.md
      }`}
      style={{ backgroundColor: color || '#4F46E5' }}
      title={name}
    >
      {getInitials(name)}
    </span>
  );
}
