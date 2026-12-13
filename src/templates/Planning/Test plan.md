---
_template:
  description: Decide what to test, how, and what you knowingly leave out
  status: active
---
## Scope

- Being tested:
- Not being tested:
- Related notes:

## Biggest Risks

- What is most likely to break?
- What would hurt most if it did?

## Cases

Start with the risks above. Level is unit, integration, end to end or by hand.

| Case | Level | Expected | Passed |
| --- | --- | --- | --- |
| Normal use |  |  |  |
| Empty or missing input |  |  |  |
| Very large input |  |  |  |
| Interrupted halfway |  |  |  |
| Done twice |  |  |  |

## Where to Run It

- Platforms, versions, sample data:

## Gaps

- What stays untested, and why that is fine:

## Results

- [ ] Every case passes
- Bugs found (link a note for each):

> # !Example
>
> ## Scope
>
> - Being tested: importing a folder of Markdown files.
> - Not being tested: importing from other apps.
>
> ## Biggest Risks
>
> - Most likely to break: odd file names.
> - Would hurt most: overwriting notes that already exist.
>
> ## Cases
>
> | Case | Level | Expected | Passed |
> | --- | --- | --- | --- |
> | Folder with three notes | Integration | Three notes, titles from the first heading | Yes |
> | Empty file | Unit | A note named after the file | Yes |
> | File name with emoji | Integration | Imported, name kept | Yes |
> | 10,000 files | By hand | Under a minute, window still responds | No, 3 minutes |
> | Quit halfway | By hand | No half-written notes | Yes |
> | Import the same folder twice | Integration | A second copy, the first is untouched | Yes |
>
> ## Where to Run It
>
> - macOS and Windows. Windows has stricter file names.
>
> ## Gaps
>
> - Network drives. Nobody has asked, and they are hard to set up.
>
> ## Results
>
> - [ ] Every case passes
> - Bugs found: import saves after every file. Save in groups of 500.
