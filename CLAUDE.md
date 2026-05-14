# CLAUDE.md

Engineering reference for the Peek SaaS challenge: operator booking & capacity management. Angular frontend + Spring Boot backend. Implementation plan below is scoped to a 2-hour challenge — favor working slice over completeness.

## Project Structure

```
acme-challenge-fullstack/
  client-angular/        Angular 17+ standalone components, RxJS, SCSS
  server-java/           Spring Boot 3.2, Java 21, Spring Data JPA, Lombok
  docs/PRD.md            Product requirements (source of truth for scope)
```

Existing layers (both `Event` and `Booking`): entity, repository, service, controller. Data seeder runs under the `seed` Spring profile.

## Tech Stack

| Layer    | Tech                                                  |
|----------|-------------------------------------------------------|
| Frontend | Angular 17+ (standalone), TypeScript, RxJS, SCSS      |
| Backend  | Java 21, Spring Boot 3.2, Spring Data JPA, Validation |
| DB       | PostgreSQL 16 (runtime), H2 (tests only, see note)    |
| Build    | Maven, npm                                            |

**DB note:** `application.properties` is wired to PostgreSQL (`jdbc:postgresql://...`), not H2 as the brief assumes. `h2` is `<scope>test</scope>` in `pom.xml`. `spring.jpa.hibernate.ddl-auto=update` means schema changes from entity edits are picked up automatically — no Flyway/Liquibase migrations needed. If you wipe the DB locally (`docker compose down -v`), the seeder re-runs under `-Dspring-boot.run.profiles=seed`.

## Run Commands

```sh
# Backend (Postgres must be running — `cd server-java && docker compose up -d db`)
cd server-java && mvn spring-boot:run -Dspring-boot.run.profiles=seed
cd server-java && mvn test

# Frontend
cd client-angular && npm install && npm start    # http://localhost:4200
```

Backend listens on `http://localhost:8080`. CORS allows `http://localhost:4200`.

## Existing Endpoints

| Method | Path                            | Notes                            |
|--------|---------------------------------|----------------------------------|
| GET    | `/api/events`                   | List all                         |
| GET    | `/api/events/{id}`              |                                  |
| GET    | `/api/events/date/{date}`       | `YYYY-MM-DD`                     |
| GET    | `/api/bookings/event/{eventId}` |                                  |
| POST   | `/api/bookings`                 | Existing booking creation        |

## Scope (from PRD)

In: capacity-aware booking, waitlist, cancel + auto-promote, daily dashboard, calendar capacity indicator.
Out: auth, payments, multi-user/tenant, email delivery, revenue analytics, pagination.

---

## Implementation Plan

Backend first so the frontend has real shapes to bind. Each step is small enough to commit independently.

### Backend

1. **Extend `Event` entity**
   - Add `capacity` (int, `@NotNull`, `@Min(1)`).
   - Add `pricePerPerson` (`BigDecimal`, `@NotNull`, `@DecimalMin("0.00")`).
   - Update the seeder to set realistic values per event.

2. **Add `BookingStatus` enum**
   - `CONFIRMED | CANCELLED | WAITLISTED`.
   - Persist as `@Enumerated(EnumType.STRING)` (readable in DB, safe for reordering).

3. **Extend `Booking` entity**
   - `participantCount` (int, `@Min(1)`).
   - `customerEmail` (`@Email`, `@NotBlank`).
   - `notes` (nullable, plain `String`).
   - `status` (`BookingStatus`, default `CONFIRMED` at insert time; assigned by service).

4. **Repository helpers on `BookingRepository`**
   - `List<Booking> findByEventIdAndStatusOrderByCreatedAtAsc(Long eventId, BookingStatus status)`
   - `int sumParticipantsByEventIdAndStatus(...)` via `@Query("select coalesce(sum(b.participantCount), 0) ...")` — used for capacity math.

5. **Booking creation logic in `BookingService.create(...)`**
   - Compute `confirmedParticipants = sumParticipantsByEventIdAndStatus(eventId, CONFIRMED)`.
   - If `confirmedParticipants + newParticipantCount <= event.capacity` → `CONFIRMED`, else `WAITLISTED`.
   - No partial fills — a party of 4 with 2 seats left goes fully to waitlist.
   - Return the saved booking; the response status tells the UI which message to show.

