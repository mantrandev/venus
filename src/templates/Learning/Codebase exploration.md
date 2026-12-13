---
_template:
  description: Read an unfamiliar codebase with a question in mind and keep what you learn
  status: active
---
## Source

- Repository:
- Commit (line numbers below belong to this one):

## Why I Am Reading It

- What will I do with what I learn?

## Questions

1. 

## Way In

- Where the program starts:
- How to run it:
- The folders that matter:

## Map

```mermaid
flowchart LR
  Entry["Entry point"] --> Core["Core"] --> Store["Storage"]
```

## One Path, Start to End

Pick one action and follow it. Note the `file:line` at each step.

1. 

## Answers

- Question, answer, and where in the code it shows:

## Worth Copying

- 

## Not for Us

- What fits them but not us, and why:

## Open

- What I still do not understand:

> # !Example
>
> ## Source
>
> - Repository: a terminal file manager
> - Commit: `4f1c9ab`
>
> ## Why I Am Reading It
>
> - Our file list stutters in big folders. Theirs does not.
>
> ## Questions
>
> 1. How does it show a folder with 100,000 files at once?
>
> ## Way In
>
> - Where the program starts: `src/main.rs`
> - The folders that matter: `src/fs`, `src/ui`
>
> ## One Path, Start to End
>
> 1. `ui/input.rs:52` gets the Enter key and sends `OpenFolder`.
> 2. `fs/reader.rs:31` starts a thread that reads names in groups of 1,000.
> 3. `ui/list.rs:77` draws the first group and does not wait for the rest.
> 4. `fs/reader.rs:90` reads size and date only for rows on screen.
>
> ## Answers
>
> - It never waits for the full list. Size and date are read late: `fs/reader.rs:90`.
>
> ## Worth Copying
>
> - Read names first, details when a row is shown.
>
> ## Not for Us
>
> - One thread per folder. We already have a thread pool.
>
> ## Open
>
> - What happens when a file is deleted between steps 2 and 4?
