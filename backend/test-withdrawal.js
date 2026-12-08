const http = require('http');

const data = JSON.stringify({
  amount: 100000,
  method: 'bank',
  destinationName: 'BCA',
  accountNumber: '1234567890',
  accountName: 'Budi'
});

const options = {
  hostname: 'localhost',
  port: 4000,
  path: '/api/withdrawals/test/seller/1',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': data.length
  }
};

const req = http.request(options, (res) => {
  let body = '';
  res.on('data', chunk => body += chunk);
  res.on('end', () => console.log('Status:', res.statusCode, '\nBody:', body));
});

req.on('error', console.error);
req.write(data);
req.end();