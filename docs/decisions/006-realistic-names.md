# ADR-006: Realistic, fictional names from Statistics Sweden's name statistics

**Status:** Accepted 2026-12-06
**Traces to:** the maintainer's decisions of 2026-12-06: realistic names in place of
"Demo Person", including names from outside Sweden, on the site as well as in the dataset.
**Changes:** the roster rule in `check-site` and `check:data`; amends the "Synthetic data only"
row of [`../CLAIMS.md`](../CLAIMS.md).

## Context

Every person in HuR was "Demo Person A" to "H" on the site, and "Demo Person 001" to "100" in the
workforce dataset. A reader can't mistake a placeholder for a real person, and a check can flag
any realistic name as possibly real data. But a roster of placeholders doesn't look like a Swedish
workplace, and a Swedish workplace has names from many countries.

## Decision

- **Every name is a first name and a surname drawn independently from a fixed list.** The list is
  [`huggingface/dataset/names-sweden-2020.json`](../../huggingface/dataset/names-sweden-2020.json):
  the women's first names, men's first names and surnames carried by at least **200** people
  registered in Sweden on 31 December 2020, with how many carry each.
  - **Source.** Statistics Sweden (SCB), as published by Dahlgren, P. M. (2021), *Statistik över
    namn efter födelseland 2020*, Svensk nationell datatjänst,
    <https://doi.org/10.5878/s91g-y391>. The archive used on 2026-12-06 had the SHA-256
    `908602a4ea1e0ccc577c74bb8b71fe2b0d428ef4cb3c2d84c44319d8f8360351`, as its catalogue entry
    lists.
  - **Licence.** The dataset and SCB's own terms (§6–7 of SCB's general terms, shipped with it)
    grant use and redistribution under
    [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), provided "Statistics Sweden" or
    "SCB" is named as the source. This fits ADR-005.
  - **Derivation.** [`scripts/derive-names.ts`](../../scripts/derive-names.ts) reads only the name
    and the total carriers. It never reads the country-of-birth columns, so the list holds no
    country of birth.
  - **An adaptation, and marked as one.** CC BY 4.0 asks that changes be indicated. The list
    keeps only names with at least 200 carriers and drops every column but the total, so it
    records the licence's URL and a `changes` note saying so, and the dataset README repeats it.
    It also records `carriersInSource`, the carriers of every name in the source, which the
    estimate below needs. `check:data` fails if the licence URL or the note is missing.
- **The mix comes from the data, not from a choice.** Names are drawn in proportion to how many
  people in Sweden carry them. That brings in names of every origin as often as they occur, and
  nobody chooses percentages by origin.
- **Names never depend on anything else, and nothing depends on them.** The generator draws them
  after every other column, from their own seeded sequence. A test swaps the name list and checks
  that no other column changes. No column records origin, gender or anything a name might suggest.
  The first-name list is chosen in proportion to the carriers of each list, and the choice is not
  recorded.
- **The site's eight people get names too, and only widely shared ones.** They are the first eight
  names drawn from a fixed seed that an estimated **20** or more people in Sweden share, and a test
  holds them to it, so the names on the site were drawn, not picked. The estimate is the carriers
  of the first name × the carriers of the surname ÷ the carriers of every surname: how many people
  would carry the full name if first names and surnames paired at random. Real names do not pair
  at random, so it is an estimate, not a count. The site is public and shows its people in HR
  situations, such as being offboarded, so a name on it must be one that many people share and
  that cannot single anyone out. The rule removed two of the first eight draws, at about 10 and 4.
  The dataset does not apply it; see Consequences.
- **Well-known names are excluded.** `EXCLUDED_NAMES` in
  [`scripts/lib/names.ts`](../../scripts/lib/names.ts) lists 37 names of well-known Swedes that
  the list could otherwise produce. The drawer skips them and the checks reject them.
- **The checks change.** `check-site` and `check:data` now require that every name is a listed
  first name and surname, unique and not excluded, in place of the "Demo Person" pattern.
  `check-site` also requires the estimate of 20 for the site's names. The
  scans for personal-data shapes (personal identity numbers, e-mail addresses, phone numbers) are
  unchanged.
- **Still out:** personal identity numbers, e-mail addresses, phone numbers, addresses, ages,
  gender, ethnicity, pay and every other protected characteristic.

## Alternatives considered

- **Python Faker, `sv_SE` locale.** Python is not in the toolchain until PR 9
  ([ADR-004](004-typescript-and-target-stack.md)). Faker's seeded output is not guaranteed to
  stay the same between patch versions, and every release moves each dependency to its latest
  version, so the committed files would change with every refresh. Its Swedish locale also
  generates personal identity numbers with valid checksums, which could belong to real people.
- **`@faker-js/faker`.** No Python, but its output changes between versions in the same way.
- **Faker with several locales and chosen weights.** The weights would be an ethnic mix someone
  made up. Each locale's lists also describe that country's own population, not people in Sweden.
- **Keeping "Demo Person".** Safe and obvious, but it doesn't look like a workplace, which is
  why the maintainer asked for this change.

## Consequences

- **The roster check catches less.** A real person's name made of two listed parts passes, so a
  pasted real record with a common name would not be flagged. Names outside the list are still
  flagged, as are the personal-data shapes. [`../CLAIMS.md`](../CLAIMS.md) says
  "synthetic data, checked by pattern scans and a name list" and no more.
- **Any name may also be a real person's.** With the site's names that is all but certain: an
  estimated 41 to 892 people share each of them. The site and the dataset say every person is
  fictional and any likeness is chance. The exclusion list is not exhaustive. Anyone who
  recognises a drawn name adds it there and regenerates.
- **The dataset's names are rarer.** Without the site's rule, 75 of the 100 workforce names are
  estimated to be shared by fewer than 20 people, the median by about 6, and 20 by fewer than
  one, so most of those 20 probably belong to nobody. A rare full name that a real person does
  carry could point at that person. That risk is accepted for the dataset: it is not shown on the
  site, and it holds only a job's attributes (team, role, level, manager, contract, location,
  dates and hours). Applying the rule there too would change most of its names.
- **Attribution travels with the names.** The site's footer and the dataset README name
  Statistics Sweden and link the licence, and the README says how the list was adapted.
- **Limitations, recorded in the dataset README:**
  - The weights cover people of every age, not only working-age people.
  - The 200-carrier minimum leaves out 34% of surname carriers, mostly rare names, and with
    them a share of names from outside Sweden.
  - Pairing first names and surnames independently makes mixed pairs ("Lars Hussein") more
    common than in real life.
  - The snapshot is from 2020, and SCB stopped producing name statistics in 2024.
- **Changing the list or the seed changes the names.** `npm run check` fails until the workforce
  is regenerated and the site seed and screenshots are updated.
