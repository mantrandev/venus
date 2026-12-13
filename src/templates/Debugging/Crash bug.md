---
_template:
  description: Work from a crash log or stack trace to the cause
  status: active
---
## Crash

- What the user was doing:
- Report (link or quote):
- Other reports that look the same:

## Stack Trace

```
Paste the trace here
```

## Environment

- OS and version:
- App version:
- First version that crashes:

## Steps to Reproduce

1. 

## Investigation

- Does it crash every time, or only now and then?
- Is the top frame always the same?
- Which is the first frame that belongs to our code?
- What changed just before it started: a release, a dependency, an OS update?
- Does it crash with a clean profile, or only with this user's data?
- Does it crash on another machine?
- What is the smallest case that still crashes?
- What is still missing from the reporter (log, recording, sample file)?

## Root Cause

- The state the code did not expect, and how it got there:

## Fix

- What changes:
- Is there other code with the same assumption?

## Proof

- [ ] The smallest case no longer crashes
- [ ] A test covers it
