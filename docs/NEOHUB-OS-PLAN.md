# NeoHub OS: coworking operations platform plan

**Status as of 12 Dec 2026** · Phases 0–0.5 live in code; Phases 1–4 built in one batch (committed locally, migrations `20261212130000` and `20261212140000` not yet applied to production) · Phase 5 partly built

NeoHub OS is one admin system that runs every NeoHub centre in every city: from the first enquiry to monthly GST invoices, client tickets, staff attendance and owner reports. Each client company also gets its own portal for invoices, payments, documents, bookings and complaints.

---

## Contents

1. [Goals and principles](#1-goals-and-principles)
2. [Market research](#2-market-research)
3. [Platform structure](#3-platform-structure)
4. [Roles and access](#4-roles-and-access)
5. [Module catalogue](#5-module-catalogue)
6. [Architecture and tech stack](#6-architecture-and-tech-stack)
7. [Data model](#7-data-model)
8. [Phase overview](#8-phase-overview)
9. [Phase 0: Foundation](#9-phase-0-foundation)
10. [Phase 1: Clients and revenue](#10-phase-1-clients-and-revenue)
11. [Phase 2: Client portal and helpdesk](#11-phase-2-client-portal-and-helpdesk)
12. [Phase 3: People and facilities](#12-phase-3-people-and-facilities)
13. [Phase 4: Bookings, automation and reports](#13-phase-4-bookings-automation-and-reports)
14. [Phase 5: Scale and compliance](#14-phase-5-scale-and-compliance)
15. [India compliance notes](#15-india-compliance-notes)
16. [Decisions needed from the client](#16-decisions-needed-from-the-client)
17. [Risks and known issues](#17-risks-and-known-issues)
18. [Local setup and deployment](#18-local-setup-and-deployment)
19. [Sources](#19-sources)

---

## 1. Goals and principles

**Who it serves:** an operator with several coworking centres across several cities (today: 3 centres in Lucknow; planned: Noida, Chandigarh and more).

**Five pillars**

| Pillar | Covers |
| --- | --- |
| Spaces | Cities, centres, floors, desks, cabins, meeting rooms, halls, virtual office slots, occupancy |
| Clients and revenue | Leads, onboarding, documents, contracts, proforma and monthly invoices, payments, collections |
| Client experience | Client portal, room bookings, visitor passes, tickets with SLA and escalation |
| People and operations | HRMS for centre staff, rosters, checklists, facilities, assets, vendors |
| Intelligence | Unified email/WhatsApp inbox, auto-replies, automation rules, AI drafts, multi-city reports |

**Principles**

- **Revenue first.** Billing touches money every month; it is built before anything else.
- **Every record belongs to a centre in a city.** Access is scoped by city and centre and enforced in the database (row-level security), not only in the screens.
- **India-native.** GST (CGST/SGST/IGST), e-invoicing, TDS, UPI and WhatsApp are first-class, not add-ons.
- **Each phase ships something usable on its own.** No big-bang launch.
- **Audit everything that touches money, documents or permissions.**

---

## 2. Market research

The major coworking platforms all cover memberships, billing, bookings, a member app, CRM and multi-location reports, but none is built around Indian compliance and payments.

| Platform | Positioned for | Reported strengths | Gap for an Indian operator |
| --- | --- | --- | --- |
| Nexudus | Growing multi-location operators | Automation, CRM, reporting, deep customisation | Steep learning curve; priced per location in USD |
| OfficeRnD Flex | Operators wanting a modern, easy UI | Multi-site reporting, complex billing, floor plans with utilisation | Extra fees per desk/room on top of plans |
| Optix | Mobile-first spaces | White-labelled member app, automation | Reported to lack enterprise reporting and native CRM |
| Awfis app | Awfis members (India) | Booking from 1 hour to 11 months, F&B ordering, QR check-in, rewards | Runs Awfis only |
| Smartworks / WorkCtrl | Smartworks enterprise clients (India) | Pan-India room booking, QR visitor passes, tickets, F&B store | Runs Smartworks only |

Reported pricing for the global tools: roughly $140–$349 per month per location. Feature claims come from vendor pages and review roundups (web search, December 2026), not hands-on trials.

**What NeoHub OS adds**

- GST-ready invoicing: CGST + SGST or IGST by place of supply, proforma, credit notes, e-invoice (IRN) switch.
- TDS tracking: payments reconciled against invoices and Form 16A receipts.
- UPI, UPI Autopay and eNACH collection through Razorpay.
- WhatsApp as a main channel for reminders, ticket updates and visitor alerts.
- DPDP Act readiness: consent, retention, data requests.
- One legal entity and GSTIN per state (Noida is in Uttar Pradesh like Lucknow; Chandigarh is a separate Union Territory needing its own GSTIN).
- Own brand and domain, no per-location USD fees.

---

## 3. Platform structure

```
NeoHub (organisation) ── owner, legal entities, GSTINs
├── Lucknow (live, Uttar Pradesh)
│   ├── Cyber Heights           130 seats · 9 am–5 pm
│   ├── Bhavya Corporate Tower  500 seats · open 24 hours
│   └── Experion                300 seats · 9 am–10 pm
├── Noida (planned, Uttar Pradesh)
└── Chandigarh (planned, own GSTIN)

Inside every centre
├── Spaces      floors, desks, cabins, meeting rooms, halls, virtual office slots
├── Clients     companies, members, contracts, documents
├── Money       proformas, invoices, payments, TDS, credit notes
└── Operations  staff and rosters, tickets with SLA, visitors, assets, vendors
```

Adding a city means adding its legal entity, GSTIN and centres; everything under a centre is then filtered by each person's role and scope.

---

## 4. Roles and access

| Role | Scope | Can do |
| --- | --- | --- |
| Owner (`owner`, legacy `admin`) | All cities | Everything, including pricing, legal entities, GSTINs, audit log |
| City manager | One city | Centres, clients, invoices and staff in that city; approves discounts and write-offs |
| Centre manager | One centre | Inventory, onboarding, tickets, rosters, visitors |
| Finance | Chosen cities | Invoices, payments, credit notes, TDS, accounting exports |
| Sales and community | Chosen centres | Leads, tours, quotes, onboarding, events |
| Front desk | One centre | Visitors, bookings, ticket intake, deliveries |
| Facility staff | One centre | Assigned tickets, checklists, own attendance |
| HR | All or chosen cities | Staff records, attendance, leave, payroll export |
| Editor (legacy `editor`) | Website only | Blogs, testimonials, SEO |
| Client admin | Own company | Invoices, payments, documents, team members, tickets, bookings |
| Client member | Themselves | Bookings, tickets, visitor passes, community |

**How scoping works (built in Phase 0)**

- `admin_users.role` holds the staff role.
- `staff_scopes` gives a non-owner access to one city **or** one centre per row.
- SQL helpers: `staff_role()`, `is_org_admin()`, `can_access_city(id)`, `can_access_centre(id)`, `can_manage_centre(id)`.
- Every location table has row-level security policies built on these helpers.

**Security requirements:** two-factor login for staff (Phase 1), audit log of every change to money, documents and permissions (Phase 1).

---

## 5. Module catalogue

| # | Module | What it does | Phase |
| --- | --- | --- | --- |
| 1 | Cities and centres | Cities, centres, legal entity and GSTIN per state, hours, amenities | 0 ✅ |
| 2 | Inventory and occupancy | Desks, cabins, rooms, halls, virtual office slots; status and occupancy | 0 ✅ |
| 3 | CRM and sales | Leads, tours, follow-ups, quotes, pipeline, lost reasons, lead source | 1 |
| 4 | Client onboarding | Company profile, GSTIN/PAN, signatories, document vault, agreement, deposit | 1 |
| 5 | Contracts and plans | Seats, rate, lock-in, notice, escalation %, renewals | 1 |
| 6 | Billing and invoicing | Proforma, monthly invoices, proration, add-ons, credit notes | 1 |
| 7 | Payments and collections | Razorpay, UPI, Autopay, reminders, late fees, ageing | 1 (Autopay in 5) |
| 8 | Client portal | Per-company login: invoices, payments, documents, team, tickets | 2 |
| 9 | Helpdesk and SLA | Tickets, categories, SLA timers, escalation ladder | 2 |
| 10 | Unified inbox | Email into tickets with auto-acknowledgement; WhatsApp later | 2 (WhatsApp in 4) |
| 11 | HRMS | Staff records, attendance, rosters, leave, payroll export | 3 |
| 12 | Tasks and checklists | Opening/closing routines, housekeeping rounds with photo proof | 3 |
| 13 | Facilities and assets | Asset register, maintenance, vendors, consumables | 3 |
| 14 | Bookings and credits | Rooms by the hour, monthly credits, day passes | 4 |
| 15 | Visitors and access | Pre-registered guests, QR passes, host alerts | 4 (hardware in 5) |
| 16 | Community | Announcements, events, perks, referrals | 4 |
| 17 | Automation and AI | Trigger → action rules, AI summaries and reply drafts | 4 |
| 18 | Reports and analytics | Occupancy, revenue, collections, renewals, SLA, staff | 4 |
| 19 | Compliance and audit | DPDP consent and requests, retention, audit log | 1 → 5 |
| 20 | E-invoicing and accounting | IRN via GSP, Tally/Zoho export, GSTR-1 summary | 5 |

---

## 6. Architecture and tech stack

| Layer | Choice | Notes |
| --- | --- | --- |
| Framework | Next.js 16 (App Router, Turbopack) | Already in use |
| Database | Supabase Postgres | Row-level security per organisation, city, centre |
| Auth | Supabase Auth | Staff now; client portal logins in Phase 2 |
| Files | Supabase Storage (private buckets) | Documents with expiring signed URLs |
| Jobs | Supabase scheduled functions / pg_cron | Monthly billing run, SLA timers, reminders |
| UI | shadcn/ui + tweakcn theme (Tangerine preset, NeoHub orange #ff5b2e) | Tailwind CSS v4, light and dark |
| Payments | Razorpay | Links, UPI, cards, netbanking, Autopay/eNACH |
| Email | Postmark or Resend (in and out) | Inbound webhook creates tickets |
| WhatsApp | Business API via Gupshup, Interakt or Meta Cloud API | Phase 4 |
| E-invoice | GST Suvidha Provider (e.g. ClearTax) | Phase 5, switch per legal entity |
| AI | Claude API | Drafts, summaries, triage |
| Hosting | Vercel | Already in use |

**App layout (built in Phase 0)**

```
app/
├── layout.js            shared root: <html>, <body>, fonts only
├── not-found.js         404 for URLs that match no route (site-styled)
├── (site)/              public website: its own CSS, header, footer, legacy scripts
│   ├── layout.js
│   ├── globals.css
│   └── … all public pages (URLs unchanged)
├── admin/               staff admin: its own Tailwind/shadcn CSS only
│   ├── layout.js
│   ├── globals.css
│   ├── login/
│   └── (dashboard)/     overview, leads, locations, blogs, testimonials, growth
└── api/                 leads, og
(Phase 2) app/portal/    client portal
```

---

## 7. Data model

### Built in Phase 0

| Table | Key columns |
| --- | --- |
| `cities` | name, slug, state, legal_entity_name, gstin, is_active |
| `centres` | city_id, name, slug, address, pincode, phone, hours, is_24h, seat_capacity, public_page_path |
| `inventory_units` | centre_id, kind (desk, cabin, meeting_room, conference_hall, virtual_office), code, seats, monthly_rate, hourly_rate, status (available, reserved, occupied, blocked), notes |
| `staff_scopes` | user_id, city_id **or** centre_id |
| `admin_users` (extended) | role now allows owner, city_manager, centre_manager, finance, sales, front_desk, facility, hr |

### Planned

| Phase | Tables |
| --- | --- |
| 1 | `companies`, `company_contacts`, `company_documents`, `contracts`, `contract_items`, `quotes`, `invoices`, `invoice_lines`, `invoice_series`, `payments`, `credit_notes`, `deposits`, `tds_entries`, `audit_log` |
| 2 | `portal_users`, `tickets`, `ticket_events`, `ticket_categories`, `sla_policies`, `email_threads`, `email_messages` |
| 3 | `employees`, `attendance`, `shifts`, `roster_assignments`, `leave_types`, `leave_requests`, `holidays`, `checklists`, `checklist_runs`, `assets`, `vendors`, `maintenance_jobs` |
| 4 | `bookings`, `booking_credits`, `day_passes`, `visitors`, `announcements`, `events`, `automation_rules`, `automation_runs`, `notifications` |
| 5 | `einvoice_requests`, `payment_mandates`, `accounting_exports`, `access_cards` |

---

## 8. Phase overview

| Phase | Name | Duration (rough) | Weeks | Status |
| --- | --- | --- | --- | --- |
| 0 | Foundation | 2 weeks | 0–2 | ✅ Built and pushed |
| 1 | Clients and revenue | 4 weeks | 2–6 | 🟡 Built, awaiting deploy (CRM, quotes, contracts, billing runs, GST invoices, payments, TDS, ageing) |
| 2 | Client portal and helpdesk | 3 weeks | 6–9 | 🟡 Built, awaiting deploy (`/portal`, tickets with SLA, inbound email, AI reply drafts) |
| 3 | People and facilities | 3 weeks | 9–12 | 🟡 Built, awaiting deploy (employees, attendance with geofence, rosters, leave, payroll CSV, checklists) |
| 4 | Bookings, automation and reports | 3 weeks | 12–15 | 🟡 Built, awaiting deploy (room bookings with credits, visitors, community, daily cron rules, reports, board pack) |
| 5 | Scale and compliance | 2 weeks | 15–17 | 🟡 Partly built (staff roles matrix, audit log, MFA, sales register and GSTR-1 exports); e-invoicing/IRN and WhatsApp templates still to do |

**Turning integrations on.** Each is a no-op until its keys are set in Vercel: `RESEND_API_KEY` + `EMAIL_FROM` (email), `RAZORPAY_KEY_ID`/`RAZORPAY_KEY_SECRET`/`RAZORPAY_WEBHOOK_SECRET` (payment links), `WHATSAPP_TOKEN` + `WHATSAPP_PHONE_ID`, `SUPABASE_SERVICE_ROLE_KEY` (invites, cron, inbound mail), `CRON_SECRET` (daily automation at 08:00 IST), `INBOUND_EMAIL_SECRET` + `INBOUND_DEFAULT_CENTRE_ID` (email-to-ticket), `ANTHROPIC_API_KEY` (AI reply drafts).

**Gates**

- **End of Phase 1:** first live billing run (real invoices sent and paid online).
- **End of Phase 2:** all current clients live on the portal.

Durations are rough estimates for one developer working with Claude and will firm up once the decisions in section 16 are made.

---

## 9. Phase 0: Foundation

**Goal:** a new, separate admin with the new theme, role-based access by city and centre, and locations as the base for everything else.

### Done

- [x] Admin separated from the public website: public pages moved to `app/(site)` with unchanged URLs; the admin loads only its own CSS (no Bootstrap/legacy CSS).
- [x] Shared root layout + site-styled root 404 (`app/not-found.js`).
- [x] shadcn/ui installed for the admin; tweakcn Tangerine theme with NeoHub orange; light and dark mode with no flash.
- [x] New admin shell: collapsible sidebar, city/centre switcher (remembered in a cookie), ⌘K quick jump, user menu (View website, Log out), phone layout.
- [x] All existing admin pages rebuilt with shadcn (same data, actions and URLs): Overview, Leads, Blogs, blog editor, Testimonials, SEO & keywords, Login.
- [x] Old admin theme deleted (`admin.css`, old icons, old jump search).
- [x] New **Locations** section: cities and centres with seats, inventory summary and desk occupancy; owners add cities (with GSTIN) and centres.
- [x] Centre page: inventory table with status changes; managers add desks, cabins, rooms and virtual office slots; server-side validation.
- [x] Migration `20261212120000_locations_and_staff_roles.sql`: tables, roles, scopes, helpers, row-level security, Lucknow + 3 centres seeded. **Applied in Supabase** (confirmed).
- [x] `.env.local` with Supabase URL, anon key, service role key and database URL (git-ignored).
- [x] Checks: production build passes, type check passes, all 38 public sitemap pages return 200, 404s keep their branded page, occupancy calculation tested.

### Left to close Phase 0

- [ ] Commit and push (86 files staged).
- [ ] Deploy to Vercel and check the live site and admin.
- [ ] Sign in to the real admin and test every page with live data (owner login needed).
- [ ] Verify the access policies directly in the database (needs the Supabase **session pooler** connection string; the direct host is IPv6-only).
- [ ] Enter each centre's real desks, cabins and rooms (inventory is empty).
- [ ] Assign staff roles and scopes for non-owner staff (no UI yet; done in SQL or in Phase 1's staff screen).

---

## 10. Phase 1: Clients and revenue

**Goal:** every client, contract and rupee lives in NeoHub OS; billing day becomes review-and-approve. **Gate:** first live billing run.

### 1A. CRM and sales

- [ ] Pipeline board: new → contacted → tour booked → toured → quote sent → won / lost (with lost reason).
- [ ] Tour scheduling per centre (date, time, assigned staff), reminder to the lead.
- [ ] Lead source tracking (website form, WhatsApp, walk-in, broker, referral).
- [ ] Follow-up tasks with due dates; overdue list per salesperson.
- [ ] **Scope leads by centre**: today `is_admin()` lets every staff member see every lead.
- [ ] Quote builder: inventory units × rate, discounts (approval above a limit), validity date, PDF.

### 1B. Client onboarding

- [ ] Company profile: legal name, brand name, GSTIN (format check, optional lookup later), PAN, billing address, place of supply.
- [ ] Contacts: authorised signatory, billing contact(s), admin contact.
- [ ] Document vault (private storage): agreement, KYC, GST certificate, board resolution, ID proofs; expiry dates and reminders.
- [ ] Onboarding checklist per plan type (desk, cabin, virtual office).
- [ ] Agreement PDF generated from the contract.
- [ ] Security deposit recorded as a liability, not revenue.
- [ ] Move-in: allocate inventory units (status → occupied), access cards issued (manual for now).

### 1C. Contracts

- [ ] Contract record: company, centre, units/seats, monthly rate, start/end, lock-in, notice period, yearly escalation %.
- [ ] Renewal alerts at 60, 30 and 7 days; renewal or exit workflow.
- [ ] Exit: notice, final invoice, deposit refund after deductions with a closing statement; units back to available.

### 1D. Billing and invoicing

- [ ] Invoice series per legal entity (GSTIN) per financial year; gap-free numbering.
- [ ] Proforma for new clients (deposit + first month + setup), with payment link; converts to the first tax invoice once paid.
- [ ] Monthly billing run on a fixed day: draft invoices for every active contract, prorated for mid-month joins and exits, plus last month's add-ons.
- [ ] GST split: CGST + SGST for same-state clients, IGST otherwise; SAC code as a setting (confirm with CA).
- [ ] Finance review queue: approve all / edit / hold.
- [ ] Invoice PDF, sent by email (WhatsApp in Phase 4).
- [ ] Credit notes against any invoice.
- [ ] **Automated tests for billing maths**: proration, GST split, rounding, TDS.

### 1E. Payments and collections

- [ ] Razorpay payment links on every invoice; webhook marks invoices paid (signature verified).
- [ ] Partial payments and TDS-short payments ("TDS pending", not "unpaid").
- [ ] TDS ledger: expected vs deducted per invoice; Form 16A receipt per quarter.
- [ ] Reminders before the due date, on it, and after 3, 7 and 15 days (email); optional late fee.
- [ ] Ageing report: 0–30, 31–60, 61–90, 90+ days, by city and centre.

### 1F. Platform

- [ ] Staff management screen: invite staff, set role, assign city/centre scopes.
- [ ] Two-factor login for staff.
- [ ] Audit log on every write to money, documents and permissions.
- [ ] DPDP consent captured at onboarding.

**Done when:** a new client can go from lead to signed contract to paid proforma, and the monthly run produces correct GST invoices for all active clients that finance approves in one queue.

---

## 11. Phase 2: Client portal and helpdesk

**Goal:** clients serve themselves, and every complaint has an owner and a timer. **Gate:** all current clients live on the portal.

### 2A. Client portal (`/portal`)

- [ ] Separate login for client admins and members (Supabase Auth, own role table and policies).
- [ ] Client admin: invoices, pay online, download PDFs, documents, team members (invite/remove).
- [ ] Members: profile, tickets, announcements.
- [ ] Same shadcn theme with the client's view; phone-friendly (installable app later).

### 2B. Helpdesk and SLA

- [ ] Ticket sources: portal, email, front desk (WhatsApp in Phase 4).
- [ ] Categories: Wi-Fi/IT, housekeeping, electrical, air conditioning, access card, billing, F&B, other; each routes to the right staff at the client's centre.
- [ ] Priority and SLA policies: first-response and resolution targets per category × priority, set by the owner.
- [ ] Business hours per centre (24-hour Bhavya counts every hour).
- [ ] "Waiting on client" pauses the clock.
- [ ] Escalation ladder: Level 1 centre staff → Level 2 centre manager → Level 3 city manager → Level 4 owner; warning before breach, automatic escalation after.
- [ ] Every status change notifies the client; client confirms and rates on close.
- [ ] Reports: SLA met % by centre, category and staff; satisfaction scores.

### 2C. Email inbox (first step of the unified inbox)

- [ ] support@ (and centre addresses) forward to an inbound email service that posts into NeoHub OS.
- [ ] Sender matched to a client company or lead; ticket number in the subject threads replies.
- [ ] Automatic acknowledgement with ticket number and SLA promise; out-of-hours wording per centre.
- [ ] Replies sent from the same address so threads stay intact.
- [ ] Canned replies per category (English and Hindi).

**Done when:** every current client company has a working portal login, and tickets escalate on their own when an SLA target is missed.

---

## 12. Phase 3: People and facilities

**Goal:** the owner can see who is on shift, what they did and how quickly they resolved tickets, per centre.

### 3A. HRMS

- [ ] Employee records: profile, role, centre, manager, joining date, salary structure, bank details, KYC documents with expiry (Aadhaar/PAN masked, HR-only).
- [ ] Contract staff from housekeeping and security agencies, linked to the vendor.
- [ ] Attendance: phone check-in/out inside the centre geofence or by scanning a reception QR code; late marks; monthly register.
- [ ] Shifts and rosters per centre, including night shifts at Bhavya; swap requests; coverage view.
- [ ] Leave types and balances, apply/approve, holiday calendar per city.
- [ ] Performance: tickets handled, SLA met %, checklist completion, client ratings.
- [ ] Payroll: attendance-adjusted salary register exported for the CA (PF/ESI/PT later).
- [ ] Assets issued and returned; exit checklist.

### 3B. Tasks and checklists

- [ ] Opening and closing routines, housekeeping rounds, meeting-room resets.
- [ ] Photo proof, repeat schedules, missed-checklist alerts.

### 3C. Facilities

- [ ] Asset register (ACs, printers, routers, furniture) per centre.
- [ ] Preventive maintenance schedules and AMC tracking.
- [ ] Vendor list with contracts and contacts.
- [ ] Consumables stock (tea, coffee, stationery) with reorder alerts.

**Done when:** every centre's staff check in through NeoHub OS, rosters cover every shift, and daily checklists are tracked.

---

## 13. Phase 4: Bookings, automation and reports

**Goal:** routine work runs itself and the owner sees every city on one screen.

### 4A. Bookings and visitors

- [ ] Meeting room and hall calendar per centre; monthly credits per plan; pay-per-use for non-members.
- [ ] Day passes (hot desk) with online payment.
- [ ] Booking widget on the public website.
- [ ] Visitor pre-registration with a QR pass; host alert by email/WhatsApp; deliveries log.

### 4B. WhatsApp and automation

- [ ] WhatsApp Business API: invoice reminders, ticket updates, visitor arrivals; inbound messages become tickets.
- [ ] Rules engine (when → if → then), for example:
    - Invoice 7 days overdue → WhatsApp reminder + task for the city manager.
    - Contract ends in 60 days → renewal task for sales.
    - Ticket about to breach its SLA → escalate one level.
    - Lead untouched for 24 hours → reassign.
    - Client document expires in 30 days → ask the client for a new one.
- [ ] AI-drafted email replies (Claude) using the client's contract, invoices and open tickets; staff approve before sending; auto-send only for low-risk categories the owner switches on.

### 4C. Community

- [ ] Announcements per centre or city, events with RSVP, partner perks, referral credits.

### 4D. Reports

- [ ] Owner dashboard by city and centre: occupancy, monthly recurring revenue, collections, overdue, renewals due, SLA performance, staff attendance.
- [ ] Monthly board pack PDF.

**Done when:** reminders, renewals and escalations happen without anyone remembering to do them, and the owner dashboard answers "how is each centre doing?" at a glance.

---

## 14. Phase 5: Scale and compliance

**Goal:** ready for multi-state growth and larger clients.

- [ ] E-invoicing: IRN and signed QR through a GST Suvidha Provider, switched on per legal entity once turnover requires it.
- [ ] UPI Autopay and eNACH mandates for automatic monthly debit; failed-debit retries and alerts.
- [ ] Tally / Zoho Books export; GSTR-1-ready monthly summary.
- [ ] Access-control hardware integration (door access by membership or booking).
- [ ] DPDP: data export and deletion requests, retention periods, breach response steps.
- [ ] Second city live (Noida or Chandigarh) with its own GSTIN and invoice series where needed.
- [ ] Installable phone app (PWA) for the client portal.

**Done when:** a new city can go live in a day, and invoicing meets e-invoicing rules for the operator's turnover.

---

## 15. India compliance notes

To be confirmed with NeoHub's CA before go-live; figures come from published guides, not the law itself.

| Topic | Rule as reported | What NeoHub OS does |
| --- | --- | --- |
| GST | CGST + SGST within the same state, IGST across states | Place of supply on every invoice; GSTIN per legal entity |
| E-invoicing | Required once aggregate turnover (all GSTINs under one PAN) exceeded ₹5 crore in any year since 2017-18; above ₹10 crore, IRN within 30 days of invoice date | IRN switch per entity (Phase 5) |
| TDS on rent (194I) | Reported at 10% for space once rent passes ₹50,000 a month | Expected vs deducted TDS per invoice; Form 16A tracking (Phase 1) |
| DPDP Act 2023 / Rules 2025 | Rules notified Nov 2025; most obligations phase in over about 18 months | Consent at onboarding, audit log, data requests, retention |
| Invoice numbering | Unique, sequential per GSTIN per financial year | Invoice series table with gap-free numbering |

---

## 16. Decisions needed from the client

- [ ] Email service behind support@: Google Workspace, Zoho Mail or Outlook?
- [ ] Payment gateway: Razorpay (recommended) or one already in use?
- [ ] Legal entities and GSTINs per city, and last year's aggregate turnover (decides e-invoicing).
- [ ] Invoice day of month, payment due days, late fee, security deposit rule.
- [ ] SAC code(s) and invoice format (confirm with CA).
- [ ] E-sign at launch, and which provider?
- [ ] WhatsApp Business number and preferred provider.
- [ ] Access-control hardware at each centre (brand and model), if integration is wanted.
- [ ] Payroll: full salary calculation, or export for the CA only?
- [ ] Theme: keep Tangerine/NeoHub orange, or other brand colours?
- [ ] Hosting: keep Vercel + Supabase; confirm plan limits and data region.

---

## 17. Risks and known issues

| Item | Impact | Plan |
| --- | --- | --- |
| All staff see all leads, blogs and testimonials (`is_admin()` grants every staff role full access) | A front-desk user could see every lead | Scope leads by centre in Phase 1 |
| Service role key, anon key and database password were shared in chat | Anyone with the transcript could access the database | Rotate keys and reset the DB password in Supabase if the chat is shared; update `.env.local` and Vercel |
| Supabase direct DB host is IPv6-only; this machine has no IPv6 | Direct SQL from this machine fails | Use the session pooler connection string |
| shadcn CLI installs an unrelated `cn` npm package and points components at it | Wrong dependency in the bundle | After every `npx shadcn add`, check imports use `@/lib/utils` and remove `cn` |
| Admin pages preload the site's `legacy-bundle.css` (about 80 KB) via the root 404 | Small wasted download on admin pages; no visual effect | Accept, or give the admin its own not-found later |
| Unknown blog posts and single-segment URLs return 404 with an empty server shell; content appears after JavaScript loads | Already the case on the live site | Investigate separately; not caused by Phase 0 |
| Three older lint errors (Header, TestimonialsGrid, AdminTableToolbar) | No runtime impact | Fix opportunistically |
| Phase durations are estimates | Dates may move | Re-estimate after section 16 decisions |

---

## 18. Local setup and deployment

**Environment (`.env.local`, git-ignored)**

| Variable | Used for |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase API (`https://fldethzjcxoenlyrbfve.supabase.co`) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Browser and server reads under row-level security |
| `SUPABASE_SERVICE_ROLE_KEY` | Scripts only (admin creation, blog upserts); never sent to the browser |
| `DATABASE_URL` | Direct SQL / migrations (use the session pooler string on IPv4 networks) |

**Run locally**

```bash
npm install
npm run dev
```

Admin: `http://localhost:3000/admin` (redirects to `/admin/login`).

**Migrations** live in `supabase/migrations/`. The Phase 0 migration is already applied to production.

**Deploy:** push to `main` on GitHub; Vercel builds and deploys. Make sure the same environment variables are set in Vercel.

---

## 19. Sources

Research from web search results, December 2026; vendor claims were not tested hands-on.

- [Nexudus: coworking software comparison (2026)](https://nexudus.com/blog/coworking-software-comparison/)
- [Spacebring: best coworking software compared](https://www.spacebring.com/blog/productivity/choose-best-coworking-software-guide)
- [Optix: Nexudus alternatives](https://www.optixapp.com/blog/nexudus-alternatives/)
- [OfficeRnD Flex](https://www.officernd.com/flex/)
- [Awfis Coworking app](https://apps.apple.com/in/app/awfis-coworking/id1027252650)
- [Smartworks digital ecosystem](https://www.smartworksoffice.com/technologies/)
- [Tally: e-invoicing compliance rules in 2026](https://tallysolutions.com/business-guides/e-invoicing-compliance-rules-in-2026/)
- [ClearTax: Section 194I TDS on rent](https://cleartax.in/s/section-194i-tds-on-rent)
- [Bar & Bench: DPDP Rules 2025 roadmap](https://www.barandbench.com/law-firms/view-point/digital-personal-data-protection-rules-2025-a-practical-roadmap-for-data-fiduciaries-preparing-for-a-new-compliance-era)
- [Supabase: exploring support tooling (SLA escalation)](https://supabase.com/blog/exploring-support-tooling)
- [tweakcn theme editor](https://tweakcn.com)

Shareable version of the plan with diagrams: [NeoHub OS plan doc](https://claude.ai/artifact/Wfqq193PGoLocDxzq6hG78)
