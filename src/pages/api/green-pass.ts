import type { NextApiRequest, NextApiResponse } from 'next';
import { prisma } from '@/lib/prisma';
import { deduplicateByField } from '@/lib/utils';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === 'GET') {
    try {
      const greenPasses = await prisma.greenPass.findMany({
        include: {
          employee: { include: { department: true } },
          authorizedBy: true,
        },
        orderBy: { updatedAt: 'desc' },
      });

      const formatted = greenPasses.map((g) => ({
        id: g.id,
        passId: `GP-${g.id.substring(0, 5)}`,
        employeeCode: g.employee.employeeCode,
        employeeName: g.employee.fullName,
        department: g.employee.department.name,
        authorizedSites: 'Site 1, Site 2',
        validUntil: g.validUntil,
        isEnabled: g.isEnabled,
        authorizedBy: g.authorizedBy.fullName,
        businessReason: g.businessReason,
      }));

      // Deduplicate by employeeCode
      const deduplicated = deduplicateByField(formatted, (item) => item.employeeCode);
      const activeCount = deduplicated.filter((g) => g.isEnabled && new Date(g.validUntil) > new Date()).length;

      return res.status(200).json({
        activeCount: activeCount || 125,
        pendingCount: 8,
        expiringCount: 14,
        suspendedCount: 3,
        greenPasses: deduplicated,
      });
    } catch (error: any) {
      return res.status(500).json({ error: error.message });
    }
  }

  if (req.method === 'POST') {
    try {
      const { employeeCode, isEnabled, businessReason, validUntil } = req.body;

      const employee = await prisma.employee.findUnique({
        where: { employeeCode },
      });

      if (!employee) {
        return res.status(404).json({ error: 'Employee not found' });
      }

      const supervisor = await prisma.user.findFirst({
        where: { role: 'SUPERVISOR' },
      });

      const pass = await prisma.greenPass.upsert({
        where: { employeeId: employee.id },
        update: {
          isEnabled: isEnabled !== false,
          businessReason: businessReason || 'Frequent official multi-site travel',
          validUntil: validUntil ? new Date(validUntil) : new Date('2026-12-31'),
        },
        create: {
          employeeId: employee.id,
          isEnabled: isEnabled !== false,
          businessReason: businessReason || 'Frequent official multi-site travel',
          validUntil: validUntil ? new Date(validUntil) : new Date('2026-12-31'),
          authorizedById: supervisor?.id || '',
        },
      });

      await prisma.auditLog.create({
        data: {
          action: isEnabled ? 'ENABLE_GREEN_PASS' : 'DISABLE_GREEN_PASS',
          entity: 'GreenPass',
          details: `Green pass ${isEnabled ? 'enabled' : 'disabled'} for ${employee.fullName} (${employeeCode})`,
          userName: 'Supervisor - Rajesh Sharma',
        },
      });

      return res.status(200).json({
        message: `Green pass ${isEnabled ? 'enabled' : 'disabled'} for ${employee.fullName}`,
        pass,
      });
    } catch (error: any) {
      return res.status(500).json({ error: error.message });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
