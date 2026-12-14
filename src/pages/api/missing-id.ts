import type { NextApiRequest, NextApiResponse } from 'next';
import { prisma } from '@/lib/prisma';
import { deduplicateByField } from '@/lib/utils';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === 'GET') {
    try {
      const requests = await prisma.missingIdRequest.findMany({
        include: {
          employee: { include: { department: true } },
          gate: true,
          approver: true,
        },
        orderBy: { createdAt: 'desc' },
      });

      const formatted = requests.map((r) => ({
        id: r.id,
        requestId: `MID-${r.id.substring(0, 5)}`,
        employeeCode: r.employee.employeeCode,
        employeeName: r.employee.fullName,
        department: r.employee.department.name,
        reason: r.reason,
        gateName: r.gate.name,
        requestedTime: r.createdAt,
        status: r.status,
        approverName: r.approver?.fullName || '-',
      }));

      const deduplicated = deduplicateByField(formatted, (item) => item.employeeCode);

      return res.status(200).json(deduplicated);
    } catch (error: any) {
      return res.status(500).json({ error: error.message });
    }
  }

  if (req.method === 'POST') {
    try {
      const { requestId, action, approverName, employeeCode, reason, gateName, operatorName } = req.body;

      if (action === 'CREATE') {
        if (!employeeCode || !reason) {
          return res.status(400).json({ error: 'Employee Code and Reason are required' });
        }

        const employee = await prisma.employee.findFirst({
          where: {
            OR: [
              { employeeCode: { equals: employeeCode.trim() } },
              { fullName: { contains: employeeCode.trim() } },
            ],
          },
        });

        if (!employee) {
          return res.status(404).json({ error: `Employee '${employeeCode}' not found` });
        }

        const gate = (await prisma.gate.findFirst({
          where: { name: { contains: gateName || 'Main Gate' } },
        })) || (await prisma.gate.findFirst());

        const newRequest = await prisma.missingIdRequest.create({
          data: {
            employeeId: employee.id,
            gateId: gate!.id,
            reason: reason || 'Forgotten',
            status: 'PENDING',
          },
          include: { employee: true, gate: true },
        });

        await prisma.auditLog.create({
          data: {
            action: 'CREATE_MISSING_ID_REQUEST',
            entity: 'MissingIdRequest',
            details: `Missing ID request created for ${employee.fullName} (${employee.employeeCode}) - Reason: ${reason}`,
            userName: operatorName || 'Gate Operator - Rahul Kumar',
          },
        });

        return res.status(200).json({
          message: `Missing ID request submitted for ${employee.fullName} and sent to Approver Inbox`,
          newRequest,
        });
      }

      if (!requestId || !action) {
        return res.status(400).json({ error: 'Request ID and Action are required' });
      }

      const approver = await prisma.user.findFirst({
        where: { role: 'AUTHORISED_APPROVER' },
      });

      const updated = await prisma.missingIdRequest.update({
        where: { id: requestId },
        data: {
          status: action === 'APPROVE' ? 'APPROVED' : 'REJECTED',
          approverId: approver?.id,
          respondedAt: new Date(),
        },
        include: { employee: true },
      });

      await prisma.auditLog.create({
        data: {
          action: action === 'APPROVE' ? 'APPROVE_MISSING_ID' : 'REJECT_MISSING_ID',
          entity: 'MissingIdRequest',
          details: `Missing ID request ${action.toLowerCase()}d for ${updated.employee.fullName}`,
          userName: approverName || 'Authorised Approver - RS-01',
        },
      });

      return res.status(200).json({
        message: `Missing ID request ${action.toLowerCase()}d and audit logged`,
        updated,
      });
    } catch (error: any) {
      return res.status(500).json({ error: error.message });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
