# 📅 CallScheduler — Self-Hosted Cal.com Alternative

A **complete, production-ready** call scheduling system built with Next.js 14, TypeScript, PostgreSQL/Prisma, Material UI, and Docker.

---

## 🏗️ Architecture

```
/app
  /(public)          → Customer-facing booking flow
    /book            → Main booking page
  /(crm)             → CRM dashboard (authenticated)
    /crm/login       → Login page
    /crm/dashboard   → Stats + upcoming bookings
    /crm/bookings    → Full booking management
    /crm/availability → Weekly schedule editor + blocked slots
    /crm/admin       → User/team/webhook management
  /api
    /auth/login      → POST: Authenticate user → JWT cookie
    /auth/logout     → POST: Clear session
    /auth/me         → GET: Current user info
    /slots           → GET: Available time slots for org+date
    /bookings        → GET/POST: List/create bookings
    /bookings/[id]   → GET/PATCH/DELETE: Single booking
    /availability    → GET/PUT: User availability schedule
    /blocked-slots   → GET/POST/DELETE: Blocked times
    /admin/users     → GET/POST: User management (admin only)
    /admin/teams     → GET/POST: Team management (admin only)
    /webhooks        → GET/POST: Webhook endpoints (admin only)
  /embed             → Embeddable iframe page
/components
  /booking
    BookingWidget.tsx → Embeddable React component
/lib
  prisma.ts          → Prisma singleton
  auth.ts            → JWT utilities
  scheduler.ts       → Availability engine
  email.ts           → SMTP + webhook service
/prisma
  schema.prisma      → Database schema
  seed.ts            → Initial seed data
```

---

## 🚀 Quick Start

### Option 1: Docker (Recommended)

```bash
# Clone / copy project
cd call-scheduler

# Start all services
docker-compose up -d

# App is running at http://localhost:3000
```

### Option 2: Local Development

```bash
# 1. Install dependencies
npm install

# 2. Set up environment
cp .env.example .env
# Edit .env with your DATABASE_URL, JWT_SECRET, etc.

# 3. Set up database
npx prisma migrate dev
npx ts-node prisma/seed.ts

# 4. Start dev server
npm run dev
```

---

## 🔑 Default Credentials (after seed)

| Role  | Email              | Password   |
|-------|--------------------|------------|
| Admin | admin@acme.com     | admin123   |
| Sales | alice@acme.com     | sales123   |
| Sales | bob@acme.com       | sales123   |

**After seeding, find your Organization ID:**
```bash
# In your DB or from the seed output:
SELECT id FROM "Organization" WHERE slug = 'acme-corp';
```

Set it in `.env`:
```
NEXT_PUBLIC_ORGANIZATION_ID=your-org-uuid-here
```

---

## 📡 API Reference

### Public Endpoints (no auth required)

#### Get Available Slots
```
GET /api/slots?organizationId=xxx&date=2024-03-15&timezone=America/New_York

Response:
{
  "slots": [
    { "start": "2024-03-15T14:00:00.000Z", "end": "2024-03-15T14:30:00.000Z" }
  ]
}
```

#### Create Booking
```
POST /api/bookings
Content-Type: application/json

{
  "organizationId": "xxx",
  "customerName": "John Doe",
  "customerEmail": "john@example.com",
  "customerPhone": "+1234567890",
  "notes": "Interested in enterprise plan",
  "startTime": "2024-03-15T14:00:00.000Z",
  "endTime": "2024-03-15T14:30:00.000Z",
  "timezone": "America/New_York"
}

Response 201:
{
  "booking": { "id": "...", "status": "CONFIRMED", ... }
}
```

### Authenticated Endpoints (JWT required)

Include header: `Authorization: Bearer <token>` or cookie: `auth_token`

#### List Bookings (CRM Integration)
```
GET /api/bookings
GET /api/bookings?salesUserId=xxx
GET /api/bookings?date=2024-03-15
GET /api/bookings?status=CONFIRMED
GET /api/bookings?page=1&limit=50
```

#### Update Booking
```
PATCH /api/bookings/:id
{ "status": "CANCELLED" | "COMPLETED" }
```

#### Set Availability
```
PUT /api/availability
{
  "schedules": [
    { "dayOfWeek": 1, "startTime": "09:00", "endTime": "17:00", "isActive": true, "timezone": "America/New_York" }
  ]
}
```

---

## 🧩 Embed Options

### Option 1: React Component
```tsx
import { BookingWidget } from '@/components/booking/BookingWidget'

<BookingWidget 
  organizationId="your-org-uuid"
  primaryColor="#6ee7b7"
  title="Schedule a Demo"
/>
```

### Option 2: Script Embed
```html
<!-- Add to any HTML page -->
<div data-scheduler data-org-id="your-org-uuid" data-color="#6ee7b7" data-title="Book a Call"></div>
<script src="https://your-domain.com/scheduler/embed.js"></script>
```

### Option 3: iFrame
```html
<iframe 
  src="https://your-domain.com/embed?orgId=xxx&color=%236ee7b7&title=Book+a+Call"
  style="width:420px;height:600px;border:none;border-radius:16px;"
></iframe>
```

---

## 🔔 Webhooks

Configure webhook endpoints in the Admin panel. We'll POST to your URL on booking events:

```json
{
  "event": "booking.created",
  "booking": {
    "id": "...",
    "customerName": "John Doe",
    "customerEmail": "john@example.com",
    "startTime": "2024-03-15T14:00:00.000Z",
    "endTime": "2024-03-15T14:30:00.000Z",
    "assignedUser": { "id": "...", "name": "Alice" },
    "status": "CONFIRMED"
  }
}
```

Verify the `X-Webhook-Secret` header matches your secret.

---

## 📊 Database Schema

```
Organization → Teams → TeamMembers → Users
Users → Availability (dayOfWeek, startTime, endTime)
Users → BlockedSlots (specific datetime ranges)
Users → Bookings (assigned)
Organization → Bookings
Organization → WebhookEndpoints
```

---

## ⚙️ Environment Variables

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | JWT signing secret (32+ chars) |
| `NEXT_PUBLIC_ORGANIZATION_ID` | Default org ID for booking page |
| `SMTP_HOST` | Email server host |
| `SMTP_PORT` | Email server port (587) |
| `SMTP_USER` | Email username |
| `SMTP_PASS` | Email password/app key |

---

## 🔒 Security Features

- JWT authentication with HttpOnly cookies
- Password hashing with bcrypt (10 rounds)
- Role-based access control (ADMIN / SALES)
- Double-booking prevention with atomic checks
- Webhook signature verification
- SQL injection protection via Prisma ORM

---

## 🌍 Timezone Support

The scheduler fully supports multiple timezones:
- Availability is stored per-user with their local timezone
- Booking requests include customer timezone
- All times stored as UTC in the database
- Display times converted client-side

---

## 📈 CRM Integration

Embed in your existing CRM dashboard:

```javascript
// Fetch today's bookings for your CRM
const today = new Date().toISOString().split('T')[0]
const res = await fetch(`/api/bookings?date=${today}`, {
  headers: { Authorization: `Bearer ${yourToken}` }
})
const { bookings } = await res.json()
```

Or use webhooks for real-time sync.

---

## 🐳 Production Deployment

```bash
# Build production image
docker build -t callscheduler .

# Run with your production env
docker-compose -f docker-compose.prod.yml up -d
```

For SSL/TLS, configure your domain in nginx.conf and use Let's Encrypt with Certbot.
