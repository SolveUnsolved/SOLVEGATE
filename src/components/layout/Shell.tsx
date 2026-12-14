import React, { useState, createContext, useContext } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import {
  ShieldCheck,
  UserCheck,
  Users,
  FileText,
  AlertTriangle,
  Smartphone,
  Clock,
  Settings,
  Search,
  CheckCircle2,
  LayoutDashboard,
  Monitor,
  ArrowRightLeft,
  ShieldAlert,
  FileBadge,
  UserX,
  Building2,
  HardHat,
  FileCheck2,
  BarChart3,
  Sliders,
  ChevronRight,
  Activity
} from 'lucide-react';

interface AppStateContextType {
  role: string;
  setRole: (role: string) => void;
  site: string;
  setSite: (site: string) => void;
}

const AppStateContext = createContext<AppStateContextType>({
  role: 'Gate Operator',
  setRole: () => {},
  site: 'All Sites',
  setSite: () => {},
});

export const useAppState = () => useContext(AppStateContext);

export const AppStateProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [role, setRole] = useState('Gate Operator');
  const [site, setSite] = useState('All Sites');

  return (
    <AppStateContext.Provider value={{ role, setRole, site, setSite }}>
      {children}
    </AppStateContext.Provider>
  );
};

interface NavItem {
  name: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: string[];
  section: string;
}

const navItems: NavItem[] = [
  { name: 'Control Tower', href: '/', icon: LayoutDashboard, section: 'Core Operations', roles: ['Gate Operator', 'Supervisor', 'HR', 'Management', 'Administrator', 'Authorised Approver'] },
  { name: 'Worker Kiosk', href: '/kiosk', icon: Monitor, section: 'Core Operations', roles: ['Gate Operator'] },
  { name: 'Active Movements', href: '/movements', icon: ArrowRightLeft, section: 'Core Operations', roles: ['Gate Operator', 'Supervisor', 'HR', 'Management', 'Administrator', 'Authorised Approver'] },

  { name: 'Exceptions Queue', href: '/exceptions', icon: ShieldAlert, section: 'Access & Compliance', roles: ['Supervisor', 'HR', 'Management'] },
  { name: 'Green Pass Directory', href: '/green-pass', icon: ShieldCheck, section: 'Access & Compliance', roles: ['Supervisor', 'HR'] },
  { name: 'Employee Out-Pass', href: '/employee-pass', icon: FileBadge, section: 'Access & Compliance', roles: ['Gate Operator', 'HR'] },
  { name: 'Missing ID Inbox', href: '/missing-id', icon: UserX, section: 'Access & Compliance', roles: ['Gate Operator', 'HR', 'Authorised Approver'] },
  { name: 'Mobile Register', href: '/mobile-register', icon: Smartphone, section: 'Access & Compliance', roles: ['Gate Operator', 'HR'] },

  { name: 'Visitor Management', href: '/visitors', icon: Users, section: 'Workforce & Visitors', roles: ['Gate Operator', 'HR'] },
  { name: 'Contractor Management', href: '/contractors', icon: HardHat, section: 'Workforce & Visitors', roles: ['Gate Operator', 'HR'] },
  { name: 'Time Inside Plant', href: '/time-in-plant', icon: Clock, section: 'Workforce & Visitors', roles: ['HR', 'Management'] },
  { name: 'HR Regularization', href: '/regularization', icon: FileCheck2, section: 'Workforce & Visitors', roles: ['Supervisor', 'HR'] },

  { name: 'Standard Reports', href: '/reports', icon: BarChart3, section: 'Analytics & System', roles: ['HR', 'Management', 'Administrator'] },
  { name: 'Administration', href: '/admin', icon: Sliders, section: 'Analytics & System', roles: ['Administrator'] },
];

