import type { NextApiRequest, NextApiResponse } from 'next';
import { prisma } from '@/lib/prisma';
import { calculateElapsedMins, deduplicateByField } from '@/lib/utils';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === 'GET') {
    try {
      const { mobile } = req.query;

      // Returning visitor lookup by mobile number
      if (mobile) {
        const phone = (mobile as string).trim();
        const existingVisitor = await prisma.visitor.findFirst({
          where: { contactNo: { contains: phone } },
          include: {
            visits: {
              orderBy: { checkInTime: 'desc' },
              take: 1,
            },
          },
        });

        if (!existingVisitor) {
          return res.status(404).json({ message: 'No past visitor profile found for this mobile number' });
        }

        return res.status(200).json({
          found: true,
          visitor: {
            id: existingVisitor.id,
            fullName: existingVisitor.fullName,
            contactNo: existingVisitor.contactNo,
            companyName: existingVisitor.companyName,
            address: existingVisitor.address || '',
            lastVisitTime: existingVisitor.visits[0]?.checkInTime || null,
          },
        });
      }

      // Default Visitor List
      const visitorPasses = await prisma.visitorPass.findMany({
        include: {
          visitor: true,
          host: { include: { department: true } },
        },
        orderBy: { checkInTime: 'desc' },
      });

      const startOfToday = new Date();
      startOfToday.setHours(0, 0, 0, 0);

      let insideHeadcount = 0;
      let helmetsIssuedCount = 0;
      let overdueCount = 0;
      let visitsTodayCount = 0;

      const formatted = visitorPasses.map((vp) => {
        const elapsed = calculateElapsedMins(vp.checkInTime, vp.checkOutTime);
        const isInside = vp.status === 'INSIDE' || vp.status === 'OVERDUE';
        const isOverdue = isInside && elapsed > 180;

        if (isInside) {
          insideHeadcount += vp.totalGroupSize || 1;
          helmetsIssuedCount += vp.helmetQty || 0;
          if (isOverdue) {
            overdueCount += 1;
          }
        }

        const checkInDate = new Date(vp.checkInTime);
        if (checkInDate >= startOfToday) {
          visitsTodayCount += 1;
        }

        return {
          id: vp.id,
          passNumber: vp.passNumber,
          visitorName: vp.visitor.fullName,
          contactNo: vp.visitor.contactNo,
          companyName: vp.visitor.companyName,
          address: vp.visitor.address || '-',
          hostName: vp.host.fullName,
          purpose: vp.purpose,
          vehicleNo: vp.vehicleNo || '-',
          accompanyingCount: vp.accompanyingCount || 0,
          accompanyingNames: vp.accompanyingNames || '',
          totalGroupSize: vp.totalGroupSize || 1,
          helmetQty: vp.helmetQty,
          badgeNumber: vp.badgeNumber || 'B-01',
          isHelmetReturned: vp.isHelmetReturned,
          isBadgeReturned: vp.isBadgeReturned,
          exitRemarks: vp.exitRemarks || '-',
          checkInTime: vp.checkInTime,
          checkOutTime: vp.checkOutTime,
          elapsedMins: elapsed,
          status: isOverdue ? 'Exit overdue' : vp.status === 'INSIDE' ? 'Inside' : vp.status === 'PPE_EXCEPTION' ? 'PPE Exception' : 'Checked Out',
          statusClass: isOverdue ? 'text-red-700 bg-red-100' : vp.status === 'INSIDE' ? 'text-emerald-700 bg-emerald-100' : 'text-slate-600 bg-slate-100',
        };
      });

      // Deduplicate by passNumber
      const deduplicated = deduplicateByField(formatted, (item) => item.passNumber);

      return res.status(200).json({
        visitorsInsideCount: insideHeadcount,
        visitsTodayCount,
        helmetsIssuedCount,
        overdueCount,
        visitors: deduplicated,
      });
    } catch (error: any) {
      return res.status(500).json({ error: error.message });
    }
  }

  if (req.method === 'POST') {
    try {
      const { action } = req.body;

      if (action === 'CHECK_OUT') {
        const { passId, isHelmetReturned, isBadgeReturned, exitRemarks } = req.body;

        const ppeCleared = isHelmetReturned !== false && isBadgeReturned !== false;

        const updated = await prisma.visitorPass.update({
          where: { id: passId },
          data: {
            checkOutTime: new Date(),
            isHelmetReturned: isHelmetReturned !== false,
            isBadgeReturned: isBadgeReturned !== false,
            exitRemarks,
            status: ppeCleared ? 'CHECKED_OUT' : 'PPE_EXCEPTION',
          },
          include: { visitor: true },
        });

        await prisma.auditLog.create({
          data: {
            action: 'VISITOR_CHECK_OUT',
            entity: 'VisitorPass',
            details: `Group Visit ${updated.passNumber} (${updated.visitor.fullName} + ${updated.accompanyingCount}) checked out - PPE Cleared: ${ppeCleared ? 'Yes' : 'No'}`,
            userName: 'Gate Operator - Rahul Kumar',
          },
        });

        return res.status(200).json({
          message: ppeCleared
            ? `Group Visit (${updated.totalGroupSize} persons) checked out - All PPE Cleared`
            : `Group Visit (${updated.totalGroupSize} persons) checked out with PPE Exception`,
        });
      }

      // Create Visitor Pass
      const {
        visitorName,
        contactNo,
        companyName,
        address,
        hostCode,
        purpose,
        vehicleNo,
        accompanyingCount,
        accompanyingNames,
        helmetQty,
        badgeNumber,
      } = req.body;

      if (!visitorName || !contactNo || !companyName) {
        return res.status(400).json({ error: 'Visitor name, contact, and company are required' });
      }

      // Create or update visitor profile
      let visitor = await prisma.visitor.findFirst({
        where: { contactNo },
      });

      if (!visitor) {
        visitor = await prisma.visitor.create({
          data: { fullName: visitorName, contactNo, companyName, address },
        });
      } else {
        visitor = await prisma.visitor.update({
          where: { id: visitor.id },
          data: { fullName: visitorName, companyName, address },
        });
      }

      const host = await prisma.employee.findFirst({
        where: { OR: [{ employeeCode: hostCode }, { fullName: { contains: hostCode || 'Suresh' } }] },
      });

      const accCount = parseInt(accompanyingCount || '0', 10);
      const groupSize = 1 + accCount;
      const passNumber = `VIS-${Date.now().toString().substring(6)}`;

      const visitorPass = await prisma.visitorPass.create({
        data: {
          passNumber,
          visitorId: visitor.id,
          hostId: host?.id || (await prisma.employee.findFirst())!.id,
          purpose: purpose || 'Official Business',
          vehicleNo,
          accompanyingCount: accCount,
          accompanyingNames,
          totalGroupSize: groupSize,
          helmetQty: parseInt(helmetQty || String(groupSize), 10),
          badgeNumber: badgeNumber || `B-18..B-${17 + groupSize}`,
          checkInTime: new Date(),
          status: 'INSIDE',
        },
      });

      await prisma.auditLog.create({
        data: {
          action: 'CREATE_VISITOR_PASS',
          entity: 'VisitorPass',
          details: `Visitor pass ${passNumber} created for ${visitorName} + ${accCount} accompanying (Total Group Size: ${groupSize})`,
          userName: 'Gate Operator - Rahul Kumar',
        },
      });

      return res.status(200).json({
        message: `Group Visitor Pass ${passNumber} created for ${groupSize} persons (${visitorName} + ${accCount}) and checked in`,
        pass: visitorPass,
      });
    } catch (error: any) {
      return res.status(500).json({ error: error.message });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
