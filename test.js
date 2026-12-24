const assert = require('node:assert/strict')
const analyze = require('./analysis.js')

const query = { query: 'refund', relevant: ['a', 'b'], before: ['a', 'b'], after: ['c', 'a', 'b'] }
const report = analyze([query], 2)
assert.deepEqual(report.rows[0].issues, ['Recall down', 'Rank down', 'Lost document'])
assert.deepEqual(report.rows[0].detail.lost, ['b'])
assert.equal(report.metrics['Recall@2'], '100% → 50%')
assert.equal(report.metrics['MRR@2'], '100% → 50%')
assert.equal(analyze([query], 1).metrics['Hit rate@1'], '100% → 0%')
assert.equal(analyze([query], 3).rows[0].detail.after.recall, 1)
assert.throws(() => analyze([{ ...query, after: ['a', 'a'] }]), /Duplicate/)
assert.throws(() => analyze([query], 0), /whole number/)
