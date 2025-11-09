const axios = require('axios');

async function testAnalytics() {
  try {
    console.log('Testing analytics API...');
    
    // Test the analytics endpoint
    const response = await axios.get('http://localhost:5000/api/analytics');
    console.log('✅ Analytics API working!');
    console.log('Response data:', JSON.stringify(response.data, null, 2));
    
  } catch (error) {
    console.error('❌ Analytics API failed:');
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Data:', error.response.data);
    } else if (error.request) {
      console.error('No response received - server may not be running');
    } else {
      console.error('Error:', error.message);
    }
  }
}

testAnalytics();