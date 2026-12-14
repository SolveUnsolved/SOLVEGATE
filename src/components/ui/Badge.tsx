import React from 'react';

export type BadgeVariant = 'green' | 'amber' | 'red' | 'blue' | 'purple' | 'slate' | 'neutral';

interface BadgeProps {
  variant?: BadgeVariant;
  children: React.ReactNode;
  icon?: React.ReactNode;
  className?: string;
}

const variantStyles: Record<BadgeVariant, string> = {
  green: 'bg-emerald-50 text-emerald-800 border-emerald-200/80',
  amber: 'bg-amber-50 text-amber-800 border-amber-200/80',
  red: 'bg-rose-50 text-rose-800 border-rose-200/80',
  blue: 'bg-blue-50 text-blue-800 border-blue-200/80',
  purple: 'bg-purple-50 text-purple-800 border-purple-200/80',
  slate: 'bg-slate-100 text-slate-800 border-slate-200',
  neutral: 'bg-slate-50 text-slate-700 border-slate-200',
};

const dotColors: Record<BadgeVariant, string> = {
  green: 'bg-emerald-500',
  amber: 'bg-amber-500',
  red: 'bg-rose-500',
  blue: 'bg-blue-500',
  purple: 'bg-purple-500',
  slate: 'bg-slate-400',
  neutral: 'bg-slate-400',
};

export const Badge: React.FC<BadgeProps> = ({
  variant = 'neutral',
  children,
  icon,
  className = '',
}) => {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold border transition-colors ${variantStyles[variant]} ${className}`}
    >
      {icon ? (
        icon
      ) : (
        <span className={`w-1.5 h-1.5 rounded-full ${dotColors[variant]}`} />
      )}
      <span>{children}</span>
    </span>
  );
};
