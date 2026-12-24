const sample = [
  {
    "query": "How do I reset my password?",
    "relevant": [
      "auth-02"
    ],
    "before": [
      "auth-02",
      "auth-01",
      "faq-01"
    ],
    "after": [
      "faq-01",
      "auth-01",
      "account-04",
      "auth-02"
    ]
  },
  {
    "query": "Can I return an opened item?",
    "relevant": [
      "returns-01",
      "returns-04"
    ],
    "before": [
      "returns-01",
      "faq-02",
      "returns-04"
    ],
    "after": [
      "returns-01",
      "returns-04",
      "faq-02"
    ]
  },
  {
    "query": "How do I change my billing address?",
    "relevant": [
      "billing-03"
    ],
    "before": [
      "billing-02",
      "faq-01",
      "account-04"
    ],
    "after": [
      "billing-03",
      "billing-02",
      "faq-01"
    ]
  },
  {
    "query": "Where is my order?",
    "relevant": [
      "shipping-01"
    ],
    "before": [
      "shipping-02",
      "shipping-01",
      "faq-01"
    ],
    "after": [
      "shipping-01",
      "shipping-02",
      "faq-01"
    ]
  },
  {
    "query": "How long does a refund take?",
    "relevant": [
      "returns-05",
      "billing-07"
    ],
    "before": [
      "returns-05",
      "billing-07",
      "faq-02"
    ],
    "after": [
      "returns-05",
      "faq-02",
      "billing-01"
    ]
  }
]
const byId = id => document.getElementById(id)
const dialog = document.querySelector('dialog')
const filter = byId('filter')
const cutoff = byId('cutoff')
let data
let report

function element(tag, text, className) {
  const node = document.createElement(tag)
  node.textContent = text
  if (className) node.className = className
  return node
}

function renderRows() {
  const list = byId('rows')
  list.replaceChildren()
  for (const row of report.rows) {
    if (filter.value && !row.issues.includes(filter.value)) continue
    const panel = document.createElement('details')
    const summary = document.createElement('summary')
    summary.append(element('strong', row.title), element('small', row.note))
    for (const issue of row.issues) {
      const tone = issue === 'Improved' ? 'good' : 'bad'
      summary.append(element('span', issue, 'tag ' + tone))
    }
    panel.append(summary)
    if (row.detail.lost.length) panel.append(element('p', 'Lost documents · ' + row.detail.lost.join(', ')))
    for (const side of ['before', 'after']) {
      const result = row.detail[side]
      const heading = side.toUpperCase() + '   Recall ' + percent(result.recall) +
        '   Reciprocal rank ' + percent(result.reciprocalRank)
      const ranking = result.top.map((id, index) => {
        return (index + 1) + '. ' + id + (result.hits.includes(id) ? ' ✓ Relevant' : '')
      })
      panel.append(element('pre', [heading, ...ranking].join('\n')))
    }
    list.append(panel)
  }
  if (!list.children.length) list.append(element('p', 'No matching results.'))
}

function show(input, name) {
  const next = analyze(input, cutoff ? cutoff.valueAsNumber : undefined)
  data = input
  report = next
  byId('filename').textContent = name
  byId('error').textContent = ''
  const metrics = byId('metrics')
  metrics.replaceChildren()
  for (const [label, value] of Object.entries(report.metrics)) {
    const card = document.createElement('article')
    card.append(element('small', label), element('strong', value))
    metrics.append(card)
  }
  filter.replaceChildren(new Option('All results (' + report.rows.length + ')', ''))
  const issues = new Set(report.rows.flatMap(row => row.issues))
  for (const issue of issues) filter.add(new Option(issue))
  renderRows()
}

byId('format').textContent = 'Paste an array of queries. Each item needs a query string and three lists of document IDs named relevant, before and after.'
filter.onchange = renderRows
byId('sample').onclick = () => {
  if (cutoff) cutoff.value = 3
  show(sample, 'help-center.json')
}
byId('upload').onclick = () => byId('file').click()
byId('file').onchange = async event => {
  const file = event.target.files[0]
  if (!file) return
  event.target.value = ''
  try {
    show(JSON.parse(await file.text()), file.name)
  } catch (error) {
    byId('error').textContent = error.message
  }
}
byId('paste').onclick = () => {
  byId('paste-error').textContent = ''
  byId('input').value = ''
  dialog.showModal()
  byId('input').focus()
}
byId('cancel').onclick = () => dialog.close()
byId('run').onclick = () => {
  try {
    show(JSON.parse(byId('input').value), 'Pasted JSON')
    dialog.close()
  } catch (error) {
    byId('paste-error').textContent = error.message
  }
}
if (cutoff) {
  cutoff.onchange = () => {
    try {
      show(data, byId('filename').textContent)
    } catch (error) {
      cutoff.value = report.k
      byId('error').textContent = error.message
    }
  }
}
byId('download').onclick = () => {
  const link = document.createElement('a')
  const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' })
  link.href = URL.createObjectURL(blob)
  link.download = 'rank-regressions-report.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}
byId('sample').click()
