# HuR synthetic data

The workforce and smoke set are synthetic and licensed [CC BY 4.0](../../LICENSE-DOCS).
The [name list](#names) carries separate SCB attribution. A Hugging Face upload needs maintainer
approval and a dataset card documenting these limits.

## Policy retrieval smoke set: `evaluation.json`

Five synthetic English and Swedish queries, including a negative case, use policies in
`public/data/seed.json`. Run the keyword smoke set with `npm run eval`. One local embedding
comparison is recorded in the [plan](../../docs/product/plan.md#pr-7-transformersjs-bundled-and-measured-hur-002);
the separate [held-out query evaluation](../../research/README.md) compares keyword and CPU E5
retrieval on the same small synthetic policy corpus.

## Synthetic workforce: `workforce.csv`

[`generate-workforce.ts`](../../scripts/generate-workforce.ts) draws 100 fictional records in six
teams using seed `0x4852` and reference date 2026-12-01. Edit the generator and run
`npm run generate:workforce`. `npm run check` detects drift or invalid records.

| Column | Meaning |
| --- | --- |
| `employee_id` | `E001` to `E100`, in a shuffled order, so identifiers do not group people by team |
| `name` | A fictional, realistic name: a first name and a surname drawn independently from the [name list](#names). Unique, and independent of every other column |
| `team` | Engineering (30), Operations (18), Customer Support (16), Sales (14), People (12), Finance (10) |
| `role` | One of the team's roles; each team has one head, and teams over 15 people have two team leads |
| `level` | `L1` to `L3` for individual contributors, `L4` for team leads, `L5` for the team head |
| `manager_id` | The person's manager, in the same team and at a higher level; empty for the six team heads |
| `employment_type` | `Permanent` or `Fixed-term` |
| `status` | `Active`, `Joining` (starts after the reference date) or `Leaving` (ends within 90 days after it) |
| `location` | Stockholm, Göteborg, Malmö, Uppsala or Remote |
| `start_date`, `end_date` | ISO dates. A fixed-term contract always has an end date; a permanent one only when the person is leaving |
| `fte` | `1.0`, `0.8` or `0.5` |

Use this single snapshot for workflow and analytics tests. It contains job attributes, with no pay,
protected characteristics, identity numbers or contact details. Its distributions come from
the generator and cannot establish real-world correlations or bias.

## Names

`names-sweden-2020.json` holds 1,729 women's first names, 1,670 men's first names and 4,384 surnames
with at least 200 carriers in Sweden on 31 December 2020. Names are drawn independently using carrier
weights and exclusions. The site's eight draws require an estimated 20 full-name carriers.
See [ADR-006](../../docs/engineering/decisions/006-realistic-names.md).

**Source:** Statistics Sweden (SCB). Published as Dahlgren, P. M. (2021), *Statistik över namn
efter födelseland 2020*, Svensk nationell datatjänst, <https://doi.org/10.5878/s91g-y391>, under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

**Adapted.** [`derive-names.ts`](../../scripts/derive-names.ts) keeps names with at least 200
carriers and their totals. It drops country of birth. `carriersInSource` includes omitted names.
The JSON records the adaptation under `changes`.

**Limitations.**

- The snapshot covers all ages and excludes 34% of surname carriers at the cutoff. SCB stopped
  producing name statistics in 2024.
- Independent pairing changes full-name frequencies. An estimated 75 of the 100 workforce draws
  have fewer than 20 carriers, and 20 have fewer than one. A matching name can belong to a real
  person. The records contain only fictional job attributes.
