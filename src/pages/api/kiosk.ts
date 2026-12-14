import type { NextApiRequest, NextApiResponse } from 'next';
import { prisma } from '@/lib/prisma';
import { calculateRagStatus, calculateElapsedMins, formatTime } from '@/lib/utils';

// Helper function to fetch today's kiosk movements formatted like the Live Gate Movements Feed
async function getTodayKioskMovements() {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  // Include movements departed today, returned today, or currently open (IN_TRANSIT) from previous days
  const movements = await prisma.movement.findMany({
    where: {
      OR: [
        { outTime: { gte: startOfDay } },
        { inTime: { gte: startOfDay } },
        { status: 'IN_TRANSIT' },
      ],
    },
    include: {
      employee: { include: { department: true } },
      sourceSite: true,
    },
    take: 50,
  });

  const formatted = movements.map((m) => {
    const elapsed = calculateElapsedMins(m.outTime, m.inTime);
    const rag = calculateRagStatus(m.movementType, m.outTime, m.inTime);
    let label = rag.label;
    if (m.status === 'COMPLETED' && rag.status === 'GREEN') label = 'Normal (Returned)';
    if (m.status === 'IN_TRANSIT') label = 'In transit';

    const latestTime = m.inTime ? new Date(m.inTime).getTime() : new Date(m.outTime).getTime();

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
      latestTime,
    };
  });

  return formatted.sort((a, b) => b.latestTime - a.latestTime);
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === 'GET') {
    try {
      const { search, log } = req.query;

      if (log === 'true' || !search) {
        const todayMovements = await getTodayKioskMovements();
        return res.status(200).json({ todayMovements });
      }

      const query = (search as string).trim();

      // Find employee
      const employee = await prisma.employee.findFirst({
        where: {
          OR: [
            { employeeCode: { equals: query } },
            { fullName: { contains: query } },
          ],
        },
        include: {
          department: true,
          homeSite: true,
          greenPass: true,
        },
      });

      if (!employee) {
        return res.status(404).json({ error: 'Employee not found' });
      }

      // Check active open movement
      const openMovement = await prisma.movement.findFirst({
        where: {
          employeeId: employee.id,
          status: 'IN_TRANSIT',
        },
        include: { sourceSite: true },
        orderBy: { outTime: 'desc' },
      });

      let activeJourney = null;
      if (openMovement) {
        const elapsed = calculateElapsedMins(openMovement.outTime);
        const rag = calculateRagStatus(openMovement.movementType, openMovement.outTime);
        activeJourney = {
          movementId: openMovement.id,
          movementType: openMovement.movementType,
          sourceSite: openMovement.sourceSite.name,
          destSiteName: openMovement.destSiteName,
          outTime: openMovement.outTime,
          elapsedMins: elapsed,
          ragStatus: rag.status,
          ragLabel: rag.label,
        };
      }

      // Check alcohol check result
      const lastAlcohol = await prisma.alcoholCheck.findFirst({
        where: { employeeId: employee.id },
        orderBy: { createdAt: 'desc' },
      });

      return res.status(200).json({
        employee: {
          id: employee.id,
          code: employee.employeeCode,
          name: employee.fullName,
          department: employee.department.name,
          homeSite: employee.homeSite.name,
          greenPassActive: employee.greenPass?.isEnabled && new Date(employee.greenPass.validUntil) > new Date(),
          alcoholResult: lastAlcohol?.result || 'Clear',
        },
        activeJourney,
      });
    } catch (error: any) {
      return res.status(500).json({ error: error.message });
    }
  }

  if (req.method === 'POST') {
    try {
      const {
        employeeId,
        action, // 'OUT' or 'IN'
        movementType,
        sourceSite,
        destSite,
        reason,
        operatorName,
      } = req.body;

      if (!employeeId || !action) {
        return res.status(400).json({ error: 'Employee ID and Action are required' });
      }

      const employee = await prisma.employee.findUnique({
        where: { id: employeeId },
        include: { department: true },
      });

      if (!employee) {
        return res.status(404).json({ error: 'Employee not found' });
      }

      // Find site & gate
      const siteObj = await prisma.site.findFirst({
        where: { name: { contains: sourceSite || 'Site 1' } },
      });

      const gateObj = await prisma.gate.findFirst({
        where: { siteId: siteObj?.id || '' },
      });

      let savedMovement: any = null;

      if (action === 'OUT') {
        // Single Open Movement Integrity Guard: Prevent duplicate OUT entries!
        const existingOpen = await prisma.movement.findFirst({
          where: {
            employeeId: employee.id,
            status: 'IN_TRANSIT',
          },
          orderBy: { outTime: 'desc' },
        });

        if (existingOpen) {
          return res.status(400).json({
            error: `Conflict: Employee ${employee.fullName} (${employee.employeeCode}) is already OUT (Departed at ${formatTime(existingOpen.outTime)} for ${existingOpen.movementType}). You must clock return IN before logging a new OUT departure.`,
          });
        }

        // Create OUT Movement
        savedMovement = await prisma.movement.create({
          data: {
            employeeId: employee.id,
            sourceSiteId: siteObj?.id || '',
            outGateId: gateObj?.id || '',
            destSiteName: destSite || 'Outside premises',
            movementType: movementType || 'Official Work',
            outTime: new Date(),
            reason: reason || 'Official work',
            status: 'IN_TRANSIT',
            ragStatus: 'GREEN',
            operatorName: operatorName || 'Rahul Kumar',
          },
        });

        // Audit Log
        await prisma.auditLog.create({
          data: {
            action: 'CREATE_OUT_MOVEMENT',
            entity: 'Movement',
            details: `Recorded OUT for ${employee.fullName} (${employee.employeeCode}) - ${movementType}`,
            userName: operatorName || 'Rahul Kumar',
          },
        });
      } else {
        // Clock IN Return
        const openMovement = await prisma.movement.findFirst({
          where: {
            employeeId: employee.id,
            status: 'IN_TRANSIT',
          },
          orderBy: { outTime: 'desc' },
        });

        if (!openMovement) {
          return res.status(400).json({ error: 'No active OUT movement found to clock return' });
        }

        const now = new Date();
        const duration = calculateElapsedMins(openMovement.outTime, now);
        const rag = calculateRagStatus(openMovement.movementType, openMovement.outTime, now);

        savedMovement = await prisma.movement.update({
          where: { id: openMovement.id },
          data: {
            inTime: now,
            inGateId: gateObj?.id || openMovement.outGateId,
            durationMins: duration,
            status: rag.status === 'GREEN' ? 'COMPLETED' : 'OVERRUN',
            ragStatus: rag.status,
          },
        });

        // Audit Log
        await prisma.auditLog.create({
          data: {
            action: 'RECORD_IN_RETURN',
            entity: 'Movement',
            details: `Recorded IN return for ${employee.fullName} (${duration} mins) - ${rag.label}`,
            userName: operatorName || 'Rahul Kumar',
          },
        });
      }

      // Format movement item for immediate UI return (matching Live Gate Movements Feed schema)
      const elapsed = calculateElapsedMins(savedMovement.outTime, savedMovement.inTime);
      const rag = calculateRagStatus(savedMovement.movementType, savedMovement.outTime, savedMovement.inTime);
      let label = rag.label;
      if (savedMovement.status === 'COMPLETED' && rag.status === 'GREEN') label = 'Normal (Returned)';
      if (savedMovement.status === 'IN_TRANSIT') label = 'In transit';

      const formattedMovement = {
        id: savedMovement.id,
        category: 'Employee',
        code: employee.employeeCode,
        name: employee.fullName,
        subtext: employee.department.name,
        movementType: savedMovement.movementType,
        source: siteObj?.name || 'Site 1',
        destination: savedMovement.destSiteName || 'Outside premises',
        outTime: savedMovement.outTime,
        inTime: savedMovement.inTime,
        elapsedMins: savedMovement.durationMins || elapsed,
        status: savedMovement.status,
        ragStatus: rag.status,
        ragLabel: label,
        badgeClass: rag.badgeClass,
        actionType: savedMovement.inTime ? 'COMPLETED' : 'CLOCK_RETURN',
      };

      return res.status(200).json({
        message: `${action === 'OUT' ? 'OUT Departure' : 'IN Return'} recorded for ${employee.fullName}`,
        movement: formattedMovement,
      });
    } catch (error: any) {
      console.error('Kiosk POST Error:', error);
      return res.status(500).json({ error: error.message });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
