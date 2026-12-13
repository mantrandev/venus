---
_template:
  description: Change the shape of code without changing what it does
  status: active
---
## Goal

- What is hard today because of this code?
- What will be easy afterwards?

## Must Stay the Same

- Behaviour, output, file formats, public names:

## How It Works Today

Read the code, do not trust memory. Include the odd cases.

- 

## Safety Net

- Tests that already cover it:
- [ ] Tests to add before touching anything

## Before and After

```mermaid
flowchart TD
  subgraph Before
    B1["Screen"] --> B2["Logic and state, mixed"]
  end
  subgraph After
    A1["Screen"] --> A2["Thin layer"] --> A3["Logic on its own"]
  end
```

## Phases

Small steps. Tests pass after each one.

### Phase 1

- Files:
- Change:
- Proof that nothing changed:

### Phase 2

- Files:
- Change:
- Proof that nothing changed:

## Risks

| Risk | Level | What we do about it |
| --- | --- | --- |
|  |  |  |

## Progress

- [ ] Safety net in place
- [ ] Phase 1
- [ ] Phase 2
- [ ] Old code deleted

## Outcome

- Surprises, and bugs found but not fixed here:
