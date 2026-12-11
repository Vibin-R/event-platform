# EventHub — Event Management & Registration Platform

Organizations sign up, create events, design a public landing page without code, build a
custom registration form, set ticket categories, publish a link and manage participants.

## Tech stack and why

| Layer      | Choice                            | Reason                                                                                                                                            |
| ---------- | --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Frontend   | React 19, Vite, Tailwind CSS      | Component model suits a builder with live preview; Tailwind keeps responsive styling next to the markup.                                          |
| Backend    | Node.js, Express 5                | One language across the stack, so form validation is **shared** by browser and server.                                                      |
| Database   | MongoDB with Mongoose             | Each event has a different page layout and form definition. Documents store that naturally, without join tables for sections, fields and options. |
| Auth       | JWT in an httpOnly cookie, bcrypt | The token is not readable by JavaScript; the server stays stateless.                                                                              |
| Validation | zod                               | Every request body is checked before it reaches the database.                                                                                     |
| Email      | Nodemailer                        | Works with any SMTP provider.                                                                                                                     |
| Files      | Local disk (via multer)           | No accounts needed to run it; isolated in one function for a later move to S3.                                                                    |

## Run it locally

You need **Node.js 20+** and **MongoDB** running locally (or a MongoDB Atlas URI).

```sh
npm install
npm run seed     # demo organization, a published event, sample registrations
npm run dev      # API on :5000, app on :5173
```

Open http://localhost:5173. Sample public page: http://localhost:5173/event/techfest-2027

No `.env` is needed for local development. To change settings (database, SMTP), copy
`.env.example` to `.env`.

## Test credentials

Created by `npm run seed`.

| Role         | URL        | Email                   | Password        |
| ------------ | ---------- | ----------------------- | --------------- |
| Organization | `/login` | `demo@eventhub.test`  | `Demo@12345`  |
| Admin        | `/admin` | `admin@eventhub.test` | `Admin@12345` |

## Tests

```sh
npm test
```

19 API tests against a real MongoDB (database `event_platform_test`, wiped each run).
They cover authentication, access control between organizations, form validation,
capacity under concurrent load, deadlines, CSV export, uploads and the admin panel.

## Database schema

```mermaid
erDiagram
    ORGANIZATION ||--o{ EVENT : owns
    EVENT ||--o{ REGISTRATION : receives
    ORGANIZATION ||--o{ REGISTRATION : "owns (copied for fast queries)"

    ORGANIZATION {
        ObjectId _id
        string name
        string email UK
        string phone
        string passwordHash
        string logoUrl
        string description
        boolean isActive
    }
    EVENT {
        ObjectId _id
        ObjectId organization FK
        string slug UK
        string name
        string category
        date startsAt
        date endsAt
        string mode
        string venue
        object page "template, theme, headline, highlights, sections[]"
        array formFields "id, label, type, required, options, min, max"
        array tickets "_id, name, quantity, sold"
        int maxRegistrations
        int registeredCount
        date registrationStart
        date registrationEnd
        string status "draft | published | cancelled"
        boolean registrationClosed
        boolean takenDown
    }
    REGISTRATION {
        ObjectId _id
        string registrationId UK
        ObjectId event FK
        ObjectId organization FK
        ObjectId ticketId
        string ticketName
        string name
        string email "unique per event"
        string phone
        array answers "fieldId, label, type, value"
    }
    ADMIN {
        ObjectId _id
        string email UK
        string passwordHash
    }
```

**Design decisions**

- **Page, form and tickets are embedded in the event.** They are small, bounded and always
  read together. Keeping tickets inside the event also means a seat can be reserved with
  one atomic update.
- **Registrations are a separate collection** because they grow without limit.
- **Answers copy the field label and type**, so editing the form later does not corrupt
  old registrations.
- **Indexes:** unique `slug`, unique `(event, email)`, unique `registrationId`, plus
  `(organization, startsAt)`, `(event, createdAt)` and `(organization, createdAt)`.

## How the important parts work

### Seats are never oversold

Reading the count and then saving would let two people take the last seat. Instead,
[registration.js](server/src/services/registration.js) does the check and the increment in a
**single `findOneAndUpdate`**: "add 1 only if the event total and the chosen category
are both below their limits and registration is open". MongoDB applies updates to one
document one at a time. If saving the registration then fails, the seat is given back.

