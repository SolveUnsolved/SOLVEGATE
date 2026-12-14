import type { NextApiRequest, NextApiResponse } from 'next';
import { prisma } from '@/lib/prisma';
import { calculateElapsedMins, calculateRagStatus, deduplicateByField } from '@/lib/utils';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === 'GET') {
    try {
      const activeMovements = await prisma.movement.findMany({
        where: {
          status: { in: ['IN_TRANSIT', 'OVERRUN'] },
        },
        include: {
          employee: { include: { department: true } },
          sourceSite: true,
        },
        orderBy: { outTime: 'desc' },
      });

      const rawExceptions: any[] = [];
      let highCount = 0;

      activeMovements.forEach((m) => {
        const elapsed = calculateElapsedMins(m.outTime);
        const rag = calculateRagStatus(m.movementType, m.outTime);

        if (rag.status === 'RED' || rag.status === 'AMBER') {
          if (rag.status === 'RED') highCount++;
          rawExceptions.push({
            id: `X-${m.id.substring(0, 5)}`,
            movementId: m.id,
            personCode: m.employee.employeeCode,
            personName: m.employee.fullName,
            exceptionType: rag.status === 'RED' ? 'Outside duration limit' : 'Lunch duration overrun',
            site: m.sourceSite.name,
            raisedTime: m.outTime,
            elapsedMins: elapsed,
            owner: 'Security A',
            slaMins: 30,
            severity: rag.status,
          });
        }
      });

      const exceptions = deduplicateByField(rawExceptions, (item) => item.personCode);

      return res.status(200).json({
        openCount: exceptions.length,
        highCount,
        technicalCount: 2,
        awaitingCount: 4,
        exceptions,
      });
    } catch (error: any) {
      return res.status(500).json({ error: error.message });
    }
  }

  if (req.method === 'POST') {
    try {
      const { exceptionId, action, justification, operatorName } = req.body;

      if (action === 'ACKNOWLEDGE') {
        await prisma.auditLog.create({
          data: {
            action: 'ACKNOWLEDGE_EXCEPTION',
            entity: 'Exception',
            details: `Supervisor acknowledged exception ${exceptionId}`,
            userName: operatorName || 'Supervisor - Rajesh Sharma',
          },
        });
        return res.status(200).json({ message: `Exception ${exceptionId} acknowledged` });
      }

      if (action === 'RESOLVE') {
        const rawId = (exceptionId || '').replace('X-', '');
        const movement = await prisma.movement.findFirst({
          where: { id: { contains: rawId } },
        });

        if (movement) {
          await prisma.movement.update({
            where: { id: movement.id },
            data: {
              reason: `[Exception Resolved]: ${justification || 'Supervisor justified'}`,
            },
          });
        }

        await prisma.auditLog.create({
          data: {
            action: 'RESOLVE_EXCEPTION',
            entity: 'Exception',
            details: `Resolved exception ${exceptionId}: ${justification || 'Approved delay'}`,
            userName: operatorName || 'Supervisor - Rajesh Sharma',
          },
        });

        return res.status(200).json({ message: `Exception ${exceptionId} resolved and audit logged` });
      }

      return res.status(400).json({ error: 'Invalid action' });
    } catch (error: any) {
      return res.status(500).json({ error: error.message });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
