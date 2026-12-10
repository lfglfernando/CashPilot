import assert from 'node:assert/strict';

// Creates a test account. Only run against a local API with a disposable database.
const base = process.argv[2];
const mode = process.argv[3];
assert(process.argv.includes('--disposable-db'), 'Use --disposable-db with a temporary test database.');
assert(['localhost', '127.0.0.1', '[::1]'].includes(new URL(base).hostname), 'Local servers only.');
assert(['development', 'production', 'custom'].includes(mode), 'Choose development, production or custom.');

const localOrigins = ['http://localhost:5173', 'http://127.0.0.1:5173', 'https://localhost:5173', 'https://127.0.0.1:5173'];
const productionOrigin = 'https://cashpilot-ua1w.onrender.com';
const customOrigin = 'https://preview.example.test';
const allowed = mode === 'development' ? localOrigins : [mode === 'production' ? productionOrigin : customOrigin];
const denied = [...localOrigins, productionOrigin, customOrigin, 'https://untrusted.example.test'].filter(origin => !allowed.includes(origin));
const calculator = '/api/calculators/product-profit';

async function request(path, { method = 'GET', body, token, origin, headers = {} } = {}) {
  return fetch(base + path, {
    method,
    signal: AbortSignal.timeout(10_000),
    headers: {
      ...(origin ? { Origin: origin } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
}

for (const origin of [...allowed, ...denied]) {
  for (const [path, method] of [[calculator, 'POST'], ['/auth/login', 'POST'], ['/profile/me', 'GET']]) {
    const response = await request(path, { method: 'OPTIONS', origin, headers: {
      'Access-Control-Request-Method': method,
      'Access-Control-Request-Headers': 'authorization,content-type',
    } });
    assert.equal(response.status, 204, `${path}: preflight status`);
    assert.equal(response.headers.get('access-control-allow-origin'), allowed.includes(origin) ? origin : null, `${path}: ${origin}`);
    if (allowed.includes(origin)) {
      assert.equal(response.headers.get('access-control-allow-credentials'), 'true');
      assert(response.headers.get('access-control-allow-methods')?.split(',').map(value => value.trim()).includes(method));
      const headers = response.headers.get('access-control-allow-headers')?.toLowerCase();
      assert(headers?.includes('authorization') && headers.includes('content-type'));
    }
  }
}
console.log(`PASS ${mode}: shared CORS preflights allow intended origins and reject other origins`);

const origin = allowed[0];
const email = `calculator-cors-${mode}-${Date.now()}@example.test`;
const password = 'CalculatorTest123';
const registration = await request('/auth/register-custom', { method: 'POST', origin, body: { fullName: 'CORS regression test', email, password } });
assert.equal(registration.status, 200);
const login = await request('/auth/login', { method: 'POST', origin, body: { email, password } });
assert.equal(login.status, 200);
assert.equal(login.headers.get('access-control-allow-origin'), origin);
const { accessToken: token } = await login.json();
assert(token);
const profile = await request('/profile/me', { token, origin });
assert.equal(profile.status, 200);
assert.equal(profile.headers.get('access-control-allow-origin'), origin);

for (const [sellingPrice, costPrice, profit, margin] of [[50, 30, 20, 40], [20, 50, -30, -150], [20, 20, 0, 0], [50.5, 30.25, 20.25, 40.1]]) {
  const response = await request(calculator, { method: 'POST', token, origin, body: { sellingPrice, costPrice } });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('access-control-allow-origin'), origin);
  const result = await response.json();
  assert.equal(result.profitPerUnit, profit);
  assert.equal(result.profitMarginPercent, margin);
}
for (const [accessToken, sellingPrice, status] of [[undefined, 50, 401], ['invalid-token', 50, 401], [token, 0, 400]]) {
  const response = await request(calculator, { method: 'POST', token: accessToken, origin, body: { sellingPrice, costPrice: 30 } });
  assert.equal(response.status, status);
  assert.equal(response.headers.get('access-control-allow-origin'), origin, 'Errors must also be readable by the frontend');
}
const sameOrigin = await request(calculator, { method: 'POST', token, body: { sellingPrice: 50, costPrice: 30 } });
assert.equal(sameOrigin.status, 200, 'Same-origin access through the Vite proxy must still work');
console.log(`PASS ${mode}: login, profile, calculations, validation, authentication and same-origin access`);
