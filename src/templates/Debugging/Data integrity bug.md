---
_template:
  description: Track down stored data that is wrong, missing or out of date
  status: active
---
## Report

- Who noticed, and what did they see?
- Other reports that look the same:

## Damage

- Which field or record is wrong?
- What is stored, and what should be stored?
- How many records are affected? (query used)
- Is it still getting worse?

## Investigation

- List every place that writes this field. Do they all write it the same way?
- Is the value worked out from other data? Does every save path work it out again?
- Are empty, missing and zero treated as the same thing somewhere?
- Do two processes or devices write it? Which one wins?
- What do the bad records have in common: age, source, app version?

## Root Cause

- 

## Stop the Damage

- Fix for new writes:

## Repair Old Data

- Can the right value be rebuilt, and from what?
- [ ] Back up first
- [ ] Try the repair on a copy
- [ ] Run it, then run the count query again

## Proof

- [ ] A test covers every write path
- [ ] The count of bad records is zero

> # !Example
>
> ## Report
>
> - A user sees "12 notes" on a notebook that holds 9.
>
> ## Damage
>
> - `notebooks.note_count` is too high. It should equal the number of live notes.
> - 41 of 300 notebooks, found with:
>
> ```sql
> SELECT b.id FROM notebooks b
> WHERE b.note_count <> (
>   SELECT count(*) FROM notes n
>   WHERE n.notebook_id = b.id AND n.deleted_at IS NULL
> );
> ```
>
> ## Investigation
>
> | Write path | Updates the count? |
> | --- | --- |
> | Create note | Yes |
> | Delete note | Yes |
> | Move note | Only on the new notebook |
>
> ## Root Cause
>
> - Moving a note adds one to the target and never takes one from the source.
>
> ## Stop the Damage
>
> - Drop the column and count on read. The query takes 2 ms with 10,000 notes.
>
> ## Repair Old Data
>
> - Nothing to repair. The wrong values go away with the column.
