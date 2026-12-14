import type { NextApiRequest, NextApiResponse } from 'next';
import { prisma } from '@/lib/prisma';
import { deduplicateByField } from '@/lib/utils';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === 'GET') {
    try {
      const phones = await prisma.mobilePhone.findMany({
        include: {
          employee: { include: { department: true } },
          gate: true,
          hrUser: true,
        },
        orderBy: { createdAt: 'desc' },
      });

      const formatted = phones.map((p) => ({
        id: p.id,
        employeeCode: p.employee.employeeCode,
        employeeName: p.employee.fullName,
        phoneDesc: p.phoneDesc,
        reason: p.reason,
        gateName: p.gate.name,
        submittedTime: p.createdAt,
        hrConfirmed: p.hrConfirmed,
        returnedAt: p.returnedAt,
        returnRemarks: p.returnRemarks || '-',
        status: p.returnedAt
          ? 'Returned to Worker'
          : p.hrConfirmed
          ? 'HR Confirmed (In Custody)'
          : 'Awaiting HR Receipt',
        hrUserName: p.hrUser?.fullName || '-',
      }));

      // Deduplicate by employeeCode so each worker appears ONCE with their latest phone entry
      const deduplicated = deduplicateByField(formatted, (item) => item.employeeCode);

      return res.status(200).json(deduplicated);
    } catch (error: any) {
      return res.status(500).json({ error: error.message });
    }
  }

  if (req.method === 'POST') {
    try {
      const { employeeCode, phoneDesc, reason, action, phoneId, returnRemarks } = req.body;

      if (action === 'RETURN_PHONE') {
        const updated = await prisma.mobilePhone.update({
          where: { id: phoneId },
          data: {
            returnedAt: new Date(),
            returnRemarks: returnRemarks || 'Handed back upon gate exit',
          },
          include: { employee: true },
        });

        await prisma.auditLog.create({
          data: {
            action: 'RETURN_PHONE_TO_WORKER',
            entity: 'MobilePhone',
            details: `Phone returned to worker ${updated.employee.fullName} upon gate exit`,
            userName: 'Gate Operator - Rahul Kumar',
          },
        });

        return res.status(200).json({ message: `Phone returned to employee ${updated.employee.fullName}` });
      }

      if (action === 'CONFIRM_HR') {
        const hrUser = await prisma.user.findFirst({ where: { role: 'HR' } });

        const updated = await prisma.mobilePhone.update({
          where: { id: phoneId },
          data: {
            hrConfirmed: true,
            hrUserId: hrUser?.id,
          },
          include: { employee: true },
        });

        await prisma.auditLog.create({
          data: {
            action: 'HR_CONFIRM_PHONE_RECEIPT',
            entity: 'MobilePhone',
            details: `HR confirmed receipt of phone for ${updated.employee.fullName}`,
            userName: 'HR Manager - Amit Varma',
          },
        });

        return res.status(200).json({ message: 'HR receipt confirmed and audit logged' });
      }

      // Submit Phone at Gate
      const employee = await prisma.employee.findUnique({
        where: { employeeCode },
      });

      if (!employee) {
        return res.status(404).json({ error: 'Employee not found' });
      }

      const gate = await prisma.gate.findFirst({
        where: { name: { contains: 'Main Gate' } },
      });

      const phone = await prisma.mobilePhone.create({
        data: {
          employeeId: employee.id,
          gateId: gate?.id || '',
          phoneDesc,
          reason: reason || 'Restricted area policy',
          hrConfirmed: false,
        },
      });

      await prisma.auditLog.create({
        data: {
          action: 'GATE_SUBMIT_PHONE',
          entity: 'MobilePhone',
          details: `Phone confiscated at gate for ${employee.fullName} (${phoneDesc})`,
          userName: 'Gate Operator - Rahul Kumar',
        },
      });

      return res.status(200).json({
        message: `Phone recorded for ${employee.fullName} and submitted to HR queue`,
        phone,
      });
    } catch (error: any) {
      return res.status(500).json({ error: error.message });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
