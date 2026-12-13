---
_template:
  description: Find out whether something can be built, and how, before you plan it
  status: active
---
## Question

- What are we trying to find out?
- What will we do with the answer?
- Time limit for this spike:

## Findings

Test each claim or read the docs for it. Write down how you know.

| Claim | Holds? | Evidence |
| --- | --- | --- |
|  |  |  |

## Possible Approach

- If it can be done, the shortest route to a working version:
- What it would depend on:

## Decisions to Make

1. **Decision.** One line on what has to be settled before planning starts.
   - [ ] **Option A (recommended)**: what it means in practice.
     - The main reason for it.
   - [ ] **Option B**: the other way.
     - The main reason against it.

## Dead Ends

- What was ruled out, and the reason, so nobody tries it again:

## Verdict

- Yes, no, or yes with conditions:
- Rough size of the work:
- Next step:

> # !Example
>
> ## Question
>
> - Can the app open a 50 MB Markdown file without freezing?
> - Time limit: one day.
>
> ## Findings
>
> | Claim | Holds? | Evidence |
> | --- | --- | --- |
> | The editor only draws visible lines | Yes | 900 DOM nodes with a 1.2 million line file |
> | Parsing runs off the main thread | No | 3.8 s block on open, seen in the profiler |
> | The preview can handle it | No | Runs out of memory at about 20 MB |
>
> ## Possible Approach
>
> - Open large files in edit mode only, and parse in slices of 25 ms.
>
> ## Verdict
>
> - Yes, with the preview turned off above 5 MB.
> - Rough size: three days.
> - Next step: write the feature plan.
