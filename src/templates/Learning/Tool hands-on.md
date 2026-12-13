---
_template:
  description: Try a new tool, app or library and decide whether to keep it
---
## Tool

- Name and link:
- Version:

## Why I Am Trying It

- What I use now, and what bothers me about it:
- What this one has to do to win:

## Setup

```sh

```

- Time from zero to working:

## Settings

```

```

## First Real Task

- What I did with it, and how it went:

## Good

- 

## Bad

- 

## Gotchas

- What I wish I had known at the start:

## Verdict

- Keep, drop, or look again later:
- How to remove it:

> # !Example
>
> ## Tool
>
> - Name and link: ripgrep, a search tool for the command line
>
> ## Why I Am Trying It
>
> - What I use now: `grep -r`. It searches `node_modules` every time.
> - To win, it has to skip ignored files without extra flags.
>
> ## Setup
>
> ```sh
> brew install ripgrep
> rg --version
> ```
>
> - Time from zero to working: one minute.
>
> ## Settings
>
> ```
> --smart-case
> --max-columns=200
> ```
>
> ## First Real Task
>
> - Found every use of an old API name: 0.1 s, against 14 s before.
>
> ## Good
>
> - Follows `.gitignore` on its own.
>
> ## Bad
>
> - The command is `rg`, not `ripgrep`. I forget every time.
>
> ## Gotchas
>
> - It skips hidden files too. Use `rg --hidden` to look in `.github`.
> - It only reads the settings file if `RIPGREP_CONFIG_PATH` is set.
>
> ## Verdict
>
> - Keep.
> - How to remove it: `brew uninstall ripgrep`
