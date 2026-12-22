// Connector smoke test; diagnostic only, not a product demo.
const assert = require('node:assert/strict');
const vm = require('node:vm');
assert.equal(vm.runInNewContext('JSON.parse(JSON.stringify({items:[1,2,3]})).items.reduce((a,b)=>a+b,0)'), 6);
console.log('PASS: JS execution, JSON round trip, assertion');
