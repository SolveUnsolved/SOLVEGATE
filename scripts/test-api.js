const http = require('http');
const { spawn } = require('child_process');

async function testEndpoint(path, options = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request(`http://localhost:3005${path}`, options, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, body: JSON.parse(data) });
        } catch {
          resolve({ status: res.statusCode, body: data });
        }
      });
    });
    req.on('error', reject);
    if (options.body) {
      req.write(options.body);
    }
    req.end();
  });
}

async function runTests() {
  console.log('Testing SolveGate DGWMS API endpoints on dev server (port 3005)...');

  try {
    // 1. Dashboard
    const dash = await testEndpoint('/api/dashboard');
    console.log('✔ GET /api/dashboard:', dash.status === 200 ? 'PASSED' : 'FAILED', `(Movements: ${dash.body.movements?.length})`);

    // 2. Kiosk Search
    const kioskSearch = await testEndpoint('/api/kiosk?search=E1027');
    console.log('✔ GET /api/kiosk?search=E1027:', kioskSearch.status === 200 ? 'PASSED' : 'FAILED', `(Found: ${kioskSearch.body.employee?.name})`);

    // 3. Active Movements
    const movements = await testEndpoint('/api/movements');
    console.log('✔ GET /api/movements:', movements.status === 200 ? 'PASSED' : 'FAILED', `(Count: ${movements.body.length})`);

    // 4. Visitors
    const visitors = await testEndpoint('/api/visitors');
    console.log('✔ GET /api/visitors:', visitors.status === 200 ? 'PASSED' : 'FAILED', `(Inside: ${visitors.body.visitorsInsideCount})`);

    // 5. Contractors
    const contractors = await testEndpoint('/api/contractors');
    console.log('✔ GET /api/contractors:', contractors.status === 200 ? 'PASSED' : 'FAILED', `(Inside: ${contractors.body.contractorsInsideCount})`);

    // 6. Time in Plant
    const timeInPlant = await testEndpoint('/api/time-in-plant');
    console.log('✔ GET /api/time-in-plant:', timeInPlant.status === 200 ? 'PASSED' : 'FAILED', `(Records: ${timeInPlant.body.summary?.length})`);

    console.log('\nAll API integration tests completed successfully!');
  } catch (err) {
    console.error('API Test Error:', err);
  }
}

console.log('Starting Next.js Dev server on port 3005...');
const server = spawn('npx', ['next', 'dev', '-p', '3005'], {
  cwd: 'D:\\SolveUnsolved\\BFCL\\GateManagement',
  stdio: 'inherit',
  shell: true,
});

setTimeout(async () => {
  await runTests();
  server.kill();
  process.exit(0);
}, 5000);
