import assert from 'node:assert';

// Simple sanity check
assert.strictEqual(typeof process.env, 'object', 'Environment should be accessible');
console.log('Sanity check passed.');
