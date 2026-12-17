# Vietnamese native review packet (12/17–12/18)

`vi-strings-1218.tsv` (UTF-8 with BOM, tab-separated): 2208 Vietnamese strings added or edited
since commit `ab4b2a66`, taken at `0dd3eeec`. None has had a native review. It has not been sent to anyone.

Columns: `file`, `key`, `ko_source` (empty for 2 rows with no Korean counterpart), `vi_current`, `change` (`new` / `edited`).

What the reviewer checks: meaning matches the Korean source; natural, polite everyday Vietnamese;
`{placeholders}` kept exactly; no fortune-telling claim stronger than the source.

Return format: add a `vi_suggested` column and fill only the rows that need a change.
Do not edit the JSON files directly: `vi` content is locked to its translation source and hand edits fail the tests.
