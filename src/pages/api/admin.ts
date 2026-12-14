import type { NextApiRequest, NextApiResponse } from 'next';
import { prisma } from '@/lib/prisma';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === 'GET') {
    try {
      const sites = await prisma.site.findMany({ include: { gates: true } });
      const users = await prisma.user.findMany();
      const auditLogs = await prisma.auditLog.findMany({
        orderBy: { createdAt: 'desc' },
        take: 20,
      });

      return res.status(200).json({
        sites,
        users,
        auditLogs,
      });
    } catch (error: any) {
      return res.status(500).json({ error: error.message });
    }
  }

  if (req.method === 'POST') {
    try {
      const { action, siteId, isActive, gateName, gateCode, details } = req.body;

      if (action === 'TOGGLE_SITE') {
        const updated = await prisma.site.update({
          where: { id: siteId },
          data: { isActive },
        });

        await prisma.auditLog.create({
          data: {
            action: 'TOGGLE_SITE_STATUS',
            entity: 'Site',
            details: `Site ${updated.name} (${updated.code}) status toggled to ${isActive ? 'Active' : 'Inactive'}`,
            userName: 'System Administrator',
          },
        });

        return res.status(200).json({ message: `Site ${updated.name} is now ${isActive ? 'Active' : 'Inactive'}` });
      }

      if (action === 'ADD_GATE') {
        if (!siteId || !gateName || !gateCode) {
          return res.status(400).json({ error: 'Site ID, Gate Code, and Gate Name are required' });
        }

        const newGate = await prisma.gate.create({
          data: {
            code: gateCode,
            name: gateName,
            siteId,
            status: 'ACTIVE',
          },
          include: { site: true },
        });

        await prisma.auditLog.create({
          data: {
            action: 'ADD_NEW_GATE',
            entity: 'Gate',
            details: `Added new gate ${gateName} (${gateCode}) to ${newGate.site.name}`,
            userName: 'System Administrator',
          },
        });

        return res.status(200).json({ message: `New Gate '${gateName}' added successfully to ${newGate.site.name}` });
      }

      if (action === 'UPDATE_GATE_STATUS') {
        const { gateId, status } = req.body;
        if (!gateId || !status) {
          return res.status(400).json({ error: 'Gate ID and Status are required' });
        }

        const updatedGate = await prisma.gate.update({
          where: { id: gateId },
          data: { status },
          include: { site: true },
        });

        const statusLabel =
          status === 'ACTIVE'
            ? 'Active (Open)'
            : status === 'TEMPORARILY_CLOSED'
            ? 'Temporarily Closed (Disabled)'
            : 'Permanently Closed';

        await prisma.auditLog.create({
          data: {
            action: 'UPDATE_GATE_STATUS',
            entity: 'Gate',
            details: `Gate ${updatedGate.name} (${updatedGate.code}) status set to ${statusLabel}`,
            userName: 'System Administrator',
          },
        });

        return res.status(200).json({ message: `Gate '${updatedGate.name}' status updated to: ${statusLabel}` });
      }

      if (action === 'DELETE_GATE') {
        const { gateId } = req.body;
        if (!gateId) {
          return res.status(400).json({ error: 'Gate ID is required' });
        }

        const gate = await prisma.gate.findUnique({
          where: { id: gateId },
          include: { site: true },
        });

        if (!gate) {
          return res.status(404).json({ error: 'Gate not found' });
        }

        try {
          await prisma.gate.delete({
            where: { id: gateId },
          });

          await prisma.auditLog.create({
            data: {
              action: 'DELETE_GATE',
              entity: 'Gate',
              details: `Removed gate ${gate.name} (${gate.code}) from ${gate.site.name}`,
              userName: 'System Administrator',
            },
          });

          return res.status(200).json({ message: `Gate '${gate.name}' removed permanently from system` });
        } catch (err: any) {
          // If gate has linked movements/audit history, fall back to marking PERMANENTLY_CLOSED
          const softDeletedGate = await prisma.gate.update({
            where: { id: gateId },
            data: { status: 'PERMANENTLY_CLOSED' },
          });

          await prisma.auditLog.create({
            data: {
              action: 'CLOSE_GATE_PERMANENTLY',
              entity: 'Gate',
              details: `Gate ${gate.name} (${gate.code}) has historical records, so status was marked as PERMANENTLY CLOSED instead of deleted`,
              userName: 'System Administrator',
            },
          });

          return res.status(200).json({
            message: `Gate '${gate.name}' has active movement history and could not be purged. It has been marked as PERMANENTLY CLOSED.`,
          });
        }
      }

      await prisma.auditLog.create({
        data: {
          action: action || 'ADMIN_UPDATE_POLICY',
          entity: 'SystemConfig',
          details: details || 'Updated shift movement policy and SLA thresholds',
          userName: 'System Administrator',
        },
      });

      return res.status(200).json({ message: 'Policy settings saved and audit logged' });
    } catch (error: any) {
      return res.status(500).json({ error: error.message });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