### One organization cannot touch another's data

Every `/api/events/:eventId/...` route passes through `loadOwnEvent`
([auth.js](server/src/middleware/auth.js)), which looks the event up by id **and** owner.
Another organization's event returns 404.

### The dynamic form

The organizer's form is stored as data (`formFields`). One React component renders it, and
[shared/formRules.js](shared/formRules.js) validates it on both the client and the server.

### The landing page builder

The page is stored as data (template, theme, ordered sections). The same
[EventPage](client/src/components/EventPage.jsx) component draws the live preview, the full
preview and the public page, so the preview cannot differ from the real thing.

### Security

- bcrypt password hashes, never returned by the API
- httpOnly, SameSite cookies; separate cookie for the admin
- zod validation on every input; only `http(s)` links accepted
- uploads checked by file content (not name), 5 MB limit, no SVG
- rate limiting on login, signup and registration
- CSV cells escaped against spreadsheet formula injection
- security headers via helmet

## Project structure

```
shared/              field types and validation used by both sides
server/src/
  routes/            HTTP endpoints
  services/          business rules (registration, event state, email)
  models/            Mongoose schemas
  middleware/        authentication, access control, uploads
  utils/             input schemas, slugs, formatting
server/test/         API tests
client/src/
  pages/editor/      the 5-step event builder
  pages/manage/      event stats and participants
  components/        EventPage, RegistrationForm, shared UI
  lib/               API client, hooks, auth
```

## API overview

| Area         | Endpoints                                                                                                          |
| ------------ | ------------------------------------------------------------------------------------------------------------------ |
| Auth         | `POST /api/auth/signup` `login` `logout` · `GET /api/auth/me`                                             |
| Dashboard    | `GET /api/dashboard`                                                                                             |
| Events       | `GET, POST /api/events` · `GET, DELETE /api/events/:id`                                                       |
| Editing      | `PUT /api/events/:id/details` `page` `form` `tickets`                                                      |
| Actions      | `POST /api/events/:id/actions/publish` `unpublish` `close-registrations` `open-registrations` `cancel`   |
| Participants | `GET /api/events/:id/stats` · `/registrations` · `/registrations/export`                                   |
| Public       | `GET /api/public/events/:slug` · `POST …/register` · `GET /api/public/registrations/:registrationId`      |
| Admin        | `POST /api/admin/login` · `GET /api/admin/overview` · `PATCH /api/admin/organizations/:id`, `events/:id` |

## Deployment

The Express server also serves the built React app, so one service is enough (Render,
Railway or similar) with MongoDB Atlas.

- Build command: `npm install --include=dev && npm run build`
- Start command: `npm start`
- Environment: `NODE_ENV=production`, `MONGO_URI`, `JWT_SECRET`, `ADMIN_EMAIL`,
  `ADMIN_PASSWORD`, `APP_URL`, and the `SMTP_*` values

## Features

**Completed (all core modules 1–9)**
organization signup and login · dashboard · event creation · landing page builder ·
registration form builder · ticket categories and capacity · publish / unpublish / close ·
public registration with confirmation page and email · participant search, filters and
CSV export · edit, cancel and delete events · responsive UI with loading, empty and error
states.

**Bonus completed**
admin panel · QR code ticket download · drag-and-drop reordering · 3 page templates ·
registrations-over-time chart · custom min/max validation · promo video link · image
gallery section · automated tests.

**Skipped**
file-upload form field · editing the organization profile after signup · password reset
and email verification.

## Known issues

- Uploaded images are stored on local disk. Hosts with temporary disks lose them on
  redeploy; use S3 or Cloudinary there.
- Replaced or deleted images are not removed from disk.
- If the server crashes between reserving a seat and saving the registration, that one
  seat stays counted as taken. A MongoDB transaction (needs a replica set) would fix this.
- Rate limits are kept in memory, so each server instance counts separately.
- The QR code contains the registration ID; there is no check-in scanner screen.

## Assumptions

- Each email address can register once per event.
- "Full name" and "Email" are always on the form because confirmation emails and search
  need them. All other fields can be removed.
- An "active" event is one that is published and has not ended.
- Changing an event's name does not change its public URL, so shared links keep working.
- An online event's meeting link is shown only after registering.
- A cancelled event cannot be republished. A category with registrations cannot be removed.
