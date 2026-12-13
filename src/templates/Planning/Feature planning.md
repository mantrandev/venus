---
_template:
  description: Think a feature through, then track it until it ships
---
## Goal

- Who needs this, and what can they not do today?
- How will we know it works for them?

## Not Included

- 

## What Others Do

- Similar features, user requests, libraries worth a look:

## Approach

- The idea in two sentences:
- Why this and not the obvious alternative:

## From the User's Side

1. How they find it, use it and see that it worked:

- With no data:
- When it fails:

## Open Questions

1. **Place.** Where in the app does it live?
   - [ ] **Option A (recommended)**: where, and why there.
   - [ ] **Option B**: the other place.
2. **Default.** Is it on for everyone?
   - [ ] **On**: everyone gets it.
   - [ ] **Off, behind a setting**: people choose it.
3. **Platforms.** Does it work the same everywhere?
   - [ ] **The same everywhere**: one behaviour to build and explain.
   - [ ] **Different on some**: which ones, and why.
4. **Reuse.** Is there already something in the app that does part of this?
   - [ ] **Build on it**: name it.
   - [ ] **Start new**: why nothing fits.

## Tasks

- [ ] Core logic, with tests
- [ ] User interface
- [ ] Empty, loading and error states
- [ ] Keyboard and accessibility
- [ ] Try it on every platform
- [ ] Docs and release note

## Notes

- 

## Outcome

- Pull request:
- What we left for later:

> # !Example
>
> ## Goal
>
> - People who write many similar notes copy an old one and delete the text. They want a blank form instead.
> - It works if a weekly report starts in under five seconds.
>
> ## Not Included
>
> - Sharing templates with other people.
>
> ## Approach
>
> - A template is a normal note with a flag. Picking one copies its text into the empty note.
> - A separate template format would need its own editor.
>
> ## From the User's Side
>
> 1. Open a new note, press the shortcut, type a few letters, press Enter.
>
> - With no data: the built-in templates are always there.
> - When it fails: the empty note stays as it was.
>
> ## Open Questions
>
> 1. **Place.** Where do people pick a template?
>    - [x] **In the empty note (recommended)**: that is the moment they need it.
>    - [ ] **In the file menu**: nobody looks there.
>
> ## Tasks
>
> - [x] Core logic, with tests
> - [x] Picker with search and preview
> - [ ] Docs and release note
