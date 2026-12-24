# Rank Regressions

Compare two ranked retrieval runs with Recall@K, Hit Rate and MRR. Find lost evidence for each RAG query.

**[Try the live demo](https://sid007es.github.io/rank-regressions/)** · [Sample JSON](help-center.json)

[![Rank Regressions showing the sample report](preview.png)](https://sid007es.github.io/rank-regressions/)

The sample compares two help-center searches. At **K = 3**, mean reciprocal rank rises from 70% to 80%, yet recall falls from 80% to 70%. Expand the password reset query. The new ranking moved the only relevant document to fourth place. Change **Top K** to 4 to see it return.

## Input

Use a JSON array with one entry per query. Each list holds unique document ID strings. Supply at least one relevant document per query and put the highest-ranked result first.

```json
[
  {
    "query": "How do I reset my password?",
    "relevant": ["auth-02"],
    "before": ["auth-02", "faq-01"],
    "after": ["faq-01", "auth-02"]
  }
]
```

## Reading the report

The tool averages each score across queries, giving every query equal weight.

- **Recall@K** measures the share of known relevant documents retrieved in the first K results.
- **Hit rate@K** measures the share of queries with at least one relevant result.
- **MRR@K** averages the reciprocal of the first relevant rank. A miss contributes zero.
- **Lost document** marks a relevant ID that dropped out of the top K. One query can gain a better first hit and lose another relevant document. The loss count includes any query with a lost document, lower recall or lower reciprocal rank.

## Run locally

Open `index.html` in a modern browser. Choose **Open JSON file** or **Paste JSON**. Expand a row to inspect it. **Export JSON** saves the complete report, including rows hidden by the filter. The app processes data in memory and makes no network requests with your input.

For batch use, run the same analysis with Node.js 20 or later.

```sh
node analysis.js help-center.json 3 > report.json
node test.js
```

The optional second argument sets K from 1 to 1000. The default is 3. The command exits with an error for invalid inputs. Findings appear in the JSON report.

[MIT license](LICENSE)
