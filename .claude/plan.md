# Implementation Plan — Peek Operator Booking & Capacity Management

## What Already Exists

### Backend
| File | State |
|------|-------|
| `Event.java` | Missing `capacity`, `pricePerPerson` |
| `Booking.java` | Missing `participantCount`, `customerEmail`, `notes`, `status` |
| `BookingStatus` enum | Does not exist |
| `BookingRepository` | Only has `findByEventId(Long)` — missing status queries and sum query |
| `EventRepository` | Has `findByDateRange` — reusable for dashboard |
| `BookingService.createBooking()` | Exists but ignores capacity — no status logic |
| `BookingService.deleteBooking()` | Deletes hard — no cancel + promote logic |
| `BookingController` | Missing POST endpoint (TODO comment left in code) |
| `EventController` | GET endpoints only — no capacity in response |
| `DataSeeder` | Missing `capacity` and `pricePerPerson` on seeded events |
| `DashboardController` | Does not exist |
| `DashboardService` | Does not exist |
| `EventResponse` DTO | Does not exist |

### Frontend
| File | State |
|------|-------|
| `event.model.ts` | Missing `capacity`, `pricePerPerson`, `availableSeats` on Event; missing `participantCount`, `customerEmail`, `notes`, `status` on Booking |
| `EventService` (Angular) | Missing `createBooking()`, `cancelBooking()`, `getDashboard()` |
| `CalendarComponent` | `onEventClick()` is a no-op (TODO comment) — no capacity indicator |
| `BookingManagementComponent` | Does not exist |
| `DashboardComponent` | Does not exist |
| `app.routes.ts` | Only has `/` → CalendarComponent — missing `/dashboard` and `/events/:id/bookings` |

---

## Files to Create

### Backend
```
server-java/src/main/java/com/peek/challenge/model/BookingStatus.java
server-java/src/main/java/com/peek/challenge/dto/EventResponse.java
server-java/src/main/java/com/peek/challenge/dto/CreateBookingRequest.java
server-java/src/main/java/com/peek/challenge/dto/DashboardResponse.java
server-java/src/main/java/com/peek/challenge/service/DashboardService.java
server-java/src/main/java/com/peek/challenge/controller/DashboardController.java
```

### Frontend
```
client-angular/src/app/components/booking-management/booking-management.component.ts
client-angular/src/app/components/booking-management/booking-management.component.html
client-angular/src/app/components/booking-management/booking-management.component.scss
client-angular/src/app/components/dashboard/dashboard.component.ts
client-angular/src/app/components/dashboard/dashboard.component.html
client-angular/src/app/components/dashboard/dashboard.component.scss
client-angular/src/app/components/booking-form/booking-form.component.ts
client-angular/src/app/components/booking-form/booking-form.component.html
client-angular/src/app/components/booking-form/booking-form.component.scss
```

---

## Files to Modify

### Backend
| File | Change |
|------|--------|
| `Event.java` | Add `capacity` (`@Min(1)`), `pricePerPerson` (`@DecimalMin("0.00")`) |
| `Booking.java` | Add `participantCount`, `customerEmail`, `notes`, `status`; remove hard-delete path |
| `BookingRepository.java` | Add `findByEventIdAndStatusOrderByCreatedAtAsc()`, `sumParticipantCountByEventIdAndStatus()` via `@Query` |
| `BookingService.java` | Rewrite `createBooking()` with capacity check + status assignment; rewrite cancel logic (was delete); add `cancelBooking(Long id)` |
| `BookingController.java` | Add `POST /api/bookings` with `@Valid`; add `PATCH /api/bookings/{id}/cancel` |
| `EventController.java` | Change `getAllEvents()` and `getEventsByDate()` to return `EventResponse` (with `availableSeats`) |
| `EventService.java` | Update `getAllEvents()` / `getEventsByDate()` to build `EventResponse` with computed seat count |
| `DataSeeder.java` | Set `capacity = 12` and `pricePerPerson = 75.00` on each seeded event |

### Frontend
| File | Change |
|------|--------|
| `event.model.ts` | Extend `Event`, `Booking` interfaces; add `CreateBookingRequest`, `DashboardResponse` types |
| `event.service.ts` | Add `createBooking()`, `cancelBooking()`, `getDashboard()`; rename to keep all HTTP calls in one service |
| `calendar.component.ts` | `onEventClick()` navigates to `/events/:id/bookings`; add capacity color helper |
| `calendar.component.html` | Add capacity indicator badge on each event tile |
| `calendar.component.scss` | Add `.capacity-green`, `.capacity-yellow`, `.capacity-red` styles |
| `app.routes.ts` | Add `/dashboard` (default), `/events/:id/bookings`; redirect `/` to `/dashboard` |
| `app.component.ts` | Add nav links if missing |

---

## Step-by-Step Order

### Phase 1 — Backend Model & Repository (no logic yet)
1. Create `BookingStatus.java` enum
2. Extend `Event.java` — add `capacity`, `pricePerPerson`
3. Extend `Booking.java` — add `participantCount`, `customerEmail`, `notes`, `status`
4. Update `DataSeeder.java` — set capacity + price on seeded events
5. Add queries to `BookingRepository.java`

### Phase 2 — Backend Service & Controller Logic
6. Rewrite `BookingService.createBooking()` — capacity check, status assignment
7. Add `BookingService.cancelBooking()` — CANCELLED + waitlist promotion loop
8. Create `CreateBookingRequest.java` DTO + `EventResponse.java` DTO
9. Update `EventService` to return `EventResponse` with `availableSeats`
10. Update `EventController` list endpoints to return `EventResponse`
11. Add POST + PATCH cancel to `BookingController`
12. Create `DashboardService.java` + `DashboardController.java`

