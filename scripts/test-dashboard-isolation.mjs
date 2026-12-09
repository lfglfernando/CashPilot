import assert from 'node:assert/strict';

// Creates accounts and transactions. Use only with a disposable local database.
const base = process.argv[2] ?? 'http://127.0.0.1:5242';
assert(process.argv.includes('--disposable-db'), 'Pass --disposable-db only when the server uses a temporary test database.');
assert(['127.0.0.1', 'localhost', '[::1]'].includes(new URL(base).hostname), 'Run this test against a local server only.');
const run = Date.now();
async function request(path, { token, method = 'GET', body, status = 200 } = {}) {
  const response = await fetch(base + path, {
    method,
    headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  assert.equal(response.status, status, `${method} ${path}: expected ${status}, received ${response.status}`);
  return response.status === 200 || response.status === 201 ? response.json() : null;
}
async function account(label) {
  const email = `dashboard-${run}-${label}@example.test`;
  const password = 'DashboardTest123';
  await request('/auth/register-custom', { method: 'POST', body: { fullName: `Dashboard ${label}`, email, password } });
  const login = await request('/auth/login', { method: 'POST', body: { email, password } });
  assert(login.accessToken, 'Login must return an access token');
  return login.accessToken;
}
const paths = ['/api/dashboard/summary?year=2026&month=11', '/api/dashboard/monthly-profit-loss?year=2026'];
for (const path of paths) {
  await request(path, { status: 401 });
  await request(path, { token: 'invalid-token', status: 401 });
}
console.log('PASS both dashboard endpoints reject anonymous and invalid-token requests');
const alice = await account('alice');
const bob = await account('bob');
const empty = await account('empty');
const categories = await request('/transcat/all');
assert(categories.length > 0, 'The disposable database must include seeded categories');
async function transaction(token, time, type, amount) {
  return request('/transaction/new', { token, method: 'POST', status: 201, body: {
    time, type, amount, categoryId: categories[0].id, description: `Dashboard isolation ${run}`,
  } });
}
// Deliberately overlap dates so missing ownership filters cannot pass by accident.
const aliceRecord = await transaction(alice, '2026-11-01T00:00:00', 'Income', 100);
const bobRecord = await transaction(bob, '2026-11-01T00:00:00', 'Income', 900);
await transaction(alice, '2026-11-30T23:59:59', 'Expense', 25);
await transaction(bob, '2026-11-30T23:59:59', 'Expense', 300);
await transaction(alice, '2026-12-01T00:00:00', 'Income', 40);
await transaction(alice, '2026-01-01T00:00:00', 'Expense', 10);
await transaction(alice, '2025-12-31T23:59:59', 'Income', 5000);
await transaction(alice, '2027-01-01T00:00:00', 'Income', 7000);
assert(aliceRecord.userId && bobRecord.userId && aliceRecord.userId !== bobRecord.userId);

function summary(revenue, expenses, year = 2026, month = 11) {
  return { year, month, totalRevenue: revenue, totalExpenses: expenses, netProfit: revenue - expenses,
    profitMargin: revenue > 0 ? Math.round((revenue - expenses) / revenue * 10000) / 100 : 0 };
}
assert.deepEqual(await request(paths[0], { token: alice }), summary(100, 25));
assert.deepEqual(await request(paths[0], { token: bob }), summary(900, 300));
assert.deepEqual(await request(paths[0], { token: empty }), summary(0, 0));
assert.deepEqual(await request(paths[0] + '&userId=' + encodeURIComponent(bobRecord.userId), { token: alice }), summary(100, 25));
assert.deepEqual(await request('/api/dashboard/summary?year=2026&month=12', { token: alice }), summary(40, 0, 2026, 12));
assert.deepEqual(await request('/api/dashboard/summary?year=2026&month=1', { token: alice }), summary(0, 10, 2026, 1));
console.log('PASS monthly totals, profit margins, empty accounts, owner spoofing and month boundaries');

for (const [token, expected] of [[alice, { 1: [0, 10], 11: [100, 25], 12: [40, 0] }], [bob, { 11: [900, 300] }], [empty, {}]]) {
  const report = await request(paths[1], { token });
  assert.equal(report.year, 2026);
  assert.deepEqual(report.months, Array.from({ length: 12 }, (_, i) => {
    const [revenue, expenses] = expected[i + 1] ?? [0, 0];
    return { month: i + 1, revenue, expenses, netProfit: revenue - expenses };
  }));
}
assert.deepEqual(await request(paths[1] + '&userId=' + encodeURIComponent(bobRecord.userId), { token: alice }), await request(paths[1], { token: alice }));
await request('/api/dashboard/summary?year=2026&month=13', { token: alice, status: 400 });
console.log('PASS yearly charts isolate all 12 months, exclude neighboring years and unowned seed transactions');
