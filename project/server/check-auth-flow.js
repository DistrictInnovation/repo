// Authentication Flow Test Script
const axios = require('axios');
require('dotenv').config();

const API_BASE_URL = 'http://localhost:3001/api/v1';

async function testAuthFlow() {
  console.log('🔍 Testing Authentication Flow...\n');
  
  // Check if server is running
  console.log('1. Checking if API server is running:');
  try {
    const healthResponse = await axios.get('http://localhost:3001/health');
    console.log('   ✅ API server is running');
    console.log(`   Service: ${healthResponse.data.service}`);
    console.log(`   Supabase: ${healthResponse.data.supabase}`);
  } catch (error) {
    console.log('   ❌ API server is not running or not accessible');
    console.log('   Please start the server with: npm run dev:server');
    return;
  }
  
  // Test user registration
  console.log('\n2. Testing User Registration:');
  const testUser = {
    email: `test-${Date.now()}@example.com`,
    password: 'testpassword123',
    name: 'Test User'
  };
  
  try {
    console.log(`   🔍 Attempting to register: ${testUser.email}`);
    const registerResponse = await axios.post(`${API_BASE_URL}/auth/register`, testUser);
    
    if (registerResponse.data.success) {
      console.log('   ✅ Registration successful!');
      console.log(`   User ID: ${registerResponse.data.data.user.id}`);
      console.log(`   Token received: ${registerResponse.data.data.token ? 'Yes' : 'No'}`);
      
      // Test login with the same user
      console.log('\n3. Testing User Login:');
      try {
        const loginResponse = await axios.post(`${API_BASE_URL}/auth/login`, {
          email: testUser.email,
          password: testUser.password
        });
        
        if (loginResponse.data.success) {
          console.log('   ✅ Login successful!');
          console.log(`   User: ${loginResponse.data.data.user.name}`);
          console.log(`   Plan: ${loginResponse.data.data.user.plan}`);
        } else {
          console.log('   ❌ Login failed:', loginResponse.data.error?.message);
        }
      } catch (loginError) {
        console.log('   ❌ Login request failed:', loginError.response?.data?.error?.message || loginError.message);
      }
      
    } else {
      console.log('   ❌ Registration failed:', registerResponse.data.error?.message);
    }
    
  } catch (registerError) {
    console.log('   ❌ Registration request failed');
    if (registerError.response) {
      console.log(`   Status: ${registerError.response.status}`);
      console.log(`   Error: ${registerError.response.data?.error?.message || 'Unknown error'}`);
      console.log('   Full response:', JSON.stringify(registerError.response.data, null, 2));
    } else if (registerError.request) {
      console.log('   No response received from server');
      console.log('   This usually means the server is not running or not accessible');
    } else {
      console.log('   Error:', registerError.message);
    }
  }
  
  console.log('\n🔍 Authentication flow test completed.');
}

// Run the test
testAuthFlow().catch(console.error);