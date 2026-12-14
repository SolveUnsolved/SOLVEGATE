import React from 'react';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
  hoverable?: boolean;
}

export const Card: React.FC<CardProps> = ({ children, className = '', hoverable = false, ...props }) => {
  return (
    <div
      className={`bg-white border border-slate-200/80 rounded-xl p-4 shadow-xs ${
        hoverable ? 'hover:border-slate-300 hover:shadow-sm transition-all' : ''
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: React.ReactNode;
  badge?: React.ReactNode;
  accentColor?: 'blue' | 'emerald' | 'amber' | 'rose' | 'indigo' | 'purple' | 'slate';
  onClick?: () => void;
  active?: boolean;
  className?: string;
}

const accentBorderMap: Record<string, string> = {
  blue: 'border-l-4 border-l-blue-600',
  emerald: 'border-l-4 border-l-emerald-600',
  amber: 'border-l-4 border-l-amber-500',
  rose: 'border-l-4 border-l-rose-600',
  indigo: 'border-l-4 border-l-indigo-600',
  purple: 'border-l-4 border-l-purple-600',
  slate: 'border-l-4 border-l-slate-400',
};

const iconBgMap: Record<string, string> = {
  blue: 'bg-blue-50 text-blue-600',
  emerald: 'bg-emerald-50 text-emerald-600',
  amber: 'bg-amber-50 text-amber-600',
  rose: 'bg-rose-50 text-rose-600',
  indigo: 'bg-indigo-50 text-indigo-600',
  purple: 'bg-purple-50 text-purple-600',
  slate: 'bg-slate-100 text-slate-600',
};

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  icon,
  badge,
  accentColor = 'blue',
  onClick,
  active = false,
  className = '',
}) => {
  return (
    <div
      onClick={onClick}
      className={`bg-white border rounded-xl p-4 shadow-xs transition-all ${
        onClick ? 'cursor-pointer hover:border-slate-400 hover:shadow-md' : ''
      } ${active ? 'ring-2 ring-blue-600 border-blue-600 shadow-sm' : 'border-slate-200/80'} ${
        accentBorderMap[accentColor]
      } ${className}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
            {title}
          </span>
          <div className="text-2xl md:text-3xl font-extrabold text-slate-900 mt-1 tracking-tight">
            {value}
          </div>
          {subtitle && (
            <p className="text-xs font-medium text-slate-500 mt-0.5">{subtitle}</p>
          )}
        </div>

        <div className="flex flex-col items-end gap-1.5">
          {icon && (
            <div className={`p-2 rounded-lg ${iconBgMap[accentColor]}`}>
              {icon}
            </div>
          )}
          {badge}
        </div>
      </div>
    </div>
  );
};
