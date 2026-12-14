import type { NextApiRequest, NextApiResponse } from 'next';
import { prisma } from '@/lib/prisma';
import { deduplicateByField } from '@/lib/utils';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === 'GET') {
    try {
      const openEntries = await prisma.movement.findMany({
        where: { status: 'IN_TRANSIT' },
        include: { employee: { include: { department: true } } },
        orderBy: { outTime: 'asc' },
      });

      const formatted = openEntries.map((m) => ({
        id: m.id,
        entryCode: `M-${m.id.substring(0, 5)}`,
        employeeCode: m.employee.employeeCode,
        employeeName: m.employee.fullName,
        department: m.employee.department.name,
        movementType: m.movementType,
        outTime: m.outTime,
        status: 'Open Entry',
      }));

      // Deduplicate by employeeCode so each worker appears ONCE
      const deduplicated = deduplicateByField(formatted, (item) => item.employeeCode);

      return res.status(200).json(deduplicated);
    } catch (error: any) {
      return res.status(500).json({ error: error.message });
    }
  }

  if (req.method === 'POST') {
    try {
      const { movementId, closureReason } = req.body;

      if (!movementId || !closureReason) {
        return res.status(400).json({ error: 'Movement ID and Closure Reason are required' });
      }

      const updated = await prisma.movement.update({
        where: { id: movementId },
        data: {
          inTime: new Date(),
          status: 'COMPLETED',
          reason: `[HR Regularized]: ${closureReason}`,
        },
        include: { employee: true },
      });

      await prisma.auditLog.create({
        data: {
          action: 'HR_REGULARIZATION_CLOSURE',
          entity: 'Movement',
          details: `HR closed forgotten entry for ${updated.employee.fullName} (${updated.employee.employeeCode}) - Reason: ${closureReason}`,
          userName: 'HR Manager - Amit Varma',
        },
      });

      return res.status(200).json({
        message: `Forgotten entry closed for ${updated.employee.fullName} and audit logged`,
        updated,
      });
    } catch (error: any) {
      return res.status(500).json({ error: error.message });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
