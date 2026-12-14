import React, { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/router';
import { Shell } from '@/components/layout/Shell';
import { useToast } from '@/components/ui/Toast';
import {
  Search, CheckCircle2, ShieldCheck, Clock, ArrowRight,
  Lock, User, Scan, Info, RefreshCw, ArrowRightLeft, X
} from 'lucide-react';
import { formatTime, formatDateTimeShort } from '@/lib/utils';

interface ConfirmationBannerState {
  type: 'OUT' | 'IN';
  workerCode: string;
  workerName: string;
  movementType: string;
  time: string;
  durationMins?: number;
}

export default function WorkerKiosk() {
  const router = useRouter();
  const { showToast } = useToast();
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [employee, setEmployee] = useState<any>(null);
  const [activeJourney, setActiveJourney] = useState<any>(null);
  const [todayMovements, setTodayMovements] = useState<any[]>([]);
  const [confirmationBanner, setConfirmationBanner] = useState<ConfirmationBannerState | null>(null);

  // Form State
  const [action, setAction] = useState<'OUT' | 'IN'>('OUT');
  const [movementType, setMovementType] = useState('Official Work');
  const [sourceSite, setSourceSite] = useState('Site 1');
  const [destSite, setDestSite] = useState('Site 1 → Outside premises');
  const [reason, setReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Auto-focus on input mount & load initial movements log
  useEffect(() => {
    searchInputRef.current?.focus();
    fetchTodayMovements();
  }, []);

  // Handle URL query parameter search (e.g. /kiosk?search=E1027)
  useEffect(() => {
    if (router.isReady && router.query.search) {
      const q = router.query.search as string;
      setSearchTerm(q);
      executeSearch(q);
    }
  }, [router.isReady, router.query.search]);

  // Fetch today's kiosk movements for the Live Gate Movements Feed table
  const fetchTodayMovements = async () => {
    try {
      const res = await fetch('/api/kiosk?log=true');
      const data = await res.json();
      if (res.ok && data.todayMovements) {
        setTodayMovements(data.todayMovements);
      }
    } catch (err) {
      console.error('Failed to fetch today kiosk movements', err);
    }
  };

  // Handle movement type change with smart destination pre-selection
  const handleMovementTypeChange = (typeVal: string) => {
    setMovementType(typeVal);
    const siteName = employee?.homeSite || sourceSite || 'Site 1';

    if (typeVal === 'Inter-site Transfer') {
      const targetSite = siteName === 'Site 1' ? 'Site 2' : 'Site 1';
      setDestSite(`${siteName} → ${targetSite}`);
    } else {
      setDestSite(`${siteName} → Outside premises`);
    }
  };

  // Search Employee Execution
  const executeSearch = async (queryVal: string) => {
    if (!queryVal.trim()) return;

    try {
      const res = await fetch(`/api/kiosk?search=${encodeURIComponent(queryVal.trim())}`);
      const data = await res.json();

      if (!res.ok) {
        showToast(data.error || 'Employee not found');
        setEmployee(null);
        setActiveJourney(null);
        return;
      }

      setEmployee(data.employee);
      setActiveJourney(data.activeJourney);
      setSourceSite(data.employee.homeSite || 'Site 1');

      // Smart Single Movement Guard Logic
      if (data.activeJourney) {
        // Force & Lock Action Mode to IN (Return)
        setAction('IN');
        setMovementType(data.activeJourney.movementType);
        setDestSite(data.activeJourney.destSiteName || `${data.employee.homeSite} → Outside premises`);
        showToast(`Employee ${data.employee.code} is currently OUT (${data.activeJourney.movementType}). Action locked to IN (Return).`);
      } else {
        // New OUT departure
        setAction('OUT');
        if (data.employee.greenPassActive) {
          setMovementType('Official Work');
          setDestSite(`${data.employee.homeSite} → Outside premises`);
          setReason('');
          showToast(`Employee ${data.employee.code} identified - Green Pass Active`);
        } else {
          setMovementType('Official Work');
          setDestSite(`${data.employee.homeSite} → Outside premises`);
          showToast(`Employee ${data.employee.code} identified`);
        }
      }
    } catch (err: any) {
      showToast('Error fetching employee');
    }
  };

  const handleSearch = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    executeSearch(searchTerm);
  };

  // 1-Click Quick Action from Live Feed Table to Clock Return
  const handleQuickClockReturn = (workerCode: string) => {
    setSearchTerm(workerCode);
    executeSearch(workerCode);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setTimeout(() => {
      searchInputRef.current?.focus();
    }, 100);
  };

  // Record OUT or IN Movement
  const handleRecordMovement = async () => {
    if (!employee) {
      showToast('Please search and identify an employee first');
      return;
    }

    if (movementType === 'Other' && !reason.trim()) {
      showToast('Remark/Reason is mandatory for Other movement type');
      return;
    }

    setIsSubmitting(true);

    try {
      const res = await fetch('/api/kiosk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          employeeId: employee.id,
          action,
          movementType,
          sourceSite,
          destSite,
          reason,
          operatorName: 'Gate Operator - Rahul Kumar',
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        showToast(data.error || 'Failed to record movement');
        setIsSubmitting(false);
        return;
      }

      const nowTimeStr = formatTime(new Date());

      // Show instant visual confirmation banner
      setConfirmationBanner({
        type: action,
        workerCode: employee.code,
        workerName: employee.name,
        movementType,
        time: nowTimeStr,
        durationMins: activeJourney?.elapsedMins,
      });

      showToast(data.message || `${action} movement recorded successfully`);

      // Immediately prepend recorded movement to the Live Gate Movements Feed table
      if (data.movement) {
        setTodayMovements((prev) => [data.movement, ...prev.filter((m) => m.id !== data.movement.id)]);
      }

      // Sync with backend table
      fetchTodayMovements();

      // Reset form & auto-focus search input for next worker
      setEmployee(null);
      setActiveJourney(null);
      setSearchTerm('');
      setReason('');
      setIsSubmitting(false);

      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 100);
    } catch (err: any) {
      showToast('Server error recording movement');
      setIsSubmitting(false);
    }
  };

  return (
    <Shell title="Worker Movement Kiosk">
      <div className="max-w-6xl mx-auto my-2 space-y-6">
        {/* Header Header Info Card */}
        <div className="bg-[#0f2537] text-white p-6 rounded-2xl shadow-lg border border-slate-800">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Scan className="w-5 h-5 text-blue-400" />
                <h2 className="text-lg font-extrabold tracking-wide uppercase">Industrial Gate Movement Kiosk</h2>
              </div>
              <p className="text-xs text-slate-300 mt-1 font-medium">
                Scan employee ID card or search manually. Single Open Movement Guard & Live Gate Feed active.
              </p>
            </div>

            <div className="flex items-center gap-2 bg-slate-800/80 px-3 py-1.5 rounded-lg border border-slate-700 text-xs font-bold shrink-0">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
              <span>Gate Terminal: Active ({sourceSite})</span>
            </div>
          </div>
        </div>

        {/* Instant Visual Confirmation Banner */}
        {confirmationBanner && (
          <div className="bg-emerald-50 border-2 border-emerald-500/30 p-4 rounded-2xl text-emerald-950 shadow-sm flex items-start gap-3.5 animate-fade-in relative">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs mt-0.5">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-extrabold text-sm text-emerald-950">
                {confirmationBanner.type === 'OUT' ? 'OUT Departure Recorded' : 'IN Return Recorded'}: {confirmationBanner.workerCode} — {confirmationBanner.workerName} at {confirmationBanner.time}
              </div>
              <p className="text-xs font-semibold text-emerald-800 mt-0.5">
                {confirmationBanner.type === 'OUT'
                  ? `Movement Type: ${confirmationBanner.movementType}`
                  : `Returned after ${confirmationBanner.durationMins || 0} mins (${confirmationBanner.movementType})`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setConfirmationBanner(null)}
              className="text-emerald-700 hover:text-emerald-950 p-1 rounded-lg hover:bg-emerald-100 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Barcode / ID Search Terminal Box */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <form onSubmit={handleSearch}>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2 text-center">
              Employee Identification / Barcode Scanner Input
            </label>

            <div className="relative max-w-xl mx-auto">
              <input
                ref={searchInputRef}
                type="text"
                placeholder="Scan barcode or enter Employee ID (e.g. E1027)..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full text-center text-lg font-bold py-3.5 px-10 border-2 border-blue-500 rounded-xl shadow-inner focus:ring-4 focus:ring-blue-100 text-slate-900 bg-slate-50/50"
              />
              <Scan className="w-5 h-5 absolute left-3.5 top-4 text-blue-600" />
            </div>

            <div className="mt-4 flex justify-center gap-3">
              <button type="submit" className="btn text-xs px-6 py-2.5 bg-blue-600 hover:bg-blue-700 font-bold shadow-xs">
                <Search className="w-4 h-4" />
                <span>Search Employee</span>
              </button>
            </div>
          </form>
        </div>

        {/* Identified Employee & Journey Lock Card */}
        {employee && (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-md animate-fade-in space-y-5">
            {/* Employee Profile Header */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-slate-200 border-2 border-white shadow-xs flex items-center justify-center font-bold text-slate-700 text-lg">
                  <User className="w-6 h-6 text-slate-600" />
                </div>
                <div>
                  <div className="font-extrabold text-base text-slate-900 flex items-center gap-2">
                    <span>{employee.code} — {employee.name}</span>
                  </div>
                  <div className="text-xs text-slate-500 font-medium">
                    Department: <b>{employee.department}</b> • Home Site: <b>{employee.homeSite}</b>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {employee.greenPassActive ? (
                  <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs px-3 py-1 rounded-full font-bold flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" /> Green Pass Active
                  </span>
                ) : (
                  <span className="bg-slate-100 text-slate-700 border border-slate-300 text-xs px-3 py-1 rounded-full font-semibold">
                    Standard Access
                  </span>
                )}
                <span className="bg-blue-50 text-blue-900 border border-blue-200 text-xs px-3 py-1 rounded-full font-bold">
                  BAC Check: {employee.alcoholResult}
                </span>
              </div>
            </div>

            {/* Active Journey Lock Warning Banner */}
            {activeJourney && (
              <div className="bg-amber-50 border-l-4 border-amber-500 p-4 rounded-xl text-xs space-y-1">
                <div className="font-extrabold text-amber-900 flex items-center gap-2 text-sm">
                  <Lock className="w-4 h-4 text-amber-600" />
                  Employee Currently OUT — Action Locked to IN (Clock Return)
                </div>
                <div className="text-amber-800 font-medium">
                  Worker departed at {new Date(activeJourney.outTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} for <b>{activeJourney.movementType}</b> ({activeJourney.elapsedMins} mins ago).
                </div>
                <div className="text-amber-700 text-[11px] font-semibold">
                  Note: Multiple open departures are restricted. Recording return will conclude this journey.
                </div>
              </div>
            )}

            {/* Movement Form */}
            <div className="space-y-4 pt-2 border-t border-slate-100">
              <div className="formrow">
                <label className="font-bold text-xs text-slate-800 uppercase tracking-wider">Action Mode</label>
                <select
                  value={action}
                  disabled={!!activeJourney}
                  onChange={(e) => setAction(e.target.value as 'OUT' | 'IN')}
                  className={`font-extrabold text-xs rounded-lg ${
                    activeJourney ? 'bg-amber-100/60 text-amber-950 cursor-not-allowed border-amber-300' : 'text-slate-900'
                  }`}
                >
                  <option value="IN">IN (Clock Return)</option>
                  {!activeJourney && <option value="OUT">OUT (Departure)</option>}
                </select>
              </div>

              <div className="formrow">
                <label className="font-bold text-xs text-slate-800 uppercase tracking-wider">Movement Type</label>
                <select
                  value={movementType}
                  disabled={!!activeJourney}
                  onChange={(e) => handleMovementTypeChange(e.target.value)}
                  className="font-semibold text-xs rounded-lg"
                >
                  <option>Official Work</option>
                  <option>Inter-site Transfer</option>
                  <option>Lunch</option>
                  <option>Medical</option>
                  <option>Personal</option>
                  <option>Other</option>
                </select>
              </div>

              <div className="formrow">
                <label className="font-bold text-xs text-slate-800 uppercase tracking-wider">Source / Destination</label>
                <select
                  value={destSite}
                  disabled={!!activeJourney}
                  onChange={(e) => setDestSite(e.target.value)}
                  className="font-semibold text-xs rounded-lg"
                >
                  <option>{sourceSite} → Outside premises</option>
                  <option>Site 1 → Site 2</option>
                  <option>Site 2 → Site 1</option>
                  <option>{sourceSite} → {sourceSite}</option>
                </select>
              </div>

              <div className="formrow">
                <label className="font-bold text-xs text-slate-800 uppercase tracking-wider">Reason / Remark</label>
                <textarea
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder={activeJourney ? 'Optional return remark' : 'Mandatory except for Green-Pass Official Work or Inter-site'}
                  className="text-xs rounded-lg"
                  rows={2}
                />
              </div>

              <div className="pt-3">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleRecordMovement}
                  className="btn w-full justify-center text-sm py-3 font-extrabold bg-[#0f2537] hover:bg-slate-800 shadow-md"
                >
                  <span>{action === 'OUT' ? 'Record OUT Departure' : `Record IN Return (${activeJourney ? activeJourney.elapsedMins + ' min' : ''})`}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Main Panel: Today's Live Gate Movements Feed Table */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-4 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <ArrowRightLeft className="w-5 h-5 text-blue-600" />
              <div>
                <h3 className="text-base font-extrabold text-slate-900">Live Gate Movements Feed (Today)</h3>
                <p className="text-xs text-slate-500 font-medium">Real-time kiosk activity log with 1-click Quick Actions</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="bg-blue-50 text-blue-700 text-xs px-3 py-1 rounded-full font-extrabold border border-blue-200">
                {todayMovements.length} movements logged
              </span>
              <button
                type="button"
                onClick={fetchTodayMovements}
                className="btn alt text-xs font-bold border-slate-300"
                title="Refresh Live Feed"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Refresh</span>
              </button>
            </div>
          </div>

          {/* Unified Table styled like Security Control Tower Live Feed */}
          <div className="overflow-x-auto rounded-xl border border-slate-200 shadow-xs">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-100 text-[11px] font-extrabold text-slate-700 uppercase tracking-wider border-b border-slate-200">
                  <th className="p-3">Category</th>
                  <th className="p-3">ID / Code</th>
                  <th className="p-3">Person Name & Detail</th>
                  <th className="p-3">Movement Type</th>
                  <th className="p-3">From Gate</th>
                  <th className="p-3">Destination</th>
                  <th className="p-3">Date & Time</th>
                  <th className="p-3">Elapsed</th>
                  <th className="p-3">Status / RAG</th>
                  <th className="p-3 text-right">Quick Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {todayMovements.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="text-center py-8 text-slate-400 font-medium">
                      No kiosk movements recorded today yet. Scan a barcode or search employee ID to record entry/exit.
                    </td>
                  </tr>
                ) : (
                  todayMovements.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-3">
                        <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase border bg-blue-50 text-blue-800 border-blue-200">
                          {item.category}
                        </span>
                      </td>

                      <td className="p-3 font-bold text-slate-900 font-mono text-xs">{item.code}</td>

                      <td className="p-3">
                        <div className="font-bold text-slate-900">{item.name}</div>
                        <div className="text-[11px] text-slate-500 font-medium">{item.subtext}</div>
                      </td>

                      <td className="p-3 font-semibold text-slate-800">{item.movementType}</td>
                      <td className="p-3 text-slate-600 font-medium">{item.source}</td>
                      <td className="p-3 text-slate-600 font-medium">{item.destination}</td>
                      <td className="p-3 font-bold text-slate-800 text-xs">{formatDateTimeShort(item.outTime)}</td>
                      <td className="p-3 font-bold text-slate-800 text-xs">
                        {item.inTime ? `${item.elapsedMins} min` : `${item.elapsedMins} min (active)`}
                      </td>

                      <td className="p-3">
                        <span className={`inline-block px-2.5 py-1 rounded-full text-[11px] font-bold border ${item.badgeClass || 'bg-slate-100 text-slate-700'}`}>
                          {item.ragLabel}
                        </span>
                      </td>

                      <td className="p-3 text-right">
                        {item.actionType === 'CLOCK_RETURN' ? (
                          <button
                            type="button"
                            onClick={() => handleQuickClockReturn(item.code)}
                            className="btn text-xs px-2.5 py-1 flex items-center gap-1 bg-blue-600 hover:bg-blue-700 text-white font-bold ml-auto shadow-xs"
                            title="1-click clock return IN for this worker"
                          >
                            <Clock className="w-3.5 h-3.5" />
                            <span>Clock Return</span>
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Done
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </Shell>
  );
}
