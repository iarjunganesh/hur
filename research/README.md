# Bilingual policy retrieval evaluation

HUR-008 compares HuR's keyword search with a pinned multilingual E5 checkpoint. The corpus is
the eight fictional policy passages in the app seed. The held-out set contains 40 new questions.
Each language has 16 answerable questions and four queries for which the corpus has no answer.
The answerable cases cover annual leave, onboarding, offboarding and AI use equally.

The queries and expected passage IDs were set before running either method. The app corpus is
shared with the five-case [smoke set](../huggingface/dataset/README.md). The held-out unit is the
query. The loader rejects duplicates, exact queries from the smoke set after normalization,
and expected IDs outside the query's language. Unanswerable cases include both unrelated queries
and queries that use policy terms to ask for information the corpus omits.

## Reproduce the comparison

From the repository root, use Node.js 26+, uv and CPython 3.13 or newer (`.python-version` selects 3.15) on x64 Windows or Linux.

```sh
npm ci --ignore-scripts
uv sync --locked --project research
uv run --locked --project research python -m unittest discover -s research
uv run --locked --project research python research/evaluate.py
```

The command prints JSON to stdout. To save a copy, redirect stdout using your shell.
The lockfile targets x64 Windows and Linux.
The recorded run used Windows. The first
embedding run downloads the public model files. Use `--offline` once they are cached or
`--keyword-only` to evaluate just the keyword baseline.

- **Keyword** calls the live TypeScript implementation through `keyword.ts`.
- **Embedding** uses CPU PyTorch float32, normalized mean pooling, and cosine similarity. It
  encodes the same query and passage prefixes as the browser adapter. The
  [pinned upstream checkpoint](https://huggingface.co/intfloat/multilingual-e5-small/tree/614241f622f53c4eeff9890bdc4f31cfecc418b3)
  supplies MIT-licensed safetensors weights. The browser uses a separate q8 ONNX conversion.
- **Answerable queries** get credit when the expected passage in the query's language ranks
  first or appears in the first three results. Both methods search the full bilingual corpus.
- **Unanswerable queries** get credit for returning no result. Keyword search can abstain when
  no terms overlap. Embedding search returns the nearest three passages without a threshold.

The JSON records ranks, counts and rates by language and overall, plus hashes of the test set
and corpus. An empty metric denominator yields a JSON null. Results describe this small synthetic
corpus and the chosen checkpoints. They provide no estimate of production performance or of
agreement with browser rankings.

## Observed results

The [2026-12-14 run](results.json) used CPython 3.13.15, PyTorch 2.15.0+cpu and Transformers 5.27.1
on Windows. An offline rerun produced byte-identical JSON.

| Query language | Method | Expected passage first | Expected passage in top 3 | No result on unanswerable queries |
| --- | --- | --- | --- | --- |
| Both | Keyword | 21/32 | 23/32 | 6/8 |
| Both | CPU E5 | 23/32 | 30/32 | 0/8 |
| English | Keyword | 13/16 | 13/16 | 2/4 |
| English | CPU E5 | 13/16 | 16/16 | 0/4 |
| Swedish | Keyword | 8/16 | 10/16 | 4/4 |
| Swedish | CPU E5 | 10/16 | 14/16 | 0/4 |

CPU E5 retrieved more of the labelled passages in the top three. It also returned results
for every unanswerable query, as expected from the ranking rule. The English top-one count
was the same for both methods. This set was used for descriptive comparison without fitting
a threshold or testing for statistical significance.
