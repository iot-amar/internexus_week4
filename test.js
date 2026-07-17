const http = require('http');

const API_URL = 'http://localhost:5000';

// Helper to send HTTP requests using Node's native http module
const request = (method, path, data = null, token = null) => {
  return new Promise((resolve, reject) => {
    const url = new URL(path, API_URL);
    const options = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname,
      method: method.toUpperCase(),
      headers: {
        'Content-Type': 'application/json',
      },
    };

    if (token) {
      options.headers['Authorization'] = `Bearer ${token}`;
    }

    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => (body += chunk));
      res.on('end', () => {
        try {
          const parsed = JSON.parse(body);
          resolve({ status: res.statusCode, data: parsed });
        } catch (e) {
          resolve({ status: res.statusCode, raw: body });
        }
      });
    });

    req.on('error', (err) => reject(err));

    if (data) {
      req.write(JSON.stringify(data));
    }
    req.end();
  });
};

const runTests = async () => {
  console.log('--- STARTING SECURITY AUTHENTICATION INTEGRATION TESTS ---\n');
  const uniqueEmail = `test_${Date.now()}@example.com`;
  let token = '';

  try {
    // ----------------------------------------------------
    // Test 1: Register with weak password (Should Fail)
    // ----------------------------------------------------
    console.log('Test 1: Registering user with weak password (weakpass)...');
    const res1 = await request('POST', '/api/auth/register', {
      name: 'Test User',
      email: uniqueEmail,
      password: 'weak',
    });
    
    if (res1.status === 400 && res1.data.errors) {
      console.log('✅ Success: Verification failed as expected. Error list:');
      console.log(JSON.stringify(res1.data.errors, null, 2));
    } else {
      console.error('❌ Fail: Expected validation error but got:', res1.status, res1.data);
    }
    console.log('\n----------------------------------------\n');

    // ----------------------------------------------------
    // Test 2: Register with valid details (Should Succeed)
    // ----------------------------------------------------
    console.log(`Test 2: Registering user with strong password (${uniqueEmail})...`);
    const res2 = await request('POST', '/api/auth/register', {
      name: 'Secure Developer',
      email: uniqueEmail,
      password: 'SecurePassword123!',
    });

    if (res2.status === 201 && res2.data.success) {
      console.log('✅ Success: User registered successfully.');
      console.log('User Profile:', res2.data.user);
      token = res2.data.token;
    } else {
      console.error('❌ Fail: Expected user registration but got:', res2.status, res2.data);
    }
    console.log('\n----------------------------------------\n');

    // ----------------------------------------------------
    // Test 3: Duplicate Registration (Should Fail)
    // ----------------------------------------------------
    console.log('Test 3: Attempting to register the same email again...');
    const res3 = await request('POST', '/api/auth/register', {
      name: 'Another Name',
      email: uniqueEmail,
      password: 'SecurePassword123!',
    });

    if (res3.status === 400) {
      console.log(`✅ Success: Registration rejected. Error: "${res3.data.error}"`);
    } else {
      console.error('❌ Fail: Expected duplicate email error but got:', res3.status, res3.data);
    }
    console.log('\n----------------------------------------\n');

    // ----------------------------------------------------
    // Test 4: Login with correct password (Should Succeed)
    // ----------------------------------------------------
    console.log('Test 4: Logging in with valid credentials...');
    const res4 = await request('POST', '/api/auth/login', {
      email: uniqueEmail,
      password: 'SecurePassword123!',
    });

    if (res4.status === 200 && res4.data.success) {
      console.log('✅ Success: Login successful. JWT token received.');
      token = res4.data.token; // Update token
    } else {
      console.error('❌ Fail: Login failed:', res4.status, res4.data);
    }
    console.log('\n----------------------------------------\n');

    // ----------------------------------------------------
    // Test 5: Access Protected Profile (Should Succeed)
    // ----------------------------------------------------
    console.log('Test 5: Accessing protected profile with JWT token...');
    const res5 = await request('GET', '/api/auth/profile', null, token);

    if (res5.status === 200 && res5.data.success) {
      console.log('✅ Success: Accessed profile successfully.');
      console.log('User Data:', res5.data.user);
    } else {
      console.error('❌ Fail: Profile access denied:', res5.status, res5.data);
    }
    console.log('\n----------------------------------------\n');

    // ----------------------------------------------------
    // Test 6: Brute Force Protection Account Lockout (Should Lock Account)
    // ----------------------------------------------------
    console.log('Test 6: Simulating brute-force attack (5 incorrect logins)...');
    
    for (let i = 1; i <= 6; i++) {
      console.log(`Attempt ${i}: Sending invalid password...`);
      const res6 = await request('POST', '/api/auth/login', {
        email: uniqueEmail,
        password: 'wrongpassword123',
      });

      console.log(`Response Status: ${res6.status}, Message: "${res6.data.error || 'N/A'}"`);
      
      if (i >= 5 && res6.status === 423) {
        console.log(`✅ Success: Account locked on attempt ${i}! Server returned status 423 (Locked).`);
        break;
      }
      if (i === 6) {
        console.error('❌ Fail: Account was not locked after 5 failed attempts.');
      }
    }
    console.log('\n----------------------------------------\n');

    // ----------------------------------------------------
    // Test 7: Login with correct password when locked (Should Fail)
    // ----------------------------------------------------
    console.log('Test 7: Attempting valid login on a locked account...');
    const res7 = await request('POST', '/api/auth/login', {
      email: uniqueEmail,
      password: 'SecurePassword123!',
    });

    if (res7.status === 423) {
      console.log(`✅ Success: Login rejected because account is locked. Response: "${res7.data.error}"`);
    } else {
      console.error('❌ Fail: Expected account to remain locked, but got:', res7.status, res7.data);
    }
    console.log('\n----------------------------------------\n');

    console.log('--- ALL AUTH INTEGRATION TESTS COMPLETED ---');
  } catch (error) {
    console.error('Test Execution Error:', error);
  }
};

runTests();
