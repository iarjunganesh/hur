# ADR-006: Realistic, fictional names from Statistics Sweden

**Accepted 2026-12-06.** The maintainer chose realistic names for the eight site records and the
100-person workforce. The roster remains synthetic. [Claim boundary](../../product/claims.md).

## Source and derivation

[Statistics Sweden (SCB), published by Dahlgren (2021)](https://doi.org/10.5878/s91g-y391) supplies
name frequencies for people registered in Sweden on 31 December 2020. The archive used on
2026-12-06 had SHA-256 `908602a4ea1e0ccc577c74bb8b71fe2b0d428ef4cb3c2d84c44319d8f8360351`.
The dataset and SCB terms permit redistribution under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) with Statistics Sweden or SCB credited.

[`derive-names.ts`](../../../scripts/derive-names.ts) keeps names with at least 200 carriers and reads
only the names and totals. The [adapted list](../../../huggingface/dataset/names-sweden-2020.json)
records the licence URL, the adaptation in `changes`, and the source totals in
`carriersInSource`. The [dataset README](../../../huggingface/dataset/README.md#names) documents
attribution and how to rebuild it. The site credits SCB in the footer.

## Selection and checks

- Draw first names and surnames independently, weighted by carrier counts. Pick the first-name
  list in proportion to its carriers. The result records neither the choice nor a person's
  origin, gender or other personal characteristics.
- Draw names from a separate seeded sequence after generating all other attributes. A test
  replaces the name list and verifies that the other workforce columns stay identical.
- For the site, take the first eight unique, eligible draws from its fixed seed. Require an
  estimated 20 people to share each full name. The estimate is first-name carriers × surname
  carriers ÷ total surname carriers. It assumes independent pairing.
- [`EXCLUDED_NAMES`](../../../scripts/lib/names.ts) filters recognisable names. Both `check:site`
  and `check:data` enforce listed, unique and eligible names. Only the site check applies the
  estimated 20-person threshold. Personal-data shape scans also run.
- After changing a seed, list or exclusion, regenerate the workforce and, where needed, the
  site draws and screenshots. Run `npm run check`.

## Alternatives and limits

Placeholder names were safe to spot and made the demo less realistic. Faker outputs can change
with dependency updates, and its Swedish Python locale can generate valid identity numbers.
Mixed locales would require invented origin weights.

The site's eight names were estimated to have 41 to 892 carriers. Of the dataset's 100 names,
75 were below the site threshold and 20 below one, with a median around six. The maintainer
accepted the dataset risk for synthetic job attributes. The dataset contains no pay or protected
characteristics and is unused by the site.

A matching name can belong to a real person. The exclusion list and scanners reduce risk. The
weights include all ages, reflect a 2020 snapshot, and omit 34% of surname carriers at the
200-carrier cutoff. Independent pairing changes full-name frequencies. See the
[dataset limitations](../../../huggingface/dataset/README.md#names).
