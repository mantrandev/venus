---
_template:
  description: Turn a clear request into ordered steps, risks and checks before you write code
  status: active
---
## Request

- What has to change, and why?
- Out of scope:
- Related notes:

## What the Code Does Today

Read the code first. Give `file:line` for each point.

- 

## Decisions

Settle these before writing code.

1. **Decision.** What has to be chosen, in one line.
   - [ ] **Option A (recommended)**: what it means in practice.
     - The main reason for it.
   - [ ] **Option B**: the other way.
     - The main reason against it.

## Design

```mermaid
flowchart LR
  Input["Input"] --> Change["New part"] --> Output["Output"]
```

- What is new, what changes, what stays:

## Phases

Each phase can be merged on its own.

### Phase 1: Name

1. **Step** (`path/to/file`)
   - Change:
   - Reason:
   - Check:

### Phase 2: Name

1. **Step** (`path/to/file`)
   - Change:
   - Reason:
   - Check:

## Tests

- Unit:
- Integration:
- By hand:

## Risks

| Risk | Level | What we do about it |
| --- | --- | --- |
|  |  |  |

## Size

| Phase | Small, medium or large |
| --- | --- |
| 1 |  |
| 2 |  |

## Done When

- [ ] Phase 1 merged
- [ ] Phase 2 merged
- [ ] Every check above passes

## Outcome

- What turned out different from the plan:

> # !Example
>
> ## Request
>
> - Deleted notes are gone at once. Keep them in a trash for 30 days.
> - Out of scope: undo inside the editor.
>
> ## What the Code Does Today
>
> - `db.rs:210` runs `DELETE FROM notes` right away.
> - `list.rs:44` and `search.rs:61` read every row with no filter.
>
> ## Decisions
>
> 1. **Where deleted notes live.** Same table or another one?
>    - [x] **A `deleted_at` column (recommended)**: empty means the note is live.
>      - Restore is one update, and tags stay attached.
>    - [ ] **A second table**: move the row there.
>      - Tags and links would have to move as well.
>
> ## Design
>
> ```mermaid
> stateDiagram-v2
>   [*] --> Live
>   Live --> Trash: delete
>   Trash --> Live: restore
>   Trash --> [*]: 30 days or delete forever
> ```
>
> ## Phases
>
> ### Phase 1: Store
>
> 1. **Add the column** (`db.rs`)
>    - Change: a migration adds `deleted_at`, empty for old rows.
>    - Reason: nothing reads it yet, so this is safe to ship alone.
>    - Check: a database from the last release opens, and all notes are there.
> 2. **Filter every read** (`list.rs`, `search.rs`)
>    - Change: skip rows with a date.
>    - Reason: otherwise deleted notes show up in search.
>    - Check: a test deletes a note and searches for it.
>
> ### Phase 2: Screen
>
> 1. **Trash view** (`Sidebar.tsx`)
>    - Change: a Trash row with Restore and Delete forever.
>    - Check: delete, restore, and find the note in its old notebook.
>
> ## Risks
>
> | Risk | Level | What we do about it |
> | --- | --- | --- |
> | A read without the filter shows deleted notes | High | One shared query builder, one test for each view |
> | The 30 day cleanup removes live notes | High | The query requires a date. Test with an empty one |
>
> ## Size
>
> | Phase | Small, medium or large |
> | --- | --- |
> | 1 | Medium |
> | 2 | Small |
