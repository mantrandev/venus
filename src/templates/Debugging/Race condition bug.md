---
_template:
  description: Chase a bug that comes and goes and probably depends on timing
  status: active
---
## Symptom

- What goes wrong:
- How often (for example 3 in 50 tries):
- Reports (link or quote):

## Environment

- OS and version:
- App version:
- Only on one machine, or on all of them?

## Timeline

Write the order that works and the order that fails.

| Step | Works | Fails |
| --- | --- | --- |
| 1 |  |  |
| 2 |  |  |

## Investigation

- Which two things can run at the same time?
- What do they share: a row, a file, a cache, a variable?
- Is something read before it has finished loading? What signal should it wait for?
- What can change between a check and the action after it?
- Can messages arrive twice, late or out of order?
- Add a delay at the suspect spot. Does it now fail every time?

## Make It Repeatable

- The delay, script or test that forces the bad order:

## Root Cause

- 

## Fix

- What makes the bad order impossible, not just rare:

## Proof

- [ ] The forced bad order now works
- [ ] Many runs in a row without a failure (how many):
