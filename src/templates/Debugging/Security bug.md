---
_template:
  description: Handle a weakness that someone could exploit, from report to disclosure
  status: active
---
Keep this note private until the fix is out.

## Report

- Who found it, and how did it reach us?
- Severity (critical, high, medium, low):
- Affected versions:

## Weakness

- Where it is (endpoint, file, code path):
- What an attacker needs first (an account, network access, a click):
- What they could then read, change or break:
- Any sign that it has been used? (what was checked)

## Contain It

- [ ] Can the feature be turned off until the fix ships?
- [ ] Change any key, token or password that may have leaked

## Root Cause

- 

## Fix

- What changes:
- Where else does the same pattern appear?

## Proof

- [ ] The original attack no longer works
- [ ] A test covers it
- [ ] Someone else reviewed the fix

## Disclosure

- [ ] Reply to the reporter
- [ ] Tell affected users, if any
- [ ] Publish an advisory
