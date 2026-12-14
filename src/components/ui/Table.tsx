import React from 'react';

export const TableContainer: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => {
  return (
    <div className={`w-full overflow-x-auto rounded-xl border border-slate-200/80 bg-white shadow-2xs ${className}`}>
      {children}
    </div>
  );
};

export const Table: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => {
  return (
    <table className={`w-full text-left border-collapse font-sans text-xs md:text-sm ${className}`}>
      {children}
    </table>
  );
};

export const TableHeader: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => {
  return (
    <thead className={`bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold uppercase tracking-wider text-slate-600 ${className}`}>
      {children}
    </thead>
  );
};

export const TableRow: React.FC<{ children: React.ReactNode; className?: string; hoverable?: boolean }> = ({
  children,
  className = '',
  hoverable = true,
}) => {
  return (
    <tr
      className={`border-b border-slate-100 last:border-none ${
        hoverable ? 'hover:bg-slate-50/80 transition-colors' : ''
      } ${className}`}
    >
      {children}
    </tr>
  );
};

export const TableHeaderCell: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => {
  return <th className={`px-3.5 py-2.5 font-bold ${className}`}>{children}</th>;
};

export const TableCell: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => {
  return <td className={`px-3.5 py-3 align-middle text-slate-800 ${className}`}>{children}</td>;
};
