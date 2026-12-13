---
_template:
  description: Change how modules depend on each other or who owns what
  status: active
---
## Goal

- What is changing, and what problem does the current shape cause?
- Out of scope:
- Related notes:

## How It Is Today

Check each row against the code.

| Who depends on what | Where (`file:line`) | What happens to it |
| --- | --- | --- |
|  |  |  |

## Decisions

Settle these before writing code.

1. **Decision.** What has to be chosen, in one line.
   - [ ] **Option A (recommended)**: what it means in practice.
     - The main reason for it.
   - [ ] **Option B**: the other way.
     - The main reason against it.

## How It Will Be

```mermaid
flowchart LR
  subgraph App
    Screen["Screen"] --> Adapter["Adapter"]
  end
  subgraph Shared
    Port["Interface"]
    Core["Core"] --> Port
  end
  Adapter -- implements --> Port
```

- The rule in one sentence (who owns what):
- How the rule is enforced (a lint, a test, a review item):

## Phases

Each phase leaves the app working.

### Phase 1

- Files:
- Change:
- Reason for doing it first:
- Check:

### Phase 2

- Files:
- Change:
- Check:

## Risks

| Risk | Level | What we do about it |
| --- | --- | --- |
|  |  |  |

## Going Back

- Up to which phase can this be undone, and how?

## Progress

- [ ] Phase 1
- [ ] Phase 2

## Log

- {{ 'now' | date: '%Y-%m-%d' }}: plan written

## Outcome

- What turned out different from the plan:

> # !Example
>
> ## Goal
>
> - Screens call the database directly. No screen can be tested without a real file on disk.
> - Out of scope: the database schema.
>
> ## How It Is Today
>
> | Who depends on what | Where (`file:line`) | What happens to it |
> | --- | --- | --- |
> | List screen on SQLite | `ListScreen.swift:34` | Goes through `NoteStore` |
> | Editor on SQLite | `Editor.swift:120` | Goes through `NoteStore` |
> | Export on SQLite | `Export.swift:15` | Stays. It runs once and needs raw rows |
>
> ## Decisions
>
> 1. **Shape of the store.** One interface, or one for each screen?
>    - [x] **One interface (recommended)**: six methods, shared by all screens.
>      - Small enough to fake in a test.
>    - [ ] **One for each screen**: the list and the editor get their own.
>      - Four of the six methods would be written twice.
>
> ## Phases
>
> ### Phase 1
>
> - Files: `NoteStore.swift` (new), `SQLiteNoteStore.swift` (new)
> - Change: add the interface and wrap the current queries.
> - Reason for doing it first: nothing uses it yet, so nothing can break.
> - Check: the store tests pass on a real file.
>
> ### Phase 2
>
> - Files: `ListScreen.swift`, `Editor.swift`
> - Change: use the store. Delete the direct calls.
> - Check: a search for `import SQLite` finds only the store and the export.
