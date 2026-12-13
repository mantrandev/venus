---
_template:
  description: Write up a bug whose cause you already know and are about to fix
  status: active
---
## What Happens

- What the user sees:
- How bad it is, and who is affected:

## What Should Happen

- 

## Steps to Reproduce

1. 

## Root Cause

- The line or assumption that is wrong (`file:line`):
- Why it was not caught earlier:

## Fix

- What changes:
- What else uses the same code:

## Proof

- [ ] A test fails without the fix and passes with it
- [ ] The steps above no longer show the bug

## Related

- Issues, commits, earlier notes:

> # !Example
>
> ## What Happens
>
> - Renaming a tag to a name that differs only in case deletes the tag from every note.
> - Data loss. Anyone who fixes the casing of a tag hits it.
>
> ## What Should Happen
>
> - `Rust` becomes `rust` and stays on the same notes.
>
> ## Steps to Reproduce
>
> 1. Tag two notes with `Rust`.
> 2. Rename the tag to `rust`.
> 3. Both notes have no tag.
>
> ## Root Cause
>
> - `tags.rs:88` adds the new name, then removes the old one.
> - The `name` column ignores case, so both names are the same row:
>
> ```mermaid
> sequenceDiagram
>     participant UI
>     participant DB
>     UI->>DB: insert "rust"
>     DB-->>UI: row 7 exists, ignored
>     UI->>DB: delete "Rust"
>     DB-->>UI: row 7 deleted
> ```
>
> ## Fix
>
> - Update the row in place.
>
> ```diff
> -insert_tag(tx, new)?;
> -delete_tag(tx, old)?;
> +tx.execute("UPDATE tags SET name = ?1 WHERE name = ?2", (new, old))?;
> ```
>
> ## Proof
>
> - [x] `rename_tag_case_only` fails without the fix and passes with it
> - [x] The steps above no longer show the bug
