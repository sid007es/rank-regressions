function score(ranking, relevant, k) {
  const top = ranking.slice(0, k)
  const hits = top.filter(id => relevant.has(id))
  const rank = top.findIndex(id => relevant.has(id)) + 1
  return {
    top,
    hits,
    missing: [...relevant].filter(id => !hits.includes(id)),
    recall: hits.length / relevant.size,
    reciprocalRank: rank ? 1 / rank : 0
  }
}

function analyze(data, k = 3) {
  if (!Number.isInteger(k) || k < 1 || k > 1000) throw Error('Choose a whole number from 1 to 1000.')
  if (!Array.isArray(data) || !data.length) throw Error('Expected a non-empty array of queries.')
  const rows = data.map(item => {
    if (typeof item?.query !== 'string' || !item.query.trim()) throw Error('Every item needs a query.')
    for (const key of ['relevant', 'before', 'after']) {
      const list = item[key]
      if (!Array.isArray(list) || list.some(id => typeof id !== 'string' || !id.trim())) {
        throw Error(key + ' must be an array of document IDs.')
      }
      if (new Set(list).size !== list.length) throw Error('Duplicate ID in ' + key + ' for ' + item.query)
    }
    if (!item.relevant.length) throw Error('Add relevant document IDs for ' + item.query)
    const relevant = new Set(item.relevant)
    const before = score(item.before, relevant, k)
    const after = score(item.after, relevant, k)
    const issues = []
    if (after.recall < before.recall) issues.push('Recall down')
    if (after.reciprocalRank < before.reciprocalRank) issues.push('Rank down')
    const lost = before.hits.filter(id => !after.hits.includes(id))
    if (lost.length) issues.push('Lost document')
    if (after.recall > before.recall || after.reciprocalRank > before.reciprocalRank) {
      issues.push('Improved')
    }
    const note = 'Recall ' + percent(before.recall) + ' → ' + percent(after.recall)
    return { title: item.query, note, issues, detail: { lost, before, after } }
  })
  const mean = (side, metric) => rows.reduce((sum, row) => sum + metric(row.detail[side]), 0) / rows.length
  const delta = metric => percent(mean('before', metric)) + ' → ' + percent(mean('after', metric))
  return {
    k,
    metrics: {
      ['Recall@' + k]: delta(result => result.recall),
      ['Hit rate@' + k]: delta(result => Number(result.hits.length > 0)),
      ['MRR@' + k]: delta(result => result.reciprocalRank),
      'Queries with losses': rows.filter(row => row.issues.some(issue => issue !== 'Improved')).length
    },
    rows
  }
}

function percent(value) {
  return Number((value * 100).toFixed(1)) + '%'
}

if (typeof module !== 'undefined') {
  module.exports = analyze
  if (require.main === module) {
    try {
      const input = JSON.parse(require('node:fs').readFileSync(process.argv[2], 'utf8'))
      const report = analyze(input, Number(process.argv[3] ?? 3))
      console.log(JSON.stringify(report, null, 2))
    } catch (error) {
      console.error(error.message)
      process.exitCode = 1
    }
  }
}
