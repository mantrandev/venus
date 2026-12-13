---
_template:
  description: Agree on what a website is, who it is for and which pages it has before building it
  status: active
---
## The Site

- What it is, in one line:
- What a visitor should do here:
- The number that shows it works:

## Visitors

- For:
- Not for:
- What they ask themselves when they arrive:

## Voice

- It sounds like:
- It never sounds like:

## Pages

```mermaid
flowchart TD
  Home["Home"] --> About["About"]
  Home --> Offer["What we offer"]
  Home --> Contact["Contact"]
```

| Page | Path | Job |
| --- | --- | --- |
| Home | `/` |  |
| About | `/about` |  |
| Contact | `/contact` |  |

## On Every Page

- Header and navigation:
- Footer:
- Screen sizes to support:

## Content

- Languages:
- Who writes the text, and by when:
- Pictures, and who has the rights:
- Who keeps it up to date:

## Built With

- Framework and styling:
- Where the text lives (files, CMS, database):
- Hosting and domain:
- Forms, analytics, payment:

## Legal

- Privacy page, imprint, cookies:

## Decisions

Settle these before building.

1. **Decision.** What has to be chosen, in one line.
   - [ ] **Option A (recommended)**: what it means in practice.
     - The main reason for it.
   - [ ] **Option B**: the other way.
     - The main reason against it.

## Not in the First Version

-

> # !Example
>
> ## The Site
>
> - What it is: the website of a bicycle repair shop with two mechanics.
> - What a visitor should do here: book a repair slot.
> - The number that shows it works: half of all bookings come from the site.
>
> ## Visitors
>
> - For: people in the area with a broken bike.
> - Not for: people looking for a new one.
> - What they ask themselves: how much, how long, do I need an appointment?
>
> ## Voice
>
> - It sounds like: a mechanic who explains things without showing off.
> - It never sounds like: a sports brand.
>
> ## Pages
>
> | Page | Path | Job |
> | --- | --- | --- |
> | Home | `/` | Opening hours, address, Book button |
> | Prices | `/prices` | Fixed prices for the ten most common repairs |
> | Booking | `/book` | Pick a day, leave a phone number |
>
> ## Built With
>
> - Framework and styling: a static site, plain CSS.
> - Where the text lives: Markdown files. Prices change twice a year.
>
> ## Decisions
>
> 1. **Booking.** Our own form or a booking service?
>    - [x] **A form that sends a mail (recommended)**: a mechanic confirms by phone.
>      - They call every customer anyway.
>    - [ ] **A booking service**: people pick an exact time.
>      - Repairs rarely take as long as planned.
>
> ## Not in the First Version
>
> - An online shop, a blog, a second language.