6. **Cancel + promote logic in `BookingService.cancel(bookingId)`**
   - Set booking to `CANCELLED` and persist.
   - Compute freed seats: `event.capacity - sumConfirmed(...)`.
   - Iterate `findByEventIdAndStatusOrderByCreatedAtAsc(eventId, WAITLISTED)`. For each entry: if `participantCount <= freedSeats`, flip to `CONFIRMED`, decrement local `freedSeats`. **Skip entries that don't fit and continue** (per chosen PRD answer). Stop when `freedSeats == 0`.
   - Synchronous, single transaction. No message queue, no separate `WaitlistService` — promotion is part of cancel.
   - Annotate with `@Transactional`.

7. **`availableSeats` on event list response**
   - Cleanest path without a new DTO: add a `@Transient` getter on `Event` that computes from the `bookings` list — but this requires the collection to be loaded, which can N+1 on the list endpoint.
   - Pragmatic alternative: introduce a small `EventResponse` record only for `GET /api/events` and `GET /api/events/date/{date}` that wraps the entity + computed `availableSeats`. Compute via repository sum (one query per event is fine for this dataset; one batch `@Query` keyed by event id is even better if trivial).
   - Keep `POST /api/bookings` and `GET /api/events/{id}` returning entities directly until a shape divergence forces a DTO.

8. **Dashboard endpoint**
   - `GET /api/dashboard/today` returns:
     ```json
     {
       "date": "2026-05-14",
       "totalEvents": 3,
       "confirmedParticipants": 17,
       "availableSeats": 23,
       "waitlistedCount": 2,
       "events": [ /* EventResponse[] for today */ ]
     }
     ```
   - New `DashboardController` + small `DashboardService` that reuses `EventRepository.findByDate(...)` and the participant-sum repo methods. Compute totals in-memory from today's events — no need for a dedicated aggregate query.

9. **Validation + error shape**
   - `@Valid` on the booking create request body. Default Spring validation error response is fine for the challenge.
   - 404 on cancel of unknown booking. 409 (or 400) if cancelling an already-`CANCELLED` booking — keep it simple, don't re-run promotion in that case.

### Frontend

10. **Update TS models**
    - `Event`: add `capacity: number`, `pricePerPerson: number`, `availableSeats: number`.
    - `Booking`: add `participantCount`, `customerEmail`, `notes?`, `status: 'CONFIRMED' | 'CANCELLED' | 'WAITLISTED'`.

11. **Calendar capacity indicator**
    - Per the PRD color rule, derive from `availableSeats / capacity`:
      - `availableSeats === 0` → red
      - `ratio > 0.5` → green
      - else → yellow (i.e. `0 < ratio <= 0.5`)
    - A small pure pipe (`capacityColor`) or a class binding on the event tile. Keep it as a CSS class swap.

12. **Booking form**
    - Show "X seats remaining" pulled from the event's `availableSeats`.
    - On submit, inspect response `status`:
      - `CONFIRMED` → success toast/inline confirmation.
      - `WAITLISTED` → "You're on the waitlist — we'll confirm if a spot opens up."
    - Reactive forms with built-in validators (email, min participants).

13. **Booking management view**
    - Route: `/events/:id/bookings`. Click an event from calendar or dashboard to navigate.
    - Layout: event header (title, start, capacity, `pricePerPerson` shown as informational context — no totals math), then two stacked tables:
      - **Confirmed** — bookings where `status === 'CONFIRMED'`.
      - **Waitlisted** — bookings where `status === 'WAITLISTED'`, ordered by `createdAt`.
    - Each row has a Cancel button. On click → `DELETE`/`PATCH` to cancel endpoint → refetch the event + bookings to see promotions reflected.
    - No pagination, no search.

14. **Daily dashboard**
    - Route: `/dashboard` (and make it the default landing route).
    - Top: four summary cards (total events, confirmed participants, available seats, waitlisted).
    - Below: list of today's events (reuse the calendar tile styles or a simpler list view). Each item links into the booking management view.

