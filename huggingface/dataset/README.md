# HuR synthetic data

Two synthetic files, licensed CC BY 4.0 with the rest of HuR's data ([ADR-005](../../docs/decisions/005-licensing.md)), and the name list they draw on, which is Statistics Sweden's under CC BY 4.0 ([Names](#names)). Nothing here describes a real person, employer or policy. Nothing is uploaded to Hugging Face yet: an upload needs the maintainer's go-ahead, a dataset card and the limitations below.

## Policy retrieval smoke set: `evaluation.json`

Five hand-authored synthetic test queries (English/Swedish, one negative). The policy passages are in `public/data/seed.json`. This tiny set is a smoke test, not a scientific benchmark. Baseline: `npm run eval`. Semantic embedding results are not measured yet. Any reported result needs an expanded held-out set and the model revision.

## Synthetic workforce: `workforce.csv`

100 fictional people in six teams of a fictional Swedish employer, written by [`scripts/generate-workforce.ts`](../../scripts/generate-workforce.ts) from a fixed seed (0x4852) and a fixed reference date, 2026-12-01. The same code always writes the same file: `npm run check` fails if the CSV and the generator disagree or a rule below breaks. Change the generator, then run `npm run generate:workforce`; never edit the CSV by hand.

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

**What it leaves out, on purpose.** No origin or country of birth, no age, gender, ethnicity, health, religion, family or other protected characteristic; no pay; no personal identity number, e-mail address or phone number. It is for workforce and lifecycle analytics and for testing workflows, never for decisions about people, and it cannot reproduce or reveal bias in real hiring or pay.

**Limitations.** The attributes are drawn independently from fixed weights, so the file shows no real-world correlation (between location and team, say) and no history: one snapshot on one day. Any analysis of it describes the generator, not an organisation.

## Names

`names-sweden-2020.json` holds the women's first names, men's first names and surnames carried by
at least 200 people registered in Sweden on 31 December 2020, with how many people carry each:
1,729, 1,670 and 4,384 names. Every person in HuR, on the site and in `workforce.csv`, has a
first name and a surname drawn from it independently, in proportion to those counts
([ADR-006](../../docs/decisions/006-realistic-names.md)). **Every person is fictional, and a
likeness to a real person is chance.** A short list of well-known people's names is never drawn.
The site's eight people carry only names that an estimated 20 or more people in Sweden share.
The workforce's names are not held to that rule, so many are rarer: see the limitations.

**Source:** Statistics Sweden (SCB). Published as Dahlgren, P. M. (2021), *Statistik över namn
efter födelseland 2020*, Svensk nationell datatjänst, <https://doi.org/10.5878/s91g-y391>, under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

**Adapted.** This is not the original dataset. [`scripts/derive-names.ts`](../../scripts/derive-names.ts)
writes the list from its CSV files, keeping only each name and its total carriers, for names with
at least 200 carriers. The country-of-birth columns and the rarer names are removed, so the list
holds no country of birth. `carriersInSource` sums the carriers of every name in the source,
rarer ones included. The file records the same note under `changes`.

**Limitations.**

- The counts cover people of every age, so names common among older people are over-represented
  for a working population.
- The 200-carrier minimum, which stops a rare surname pointing at one family, leaves out 34% of
  surname carriers, and with them a share of names from outside Sweden.
- First names and surnames are paired independently, so mixed pairs are more common than in real
  life.
- Because of that pairing, a full name can be rarer than either part. If first names and surnames
  paired at random, 75 of the workforce's 100 names would be shared by fewer than 20 people in
  Sweden, and 20 by fewer than one, so those probably belong to nobody. A rare name that someone
  does carry could point at them; this file shows only job attributes beside it.
- The snapshot is from 2020, and SCB stopped producing name statistics in 2024.
