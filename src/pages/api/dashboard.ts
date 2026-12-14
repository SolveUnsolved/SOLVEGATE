import type { NextApiRequest, NextApiResponse } from 'next';
import { prisma } from '@/lib/prisma';
import { calculateRagStatus, calculateElapsedMins, getDateFilterRange } from '@/lib/utils';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    const { site, dateFilter, customDate } = req.query;

    // Filter site
    let siteFilter = {};
    if (site && site !== 'All Sites') {
      siteFilter = { sourceSite: { name: site as string } };
    }

    // Date range filter
    const range = getDateFilterRange(dateFilter as string, customDate as string);
    const dateQuery = range ? { gte: range.start, lte: range.end } : undefined;

    // 1. Fetch Employee Movements
    const employeeMovements = await prisma.movement.findMany({
      where: {
        ...siteFilter,
        ...(dateQuery
          ? {
              OR: [
                { outTime: dateQuery },
                { inTime: dateQuery },
                { status: 'IN_TRANSIT' },
              ],
            }
          : {}),
        status: { in: ['IN_TRANSIT', 'INSIDE', 'OVERRUN', 'COMPLETED'] },
      },
      include: {
        employee: { include: { department: true } },
        sourceSite: true,
      },
      orderBy: { outTime: 'desc' },
      take: 100,
    });

    // 2. Fetch Visitors
    const visitorPasses = await prisma.visitorPass.findMany({
      where: {
        ...(dateQuery ? { checkInTime: dateQuery } : {}),
      },
      include: {
        visitor: true,
        host: true,
      },
      orderBy: { checkInTime: 'desc' },
      take: 50,
    });

    // 3. Fetch Contractors
    const contractorMovements = await prisma.contractorMovement.findMany({
      where: {
        ...(dateQuery ? { inTime: dateQuery } : {}),
      },
      include: {
        person: { include: { company: true } },
        sponsor: true,
      },
      orderBy: { inTime: 'desc' },
      take: 50,
    });

    // Formatter - Employees
    const formattedEmployees = employeeMovements.map((m) => {
      const elapsed = calculateElapsedMins(m.outTime, m.inTime);
      const rag = calculateRagStatus(m.movementType, m.outTime, m.inTime);
      let label = rag.label;
      if (m.status === 'COMPLETED' && rag.status === 'GREEN') label = 'Normal (Returned)';

      return {
        id: m.id,
        category: 'Employee',
        code: m.employee.employeeCode,
        name: m.employee.fullName,
        subtext: m.employee.department.name,
        movementType: m.movementType,
        source: m.sourceSite.name,
        destination: m.destSiteName || 'Outside premises',
        outTime: m.outTime,
        inTime: m.inTime,
        elapsedMins: elapsed,
        status: m.status,
        ragStatus: rag.status,
        ragLabel: label,
        badgeClass: rag.badgeClass,
        actionType: m.inTime ? 'COMPLETED' : 'CLOCK_RETURN',
      };
    });

    // Formatter - Visitors
    const formattedVisitors = visitorPasses.map((v) => {
      const elapsed = calculateElapsedMins(v.checkInTime, v.checkOutTime);
      const isOverdue = (v.status === 'INSIDE' || v.status === 'OVERDUE') && elapsed > 180 && !v.checkOutTime;
      const ragStatus = isOverdue ? 'RED' : v.status === 'INSIDE' ? 'GREEN' : 'GREEN';
      const ragLabel = isOverdue ? 'Exit Overdue' : v.status === 'INSIDE' ? 'Inside' : 'Checked Out';
      const badgeClass = isOverdue
        ? 'bg-red-100 text-red-800 border-red-300'
        : v.status === 'INSIDE'
        ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
        : 'bg-slate-100 text-slate-700 border-slate-300';

      const groupSub = v.accompanyingCount > 0
        ? `${v.visitor.companyName} (Group of ${v.totalGroupSize})`
        : v.visitor.companyName;

      return {
        id: v.id,
        category: 'Visitor',
        code: v.passNumber,
        name: v.visitor.fullName,
        subtext: groupSub,
        movementType: `Visitor (${v.purpose})`,
        source: 'Main Gate',
        destination: `Host: ${v.host.fullName}`,
        outTime: v.checkInTime,
        inTime: v.checkOutTime,
        elapsedMins: elapsed,
        status: v.status,
        ragStatus,
        ragLabel,
        badgeClass,
        actionType: v.checkOutTime ? 'COMPLETED' : 'VISITOR_CHECKOUT',
      };
    });

    // Formatter - Contractors
    const formattedContractors = contractorMovements.map((c) => {
      const elapsed = calculateElapsedMins(c.inTime, c.outTime);
      return {
        id: c.id,
        category: 'Contractor',
        code: c.person.personCode,
        name: c.person.fullName,
        subtext: c.person.company.companyName,
        movementType: `Contractor (${c.workArea})`,
        source: 'Main Gate',
        destination: `Sponsor: ${c.sponsor.fullName}`,
        outTime: c.inTime,
        inTime: c.outTime,
        elapsedMins: elapsed,
        status: c.status,
        ragStatus: c.status === 'INSIDE' ? 'GREEN' : 'GREEN',
        ragLabel: c.status === 'INSIDE' ? 'Inside' : 'Exited',
        badgeClass: c.status === 'INSIDE' ? 'bg-emerald-100 text-emerald-800 border-emerald-300' : 'bg-slate-100 text-slate-700 border-slate-300',
        actionType: c.outTime ? 'COMPLETED' : 'CONTRACTOR_EXIT',
      };
    });

    // Combine & sort by latest activity timestamp (inTime or outTime) desc
    const combinedMovements = [...formattedEmployees, ...formattedVisitors, ...formattedContractors]
      .sort((a, b) => {
        const timeA = Math.max(new Date(a.inTime || 0).getTime(), new Date(a.outTime).getTime());
        const timeB = Math.max(new Date(b.inTime || 0).getTime(), new Date(b.outTime).getTime());
        return timeB - timeA;
      });

    // Deduplicate by movement ID (ensures unique movement transactions, preserving all daily trips per worker)
    const seenIds = new Set<string>();
    const deduplicatedMovements: typeof combinedMovements = [];

    for (const item of combinedMovements) {
      if (!seenIds.has(item.id)) {
        seenIds.add(item.id);
        deduplicatedMovements.push(item);
      }
    }

    // 5. Calculate Tile Counts Directly from Deduplicated Active Population
    const betweenSitesCount = deduplicatedMovements.filter(
      (m) => m.category === 'Employee' && m.movementType === 'Inter-site Transfer' && m.status === 'IN_TRANSIT' && !m.inTime
    ).length;

    const outsideCount = deduplicatedMovements.filter(
      (m) => m.category === 'Employee' && m.status === 'IN_TRANSIT' && !m.inTime
    ).length;

    // Delayed Returns calculation: Employee Mid-Shift Return Overruns ONLY (Excludes Visitors!)
    const isLiveToday = !dateFilter || dateFilter === 'today';
    const delayedReturnsCount = deduplicatedMovements.filter((m) => {
      if (m.category !== 'Employee') return false; // Strictly Employees ONLY!
      if (isLiveToday) {
        return !m.inTime && (m.ragStatus === 'AMBER' || m.ragStatus === 'RED' || m.status === 'OVERDUE' || m.status === 'OVERRUN');
      }
      return m.ragStatus === 'AMBER' || m.ragStatus === 'RED' || m.status === 'OVERDUE' || m.status === 'OVERRUN';
    }).length;

    const visitorsInsideCount = deduplicatedMovements.filter(
      (m) => m.category === 'Visitor' && (m.status === 'INSIDE' || m.status === 'OVERDUE') && !m.inTime
    ).length;

    const contractorsInsideCount = deduplicatedMovements.filter(
      (m) => m.category === 'Contractor' && m.status === 'INSIDE' && !m.inTime
    ).length;

    // Deduplicated Missing ID pending requests (count distinct employeeId)
    const pendingRequests = await prisma.missingIdRequest.findMany({
      where: { status: 'PENDING' },
      select: { employeeId: true },
    });
    const missingIdPendingCount = new Set(pendingRequests.map((r) => r.employeeId)).size;

    const site1Count = await prisma.employee.count({ where: { homeSite: { name: 'Site 1' } } });
    const site2Count = await prisma.employee.count({ where: { homeSite: { name: 'Site 2' } } });

    // Active Green Passes count
    const activeGreenPassCount = await prisma.greenPass.count({
      where: {
        isEnabled: true,
        validUntil: { gte: new Date() },
      },
    });

    return res.status(200).json({
      site1Count: site1Count || 1245,
      site2Count: site2Count || 684,
      betweenSitesCount,
      outsideCount,
      delayedReturnsCount,
      missingIdPendingCount,
      activeGreenPassCount,
      visitorsInsideCount,
      contractorsInsideCount,
      movements: deduplicatedMovements.slice(0, 100),
    });
  } catch (error: any) {
    console.error('Dashboard API Error:', error);
    return res.status(500).json({ error: error.message });
  }
}