15. **Service layer**
    - Extend existing `EventService` and `BookingService` (Angular). Add a `DashboardService` if it helps separation, or fold into `EventService` — judgment call, lean toward fewer files.
    - No NgRx, no signals store. Plain `HttpClient` + observables, consistent with existing pattern.

---

## Key Decisions

- **Synchronous waitlist promotion** inside `cancel()`. No events/queues. The dataset is small; correctness and readability win.
- **No `WaitlistService`**. Waitlist behavior is one branch in `BookingService.create` and one loop in `BookingService.cancel`. A separate service would be ceremony.
- **DTOs only where the shape diverges from the entity.** Specifically: `EventResponse` (adds `availableSeats`) and the dashboard payload. Booking responses can stay as entities for now.
- **Partial waitlist fills are skipped, not split.** A party of 4 with 2 seats freed stays on the waitlist; the loop continues to a smaller party that fits.
- **`pricePerPerson` is informational only.** Stored and displayed, never aggregated. No revenue/totals.
- **No migrations.** `ddl-auto=update` plus the seeder is enough. Adding non-null columns to existing tables: either drop the volume locally before first run or supply a server-side default.
- **No pagination.** Booking tables and event lists are small.
- **Frontend state is local + observables.** Refetch on mutation; don't optimistically reconcile.

## Open Questions from PRD — Chosen Answers

- **Waitlist cap?** Unlimited.
- **Partial fits on promotion?** Skip entries that don't fully fit; continue scanning for a smaller one that does.
- **Waitlist ordering?** FIFO by `createdAt` ascending.
- **Cancellation of waitlisted bookings?** Same Cancel button works; no promotion side-effect needed.
- **Double-booking same customer/email?** Allowed — out of scope to enforce uniqueness.
- **Editing a booking's `participantCount` after creation?** Out of scope. Cancel + re-book.
- **Time zones?** Server stores `LocalDateTime`; treat everything as the operator's local time. Don't introduce `ZonedDateTime` for this challenge.

## Gotchas

- **`getBookingCount()` (or any "count bookings" helper that exists pre-status) counts ALL bookings.** Once `status` lands, every place that means "how full is this event" must filter to `CONFIRMED`. Grep for `getBookings().size()`, `bookingRepository.count*`, and similar; update them to use the new `sumParticipantsByEventIdAndStatus(..., CONFIRMED)` helper. **Capacity math is participant-sum, not booking-count** — one booking can hold N participants.
- **Lazy collections + JSON serialization.** If `Event.bookings` is `FetchType.LAZY` (typical with `@OneToMany`), serializing an `Event` outside a transaction will throw `LazyInitializationException`. Either: keep `LAZY` and use `EventResponse` (recommended), or mark the field `@JsonIgnore` and never expose nested bookings from the event endpoint.
- **`ddl-auto=update` won't drop columns or change types.** It only adds. If you rename a column, do it via a manual SQL or drop the volume.
- **Cancel idempotency.** Cancelling an already-`CANCELLED` booking should be a no-op for promotion (no seats are freed twice). Guard at the top of `cancel()`.
- **Timestamps on status flip.** When promoting `WAITLISTED` → `CONFIRMED`, decide whether `createdAt` should stay (it should — it's when the customer booked) and let `updatedAt` advance via `@PreUpdate`/auditing.
- **Validation messages reach the frontend.** Spring's default validation error JSON is verbose; the booking form should extract `message`/`errors[].defaultMessage` rather than rendering the whole payload.
- **Two requests racing for the last seat.** Out of scope to solve with locking for the challenge, but worth a one-line acknowledgment in `NOTES.md` — a `@Version` field on `Event` or a pessimistic read inside the booking transaction would be the production fix.

## Out of Scope (Don't Build)

Auth, multi-tenant, payments, email delivery, search, pagination, NgRx, separate WaitlistService, event bus, soft-delete, audit log, i18n, accessibility beyond defaults, revenue analytics, capacity-change recalculation flow.
