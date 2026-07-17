const http = require('http');

const data = JSON.stringify({
  name: "John Doe",
  email: `john_${Date.now()}@example.com`,
  password: "SecurePassword123!"
});

const options = {
  hostname: 'localhost',
  port: 5000,
  path: '/api/auth/register',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(data)
  }
};

console.log('Sending POST request to /api/auth/register...');
console.log('Payload:', data);

const req = http.request(options, (res) => {
  let responseBody = '';
  res.on('data', (chunk) => { responseBody += chunk; });
  res.on('end', () => {
    console.log('\n--- SERVER RESPONSE ---');
    console.log('STATUS:', res.statusCode);
    console.log('HEADERS:', JSON.stringify(res.headers, null, 2));
    console.log('RESPONSE:', responseBody);
    process.exit(0);
  });
});

req.on('error', (err) => {
  console.error('\nERROR:', err.message);
  process.exit(1);
});

req.write(data);
req.end();
