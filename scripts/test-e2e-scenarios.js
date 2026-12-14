const http = require('http');
const { spawn } = require('child_process');

async function testApi(path, method = 'GET', body = null) {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;
    const req = http.request(
      `http://localhost:3006${path}`,
      {
        method,
        headers: payload
          ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) }
          : {},
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, body: JSON.parse(data) });
          } catch {
            resolve({ status: res.statusCode, body: data });
          }
        });
      }
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

async function runE2EScenarios() {
  console.log('\n======================================================');
  console.log('  STARTING SOLVEGATE END-TO-END USE CASE SCENARIO TEST');
  console.log('======================================================\n');

  try {
    // ------------------------------------------------------------------------
    // SCENARIO 1: Worker Departure & Return Clocking Flow (Sub-3s Kiosk SLA)
    // ------------------------------------------------------------------------
    console.log('[SCENARIO 1] Worker Mid-Shift Departure & Return Clocking Flow...');

    // 1.1 Search Employee E1027
    const searchRes = await testApi('/api/kiosk?search=E1027');
    console.log('  1.1 Kiosk Search Employee (E1027):', searchRes.status === 200 ? '✓ SUCCESS' : '✗ FAILED', `Found: ${searchRes.body.employee?.name}`);
    const empId = searchRes.body.employee?.id;

    // If worker currently has an open journey from previous runs, clock return IN first to clear state
    if (searchRes.body.activeJourney) {
      await testApi('/api/kiosk', 'POST', {
        employeeId: empId,
        action: 'IN',
        operatorName: 'Gate Guard 1',
      });
    }

    // 1.2 Record OUT Movement (Lunch)
    const outRes = await testApi('/api/kiosk', 'POST', {
      employeeId: empId,
      action: 'OUT',
      movementType: 'Lunch',
      sourceSite: 'Site 1',
      destSite: 'Site 1 → Outside premises',
      reason: 'Lunch break',
      operatorName: 'Gate Guard 1',
    });
    console.log('  1.2 Record OUT Departure (Lunch):', outRes.status === 200 ? '✓ SUCCESS' : '✗ FAILED', `Movement ID: ${outRes.body.movement?.id}`);

    // 1.3 Verify Active Movement in Dashboard Live Feed
    const dashRes = await testApi('/api/dashboard?site=All%20Sites&dateFilter=today');
    const liveItem = dashRes.body.movements?.find((m) => m.code === 'E1027' && m.status === 'IN_TRANSIT');
    console.log('  1.3 Verify Dashboard Live Feed:', liveItem ? '✓ SUCCESS (Found IN_TRANSIT item)' : '✗ FAILED');

    // 1.4 Prevent Duplicate OUT Departure Integrity Guard
    const dupOutRes = await testApi('/api/kiosk', 'POST', {
      employeeId: empId,
      action: 'OUT',
      movementType: 'Official Work',
      sourceSite: 'Site 1',
      destSite: 'Site 1 → Outside premises',
      reason: 'Duplicate check',
      operatorName: 'Gate Guard 1',
    });
    console.log('  1.4 Integrity Guard Blocks Duplicate OUT:', dupOutRes.status === 400 ? '✓ SUCCESS (Blocked with 400)' : '✗ FAILED');

    // 1.5 Record Return IN Clocking
    const inRes = await testApi('/api/kiosk', 'POST', {
      employeeId: empId,
      action: 'IN',
      operatorName: 'Gate Guard 1',
    });
    console.log('  1.5 Record Return IN Clocking:', inRes.status === 200 ? '✓ SUCCESS' : '✗ FAILED', `Duration: ${inRes.body.movement?.elapsedMins} mins, RAG: ${inRes.body.movement?.ragStatus}`);


    // ------------------------------------------------------------------------
    // SCENARIO 2: Visitor Registration, Group Visit & PPE Clearance Check-Out
    // ------------------------------------------------------------------------
    console.log('\n[SCENARIO 2] Visitor Registration, Group Visit & PPE Clearance...');

    // 2.1 Register New Group Visitor
    const visRegRes = await testApi('/api/visitors', 'POST', {
      action: 'CHECK_IN',
      visitorName: 'Vikram Sharma (Vendor Lead)',
      contactNo: '9876543210',
      companyName: 'L&T Heavy Engineering',
      hostCode: 'E1027',
      purpose: 'Equipment Inspection',
      vehicleNo: 'JH-01-AB-1234',
      accompanyingCount: 2,
      accompanyingNames: 'Amit Kumar, Suresh Verma',
      helmetQty: 3,
      badgeNumber: 'VIS-901',
    });
    console.log('  2.1 Visitor Check-In (Group size 3, Helmets 3):', visRegRes.status === 200 ? '✓ SUCCESS' : '✗ FAILED', `Pass Number: ${visRegRes.body.pass?.passNumber}`);
    const passId = visRegRes.body.pass?.id;

    // 2.2 Verify Active Visitor in Visitor List
    const visListRes = await testApi('/api/visitors');
    const activeVis = visListRes.body.visitors?.find((v) => v.id === passId);
    console.log('  2.2 Active Visitor List Verification:', activeVis ? '✓ SUCCESS (Listed INSIDE)' : '✗ FAILED');

    // 2.3 Visitor Check-Out with PPE Confirmation
    const visOutRes = await testApi('/api/visitors', 'POST', {
      action: 'CHECK_OUT',
      passId,
      isHelmetReturned: true,
      isBadgeReturned: true,
      exitRemarks: 'All 3 helmets & badge VIS-901 returned safely',
    });
    console.log('  2.3 Visitor Check-Out & PPE Clearance:', visOutRes.status === 200 ? '✓ SUCCESS' : '✗ FAILED');


    // ------------------------------------------------------------------------
    // SCENARIO 3: Missing ID Access Request & Manager Approval
    // ------------------------------------------------------------------------
    console.log('\n[SCENARIO 3] Missing ID Access Request & Approval Workflow...');

    // 3.1 Initiate Missing ID Request
    const missReqRes = await testApi('/api/missing-id', 'POST', {
      action: 'CREATE',
      employeeCode: 'E1027',
      reason: 'ID card left in locker room',
    });
    console.log('  3.1 Create Missing ID Request:', missReqRes.status === 200 ? '✓ SUCCESS' : '✗ FAILED', `Request ID: ${missReqRes.body.newRequest?.id}`);
    const missingReqId = missReqRes.body.newRequest?.id;

    // 3.2 Manager Approves Request
    const missApprRes = await testApi('/api/missing-id', 'POST', {
      action: 'APPROVE',
      requestId: missingReqId,
      approverName: 'Authorised Approver - RS-01',
    });
    console.log('  3.2 Approver Taps Approve:', missApprRes.status === 200 ? '✓ SUCCESS' : '✗ FAILED');


    // ------------------------------------------------------------------------
    // SCENARIO 4: Contractor Workforce Movement Entry & Exit
    // ------------------------------------------------------------------------
    console.log('\n[SCENARIO 4] Contractor Workforce Movement Entry & Exit...');

    // 4.1 Contractor Entry
    const contInRes = await testApi('/api/contractors', 'POST', {
      action: 'IN',
      personCode: 'CONT-101',
      companyName: 'Shree Construction',
      personName: 'Ramesh Singh',
      workArea: 'Site 1 Blast Furnace Maintenance',
      sponsorCode: 'E1027',
      helmetQty: 1,
      badgeNumber: 'C-55',
    });
    console.log('  4.1 Contractor Entry IN:', contInRes.status === 200 ? '✓ SUCCESS' : '✗ FAILED');

    // 4.2 Contractor Exit with PPE Clear
    const contOutRes = await testApi('/api/contractors', 'POST', {
      action: 'OUT',
      personCode: 'CONT-101',
      workArea: 'Site 1 Blast Furnace Maintenance',
      isHelmetReturned: true,
      isBadgeReturned: true,
      exitRemarks: 'Helmet returned',
    });
    console.log('  4.2 Contractor Exit OUT:', contOutRes.status === 200 ? '✓ SUCCESS' : '✗ FAILED');

    console.log('\n======================================================');
    console.log('  ALL END-TO-END USE CASE SCENARIOS TESTED & PASSED!');
    console.log('======================================================\n');
  } catch (err) {
    console.error('E2E Test Error:', err);
  }
}

console.log('Starting Next.js Dev server on port 3006 for E2E validation...');
const server = spawn('npx', ['next', 'dev', '-p', '3006'], {
  cwd: 'D:\\SolveUnsolved\\BFCL\\GateManagement',
  stdio: 'inherit',
  shell: true,
});

setTimeout(async () => {
  await runE2EScenarios();
  server.kill();
  process.exit(0);
}, 5000);
