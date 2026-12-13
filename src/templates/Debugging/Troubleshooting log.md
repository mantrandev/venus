---
_template:
  description: Keep track while you work on a tool, server or setup problem with an unknown cause
  status: active
---
## Symptom

- What goes wrong, and since when?
- Exact error message:

```

```

## Environment

- OS and versions:
- What changed just before it started:

## What I Tried

1. **Guess**:
   - Did:
   - Saw:
   - So:

## Cause

- 

## Solution

- The commands or settings that fixed it:

## Next Time

- How to spot it faster, or stop it from coming back:

> # !Example
>
> ## Symptom
>
> - `git push` hangs since this morning, then fails.
> - Exact error message:
>
> ```
> ssh: connect to host example.com port 22: Operation timed out
> ```
>
> ## Environment
>
> - macOS, git over SSH.
> - New today: working from a café.
>
> ## What I Tried
>
> 1. **The server is down**:
>    - Did: opened the site in a browser.
>    - Saw: it loads.
>    - So: not the server.
> 2. **My key is broken**:
>    - Did: `ssh -v git@example.com`
>    - Saw: it stops before any key is sent.
>    - So: the connection itself is blocked.
> 3. **The network blocks port 22**:
>    - Did: switched to my phone's hotspot.
>    - Saw: the push works.
>    - So: that is it.
>
> ## Cause
>
> - The café network blocks outgoing port 22.
>
> ## Solution
>
> - Send SSH over port 443 in `~/.ssh/config`:
>
> ```
> Host example.com
>   HostName ssh.example.com
>   Port 443
> ```
>
> ## Next Time
>
> - A timeout before the key exchange means the network, not the key.
