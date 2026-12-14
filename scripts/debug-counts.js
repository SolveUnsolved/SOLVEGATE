const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function debug() {
  console.log('--- DATABASE COUNT DIAGNOSTIC ---');

  const employees = await prisma.employee.findMany({ include: { homeSite: true } });
  console.log('Total Employees in DB:', employees.length);
  employees.forEach(e => console.log(`  ${e.employeeCode} - ${e.fullName} (Site: ${e.homeSite.name})`));

  const missingIds = await prisma.missingIdRequest.findMany({ include: { employee: true } });
  console.log('\nMissing ID Requests in DB:', missingIds.length);
  missingIds.forEach(m => console.log(`  ReqID: ${m.id} | Emp: ${m.employee.employeeCode} - ${m.employee.fullName} | Status: ${m.status}`));

  const movements = await prisma.movement.findMany({ include: { employee: true, sourceSite: true } });
  console.log('\nMovements in DB:', movements.length);
  movements.forEach(m => console.log(`  MoveID: ${m.id} | Emp: ${m.employee.employeeCode} | Type: ${m.movementType} | Status: ${m.status} | InTime: ${m.inTime}`));

  const visitors = await prisma.visitorPass.findMany({ include: { visitor: true } });
  console.log('\nVisitor Passes in DB:', visitors.length);
  visitors.forEach(v => console.log(`  Pass: ${v.passNumber} | Vis: ${v.visitor.fullName} | Status: ${v.status}`));

  const contractors = await prisma.contractorMovement.findMany({ include: { person: true } });
  console.log('\nContractor Movements in DB:', contractors.length);
  contractors.forEach(c => console.log(`  Person: ${c.person.personCode} - ${c.person.fullName} | Status: ${c.status}`));

  await prisma.$disconnect();
}

debug();
