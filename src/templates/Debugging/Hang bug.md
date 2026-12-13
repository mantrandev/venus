---
_template:
  description: Investigate a freeze or endless loop that leaves no crash log
  status: active
---
## Report

- Who reported it, and what were they doing?
- Other reports that look the same:

## Symptom

- What stops responding: the whole app, one window, one control?
- Does it come back, and after how long?
- CPU while it hangs (near zero means waiting, 100% means looping):
- Last line in the log:

## Environment

- OS and version:
- App version:
- Size of the data involved:

## Investigation

- Take a stack sample or CPU profile during the hang. What is on top?
- Which single action sets it off?
- Is something slow running on the main thread: a big loop, a file read, a call to another process?
- Are two things waiting for each other?
- Does an update trigger itself again?
- Does it stop when you turn off half of the features? Which half?
- Does it still hang with a profiler attached? If not, suspect timing.
- What is the smallest case that still hangs?

## Ruled Out

- What, and how you know:

## Root Cause

- 

## Workaround

- What users can do until the fix ships:

## Fix

- What changes:
- [ ] The smallest case no longer hangs
- [ ] The reporter confirmed it
