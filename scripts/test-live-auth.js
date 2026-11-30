const https = require('https');

function postRequest(path, data, isJson = false) {
  return new Promise((resolve, reject) => {
    const payload = isJson ? JSON.stringify(data) : new URLSearchParams(data).toString();
    const options = {
      hostname: 'pauladisa.com',
      port: 443,
      path: path,
      method: 'POST',
      headers: {
        'Content-Type': isJson ? 'application/json' : 'application/x-www-form-urlencoded',
        'Content-Length': Buffer.byteLength(payload)
      }
    };

    const req = https.request(options, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, body: JSON.parse(body) });
        } catch {
          resolve({ status: res.statusCode, rawBody: body.slice(0, 300) });
        }
      });
    });

    req.on('error', reject);
    req.write(payload);
    req.end();
  });
}

function getRequest(path) {
  return new Promise((resolve, reject) => {
    https.get(`https://pauladisa.com${path}`, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => resolve({ status: res.statusCode, body }));
    }).on('error', reject);
  });
}

async function run() {
  console.log('--- 1. Testing Live Login with username: admin ---');
  const login1 = await postRequest('/api/login', { username: 'admin', password: 'PaulAdisa2026!' });
  console.log('Status:', login1.status, 'Response:', login1.body || login1.rawBody);

  console.log('\n--- 2. Testing Live Login with email: hello@pauladisa.com ---');
  const login2 = await postRequest('/api/login', { username: 'hello@pauladisa.com', password: 'PaulAdisa2026!' });
  console.log('Status:', login2.status, 'Response:', login2.body || login2.rawBody);

  console.log('\n--- 3. Testing Live Password Reset Endpoint (/api/reset-password) ---');
  const resetRes = await postRequest('/api/reset-password', {
    email: 'admin',
    recovery_key: 'PaulAdminRecovery2026!',
    new_password: 'PaulAdisa2026!'
  }, true);
  console.log('Status:', resetRes.status, 'Response:', resetRes.body || resetRes.rawBody);

  console.log('\n--- 4. Checking /icu4u Frontend HTML/JS ---');
  const pageRes = await getRequest('/icu4u');
  console.log('Status:', pageRes.status, 'Contains script:', pageRes.body.includes('<script'));
}

run().catch(console.error);
