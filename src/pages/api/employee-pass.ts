import type { NextApiRequest, NextApiResponse } from 'next';
import { prisma } from '@/lib/prisma';
import { formatDateTimeShort } from '@/lib/utils';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === 'GET') {
    try {
      const passes = await prisma.movement.findMany({
        where: {
          movementType: { in: ['Official Work', 'Personal', 'Medical', 'Inter-site Transfer', 'Other'] },
        },
        include: {
          employee: { include: { department: true } },
          sourceSite: true,
        },
        orderBy: { outTime: 'desc' },
        take: 30,
      });

      const formatted = passes.map((p) => ({
        id: p.id,
        passNo: `EP-${p.id.substring(0, 6).toUpperCase()}`,
        employeeCode: p.employee.employeeCode,
        employeeName: p.employee.fullName,
        department: p.employee.department.name,
        reason: p.movementType,
        sourceSite: p.sourceSite.name,
        remark: p.reason || 'Approved official out-pass',
        issuedBy: p.operatorName || 'Gate Operator - Rahul Kumar',
        issueTime: formatDateTimeShort(p.outTime),
        status: p.inTime ? 'Completed' : 'Active Out-Pass',
      }));

      return res.status(200).json(formatted);
    } catch (error: any) {
      return res.status(500).json({ error: error.message });
    }
  }

  if (req.method === 'POST') {
    try {
      const { employeeCode, reason, sourceSite, remark, operatorName } = req.body;

      if (!employeeCode) {
        return res.status(400).json({ error: 'Employee ID or Code is required' });
      }

      const employee = await prisma.employee.findFirst({
        where: {
          OR: [
            { employeeCode: { equals: employeeCode.trim() } },
            { fullName: { contains: employeeCode.trim() } },
          ],
        },
        include: { department: true, homeSite: true },
      });

      if (!employee) {
        return res.status(404).json({ error: `Employee '${employeeCode}' not found` });
      }

      const siteObj = await prisma.site.findFirst({
        where: { name: { contains: sourceSite || 'Site 1' } },
      });

      const gateObj = await prisma.gate.findFirst({
        where: { siteId: siteObj?.id || '' },
      });

      const passNo = `EP-${Date.now().toString().substring(5)}`;
      const opName = operatorName || 'Gate Operator - Rahul Kumar';

      const movement = await prisma.movement.create({
        data: {
          employeeId: employee.id,
          sourceSiteId: siteObj?.id || employee.homeSiteId,
          outGateId: gateObj?.id || '',
          destSiteName: 'Outside premises',
          movementType: reason || 'Official Work',
          outTime: new Date(),
          reason: remark || 'Approved official out-pass',
          status: 'IN_TRANSIT',
          ragStatus: 'GREEN',
          operatorName: opName,
        },
      });

      await prisma.auditLog.create({
        data: {
          action: 'CREATE_EMPLOYEE_OUT_PASS',
          entity: 'EmployeePass',
          details: `Issued Out-Pass ${passNo} for ${employee.fullName} (${employee.employeeCode}) - Reason: ${reason}`,
          userName: opName,
        },
      });

      const issuedPass = {
        id: movement.id,
        passNo,
        employeeCode: employee.employeeCode,
        employeeName: employee.fullName,
        department: employee.department.name,
        reason: movement.movementType,
        sourceSite: siteObj?.name || 'Site 1',
        remark: movement.reason,
        issuedBy: opName,
        issueTime: new Date().toLocaleString(),
      };

      return res.status(200).json({
        message: `Employee Out-Pass ${passNo} created and persisted in database`,
        issuedPass,
      });
    } catch (error: any) {
      return res.status(500).json({ error: error.message });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
