const dns = require('dns');

console.log('Before:', dns.getServers());

dns.setServers(['8.8.8.8']);

console.log('After:', dns.getServers());