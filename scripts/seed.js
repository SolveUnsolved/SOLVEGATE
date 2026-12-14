const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log('Seeding SolveGate DGWMS Master Data...');

  // Clean existing transactional data for a fresh seed state
  await prisma.auditLog.deleteMany({});
  await prisma.missingIdRequest.deleteMany({});
  await prisma.mobilePhone.deleteMany({});
  await prisma.alcoholCheck.deleteMany({});
  await prisma.contractorMovement.deleteMany({});
  await prisma.visitorPass.deleteMany({});
  await prisma.movement.deleteMany({});

  // 1. Sites
  const site1 = await prisma.site.upsert({
    where: { code: 'S1' },
    update: {},
    create: { code: 'S1', name: 'Site 1', isActive: true },
  });

  const site2 = await prisma.site.upsert({
    where: { code: 'S2' },
    update: {},
    create: { code: 'S2', name: 'Site 2', isActive: true },
  });

  const site3 = await prisma.site.upsert({
    where: { code: 'S3' },
    update: {},
    create: { code: 'S3', name: 'Site 3 (Future)', isActive: false },
  });

  // 2. Gates
  const gateS1M = await prisma.gate.upsert({
    where: { code: 'S1-G1' },
    update: {},
    create: { code: 'S1-G1', name: 'Site 1 - Main Gate', siteId: site1.id },
  });

  const gateS1G2 = await prisma.gate.upsert({
    where: { code: 'S1-G2' },
    update: {},
    create: { code: 'S1-G2', name: 'Site 1 - Gate 2', siteId: site1.id },
  });

  const gateS2M = await prisma.gate.upsert({
    where: { code: 'S2-G1' },
    update: {},
    create: { code: 'S2-G1', name: 'Site 2 - Main Gate', siteId: site2.id },
  });

  // 3. Departments
  const depts = ['Civil Maintenance', 'Production', 'Stores', 'Security', 'HR', 'Management', 'Foundry'];
  const deptMap = {};
  for (const name of depts) {
    deptMap[name] = await prisma.department.upsert({
      where: { name },
      update: {},
      create: { name },
    });
  }

  // 4. Users & Roles
  const users = [
    { username: 'operator1', fullName: 'Gate Operator - Rahul Kumar', role: 'GATE_OPERATOR' },
    { username: 'operator2', fullName: 'Gate Operator - Priya Sharma', role: 'GATE_OPERATOR' },
    { username: 'supervisor1', fullName: 'Supervisor - Rajesh Sharma', role: 'SUPERVISOR' },
    { username: 'hr1', fullName: 'HR Manager - Amit Varma', role: 'HR' },
    { username: 'manager1', fullName: 'Plant Head - Executive GM', role: 'MANAGEMENT' },
    { username: 'approver1', fullName: 'Authorised Approver - RS-01', role: 'AUTHORISED_APPROVER' },
    { username: 'admin1', fullName: 'System Administrator', role: 'ADMINISTRATOR' },
  ];

  const userMap = {};
  for (const u of users) {
    userMap[u.username] = await prisma.user.upsert({
      where: { username: u.username },
      update: {},
      create: u,
    });
  }

  // 5. Employees
  const employees = [
    { code: 'E1027', name: 'Rakesh Kumar', dept: 'Civil Maintenance', site: site1.id, desig: 'Senior Technician' },
    { code: 'E1142', name: 'Sunil Das', dept: 'Production', site: site1.id, desig: 'Machine Operator' },
    { code: 'E1298', name: 'Amit Singh', dept: 'Stores', site: site2.id, desig: 'Store Keeper' },
    { code: 'E1098', name: 'Suresh Verma', dept: 'Civil Maintenance', site: site1.id, desig: 'Supervisor' },
    { code: 'E1088', name: 'Anil Gupta', dept: 'Production', site: site2.id, desig: 'Fitter' },
  ];

  const empMap = {};
  for (const e of employees) {
    empMap[e.code] = await prisma.employee.upsert({
      where: { employeeCode: e.code },
      update: {},
      create: {
        employeeCode: e.code,
        fullName: e.name,
        departmentId: deptMap[e.dept].id,
        homeSiteId: e.site,
        designation: e.desig,
      },
    });
  }

  // 6. Green Pass Flag for E1027
  await prisma.greenPass.upsert({
    where: { employeeId: empMap['E1027'].id },
    update: {},
    create: {
      employeeId: empMap['E1027'].id,
      isEnabled: true,
      businessReason: 'Frequent official multi-site maintenance work',
      validUntil: new Date('2026-12-31'),
      authorizedById: userMap['supervisor1'].id,
    },
  });

  // 7. Active Movements
  const now = new Date();
  const minsAgo = (m) => new Date(now.getTime() - m * 60 * 1000);

  // E1027 Inter-site IN_TRANSIT (8 min ago)
  await prisma.movement.create({
    data: {
      employeeId: empMap['E1027'].id,
      sourceSiteId: site1.id,
      destSiteName: 'Site 2',
      outGateId: gateS1M.id,
      movementType: 'Inter-site Transfer',
      outTime: minsAgo(8),
      durationMins: 8,
      reason: 'Official maintenance work',
      status: 'IN_TRANSIT',
      ragStatus: 'GREEN',
      operatorName: 'Rahul Kumar',
    },
  });

  // E1142 Lunch Overrun IN_TRANSIT (42 min ago)
  await prisma.movement.create({
    data: {
      employeeId: empMap['E1142'].id,
      sourceSiteId: site1.id,
      destSiteName: 'Site 1 → Outside premises',
      outGateId: gateS1M.id,
      movementType: 'Lunch',
      outTime: minsAgo(42),
      durationMins: 42,
      reason: 'Personal lunch',
      status: 'IN_TRANSIT',
      ragStatus: 'AMBER',
      operatorName: 'Rahul Kumar',
    },
  });

  // 8. Contractor Company & Persons
  const comp1 = await prisma.contractorCompany.upsert({
    where: { companyName: 'ABC Industrial Services' },
    update: {},
    create: { companyName: 'ABC Industrial Services' },
  });

  const cPerson1 = await prisma.contractorPerson.upsert({
    where: { personCode: 'C2189' },
    update: {},
    create: {
      personCode: 'C2189',
      fullName: 'Ramesh Sharma',
      companyId: comp1.id,
    },
  });

  await prisma.contractorMovement.create({
    data: {
      personId: cPerson1.id,
      sponsorId: empMap['E1098'].id,
      workArea: 'Foundry-1',
      inTime: minsAgo(65),
      status: 'INSIDE',
    },
  });

  // 9. Visitors
  let vis1 = await prisma.visitor.findFirst({ where: { contactNo: '9876543210' } });
  if (!vis1) {
    vis1 = await prisma.visitor.create({
      data: {
        fullName: 'Vikram Mehta',
        contactNo: '9876543210',
        companyName: 'L&T Heavy Engineering',
        address: 'Ranchi Industrial Area',
      },
    });
  }

  await prisma.visitorPass.upsert({
    where: { passNumber: 'VIS-1048' },
    update: {},
    create: {
      passNumber: 'VIS-1048',
      visitorId: vis1.id,
      hostId: empMap['E1098'].id,
      purpose: 'Equipment Inspection',
      vehicleNo: 'JH-01-AB-1234',
      accompanyingCount: 2,
      accompanyingNames: 'Amit Sharma, Priya Verma',
      totalGroupSize: 3,
      helmetQty: 3,
      badgeNumber: 'B-18, B-19, B-20',
      checkInTime: minsAgo(120),
      status: 'OVERDUE',
    },
  });

  // 10. Missing ID Request
  await prisma.missingIdRequest.create({
    data: {
      employeeId: empMap['E1142'].id,
      gateId: gateS1M.id,
      reason: 'ID card forgotten at home',
      status: 'PENDING',
      createdAt: minsAgo(18),
    },
  });

  // 11. Confiscated Mobile Phone
  await prisma.mobilePhone.create({
    data: {
      employeeId: empMap['E1027'].id,
      gateId: gateS1M.id,
      phoneDesc: 'Samsung Galaxy A14 / IMEI 4412',
      reason: 'Restricted area policy',
      hrConfirmed: false,
      createdAt: minsAgo(45),
    },
  });

  // 12. Alcohol Check
  await prisma.alcoholCheck.upsert({
    where: { employeeId: empMap['E1088'].id },
    update: {},
    create: {
      employeeId: empMap['E1088'].id,
      bacLevel: '0.000 %',
      result: 'Clear',
      decisionAction: 'Fit for duty',
      operatorName: 'Rahul Kumar',
      createdAt: minsAgo(180),
    },
  });

  // 13. Timewatch Biometric Punch Ingestion
  await prisma.timewatchPunch.deleteMany({});
  await prisma.timewatchPunch.createMany({
    data: [
      { employeeCode: 'E1027', punchTime: minsAgo(300), direction: 'IN', deviceId: 'TW-S1-G1' },
      { employeeCode: 'E1142', punchTime: minsAgo(310), direction: 'IN', deviceId: 'TW-S1-G1' },
      { employeeCode: 'E1298', punchTime: minsAgo(290), direction: 'IN', deviceId: 'TW-S2-G1' },
    ],
  });

  console.log('SolveGate Master Data Seeded Cleanly!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