### Phase 3 — Frontend Models & Service
13. Update `event.model.ts` — all new fields + types
14. Extend `EventService` (Angular) — `createBooking`, `cancelBooking`, `getDashboard`

### Phase 4 — Frontend Components
15. `BookingFormComponent` — reactive form, seats remaining, WAITLISTED message
16. `BookingManagementComponent` — see layout spec below
17. `DashboardComponent` — 4 summary cards + today's event list
18. Update `CalendarComponent` — capacity indicator, click → navigate
19. Update `app.routes.ts` — add new routes, set dashboard as default

---

## Booking Management View — Layout Spec (PRD §3)

Route: `/events/:id/bookings`. Navigated to by clicking any event tile in the calendar or dashboard.

### Header — "At a Glance" Summary
Operator sees this without scrolling. Treat it as a status card:

```
┌─────────────────────────────────────────────────────────┐
│  Wine Tour                          Wed 14 May · 10:00  │
│                                                         │
│  Occupancy   8 / 12 booked   ████████░░░░  66%          │
│  Available   4 seats          Price  $75 / person        │
│  Waitlisted  2 guests                                    │
└─────────────────────────────────────────────────────────┘
```

Fields required in header:
- Event title
- Date + time (formatted, not ISO string)
- Occupancy string: `confirmedParticipants / capacity` (e.g. `"8 / 12 booked"`)
- Available seats count
- Waitlisted guest count (sum of `participantCount` for WAITLISTED bookings)
- `pricePerPerson` as contextual info (not aggregated)

Backend must return all these in the event detail response (`GET /api/events/{id}`). The `EventResponse` DTO already planned for list endpoints should also be used here so `availableSeats` and `waitlistedCount` are available without a second request.

**Update `EventResponse` to include:**
```json
{
  "id": 1,
  "title": "Wine Tour",
  "start": "2026-05-14T10:00:00",
  "duration": 60,
  "capacity": 12,
  "pricePerPerson": 75.00,
  "confirmedParticipants": 8,
  "availableSeats": 4,
  "waitlistedCount": 2
}
```

**Update `EventController.getEventById()`** to return `EventResponse` instead of raw entity (currently returns `Event` — will miss computed fields).

### Confirmed Bookings Table
Columns: `#` | Guest Name | Email | Participants | Booked On | Status | Action

- Show `CONFIRMED` rows normally.
- Show `CANCELLED` rows with strikethrough style (visually distinct per PRD).
- `Cancel` button only on `CONFIRMED` rows.
- On cancel: call `PATCH /api/bookings/{id}/cancel` → refetch event + bookings (promotion reflected automatically).

### Waitlisted Bookings Section
Separate section below confirmed table.

Columns: Position | Guest Name | Email | Participants | Joined Waitlist

- Ordered by `createdAt ASC` (FIFO).
- Position = row index + 1.
- No cancel button needed (cancel still works via the same endpoint if desired, but not required by PRD).
- If empty: show "No waitlisted guests."

---

## Risks & Decisions to Make

### 1. EventResponse on ALL event endpoints (including `getEventById`)
`EventResponse` was originally scoped to list endpoints only. The Booking Management View header needs `confirmedParticipants`, `availableSeats`, `waitlistedCount`, and `pricePerPerson` in a single call — these are not on the raw `Event` entity.
**Decision:** extend `EventResponse` to include all computed fields and use it on `GET /api/events/{id}` too. No second request needed from the frontend.
**Risk:** `EventResponse` computation hits the DB (participant sums) on every event detail load. Acceptable for this dataset.

### 2. `BookingController` cancel — PATCH vs DELETE
`DELETE /api/bookings/{id}` currently hard-deletes. PRD requires soft-cancel (status = CANCELLED) + promotion side-effect.
**Chosen:** add `PATCH /api/bookings/{id}/cancel`. Keep `deleteBooking` in service as a private helper or remove it — don't expose hard delete publicly.

### 3. `availableSeats` computation — N+1 risk
Computing `availableSeats` per event on the list endpoint: one `@Query` sum per event = N queries.
**Mitigation for this scope:** acceptable given small dataset (≤ 3 events/day). No batch optimization needed unless performance is flagged.

### 4. Seeder re-run after schema change
`ddl-auto=update` adds columns with null values to existing rows. `capacity` and `pricePerPerson` are `@NotNull` — new rows are fine but existing seeded rows become invalid.
**Action required before first run:** `DROP TABLE bookings, events;` in psql or `docker compose down -v` if using Docker volume. Then re-seed.

### 5. Angular BookingForm — modal vs route
PRD says "clicking on an event opens or navigates to a booking management view."
**Chosen:** navigate to `/events/:id/bookings` (a route, not a modal). Simpler, no overlay state management, linkable URL.

### 6. Cancel idempotency
If `PATCH /api/bookings/{id}/cancel` is called on an already-CANCELLED booking, promotion must NOT run again.
**Action:** guard at top of `cancelBooking()` — return early if `status == CANCELLED`.

### 7. `getBookingCount()` on `Event.java`
Currently `bookings.size()` — counts all statuses. After status lands, every caller expecting "how full is this event" is wrong.
**Action:** replace with the repository sum of `CONFIRMED` participant counts. Remove or clearly rename the method to avoid silent misuse.
