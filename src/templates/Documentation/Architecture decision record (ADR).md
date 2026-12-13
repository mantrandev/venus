---
_template:
  title: ADR-000 Decision in a few words
  description: Record one technical decision, why it was made and what follows from it
---
- Status: proposed
- Date: {{ 'now' | date: '%Y-%m-%d' }}
- Decided by:

## Context

- What makes this decision necessary now?
- What limits us: time, skills, cost, existing systems?

## Decision

We will …

```mermaid
flowchart LR
  A["Part one"] --> B["Part two"]
```

## Alternatives

| Option | Why not |
| --- | --- |
|  |  |

## Consequences

- Gets easier:
- Gets harder:
- Has to be done next:

## Look at This Again When

- The change that would make this decision wrong:

## Related

- Earlier records this one extends or replaces:

> # !Example
>
> - Status: accepted
> - Date: 2026-03-02
> - Decided by: Linh, Tom
>
> ## Context
>
> - The app needs search that answers while you type, on up to 50,000 notes.
> - It has to work offline, and we are two people.
>
> ## Decision
>
> We will use the full-text index built into SQLite. The database keeps it up to date with triggers.
>
> ```mermaid
> flowchart LR
>   App["App"] -->|write| Notes[("notes")]
>   Notes -->|trigger| Index[("search index")]
>   App -->|query| Index
> ```
>
> ## Alternatives
>
> | Option | Why not |
> | --- | --- |
> | A separate search engine | A second process to ship and keep in step |
> | Scan every note | 600 ms per query at 50,000 notes |
>
> ## Consequences
>
> - Gets easier: one file holds everything, so backup is a copy.
> - Gets harder: typo tolerance. SQLite does not have it.
> - Has to be done next: build the index for existing databases.
>
> ## Look at This Again When
>
> - Users ask for typo tolerance, or notes pass 500,000.
