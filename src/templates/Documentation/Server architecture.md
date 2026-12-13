---
_template:
  description: Describe what runs where, how the parts talk and how changes reach production
---
## What It Does

- The system in one or two sentences:

## Map

```mermaid
flowchart LR
  Client["Client"] --> API
  subgraph App
    API["API"]
  end
  subgraph Storage
    DB[("Database")]
  end
  API --> DB
  API --> Other["Outside service"]
```

## Parts

| Part | Job | Runs on | Code or config |
| --- | --- | --- | --- |
|  |  |  |  |

## Data

- What is stored where:
- Backup: how often, where, and when a restore was last tested:

## Environments

| Name | Address | Used for |
| --- | --- | --- |
|  |  |  |

## Deploy

1. How a change gets to production:

- How to go back:

## Access

- Who can get in, and where the keys are kept. Never put a key or password in this note.

## When Something Is Wrong

- Logs:
- Dashboards:
- Alerts, and who gets them:

## Weak Spots

- What breaks everything if it fails:
- What fills up or slows down first:

> # !Example
>
> ## What It Does
>
> - Takes bookings for a small chain of climbing gyms and sends reminders.
>
> ## Map
>
> ```mermaid
> flowchart LR
>   Web["Website"] --> API
>   Phone["Mobile app"] --> API
>   subgraph App
>     API["Booking API"] --> Queue["Job queue"]
>     Queue --> Worker["Reminder worker"]
>   end
>   subgraph Storage
>     DB[("Postgres")]
>   end
>   API --> DB
>   Worker --> Mail["Mail service"]
> ```
>
> ## Parts
>
> | Part | Job | Runs on | Code or config |
> | --- | --- | --- | --- |
> | Booking API | Reads and writes bookings | 2 containers | `api/` |
> | Reminder worker | Sends mail the day before | 1 container | `worker/` |
> | Postgres | Holds all bookings | Managed, 1 node | `infra/db.tf` |
>
> ## Data
>
> - Everything is in Postgres. The queue can be lost without harm.
> - Backup: nightly, kept 30 days. Restore last tested in February.
>
> ## Deploy
>
> 1. Merge to `main`.
> 2. Tests run, then staging is updated.
> 3. A person presses the button for production.
>
> - How to go back: deploy the previous tag. Takes four minutes.
>
> ## Weak Spots
>
> - One database node. If it fails, no bookings for about ten minutes.
> - The mail service allows 100 messages a minute.
