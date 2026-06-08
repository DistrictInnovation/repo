const http = require('http');

async function checkService(name, host, port, path = '/', description = '') {
  return new Promise((resolve) => {
    const options = {
      hostname: host,
      port: port,
      path: path,
      method: 'GET',
      timeout: 5000
    };

    const req = http.request(options, (res) => {
      let data = '';
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        try {
          if (path === '/') {
            // Frontend - just check if we get any response
            resolve({
              name,
              status: 'running',
              url: `http://${host}:${port}`,
              description,
              response: 'Frontend accessible'
            });
          } else {
            // API services - check health response
            const jsonData = JSON.parse(data);
            if (jsonData.status === 'OK') {
              resolve({
                name,
                status: 'running',
                url: `http://${host}:${port}${path}`,
                description,
                response: jsonData
              });
            } else {
              resolve({
                name,
                status: 'error',
                url: `http://${host}:${port}${path}`,
                description,
                error: 'Health check failed',
                response: jsonData
              });
            }
          }
        } catch (error) {
          resolve({
            name,
            status: 'error',
            url: `http://${host}:${port}${path}`,
            description,
            error: 'Invalid JSON response',
            response: data
          });
        }
      });
    });

    req.on('error', (error) => {
      let errorMessage = 'Connection failed';
      if (error.code === 'ECONNREFUSED') {
        errorMessage = 'Service not running (connection refused)';
      } else if (error.code === 'ENOTFOUND') {
        errorMessage = 'Hostname not found';
      } else if (error.code === 'ETIMEDOUT') {
        errorMessage = 'Connection timeout';
      }

      resolve({
        name,
        status: 'offline',
        url: `http://${host}:${port}${path}`,
        description,
        error: errorMessage
      });
    });

    req.on('timeout', () => {
      req.destroy();
      resolve({
        name,
        status: 'offline',
        url: `http://${host}:${port}${path}`,
        description,
        error: 'Request timeout'
      });
    });

    req.end();
  });
}

async function checkAllServices() {
  console.log('🔍 Checking ComponentCraft services...\n');

  const services = [
    {
      name: 'Frontend (Vite)',
      host: 'localhost',
      port: 5173,
      path: '/',
      description: 'React frontend application'
    },
    {
      name: 'API Gateway',
      host: 'localhost',
      port: 3001,
      path: '/health',
      description: 'Main backend API'
    },
    {
      name: 'Crawler Service',
      host: 'localhost',
      port: 3002,
      path: '/health',
      description: 'Web crawling microservice'
    }
  ];

  const results = [];

  for (const service of services) {
    console.log(`Checking ${service.name}...`);
    
    const result = await checkService(
      service.name,
      service.host,
      service.port,
      service.path,
      service.description
    );
    
    results.push(result);

    if (result.status === 'running') {
      console.log(`✅ ${result.name} is running at ${result.url}`);
      if (result.response && typeof result.response === 'object') {
        console.log(`   Service: ${result.response.service || 'N/A'}`);
        console.log(`   Timestamp: ${result.response.timestamp || 'N/A'}`);
      }
    } else if (result.status === 'error') {
      console.log(`⚠️  ${result.name} responded but has issues`);
      console.log(`   Error: ${result.error}`);
      if (result.response) {
        console.log(`   Response: ${JSON.stringify(result.response).substring(0, 100)}...`);
      }
    } else {
      console.log(`❌ ${result.name} is not accessible`);
      console.log(`   Expected at: ${result.url}`);
      console.log(`   Error: ${result.error}`);
    }
    console.log(''); // Empty line for readability
  }

  // Summary
  console.log('📋 Service Status Summary:');
  const runningServices = results.filter(r => r.status === 'running').length;
  const totalServices = results.length;
  
  console.log(`- ${runningServices}/${totalServices} services are running`);
  
  if (runningServices === 0) {
    console.log('\n❌ No services are running. Start them with:');
    console.log('   npm run dev:full    # Start all services');
    console.log('   npm run dev         # Frontend only');
    console.log('   npm run dev:server  # API Gateway only');
    console.log('   npm run dev:crawler # Crawler service only');
  } else if (runningServices < totalServices) {
    console.log('\n⚠️  Some services are not running. Check the errors above.');
    console.log('   Try running: npm run dev:full');
  } else {
    console.log('\n✅ All services are running correctly!');
    console.log('   You can access the application at: http://localhost:5173');
  }

  return results;
}

// Run the check
checkAllServices().catch(console.error);