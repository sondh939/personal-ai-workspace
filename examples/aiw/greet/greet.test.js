const test = require('node:test');
const assert = require('node:assert/strict');
const greet = require('./greet');

test('greets a named user', () => assert.equal(greet('Ana'), 'Hello, Ana!'));
