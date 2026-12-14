import type { NextApiRequest, NextApiResponse } from 'next';
import { prisma } from '@/lib/prisma';
import { calculateElapsedMins, calculateRagStatus, getDateFilterRange } from '@/lib/utils';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    const { search, site, dateFilter, customDate } = req.query;

    let siteFilter = {};
    if (site && site !== 'All Sites') {
      siteFilter = { sourceSite: { name: site as string } };
    }

    // Date range filter
    const range = getDateFilterRange(dateFilter as string, customDate as string);
    const dateQuery = range ? { gte: range.start, lte: range.end } : undefined;

    // 1. Employee Movements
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
        ...(search
          ? {
              OR: [
                { employee: { employeeCode: { contains: search as string } } },
                { employee: { fullName: { contains: search as string } } },
              ],
            }
          : {}),
      },
      include: {
        employee: { include: { department: true } },
        sourceSite: true,
      },
      take: 50,
    });

    // 2. Visitors
    const visitorPasses = await prisma.visitorPass.findMany({
      where: {
        ...(dateQuery ? { checkInTime: dateQuery } : {}),
        ...(search
          ? {
              OR: [
                { passNumber: { contains: search as string } },
                { visitor: { fullName: { contains: search as string } } },
              ],
            }
          : {}),
      },
      include: {
        visitor: true,
        host: true,
      },
      orderBy: { checkInTime: 'desc' },
      take: 30,
    });

    // 3. Contractors
    const contractorMovements = await prisma.contractorMovement.findMany({
      where: {
        ...(dateQuery ? { inTime: dateQuery } : {}),
        ...(search
          ? {
              OR: [
                { person: { personCode: { contains: search as string } } },
                { person: { fullName: { contains: search as string } } },
              ],
            }
          : {}),
      },
      include: {
        person: { include: { company: true } },
        sponsor: true,
      },
      orderBy: { inTime: 'desc' },
      take: 30,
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
        status: m.status === 'IN_TRANSIT' ? 'In transit' : m.status,
        ragStatus: rag.status,
        ragLabel: label,
        badgeClass: rag.badgeClass,
        actionType: m.inTime ? 'COMPLETED' : 'CLOCK_RETURN',
      };
    });

    // Formatter - Visitors
    const formattedVisitors = visitorPasses.map((v) => {
      const elapsed = calculateElapsedMins(v.checkInTime, v.checkOutTime);
      const isOverdue = v.status === 'INSIDE' && elapsed > 180;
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
        actionType: v.status === 'INSIDE' ? 'VISITOR_CHECKOUT' : 'COMPLETED',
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
        actionType: c.status === 'INSIDE' ? 'CONTRACTOR_EXIT' : 'COMPLETED',
      };
    });

    // Combine & sort by latest activity timestamp (inTime or outTime) desc
    let combined = [...formattedEmployees, ...formattedVisitors, ...formattedContractors]
      .sort((a, b) => {
        const timeA = Math.max(new Date(a.inTime || 0).getTime(), new Date(a.outTime).getTime());
        const timeB = Math.max(new Date(b.inTime || 0).getTime(), new Date(b.outTime).getTime());
        return timeB - timeA;
      });

    // Deduplicate by movement ID (ensures unique movement transactions, preserving all daily trips per worker)
    const seenIds = new Set<string>();
    const deduplicated: typeof combined = [];

    for (const item of combined) {
      if (!seenIds.has(item.id)) {
        seenIds.add(item.id);
        deduplicated.push(item);
      }
    }

    return res.status(200).json(deduplicated);
  } catch (error: any) {
    console.error('Movements API Error:', error);
    return res.status(500).json({ error: error.message });
  }
}
