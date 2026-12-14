import type { NextApiRequest, NextApiResponse } from 'next';
import { prisma } from '@/lib/prisma';
import ExcelJS from 'exceljs';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    const { format, reportName } = req.query;

    if (format === 'pdf') {
      const movements = await prisma.movement.findMany({
        include: { employee: { include: { department: true } } },
        take: 100,
      });

      const title = (reportName as string) || 'Standard Report';

      const html = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>${title} - BFCL Gate Management</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif; padding: 24px; color: #0f172a; background: #fff; }
            .header { text-align: center; border-bottom: 2px solid #0f2537; padding-bottom: 12px; margin-bottom: 20px; }
            .header h1 { margin: 0; font-size: 18px; color: #0f2537; text-transform: uppercase; letter-spacing: 1px; }
            .header p { margin: 4px 0 0; font-size: 12px; color: #475569; }
            .meta { font-size: 11px; color: #64748b; margin-bottom: 16px; display: flex; justify-content: space-between; border-bottom: 1px solid #e2e8f0; padding-bottom: 8px; }
            table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 11px; }
            th { background: #0f2537; color: #ffffff; text-align: left; padding: 8px 10px; font-size: 10px; uppercase; letter-spacing: 0.5px; }
            td { padding: 8px 10px; border-bottom: 1px solid #e2e8f0; }
            tr:nth-child(even) { background: #f8fafc; }
            .badge { display: inline-block; padding: 2px 6px; border-radius: 4px; font-weight: bold; font-size: 10px; }
            .badge-green { background: #dcfce7; color: #166534; }
            .badge-amber { background: #fef3c7; color: #92400e; }
            .badge-red { background: #fee2e2; color: #991b1b; }
          </style>
          <script>
            window.onload = function() {
              setTimeout(function() { window.print(); }, 300);
            };
          </script>
        </head>
        <body>
          <div class="header">
            <h1>BIHAR FOUNDRY & CASTINGS LIMITED</h1>
            <p>Official Gate Workforce Management Standard Report: <b>${title}</b></p>
          </div>
          <div class="meta">
            <span>Report Target Scope: All Sites / Active Deployment</span>
            <span>Generated Timestamp: ${new Date().toLocaleString()}</span>
          </div>
          <table>
            <thead>
              <tr>
                <th>Code</th>
                <th>Employee Name</th>
                <th>Department</th>
                <th>Movement Type</th>
                <th>Out Time</th>
                <th>In Time</th>
                <th>Status / RAG</th>
              </tr>
            </thead>
            <tbody>
              ${movements.map(m => `
                <tr>
                  <td><b>${m.employee.employeeCode}</b></td>
                  <td>${m.employee.fullName}</td>
                  <td>${m.employee.department.name}</td>
                  <td>${m.movementType}</td>
                  <td>${new Date(m.outTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</td>
                  <td>${m.inTime ? new Date(m.inTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Active'}</td>
                  <td><span class="badge ${m.ragStatus === 'GREEN' ? 'badge-green' : m.ragStatus === 'AMBER' ? 'badge-amber' : 'badge-red'}">${m.ragStatus}</span></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </body>
        </html>
      `;

      res.setHeader('Content-Type', 'text/html');
      return res.status(200).send(html);
    }

    if (format === 'excel') {
      const workbook = new ExcelJS.Workbook();
      const sheet = workbook.addWorksheet('Standard Report');

      sheet.columns = [
        { header: 'Employee ID / Code', key: 'code', width: 18 },
        { header: 'Full Name', key: 'name', width: 25 },
        { header: 'Department', key: 'dept', width: 20 },
        { header: 'Movement Type', key: 'type', width: 20 },
        { header: 'Out Time', key: 'outTime', width: 20 },
        { header: 'In Time', key: 'inTime', width: 20 },
        { header: 'Duration (Mins)', key: 'duration', width: 15 },
        { header: 'Status / RAG', key: 'status', width: 15 },
      ];

      const movements = await prisma.movement.findMany({
        include: { employee: { include: { department: true } } },
        take: 100,
      });

      movements.forEach((m) => {
        sheet.addRow({
          code: m.employee.employeeCode,
          name: m.employee.fullName,
          dept: m.employee.department.name,
          type: m.movementType,
          outTime: m.outTime.toISOString(),
          inTime: m.inTime ? m.inTime.toISOString() : '-',
          duration: m.durationMins || '-',
          status: m.ragStatus,
        });
      });

      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="${reportName || 'Report'}_${Date.now()}.xlsx"`);

      await workbook.xlsx.write(res);
      return res.end();
    }

    // Default JSON report list
    const reportsList = [
      { id: 1, name: 'Employee movement / time outside', scope: 'Employee, department' },
      { id: 2, name: 'Inter-site movement / travel time', scope: 'Site, employee' },
      { id: 3, name: 'Lunch exceptions', scope: 'Employee, department' },
      { id: 4, name: 'Gate checks / green pass', scope: 'Alcohol, missing ID, green pass' },
      { id: 5, name: 'Employee passes issued', scope: 'Employee, issuer' },
      { id: 6, name: 'Mobile phone register', scope: 'Gate, HR hand-over' },
      { id: 7, name: 'Time inside the plant', scope: 'Employee, department' },
      { id: 8, name: 'Contractor attendance', scope: 'Company, work area' },
      { id: 9, name: 'Visitor log', scope: 'Visitor, host' },
    ];

    return res.status(200).json(reportsList);
  } catch (error: any) {
    console.error('Reports API Error:', error);
    return res.status(500).json({ error: error.message });
  }
}
