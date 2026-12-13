---
_template:
  description: Make something slow faster, with numbers from before and after
  status: active
---
## Symptom

- Which action is slow, and how slow does it feel?
- Always, or only with a lot of data or on some devices?
- Where is it fast? The difference is a clue.

## Target

- How fast is fast enough?

## Measurement

- How it is measured (tool, command, steps):
- Device and data size:

| What | Before | After |
| --- | --- | --- |
|  |  |  |

## Bottleneck

Follow the time and note the `file:line` where it goes.

- Is one call made far more often than it needs to be?
- Is there a loop inside a loop, or a full scan for each item?
- Is something blocking the main thread?
- Is a result thrown away and worked out again?
- Remove the suspect and measure again. Does the time go away?

## Fixes to Try

Biggest gain for the least work first.

1. [ ] First fix, and the gain you expect

## Result

- Commit or pull request:
- Did it reach the target?

## Found Along the Way

- Other slow spots, left alone for now:

> # !Example
>
> ## Symptom
>
> - Typing in search lags by about half a second. Only with more than 5,000 notes.
>
> ## Target
>
> - Under 50 ms per key press.
>
> ## Measurement
>
> - Timer around the search call, 20 runs, 10,000 notes, M2 laptop.
>
> | What | Before | After |
> | --- | --- | --- |
> | Query | 35 ms | 8 ms |
> | Draw the list | 410 ms | 12 ms |
> | Total per key | 445 ms | 20 ms |
>
> ## Bottleneck
>
> - The query is not the problem. `NoteList.tsx:140` draws every result:
>
> ```mermaid
> flowchart LR
>   Key["Key press"] --> Query["Query: 35 ms"] --> Draw["Draw 10,000 rows: 410 ms"]
> ```
>
> - With drawing stubbed out, a key press takes 36 ms.
>
> ## Fixes to Try
>
> 1. [x] Draw only the rows on screen. Saves about 400 ms.
> 2. [x] Stop reading the full body for each result. Saves about 25 ms.
> 3. [ ] Wait for a pause in typing. Not needed any more.
>
> ## Result
>
> - 445 ms down to 20 ms. Target met.
>
> ## Found Along the Way
>
> - The tag list also draws every row. Fine below 500 tags.