export const Shell: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => {
  const router = useRouter();
  const { role, setRole, site, setSite } = useAppState();
  const [searchTerm, setSearchTerm] = useState('');

  const filteredNav = navItems.filter((item) => {
    const roleMatch = item.roles.includes(role);
    const searchMatch = !searchTerm || item.name.toLowerCase().includes(searchTerm.toLowerCase());
    return roleMatch && searchMatch;
  });

  const sections = Array.from(new Set(filteredNav.map((i) => i.section)));

  return (
    <div className="min-h-screen grid grid-cols-1 md:grid-cols-[250px_1fr] bg-[#f8fafc]">
      {/* Left Sidebar Nav */}
      <aside className="bg-[#0f2537] text-slate-100 flex flex-col min-h-screen sticky top-0 h-screen overflow-y-auto border-r border-slate-800 shadow-xl z-20">
        {/* Brand Header */}
        <div className="p-4 border-b border-slate-800/80 bg-[#0b1b28]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center font-black text-white text-sm shadow-md">
              BF
            </div>
            <div>
              <div className="font-extrabold text-sm leading-tight text-white tracking-wide">
                GATE MANAGEMENT
              </div>
              <div className="text-[11px] text-blue-400 font-medium tracking-tight">
                Industrial Workforce System
              </div>
            </div>
          </div>
        </div>

        {/* Quick Search */}
        <div className="p-3">
          <div className="relative">
            <input
              type="text"
              placeholder="Search module..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 bg-slate-900/90 text-slate-200 placeholder-slate-500 text-xs rounded-md border border-slate-700/60 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
            />
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-2 text-slate-400" />
          </div>
        </div>

        {/* Role Identity Tag */}
        <div className="px-4 py-1.5 flex items-center justify-between text-[11px] text-slate-400 font-semibold border-y border-slate-800/50 bg-slate-900/30">
          <span className="uppercase tracking-wider text-[10px] font-bold text-slate-400">View Context</span>
          <span className="text-blue-400 font-bold bg-blue-950/80 px-2 py-0.5 rounded border border-blue-800/50">{role}</span>
        </div>

        {/* Navigation Sectioned */}
        <nav className="p-3 space-y-4 flex-1 overflow-y-auto">
          {sections.map((sec) => {
            const items = filteredNav.filter((i) => i.section === sec);
            if (items.length === 0) return null;

            return (
              <div key={sec}>
                <div className="text-[10px] uppercase tracking-wider text-slate-400 font-bold px-2 mb-1">
                  {sec}
                </div>
                <div className="space-y-0.5">
                  {items.map((item) => {
                    const isActive = router.pathname === item.href;
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={`flex items-center justify-between px-3 py-2 rounded-md text-xs font-semibold transition-all ${
                          isActive
                            ? 'bg-blue-600 text-white shadow-sm font-bold'
                            : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                          <span>{item.name}</span>
                        </div>
                        {isActive && <ChevronRight className="w-3 h-3 text-blue-200" />}
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        {/* Footer info */}
        <div className="p-3 border-t border-slate-800/80 bg-[#0b1b28] text-[11px] text-slate-400 flex items-center justify-between">
          <span>SolveGate v1.0</span>
          <span className="flex items-center gap-1 text-emerald-400 font-bold">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            Online
          </span>
        </div>
      </aside>

      {/* Main Content Workspace */}
      <main className="p-4 md:p-6 overflow-x-hidden flex flex-col min-h-screen">
        {/* Top Header Bar */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6 pb-4 border-b border-slate-200 bg-white p-4 rounded-xl shadow-sm border">
          <div>
            <h1 className="text-xl md:text-2xl font-extrabold text-slate-900 tracking-tight">{title}</h1>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              BFCL Gate Management System • Active Multi-Site Deployment
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Role Switcher */}
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1">
              <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider">Role:</span>
              <select
                aria-label="Role selector"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="bg-transparent border-none text-xs font-bold text-slate-900 p-0 focus:ring-0 cursor-pointer"
              >
                <option>Gate Operator</option>
                <option>Supervisor</option>
                <option>HR</option>
                <option>Management</option>
                <option>Administrator</option>
                <option>Authorised Approver</option>
              </select>
            </div>

            {/* Site Switcher */}
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1">
              <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider">Site:</span>
              <select
                aria-label="Site selector"
                value={site}
                onChange={(e) => setSite(e.target.value)}
                className="bg-transparent border-none text-xs font-bold text-slate-900 p-0 focus:ring-0 cursor-pointer"
              >
                <option>All Sites</option>
                <option>Site 1</option>
                <option>Site 2</option>
                <option>Site 3 - Not active</option>
              </select>
            </div>

            {/* System Health */}
            <div className="flex items-center gap-1.5 bg-emerald-50 text-emerald-800 border border-emerald-200 px-3 py-1 rounded-lg text-xs font-bold shadow-2xs">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Timewatch Sync Active</span>
            </div>
          </div>
        </header>

        {/* Children Page Content */}
        <div className="flex-1">
          {children}
        </div>
      </main>
    </div>
  );
};
