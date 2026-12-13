---
_template:
  description: Fix the look of a website with design tokens and the reasons behind them
---
## Feeling

- Three words for how it should feel:
- Three words for what it must not be:
- Sites to learn from, and what to take from each:
- Starting point (a UI kit, an existing brand, nothing):

## Tokens

```yaml
colors:
  background:
  surface:
  text:
  text-muted:
  accent:
  on-accent:
type:
  heading:
  body:
  scale: [14, 16, 20, 28, 40]
space: [4, 8, 16, 24, 48, 96]
radius:
  button:
  card:
```

## Colour

- What each colour is for, and where it must not be used:
- Contrast of text on background (4.5 or more):
- Dark mode:

## Type

- Heading font, and why:
- Body font, and why:
- Longest line of text (characters):

## Layout

- Widest content:
- Columns:
- Space between sections:
- Widths where the layout changes:

## Depth and Shape

- How layers are told apart (shadow, border, tone):
- Corners:

## Parts

### Buttons

- Main, second, danger:
- Hover, focus, disabled:

### Navigation

- On a computer:
- On a phone:

### Cards

- 

### Forms

- 

## Movement

- What moves, how long it takes, and what happens with reduced motion:

## Do and Don't

- Do:
- Don't:

> # !Example
>
> ## Feeling
>
> - Calm, warm, handmade.
> - Not: corporate, loud, cute.
> - Starting point: nothing. The shop sign is dark green with cream letters.
>
> ## Tokens
>
> ```yaml
> colors:
>   background: "#FBF7EF"
>   surface: "#FFFFFF"
>   text: "#23291F"
>   text-muted: "#5E6657"
>   accent: "#2F5D3A"
>   on-accent: "#FBF7EF"
> type:
>   heading: "Fraunces, serif"
>   body: "Inter, sans-serif"
>   scale: [14, 16, 20, 28, 44]
> space: [4, 8, 16, 24, 48, 96]
> radius:
>   button: 6
>   card: 10
> ```
>
> ## Colour
>
> - Green is for buttons and links only. Never a background for a whole section.
> - Dark mode: none. The photos are shot for a light page.
>
> ## Type
>
> - Heading font: Fraunces. It looks like the lettering on the sign.
> - Longest line of text: 65 characters.
>
> ## Depth and Shape
>
> - A thin line around cards. No shadows.
>
> ## Do and Don't
>
> - Do: leave space around photos.
> - Don't: put text on top of a photo.
