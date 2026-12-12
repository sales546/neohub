# NeoHub OS --- Product Strategy & Technical Blueprint v3

**Document type:** Product requirements, business strategy and software
architecture blueprint\
**Prepared:** 12 December 2026\
**Product:** NeoHub OS\
**Business:** NeoHub Coworking Space Management\
**Status:** Proposed blueprint v3 for management review and implementation
planning\
**Source basis:** Blueprint v2, plus a technical review against the Phase 0
build in the NeoHub repository (December 2026). Changes are listed in
"What changed in v3".

------------------------------------------------------------------------

## Document purpose

This document turns the existing NeoHub OS plan into a more complete
product and technical blueprint. It is intended to help NeoHub
management, the CEO, product owner, engineering team, finance, centre
managers and implementation partners agree on scope before the next
development phase.

It preserves the original product direction:

-   One organisation-wide system for multiple cities and coworking
    centres.
-   A staff-facing admin system and a company-facing client portal.
-   India-oriented financial workflows, including GST, TDS, UPI and
    payment collection.
-   Centre-scoped access control and auditability.
-   Phased delivery, with commercial operations before advanced
    automation.

It extends that direction with executive decision support, expense and
profitability management, approval workflows, robust background
processing, event-driven automation, deeper financial controls,
operational risk management and stronger security.

### How to read this document

-   **Existing plan** means a capability already present in the supplied
    NeoHub OS plan.
-   **Recommended addition** means a proposed enhancement that should be
    evaluated and prioritised.
-   **Decision required** means NeoHub management must confirm the
    business rule before implementation.
-   **CA/legal confirmation** means the workflow must be validated by
    NeoHub's chartered accountant or legal adviser before being treated
    as compliant.

This is a product and engineering blueprint, not legal, tax or
accounting advice. Tax treatment, statutory thresholds, retention
periods and regulatory obligations must be verified against current
rules before production use.

## What changed in v3

v3 keeps the whole of v2 and fixes the gaps found when v2 was checked
against the code already built in Phase 0.

| # | Change | Where |
| --- | --- | --- |
| 1 | Tenancy decision (NeoHub only vs offered to other operators) added as the first architectural decision | §14.1, §22 |
| 2 | Queue and transactional outbox moved from Phase 4 to Phase 1B, because billing and payment webhooks depend on them | §11, §15.4, §19 |
| 3 | New Phase 0.5 for rework; Phase 1 split into 1A, 1B and 1C, each with a gate; rough estimates added | §19 |
| 4 | Ledger position clarified: NeoHub OS is the receivables/payables sub-ledger; Tally or Zoho remains the book of record; a full general ledger is optional in Phase 5 | §6.3 |
| 5 | Separate staging environment; local development must never point at production | §16.4, §19 |
| 6 | Data migration and go-live plan: clients, contracts, opening balances, invoice-number continuity, parallel run | §19.11 |
| 7 | Existing website content management kept (blogs, testimonials, SEO, Editor role) | §3.2, §16.2, §18.3 |
| 8 | Migration path for the leads the public website already captures | §5.1 |
| 9 | Staff mobile layouts / PWA basics moved to Phase 3, where attendance and checklists need them | §19 |
| 10 | Vendor master moved to Phase 1C, where vendor bills need it | §14.6, §19 |
| 11 | Third-party onboarding lead times (Razorpay, email domain, e-sign, WhatsApp, GSP) | §17.7 |
| 12 | Operating cost model | §17.8 |
| 13 | UAT, training and go-live | §20.6 |
| 14 | English and Hindi templates | §8.3 |
| 15 | Current Phase 0 build status and three reworks it needs (legal entities, permissions, allocations) | §2.1 |
| 16 | Database exclusion constraints for allocations and bookings | §5.4, §10.1, §14.9 |
| 17 | Code organisation aligned with the existing repository instead of a `src/` restructure | §15.2 |
| 18 | CEO Command Centre v1 limited to data Phase 1 actually produces | §4.8 |
| 19 | Overhead allocation method listed as a management decision | §6.4, §22 |
| 20 | CEO demo runs on staging with labelled sample data | §25 |
| 21 | Priority matrix, delivery artefacts and backlog updated | §23, Appendix A, Appendix B |

------------------------------------------------------------------------

# 1. Executive summary

NeoHub OS should be built as an **intelligent operating system for
coworking businesses**, not merely as an admin dashboard or a collection
of CRUD modules.

The platform should connect the complete operating lifecycle:

1.  Lead acquisition and sales.
2.  Tours, proposals and commercial negotiation.
3.  Client onboarding and contract execution.
4.  Space allocation and member management.
5.  Billing, collections and financial reconciliation.
6.  Bookings, visitors and client services.
7.  Staff, shifts, tasks and facilities.
8.  Vendor, procurement and expense management.
9.  Operational automation and AI-assisted work.
10. Executive reporting, approvals and business decisions.

The most important product enhancement is a dedicated **NeoHub Executive
Command Centre**. It should give the CEO a reliable view of business
health and a prioritised list of decisions and exceptions. The CEO
should not have to visit every module to understand whether the business
is healthy.

## 1.1 Product vision

> NeoHub OS is the intelligent operating platform for flexible
> workspaces --- connecting revenue, people, spaces, clients and
> business decisions in one place.

## 1.2 Three measurable business outcomes

### Increase revenue

-   Improve lead response and conversion.
-   Improve centre occupancy and inventory utilisation.
-   Reduce revenue leakage and unauthorised discounts.
-   Improve renewal rates and reduce client churn.
-   Improve collections and reduce overdue receivables.
-   Identify underpriced or underutilised inventory.

### Reduce operational dependency

-   Automate routine reminders and follow-ups.
-   Standardise opening, closing and housekeeping routines.
-   Reduce manual invoice preparation and payment tracking.
-   Route tickets to the correct team and escalate SLA breaches.
-   Give clients self-service access to common services.
-   Provide clear ownership for tasks, incidents and approvals.

### Improve management decisions

-   Give the CEO centre-wise revenue, costs and contribution.
-   Highlight unusual trends and business risks.
-   Forecast cash flow and upcoming renewals.
-   Compare centre performance using consistent definitions.
-   Provide an approval inbox for decisions that require executive
    authority.
-   Produce concise daily, weekly and monthly management briefings.

## 1.3 Product principles

1.  **Executive-first, operations-complete:** the CEO gets concise
    intelligence; operators get detailed workflows.
2.  **Revenue and cash discipline:** commercial records and financial
    controls are foundational.
3.  **Centre-aware by design:** every operational record has an
    organisation and appropriate location context.
4.  **Legal-entity-aware finance:** city, centre and GST registration
    must not be treated as interchangeable concepts.
5.  **Automation with control:** automation must be observable,
    retryable, auditable and permission-aware.
6.  **Client self-service:** routine client requests should not require
    staff intervention.
7.  **Configuration before custom code:** a new centre should be
    onboarded through configuration wherever possible.
8.  **Security is architectural:** RLS, permissions, audit history and
    secret handling must be designed into the data model.
9.  **Incremental delivery:** each phase should provide a usable
    operational outcome.
10. **Reliable numbers:** dashboards must use documented metric
    definitions and reconciled source data.

------------------------------------------------------------------------

# 2. Existing product scope

The supplied plan describes NeoHub operating three centres in Lucknow,
with planned expansion to Noida, Chandigarh and additional cities.

The existing five pillars are:

  -----------------------------------------------------------------------
  Pillar                              Existing scope
  ----------------------------------- -----------------------------------
  Spaces                              Cities, centres, floors, desks,
                                      cabins, meeting rooms, halls,
                                      virtual office slots and occupancy

  Clients and revenue                 Leads, onboarding, documents,
                                      contracts, proformas, monthly
                                      invoices, payments and collections

  Client experience                   Client portal, bookings, visitor
                                      passes, tickets, SLAs and
                                      escalation

  People and operations               HRMS, attendance, rosters,
                                      checklists, facilities, assets,
                                      vendors and consumables

  Intelligence                        Unified inbox, email/WhatsApp,
                                      automation, AI drafts, summaries
                                      and multi-city reports
  -----------------------------------------------------------------------

The existing module catalogue already covers CRM, onboarding, contracts,
billing, collections, portal, helpdesk, HRMS, facilities, bookings,
visitors, community, automation, reports and compliance.

The revised blueprint retains these pillars and adds missing
capabilities around executive management, expenses, approvals, financial
integrity, procurement, business continuity and intelligence.

## 2.1 Current build status (Phase 0, December 2026)

Already built in the repository (built and checked locally; commit and
deployment still pending when v3 was written):

-   A separate staff admin using shadcn/ui and a tweakcn theme in NeoHub
    orange, with light and dark mode. It loads only its own CSS; the
    public website's legacy CSS no longer reaches it. Public pages live in
    `app/(site)` with unchanged URLs.
-   Admin shell: sidebar, city/centre switcher, ⌘K quick jump, user menu
    and phone layout.
-   Existing admin pages rebuilt in the new design: Overview, Leads,
    Blogs, Testimonials, SEO & keywords and Login.
-   Locations: cities, centres and inventory units (desk, cabin, meeting
    room, conference hall, virtual office) with status, plus a page per
    centre.
-   Migration `20261212120000_locations_and_staff_roles.sql`, applied to
    production: `cities`, `centres`, `inventory_units`, `staff_scopes`,
    extended `admin_users.role`, RLS helper functions, and Lucknow with its
    three centres seeded.

Three Phase 0 choices conflict with this blueprint and are reworked in
Phase 0.5 (§19):

| Blueprint rule | Phase 0 build | Rework |
| --- | --- | --- |
| City, legal entity and GST registration are separate (§14.1) | `cities.gstin` and `cities.legal_entity_name`; the Locations form asks for a GSTIN on a city | Add `legal_entities` and `gst_registrations`; link each centre to a GST registration; migrate the data and remove the city columns and form fields |
| Permission-level checks (§16.1) | RLS checks role names (`staff_role() IN (...)`, `is_org_admin()`); Locations pages check `admin.role` | Add the permission catalogue; rewrite policies and server checks before Phase 1 adds new tables |
| Allocation history (§5.4) | Occupancy derived from `inventory_units.status = 'occupied'` | Add `inventory_allocations`; keep `status` for blocked and maintenance only; derive occupancy from active allocations |

The legacy `is_admin()` function still gives every staff role full
access to leads, blogs and testimonials. The permission catalogue
replaces it.

------------------------------------------------------------------------

# 3. Product experience and user personas

The platform should present three related experiences using one shared
design system and permission model.

## 3.1 NeoHub Executive

**Primary users:** CEO, owner, directors and authorised senior
leadership.

**Purpose:** Understand business performance, manage exceptions and make
decisions.

Primary features:

-   Executive dashboard.
-   Centre comparison.
-   Revenue, collections and receivables.
-   Occupancy and yield.
-   Centre-level expenses and contribution.
-   Renewal and churn risks.
-   Critical operational issues.
-   Approval inbox.
-   Daily executive briefing.
-   Natural-language business assistant.
-   Board and management reports.

The executive experience should be concise. It should show trends,
exceptions and decisions rather than expose every operational field by
default.

## 3.2 NeoHub Operations

**Primary users:** City managers, centre managers, finance, sales, front
desk, HR and facility teams.

**Purpose:** Execute day-to-day business workflows.

Primary features:

-   CRM and sales pipeline.
-   Client onboarding and contracts.
-   Inventory and space allocation.
-   Billing and collections.
-   Helpdesk and SLA.
-   Bookings and visitors.
-   Staff attendance and rosters.
-   Checklists and facilities.
-   Vendors, procurement and expenses.
-   Reports and automation monitoring.
-   Website content: blogs, testimonials and SEO (exists today).

## 3.3 NeoHub Connect

**Primary users:** Client company administrators and individual client
members.

**Purpose:** Give clients control over their workspace account and
reduce routine staff requests.

Primary features:

-   Company profile and team management.
-   Invoices, payments and account statements.
-   Contracts and documents.
-   Bookings and booking credits.
-   Visitor pre-registration and QR passes.
-   Service tickets and ticket history.
-   Announcements and events.
-   Add-on requests and plan change requests.
-   Feedback and satisfaction.

## 3.4 Persona and primary outcomes

  -----------------------------------------------------------------------
  Persona                 Primary questions       Main system outcome
  ----------------------- ----------------------- -----------------------
  CEO / Owner             Is the business         Executive cockpit and
                          healthy? What needs my  approvals
                          decision?               

  City manager            Which centres need      City performance and
                          intervention?           action queue

  Centre manager          Is my centre ready and  Centre operations
                          operating correctly?    dashboard

  Finance                 What is billed,         Financial workbench
                          collected, due and      
                          reconciled?             

  Sales                   Which leads and         CRM and pipeline
                          renewals need           
                          attention?              

  Front desk              Who is visiting? Which  Reception workspace
                          rooms are available?    

  Facility staff          What tasks and          Mobile task workspace
                          maintenance jobs are    
                          assigned?               

  HR                      Who is on shift? What   HRMS
                          leave and attendance    
                          need review?            

  Client admin            What is my company      Company portal
                          using and paying?       

  Client member           How do I book, report   Member portal
                          an issue or invite a    
                          visitor?                
  -----------------------------------------------------------------------

------------------------------------------------------------------------

# 4. CEO Command Centre

**Priority: P0 / Signature capability**

The CEO Command Centre is the most important recommended addition to the
original plan.

## 4.1 Executive overview

The landing page should answer:

1.  How is NeoHub performing overall?
2.  Which centre is performing best and worst?
3.  Is revenue growing?
4.  How much cash has been collected?
5.  What money is overdue?
6.  Which contracts are at risk?
7.  Which operational issues need attention?
8.  Which decisions require CEO approval?
9.  What has the system already completed automatically?

## 4.2 KPI groups

### Revenue and commercial performance

-   Monthly recurring revenue (MRR), with an agreed definition.
-   Contracted recurring revenue.
-   Invoiced revenue.
-   Collected cash.
-   Outstanding receivables.
-   Overdue receivables and ageing.
-   New contract value.
-   Expansion and add-on revenue.
-   Discount value and discount rate.
-   Revenue per available seat.
-   Revenue per occupied seat.
-   Average revenue per client.
-   Renewal value due in the next 30/60/90 days.

Do not use MRR, invoiced revenue, cash collected and accounting revenue
interchangeably. Each metric must have a documented calculation and
reporting date.

### Space utilisation

-   Total sellable capacity.
-   Occupied capacity.
-   Available capacity.
-   Reserved and blocked capacity.
-   Occupancy percentage.
-   Utilisation by inventory type.
-   Meeting-room utilisation by available hours.
-   Day-pass utilisation.
-   Inventory unavailable due to maintenance.
-   Revenue yield by desk, cabin and room.

### Financial health

-   Centre-wise operating expenses.
-   Contribution margin.
-   Budget versus actual.
-   Vendor bills due.
-   Payroll cost.
-   Rent and utilities.
-   Payment gateway reconciliation exceptions.
-   Security deposits held as liabilities.
-   Refunds and credit notes pending.
-   Cash-flow forecast.

### Client health

-   Active clients.
-   New clients.
-   Clients at renewal risk.
-   Clients with repeated complaints.
-   Clients with payment delays.
-   Clients with low usage or declining engagement.
-   Client satisfaction and NPS, if adopted.
-   Churn and retention trends.

### Operations and people

-   Open tickets by priority.
-   Tickets approaching or breaching SLA.
-   Repeated incidents.
-   Staff attendance and shift coverage.
-   Incomplete opening/closing checklists.
-   Preventive maintenance due.
-   Centre readiness status.
-   Vendor and procurement exceptions.

## 4.3 Centre comparison

The CEO should be able to compare all centres in a single table.

  Metric                    Cyber Heights   Bhavya Corporate Tower   Experion
  ----------------------- --------------- ------------------------ ----------
  Occupancy                          Live                     Live       Live
  MRR                                Live                     Live       Live
  Cash collected                     Live                     Live       Live
  Outstanding                        Live                     Live       Live
  Operating expenses                 Live                     Live       Live
  Contribution                       Live                     Live       Live
  Open critical tickets              Live                     Live       Live
  Renewal value at risk              Live                     Live       Live
  Staff coverage                     Live                     Live       Live

All values must be derived from actual records. Illustrative figures
must never appear as if they were live business data.

## 4.4 CEO Action Centre

Create a unified list of actionable exceptions.

Every action item should include:

-   Title and description.
-   Priority and severity.
-   Centre and legal entity context where relevant.
-   Business impact, including estimated financial impact when
    supportable.
-   Source record link.
-   Owner and responsible team.
-   Due date.
-   Recommended action.
-   Approval requirement.
-   Status and complete activity history.

Example action categories:

-   High-value overdue invoice.
-   Contract renewal at risk.
-   Discount outside policy.
-   Unresolved critical facility incident.
-   Repeated client complaint.
-   Uncovered staff shift.
-   Vendor bill awaiting approval.
-   Centre profitability below target.
-   Unreconciled payment.
-   Missing compliance document.

The CEO should be able to open the underlying record, assign an owner,
delegate, approve, reject or request more information according to
permissions.

## 4.5 Approval inbox

Recommended approval workflows:

-   Discounts beyond a configured limit.
-   Invoice write-offs.
-   Credit notes above a threshold.
-   Security deposit refunds.
-   Vendor payments above an authority limit.
-   Procurement above a threshold.
-   Contract exceptions.
-   Non-standard lock-in or notice periods.
-   Capital expenditure.
-   Hiring approvals, if required by management policy.
-   New centre launch approvals.

Each workflow needs:

-   Configurable approval matrix.
-   Amount and risk thresholds.
-   Maker-checker separation.
-   Sequential or parallel approval.
-   Delegation and absence handling.
-   Approval expiry and escalation.
-   Comments and supporting documents.
-   Complete immutable or append-only history.
-   Rejection and resubmission rules.

A user who creates a transaction should not be able to approve the same
transaction where maker-checker separation is required.

## 4.6 Daily executive briefing

Generate a concise daily briefing containing:

1.  Previous-day business summary.
2.  Revenue and collections versus target.
3.  Centre-level exceptions.
4.  New and lost clients.
5.  Upcoming renewals.
6.  High-priority tickets.
7.  Attendance and readiness exceptions.
8.  Approvals waiting for the CEO.
9.  Recommended management priorities.

Delivery channels:

-   Executive dashboard.
-   Email.
-   WhatsApp Business, subject to approved templates and consent.
-   Downloadable PDF.

The briefing must identify the reporting period and data freshness. It
should distinguish actual facts from AI-generated interpretations and
recommendations.

## 4.7 CEO natural-language assistant

Example queries:

-   "Show revenue for all Lucknow centres this month."
-   "Which clients have payments overdue by more than 15 days?"
-   "Which contracts expire in the next 45 days?"
-   "Compare occupancy and contribution across centres."
-   "Which centre has the highest electricity expense per occupied
    seat?"
-   "Summarise critical complaints from the last seven days."
-   "Prepare a collection follow-up list for finance."

Architecture requirements:

-   Permission-aware retrieval.
-   Read-only access by default.
-   Structured, validated query tools.
-   Metric definitions and source record references.
-   Query and response audit history.
-   No arbitrary SQL generated and executed with privileged access.
-   Confirmation and approval for write actions.
-   Clear handling of missing or stale data.

## 4.8 Command Centre v1 scope (Phase 1C)

v1 shows only what Phase 1 records can support:

-   Revenue: contracted recurring revenue, invoiced revenue, cash
    collected, receivables and ageing, discounts.
-   Space: capacity, allocated and available seats, occupancy by centre
    and inventory type (from allocations).
-   Finance: centre expenses, vendor bills due, deposits held, and
    contribution once the overhead method (§22) is decided.
-   Clients: active, new, renewals due in 30/60/90 days, overdue clients.
-   Approval inbox and Action Centre for Phase 1 workflows: discounts,
    credit notes, write-offs, refunds and vendor bills.

Tickets, SLA, staff coverage, checklists and AI briefings appear in later
versions as their phases produce the data. A panel without data must
say so rather than show zero.

------------------------------------------------------------------------

# 5. Revenue, CRM and client lifecycle

## 5.1 CRM and lead management

Lead stages:

`New → Contacted → Tour Scheduled → Toured → Quote Sent → Negotiation → Won / Lost`

Required capabilities:

-   Lead source and campaign attribution.
-   Contact and company details.
-   Centre and product interest.
-   Expected seats and budget.
-   Preferred move-in date.
-   Assigned salesperson.
-   Follow-up tasks and reminders.
-   Tour scheduling and feedback.
-   Quote creation.
-   Lost reason.
-   Lead response-time reporting.
-   Duplicate lead detection.
-   Lead reassignment and ownership history.

Recommended additions:

-   Lead scoring based on fit, urgency and engagement.
-   Automatic lead assignment by centre, availability or workload.
-   Missed-follow-up alerts.
-   Tour-to-quote and quote-to-contract conversion.
-   Sales target tracking.
-   Broker and referral partner management.
-   Campaign ROI.

**Existing website leads (v3):** the public website already writes
enquiries to the current `leads` table through the `submit_public_lead`
function. The CRM must extend or migrate that table, keep the website
form working throughout, and backfill lead sources and owners.

## 5.2 Client onboarding

Capture:

-   Legal name and brand name.
-   PAN and GSTIN where applicable.
-   Registered and billing addresses.
-   Place of supply.
-   Authorised signatories.
-   Billing contacts.
-   Company administrators.
-   Member list.
-   KYC and supporting documents.
-   Contract and plan details.
-   Security deposit.
-   Move-in date.
-   Allocated centre and inventory.

Create plan-specific onboarding checklists for:

-   Dedicated desk.
-   Hot desk.
-   Private cabin.
-   Meeting room package.
-   Virtual office.
-   Enterprise or custom plan.

Track each onboarding stage, responsible employee, pending document and
target date.

## 5.3 Contracts and memberships

A company may have multiple contracts across different centres. A
contract may include multiple products or inventory items.

Contract data should include:

-   Contract number and version.
-   Company and legal entity.
-   Centre.
-   Contract start and end.
-   Lock-in and notice period.
-   Billing cycle.
-   Pricing and escalation.
-   Included seats and services.
-   Add-ons.
-   Discounts.
-   Deposit and refund terms.
-   Tax treatment configuration.
-   Renewal and termination conditions.
-   Signatories and signed document.

Recommended additions:

-   Contract version history.
-   Change requests and addenda.
-   E-signature integration.
-   Renewal proposal workflow.
-   Early exit calculation.
-   Contract exception approval.
-   Renewal forecast.
-   Expiry alerts at configurable intervals.

## 5.4 Inventory allocation

Do not rely only on a current `occupied` status.

Introduce allocation records with:

-   Inventory unit.
-   Company.
-   Contract.
-   Allocation start and end.
-   Allocated seats.
-   Allocation status.
-   Approved rate.
-   Movement history.
-   Release reason.

This allows historical reporting and avoids losing the history when a
client moves from one cabin to another.

Prevent overlapping active allocations unless the inventory type and
business rule explicitly permit them.

Enforce this in the database with an exclusion constraint on the
inventory unit and the allocation period (PostgreSQL `btree_gist` with a
`daterange`), not only in application code. Occupancy is then derived
from active allocations; `inventory_units.status` is kept only for
blocked and maintenance states (§2.1).

------------------------------------------------------------------------

# 6. Financial management and accounting controls

**Priority: P0 / Critical foundation**

The original plan is revenue-focused but needs a more complete expense
and financial-control layer.

## 6.1 Billing

Support:

-   Proforma invoices.
-   Recurring invoices.
-   One-time invoices.
-   Proration.
-   Add-on charges.
-   Usage-based charges.
-   Discounts.
-   Tax calculations.
-   Credit and debit notes.
-   Deposits and adjustments.
-   Invoice PDFs.
-   Approval before issue.
-   Invoice delivery status.
-   Invoice cancellation or correction through controlled workflows.

Monthly billing should be a staged process, not one large scheduled
function.

Recommended flow:

1.  Identify active contracts and billable items.
2.  Validate contract status and dates.
3.  Calculate recurring charges.
4.  Calculate proration and usage charges.
5.  Apply discounts and approved adjustments.
6.  Calculate tax using configured rules.
7.  Validate invoice totals and numbering.
8.  Create draft invoices.
9.  Send to finance review.
10. Issue approved invoices.
11. Dispatch through configured channels.
12. Reconcile delivery and payment status.

## 6.2 Payments and reconciliation

Support:

-   Razorpay payment links.
-   UPI, cards and net banking as supported by the gateway.
-   Partial payments.
-   Multiple payment allocations.
-   Refunds.
-   Failed payments.
-   Gateway fees.
-   Settlement reconciliation.
-   TDS deductions and certificates.
-   Unidentified receipts.
-   Payment reversals and disputes.

Webhook requirements:

-   Verify provider signature.
-   Store provider event ID.
-   Enforce idempotency.
-   Reject or quarantine invalid events.
-   Handle duplicate and out-of-order events.
-   Preserve raw event payload securely where appropriate.
-   Record processing result and retry history.
-   Reconcile gateway settlements with bank statements.

A payment event must not blindly mark an invoice paid without checking
amount, allocation and transaction state.

## 6.3 Financial ledger

**v3 position:** NeoHub OS is the operational sub-ledger for
receivables and payables: invoices, credit and debit notes, payments,
allocations, deposits, TDS, vendor bills and expenses. Tally or Zoho Books
remains the book of record, fed by controlled exports (§17.4). A full
double-entry general ledger inside NeoHub OS is optional and, if approved,
belongs in Phase 5 after the CA confirms the chart of accounts and the
export rules.

Even as a sub-ledger, keep enough structure to reconcile with the books.

At minimum, model:

-   Accounts or ledger categories.
-   Journal entries.
-   Journal lines.
-   Debit and credit.
-   Source transaction.
-   Posting date.
-   Financial year.
-   Reversal reference.
-   Reconciliation status.

Issued financial records should not be silently edited. Corrections
should use controlled adjustment, reversal or credit/debit note
processes.

## 6.4 Expenses and centre profitability

Add an expense module for:

-   Rent.
-   Electricity.
-   Water.
-   Internet.
-   Housekeeping.
-   Security.
-   Salaries and contract staffing.
-   Repairs and maintenance.
-   Consumables.
-   Software subscriptions.
-   Marketing.
-   Vendor services.
-   Insurance and other operating costs.

Expense workflow:

`Request → Approval → Purchase / Service → Bill → Verification → Payment → Reconciliation`

Each expense should be linked to:

-   Legal entity.
-   Centre, where attributable.
-   Vendor.
-   Expense category.
-   Cost period.
-   Tax details where applicable.
-   Supporting bill.
-   Approval record.
-   Payment status.

Define centre contribution carefully. For example, distinguish direct
centre operating costs from centrally allocated overheads. Document the
allocation method rather than presenting an arbitrary margin.

The overhead allocation method is a management decision (§22) and must be
confirmed before contribution appears on the CEO dashboard.

## 6.5 Cash-flow forecasting

Provide 30-, 60- and 90-day forecasts based on:

-   Expected contract invoices.
-   Historical collection behaviour.
-   Confirmed payment schedules.
-   Overdue receivables.
-   Vendor bills.
-   Payroll and recurring expenses.
-   Rent and utilities.
-   Deposits and refunds.
-   Planned capital expenditure.

Show assumptions and confidence levels. Forecasts are estimates, not
guaranteed cash positions.

## 6.6 India tax and compliance configuration

The plan includes GST, TDS, e-invoicing and accounting exports. Expand
the design to support:

-   Legal entity and GST registration configuration.
-   Invoice series per applicable GST registration and financial year.
-   Place-of-supply data.
-   SAC and tax-rate configuration.
-   Tax-inclusive and tax-exclusive pricing.
-   CGST/SGST/IGST calculation.
-   Credit and debit notes.
-   E-invoice provider integration.
-   IRN and signed QR status.
-   Cancellation and reconciliation.
-   TDS expectations and actual deductions.
-   Form 16A tracking.
-   Accounting exports.
-   Return-supporting reports.

**CA/legal confirmation required:** tax classification of coworking
packages, rent versus bundled services, SAC, GST place of supply, TDS
applicability and rate, e-invoice eligibility, thresholds, deadlines and
exemptions. These must be configurable and reviewed rather than
hardcoded from this document.

------------------------------------------------------------------------

# 7. Client portal and client experience

## 7.1 Company administrator portal

Company administrators should be able to:

-   View company profile.
-   Manage authorised contacts.
-   Invite and remove members.
-   View contracts and documents.
-   View invoices and account statements.
-   Pay invoices.
-   Download receipts.
-   Review booking credits.
-   Book meeting rooms.
-   Pre-register visitors.
-   Raise and track tickets.
-   Request additional seats or services.
-   Request plan changes.
-   Submit feedback.

## 7.2 Individual member portal

Members should be able to:

-   Manage their own profile.
-   Book available rooms.
-   View booking history.
-   Use eligible credits.
-   Raise service tickets.
-   Register visitors, subject to company policy.
-   View centre announcements.
-   RSVP to events.
-   Access relevant member benefits.

## 7.3 Self-service commercial requests

Recommended additions:

-   Upgrade or downgrade requests.
-   Additional seat requests.
-   Locker and parking requests.
-   Printing and refreshment add-ons.
-   Contract renewal requests.
-   Address or billing-detail change requests.
-   Deposit refund requests.

Requests should create a trackable workflow and should not automatically
change a contract or financial record without required approval.

------------------------------------------------------------------------

# 8. Helpdesk, SLA and communication

## 8.1 Ticket management

Sources:

-   Client portal.
-   Email.
-   WhatsApp.
-   Front desk.
-   Staff-created internal ticket.
-   Automated monitoring or incident system.

Categories:

-   Wi-Fi and IT.
-   Housekeeping.
-   Electrical.
-   Air conditioning.
-   Access card.
-   Billing.
-   F&B.
-   Meeting room.
-   Security.
-   Other.

Required ticket fields:

-   Ticket number.
-   Company and member.
-   Centre.
-   Category and subcategory.
-   Priority.
-   Description and attachments.
-   Assigned team and individual.
-   First-response target.
-   Resolution target.
-   Current status.
-   Escalation level.
-   Customer-visible updates.
-   Internal notes.
-   Resolution code.
-   Client confirmation and rating.

## 8.2 SLA engine

Support:

-   Business hours per centre.
-   24-hour centre schedules.
-   Holidays.
-   First-response and resolution targets.
-   Waiting-on-client pause rules.
-   Warning thresholds.
-   Escalation ladder.
-   Reassignment.
-   Reopening.
-   Breach reason.
-   SLA reports by centre, category and team.

## 8.3 Unified inbox

Integrate:

-   Email inbound and outbound.
-   WhatsApp Business API.
-   Optional website chat later.

Important requirements:

-   Conversation threading.
-   Contact and company matching.
-   Consent and communication preferences.
-   Approved WhatsApp templates.
-   Delivery and failure status.
-   Staff assignment.
-   Internal versus customer-visible messages.
-   Opt-out handling.
-   Conversation audit trail.
-   Templates and canned replies in English and Hindi.

AI may classify tickets, suggest replies and summarise conversations.
Staff approval should be required for sensitive, financial, contractual
or ambiguous responses.

------------------------------------------------------------------------

# 9. People, facilities and centre operations

## 9.1 HRMS and workforce management

Core scope:

-   Employee records.
-   Employment type.
-   Centre assignment.
-   Reporting manager.
-   Joining and exit.
-   Attendance.
-   Shifts and rosters.
-   Leave.
-   Holidays.
-   Shift swaps.
-   Attendance correction approvals.
-   Asset issue and return.
-   Payroll export.

For outsourced housekeeping and security staff, record agency and vendor
relationships separately from direct employees.

Sensitive HR data such as bank details and identity documents must have
restricted access and appropriate masking.

## 9.2 Attendance and shift coverage

Methods:

-   Reception QR check-in.
-   Approved geofence check-in, subject to privacy and accuracy
    considerations.
-   Manager correction with audit history.
-   Shift roster and actual attendance comparison.

Add:

-   Late and missed check-in alerts.
-   Night shift handling.
-   Shift handover.
-   Absence and coverage warnings.
-   Attendance exceptions.
-   Monthly attendance export.

Avoid relying solely on geofencing for payroll decisions without a clear
correction and review process.

## 9.3 Tasks and checklists

Templates:

-   Centre opening.
-   Centre closing.
-   Housekeeping rounds.
-   Meeting room reset.
-   Washroom inspection.
-   Pantry inspection.
-   Safety checks.
-   Equipment checks.
-   Daily reception checklist.

Capabilities:

-   Recurring schedules.
-   Assigned staff.
-   Due times.
-   Photo proof.
-   Location/centre.
-   Checklist completion.
-   Missed task alerts.
-   Supervisor review.
-   Escalation.

## 9.4 Facilities and maintenance

Track:

-   Asset ID.
-   Asset category.
-   Centre and floor.
-   Serial number.
-   Purchase date and cost.
-   Warranty.
-   Vendor.
-   AMC.
-   Service history.
-   Condition.
-   Current custodian.
-   Disposal status.

Maintenance:

-   Preventive schedules.
-   Breakdown tickets.
-   Vendor assignment.
-   Parts and cost.
-   Downtime.
-   Completion verification.
-   Repeat failure alerts.

Recommended addition: QR code on each major asset so staff can scan it
and open the relevant asset and maintenance history.

## 9.5 Procurement and inventory

Add:

-   Purchase requests.
-   Approval thresholds.
-   Vendor quotation comparison.
-   Purchase orders.
-   Goods/service receipt.
-   Vendor bills.
-   Stock ledger.
-   Reorder levels.
-   Consumption by centre.
-   Stock transfer.
-   Wastage and adjustment.
-   Purchase history.

Track consumables such as tea, coffee, stationery, cleaning materials
and printer supplies.

## 9.6 Incident and business continuity management

Recommended addition:

Track significant incidents such as:

-   Power failure.
-   Internet outage.
-   Fire alarm or safety event.
-   Water leakage.
-   Security incident.
-   Access-control failure.
-   Major equipment breakdown.
-   Centre closure.

Each incident should record:

-   Start and end time.
-   Affected centre and services.
-   Severity.
-   Responsible incident lead.
-   Client impact.
-   Notifications.
-   Resolution and recovery.
-   Root cause.
-   Preventive action.

------------------------------------------------------------------------

# 10. Bookings, visitors and access

## 10.1 Booking engine

Support:

-   Meeting rooms.
-   Conference rooms.
-   Halls.
-   Day passes.
-   Hot desks.
-   Paid add-ons.
-   Member credits.
-   Non-member booking.

Booking policies should include:

-   Operating hours.
-   Capacity.
-   Booking duration.
-   Advance booking window.
-   Buffer time.
-   Cancellation cutoff.
-   No-show policy.
-   Credit refund policy.
-   Approval requirements.
-   Pricing and taxes.

Prevent double bookings using database-level constraints or
transaction-safe availability checks. Do not rely only on a front-end
availability check.

Recommended: a PostgreSQL exclusion constraint on the bookable resource
and a `tstzrange` booking window (including buffer time), so two
overlapping confirmed bookings cannot both be saved.

## 10.2 Visitor management

-   Pre-registration.
-   Visitor details.
-   Host.
-   Centre and expected time.
-   QR pass.
-   Check-in and check-out.
-   Reception verification.
-   Host notification.
-   Visitor policy acknowledgement where appropriate.
-   Visitor history with retention controls.
-   Delivery and parcel log.

## 10.3 Access control integration

Future integration with door hardware should support:

-   Provider and device configuration.
-   Membership status.
-   Valid access periods.
-   Centre and zone permissions.
-   Temporary visitor access.
-   Booking-based room access.
-   Revocation on expiry or termination.
-   Offline and hardware failure handling.
-   Access event logs.

Do not let a delayed webhook or integration outage silently leave
terminated clients with active access. Define reconciliation and
emergency revocation processes.

------------------------------------------------------------------------

# 11. Automation engine

**Priority: P1 after core commercial workflows**

The queue, outbox and job infrastructure under this engine is built
earlier, in Phase 1B, because billing, payment webhooks and invoice
dispatch depend on it (§15.4, §15.5). Phase 4 adds the configurable rules
engine on top.

The automation engine should support event-driven rules, not just
scheduled reminders.

## 11.1 Rule structure

Each rule should include:

-   Name and description.
-   Trigger event.
-   Conditions.
-   Actions.
-   Scope: organisation, city, centre or legal entity.
-   Owner.
-   Version.
-   Enabled/disabled status.
-   Effective dates.
-   Approval requirements.
-   Failure handling.

## 11.2 Example rules

  -----------------------------------------------------------------------
  Trigger                 Condition               Action
  ----------------------- ----------------------- -----------------------
  Lead created            Lead has centre         Assign salesperson and
                          assigned                acknowledgement

  Lead untouched          No activity within      Alert or reassign
                          configured SLA          

  Tour completed          No quote after          Create follow-up task
                          configured period       

  Contract signed         Required documents      Start onboarding
                          complete                workflow

  Contract expiry         60 days remaining       Create renewal task
  approaching                                     

  Invoice overdue         More than 7 days        Send approved reminder

  Payment received        Valid gateway event     Reconcile and update
                                                  payment allocation

  Ticket created          Category is AC          Assign facility team

  Ticket nearing SLA      No resolution update    Alert manager

  Maintenance due         Asset schedule reached  Create maintenance job

  Stock below threshold   Quantity below reorder  Create purchase request
                          level                   

  Shift uncovered         No approved staff       Alert centre manager
                          assigned                

  Checklist missed        Due time passed         Notify supervisor
  -----------------------------------------------------------------------

## 11.3 Automation reliability requirements

Must-have technical controls:

-   Durable queue.
-   Retry policy with backoff.
-   Dead-letter or failed-job queue.
-   Idempotency.
-   Duplicate-event protection.
-   Execution logs.
-   Rule versioning.
-   Pause and resume.
-   Manual retry.
-   Dry-run mode.
-   Rate limits.
-   Failure notifications.
-   Permission validation at execution time.
-   Approval gates for sensitive actions.

Every execution should record the triggering event, rule version, input
context, action outcome, timestamps and error details, while avoiding
unnecessary sensitive-data duplication.

------------------------------------------------------------------------

# 12. AI and intelligent agents

AI should enhance workflows rather than become an uncontrolled layer
that can change business records.

## 12.1 Sales Agent

Potential functions:

-   Lead classification.
-   Follow-up draft.
-   Tour scheduling suggestions.
-   Proposal preparation.
-   Lead prioritisation.
-   Lost-reason summaries.

## 12.2 Finance Agent

Potential functions:

-   Overdue account summaries.
-   Collection reminder drafts.
-   Reconciliation mismatch detection.
-   Invoice anomaly detection.
-   Cash-flow narrative.
-   Expense categorisation suggestions.

It must not autonomously change issued invoices, post financial journals
or approve refunds without authorised controls.

## 12.3 Operations Agent

Potential functions:

-   Ticket categorisation.
-   SLA risk detection.
-   Repeated incident detection.
-   Checklist exception summary.
-   Maintenance recommendations.
-   Shift coverage warnings.

## 12.4 Client Success Agent

Potential functions:

-   Client query response drafts.
-   Satisfaction analysis.
-   Renewal risk signals.
-   Complaint pattern detection.
-   Client engagement summaries.

## 12.5 CEO Intelligence Agent

Potential functions:

-   Daily and weekly briefings.
-   Centre comparison.
-   Variance explanation.
-   Business anomaly alerts.
-   Management action recommendations.
-   Meeting and board-pack preparation.

## 12.6 AI governance

-   Use role-scoped data retrieval.
-   Cite source records in generated answers.
-   Identify assumptions and uncertainty.
-   Maintain AI request and action logs.
-   Prevent prompt injection from client messages and uploaded
    documents.
-   Require confirmation for write operations.
-   Require approval for financial, contractual and access-control
    actions.
-   Provide a non-AI fallback for critical workflows.
-   Measure accuracy and human override rates.

------------------------------------------------------------------------

# 13. Business intelligence and advanced analytics

## 13.1 Client health score

A configurable client health model may consider:

-   Payment timeliness.
-   Ticket frequency and severity.
-   Satisfaction.
-   Contract renewal proximity.
-   Booking or service engagement.
-   Unresolved complaints.
-   Account changes.

The score should be explainable. Show which factors influenced it. Do
not label a client as likely to churn based on an opaque AI score alone.

## 13.2 Revenue and yield optimisation

Analyse:

-   Rate by inventory type.
-   Effective realised rate after discount.
-   Occupancy by period.
-   Demand by day and time.
-   Meeting-room utilisation.
-   Inventory downtime.
-   Revenue per available unit.
-   Revenue per occupied unit.

Recommendations may include rate review, promotion or inventory
reallocation. Management approval should be required before price
changes.

## 13.3 Sales intelligence

-   Lead response time.
-   Lead-to-tour conversion.
-   Tour-to-quote conversion.
-   Quote-to-contract conversion.
-   Average contract value.
-   Sales cycle.
-   Lead source ROI.
-   Lost reasons.
-   Salesperson performance.
-   Renewal pipeline.

## 13.4 Forecasting

-   Occupancy forecast.
-   Revenue forecast.
-   Collections forecast.
-   Renewal forecast.
-   Expense forecast.
-   Cash-flow forecast.
-   Staffing demand forecast.

Every forecast should show time period, model assumptions, confidence
and last update.

------------------------------------------------------------------------

# 14. Data model recommendations

The original plan identifies core tables for cities, centres, inventory,
staff scopes, companies, contracts, invoices, payments, tickets, HRMS,
bookings and automation.

The following additions should be evaluated before the schema is
finalised.

## 14.1 Organisation and legal structure

-   `organisations`
-   `legal_entities`
-   `gst_registrations`
-   `cities`
-   `centres`
-   `floors`
-   `centre_operating_hours`

Important distinction: a city is a geographic grouping, a centre is an
operating location, and a legal entity/GST registration is a financial
and tax structure. Do not assume one city always maps to one legal
entity or one GST registration.

Phase 0 stored `gstin` and `legal_entity_name` on `cities`; Phase 0.5
moves them to `legal_entities` and `gst_registrations` (§2.1).

**Tenancy decision (v3):** decide before Phase 1 whether NeoHub OS serves
NeoHub only (single tenant) or will be offered to other operators
(multi-tenant). Multi-tenant needs `organisation_id` on every business
table and in every RLS policy from the start; retrofitting it later means
rewriting the schema and all policies. If undecided, add
`organisation_id` now with a single NeoHub row: it costs little and keeps
the option open.

## 14.2 Identity and permissions

-   `admin_users`
-   `staff_scopes`
-   `roles`
-   `permissions`
-   `role_permissions`
-   `user_role_assignments`
-   `portal_users`
-   `company_members`
-   `approval_delegations`
-   `sessions` or relevant auth metadata where required

Prefer permission-level checks over scattered role-name conditions.

Phase 0 policies use role names; Phase 0.5 replaces them (§2.1). Keep an
`editor` role for website content in the catalogue.

## 14.3 CRM and commercial records

-   `leads`
-   `lead_contacts`
-   `lead_activities`
-   `lead_sources`
-   `tours`
-   `quotes`
-   `quote_items`
-   `companies`
-   `company_contacts`
-   `company_locations`
-   `company_documents`
-   `contracts`
-   `contract_versions`
-   `contract_items`
-   `pricing_plans`
-   `pricing_plan_versions`
-   `memberships`
-   `inventory_allocations`

## 14.4 Financial records

-   `invoices`
-   `invoice_lines`
-   `invoice_series`
-   `credit_notes`
-   `debit_notes`
-   `payments`
-   `payment_allocations`
-   `payment_gateway_events`
-   `refunds`
-   `deposits`
-   `tds_entries`
-   `vendor_bills`
-   `expenses`
-   `expense_categories`
-   `purchase_requests`
-   `purchase_orders`
-   `journal_entries`
-   `journal_lines`
-   `accounts`
-   `bank_reconciliations`
-   `gateway_settlements`
-   `financial_periods`

## 14.5 Client experience

-   `tickets`
-   `ticket_events`
-   `ticket_categories`
-   `sla_policies`
-   `email_threads`
-   `email_messages`
-   `conversations`
-   `conversation_messages`
-   `bookings`
-   `booking_credits`
-   `booking_transactions`
-   `visitors`
-   `visitor_passes`
-   `announcements`
-   `events`
-   `feedback`
-   `referrals`

## 14.6 People and facilities

-   `employees`
-   `employment_assignments`
-   `attendance`
-   `shifts`
-   `roster_assignments`
-   `leave_types`
-   `leave_requests`
-   `holidays`
-   `checklist_templates`
-   `checklist_runs`
-   `checklist_responses`
-   `assets`
-   `asset_assignments`
-   `vendors`
-   `vendor_contracts`
-   `maintenance_jobs`
-   `maintenance_schedules`
-   `stock_items`
-   `stock_movements`
-   `incidents`

**v3:** `vendors` and `vendor_contracts` are created in Phase 1C with
vendor bills and expenses; Phase 3 extends them for facilities.

## 14.7 Automation and platform

-   `domain_events`
-   `outbox_events`
-   `automation_rules`
-   `automation_rule_versions`
-   `automation_executions`
-   `automation_execution_steps`
-   `scheduled_jobs`
-   `notifications`
-   `notification_preferences`
-   `approval_requests`
-   `approval_steps`
-   `audit_log`
-   `integration_connections`
-   `integration_events`
-   `ai_interactions`
-   `business_targets`
-   `data_import_batches` (v3: migration and opening balances, §19.11)

## 14.8 Critical relationship rules

1.  One organisation may have multiple legal entities.
2.  One legal entity may have multiple GST registrations where
    applicable.
3.  One city may contain multiple centres.
4.  A company may operate across multiple centres.
5.  A company may have multiple contracts.
6.  A contract may contain multiple billable items.
7.  An inventory unit may have multiple historical allocations but must
    obey non-overlap rules for active allocations.
8.  An invoice may have multiple payment allocations.
9.  A payment may settle multiple invoices where the business supports
    it.
10. A deposit is a liability/held amount and must not be treated
    automatically as revenue.
11. Every financial record should retain its legal entity and relevant
    tax context.
12. Every centre-scoped operational record should carry enforceable
    centre context.
13. Historical records should remain attributable to the centre, company
    and contract that applied at the time.

## 14.9 Data integrity standards

-   Use foreign keys.
-   Use unique constraints for business identifiers.
-   Use check constraints for valid states and amounts.
-   Use database transactions for multi-record financial operations.
-   Use partial unique indexes for active allocation rules where
    appropriate.
-   Use decimal/numeric types for money, not floating-point types.
-   Store timestamps consistently and render in the relevant centre
    timezone.
-   Store currency explicitly, even if INR is the initial default.
-   Define deletion and archival behaviour.
-   Use migrations for every schema change.
-   Test constraints under concurrent requests.
-   Use exclusion constraints (`btree_gist`) for non-overlapping
    allocations and bookings.
-   Carry `organisation_id` on business tables if the tenancy
    decision (§14.1) requires it.

------------------------------------------------------------------------

# 15. Recommended software architecture

## 15.1 Architecture direction

Keep the initial system as a **modular monolith** with well-defined
module boundaries. Do not introduce microservices prematurely.

Recommended stack based on the existing plan:

  -----------------------------------------------------------------------
  Layer                               Recommendation
  ----------------------------------- -----------------------------------
  Web application                     Next.js App Router

  UI                                  shadcn/ui, Tailwind CSS

  Database                            Supabase Postgres

  Authentication                      Supabase Auth

  Authorization                       Application permissions + database
                                      RLS

  File storage                        Private Supabase Storage buckets

  Scheduling                          Supabase Cron

  Durable queue                       Supabase Queues / pgmq

  Background execution                Dedicated workers or Edge
                                      Functions, selected by workload

  Payments                            Razorpay or confirmed existing
                                      gateway

  Email                               Postmark, Resend or confirmed
                                      provider

  WhatsApp                            Meta Cloud API or selected BSP

  AI                                  Provider abstraction around the
                                      selected model

  Hosting                             Vercel for web application

  Monitoring                          Error tracking, logs, uptime and
                                      job monitoring
  -----------------------------------------------------------------------

Verify current platform limits, supported regions, pricing and
operational constraints before committing to a production deployment
design.

## 15.2 Application architecture

Code organisation (v3): keep the existing repository layout rather than
moving everything under `src/`. The public site already lives in
`app/(site)` and the admin in `app/admin`; a restructure would be churn
with no benefit to users.

``` text
app/
  (site)/        public website (URLs unchanged)
  admin/         staff admin: Executive and Operations
  portal/        client portal (Phase 2)
  api/           webhooks and public endpoints

lib/
  modules/       crm/ clients/ contracts/ inventory/ billing/ payments/
                 expenses/ approvals/ bookings/ visitors/ helpdesk/ hrms/
                 facilities/ procurement/ automation/ analytics/ notifications/
  server/        auth/ permissions/ events/ jobs/ integrations/ audit/
  admin/ seo/ blog/ supabase/      existing

components/
  ui/            shadcn components
  admin/ seo/ …  existing

supabase/
  migrations/
  functions/
  tests/
```

Each module should expose a clear service boundary and avoid importing
another module's internal implementation directly.

## 15.3 Service-layer pattern

A typical business operation should follow:

1.  Authenticate the user.
2.  Resolve organisation, role and scope.
3.  Validate input with a schema.
4.  Check permission at the server boundary.
5.  Execute business rules.
6.  Use a transaction for related writes.
7.  Write audit history.
8.  Write outbox/domain event if required.
9.  Return a typed result.
10. Let background workers handle asynchronous side effects.

Do not trust the browser to enforce business rules or permissions.

## 15.4 Event-driven architecture

Use domain events to decouple workflows.

Example:

``` text
contract.signed
      |
      v
client.onboarding.started
      |
      v
inventory.allocation.requested
      |
      v
inventory.allocated
      |
      v
access.provisioning.requested
      |
      v
client.welcome_notification.requested
```

Another example:

``` text
payment.provider_event_received
      |
      v
payment.event_verified
      |
      v
payment.recorded
      |
      v
payment.allocated
      |
      v
invoice.balance_updated
      |
      v
receipt_notification.requested
```

Use a transactional outbox pattern so that the business transaction and
event record are committed together. Workers publish and process events
with idempotency and retries.

**v3:** this foundation (outbox table, queue, worker, idempotency keys) is
built in Phase 1B, before payment webhooks and invoice dispatch go live.

## 15.5 Background job architecture

Use scheduled jobs for:

-   Monthly billing preparation.
-   Contract renewal checks.
-   Payment reminders.
-   SLA warning checks.
-   Attendance summaries.
-   Maintenance schedules.
-   Stock threshold checks.
-   Daily executive briefing.

Use durable queues for:

-   Invoice dispatch.
-   WhatsApp messages.
-   Email delivery.
-   PDF generation.
-   Payment event processing.
-   AI summaries.
-   Accounting exports.
-   External integration synchronisation.

Every job needs a stable identifier, status, attempt count, next retry,
error details and traceability to its source record.

## 15.6 Reporting architecture

Avoid running expensive dashboard aggregations directly against heavily
used transactional tables at every page load.

Use:

-   Indexed reporting views.
-   Materialized views where appropriate.
-   Scheduled aggregation jobs.
-   Clearly defined reporting periods.
-   Centre and legal entity filters.
-   Data freshness indicators.
-   Reconciliation status.

For the initial scale, Postgres reporting views may be sufficient.
Introduce a separate analytics warehouse only when query volume, history
or complexity justifies it.

------------------------------------------------------------------------

# 16. Security, privacy and governance

## 16.1 Access control

Use layered access:

1.  Authentication.
2.  Organisation membership.
3.  Role and permission.
4.  City scope.
5.  Centre scope.
6.  Record-level relationship checks.
7.  Database RLS.

Example permission names:

-   `billing.invoice.read`
-   `billing.invoice.create`
-   `billing.invoice.issue`
-   `billing.credit_note.approve`
-   `crm.lead.read`
-   `crm.lead.assign`
-   `centre.inventory.manage`
-   `hr.employee.read`
-   `hr.salary.read`
-   `approval.request.approve`
-   `settings.roles.manage`

Avoid using a broad `is_admin()` condition for every staff function.

## 16.2 Suggested permission matrix

  ------------------------------------------------------------------------------------
  Role       Executive   CRM        Finance      HR           Facilities   Approvals
             reports                                                       
  ---------- ----------- ---------- ------------ ------------ ------------ -----------
  Owner      All         All        All          Configured   All          All

  City       City        City       Configured   Configured   City         Defined
  manager                                                                  limits

  Centre     Centre      Centre     Limited      Centre       Centre       Defined
  manager                                                                  limits

  Finance    Assigned    Limited    Assigned     No by        No by        Finance
             scope                  scope        default      default      workflow

  Sales      Limited     Assigned   Quote view   No           No           Discount
                         scope                                             request

  Front desk No          Lead       Limited      No           Task intake  No
                         intake                                            
                         only                                              

  Facility   No          No         No           Own          Assigned     No
  staff                                          attendance   tasks        

  HR         No          No         Payroll      Assigned     No           HR workflow
                                    scope        scope                     

  Client     Own account No         Own invoices Own company  Own tickets  Own
  admin                                          members                   requests

  Client     No          No         Own          Own profile  Own tickets  No
  member                            permitted                              
                                    records                                
  ------------------------------------------------------------------------------------

The exact permissions must be confirmed by NeoHub management. The table
is a starting point, not an automatic grant of access.

**v3:** add an **Editor** role for website content (blogs, testimonials,
SEO) with no access to CRM, finance, HR or facilities. It exists today and
must be kept.

## 16.3 Auditability

Audit:

-   Financial changes.
-   Contract changes.
-   Inventory allocation changes.
-   Permission and role changes.
-   Document access where appropriate.
-   Approval decisions.
-   Automation configuration.
-   Integration configuration.
-   Sensitive HR changes.

Audit fields should include:

-   Actor.
-   Action.
-   Entity type and ID.
-   Timestamp.
-   Relevant before/after values.
-   Request or correlation ID.
-   Source channel.
-   Reason/comment when required.

Restrict audit modification and deletion. Consider external log
retention for high-risk events.

## 16.4 Secret and credential handling

-   Rotate credentials that were exposed in prior development
    conversations or shared locations.
-   Keep service-role secrets server-side only.
-   Never commit `.env` files.
-   Use separate development, staging and production credentials.
-   Rotate database passwords and provider secrets when exposure is
    suspected.
-   Restrict production access.
-   Use least-privilege service credentials.
-   Review logs for secret leakage.
-   Use secure secret storage in deployment environments.
-   **Local development must never point at production.** When v3 was
    written, the developer `.env.local` used the production Supabase
    project. Create a separate staging project with sample data and move
    local development to it before Phase 0.5 work begins.
-   Rotate the service-role key, anon key and database password shared
    during Phase 0 (NH-001), then update Vercel and local environment
    files.

## 16.5 DPDP and privacy readiness

Build privacy controls into the data model and workflows:

-   Purpose-specific consent records.
-   Privacy notice version.
-   Consent withdrawal.
-   Data access and correction requests.
-   Data export.
-   Retention schedule.
-   Deletion and anonymisation workflows.
-   Processor and vendor register.
-   Breach response process.
-   Data access history.
-   Data minimisation.
-   Restricted access to identity, HR and financial records.

The exact legal obligations and commencement dates should be validated
against current official notifications and legal advice before launch.

## 16.6 Backup and recovery

Define:

-   Recovery Point Objective (RPO).
-   Recovery Time Objective (RTO).
-   Backup frequency.
-   Backup retention.
-   Restore testing schedule.
-   Production incident ownership.
-   Database migration rollback strategy.
-   Storage recovery procedure.
-   Provider outage procedure.

A backup that has never been restored in a test is not a proven recovery
plan.

------------------------------------------------------------------------

# 17. Integration strategy

## 17.1 Payments

Razorpay or the confirmed provider should support:

-   Payment links.
-   Webhooks.
-   Refunds.
-   Settlements.
-   Payment status reconciliation.
-   Supported recurring mandate workflows.

Keep provider-specific logic behind an integration adapter.

## 17.2 Email

Requirements:

-   Outbound transactional email.
-   Inbound email parsing.
-   Ticket creation.
-   Thread matching.
-   Delivery status.
-   Bounce and complaint handling.
-   Template management.

## 17.3 WhatsApp

Requirements:

-   Business account and number.
-   Template approval.
-   Opt-in and opt-out.
-   Inbound webhook.
-   Outbound delivery status.
-   Rate and quality monitoring.
-   Conversation assignment.
-   Approved fallback channel.

## 17.4 Accounting

Potential integrations:

-   Tally.
-   Zoho Books.
-   Other accounting platform selected by NeoHub.

Start with controlled exports and reconciliation. Add bidirectional sync
only after source-of-truth ownership and conflict rules are documented.

## 17.5 GST e-invoice provider

Select a GST Suvidha Provider based on:

-   API coverage.
-   IRN generation.
-   QR and signed document support.
-   Cancellation.
-   Error handling.
-   Status reconciliation.
-   Sandbox quality.
-   Support and pricing.

## 17.6 Access hardware

Do not build a vendor-specific dependency into the core membership
model. Use an adapter layer so access devices can be replaced without
rewriting contracts and memberships.

## 17.7 Third-party onboarding lead times

These run alongside development and can block a phase if started late.
Start them in Phase 0.5.

| Provider task | Needed by | Note |
| --- | --- | --- |
| Razorpay merchant account, KYC and webhook secret | Phase 1B | Live mode needs verified business documents |
| Email domain verification (SPF, DKIM, DMARC) and inbound route | Phase 1B outbound, Phase 2 inbound | DNS changes on neohubspaces.in |
| E-sign provider, or a decision to accept uploaded signed copies | Phase 1A | Phase 1A exit criteria include a signed contract |
| Meta Business verification, WhatsApp number and template approval | Phase 2 | Meta reviews templates before use |
| GST Suvidha Provider sandbox and production credentials | Phase 5, or earlier if turnover requires e-invoicing | |
| Access-control hardware vendor API documentation | Phase 5 | Only if hardware integration is approved |

Lead times vary by provider and by how ready the documents are; confirm
with each provider.

## 17.8 Operating cost model

Management should approve the recurring cost lines before launch. Prices
change, so obtain current quotes rather than relying on this document.

| Cost line | Driver |
| --- | --- |
| Supabase | Plan tier, database size, storage, staging project |
| Vercel | Plan tier, team seats, bandwidth |
| Email provider | Monthly volume, inbound parsing |
| WhatsApp | Per-conversation or template charges by category |
| Razorpay | Per-transaction fees; Autopay and eNACH fees |
| GST Suvidha Provider | Per IRN or subscription |
| E-sign | Per signature or subscription |
| AI provider (Claude API) | Usage by briefings, drafts and assistant queries |
| Monitoring and error tracking | Plan tier |

------------------------------------------------------------------------

# 18. Brand and UX strategy

## 18.1 Brand positioning

Recommended positioning:

**NeoHub OS --- The intelligent operating system for flexible
workspaces.**

Brand pillars:

1.  India-first business operations.
2.  Executive visibility.
3.  Automated centre operations.
4.  Connected client experience.

Avoid claiming that any individual feature is unique to NeoHub unless
competitor research confirms it.

## 18.2 Visual system

Retain NeoHub orange `#ff5b2e` as the primary accent, subject to brand
approval.

Suggested design direction:

-   Primary: NeoHub orange.
-   Text: charcoal or deep navy.
-   Background: warm white and light neutral.
-   Success: restrained green.
-   Warning: amber.
-   Critical: red.
-   Typography: Inter or Geist.
-   Components: consistent shadcn/ui design system.
-   Layout: clean, spacious and information-dense.
-   Responsive behaviour: desktop-first for administration, mobile-first
    for field operations and client access.

## 18.3 Navigation

Executive navigation:

-   Overview.
-   Centres.
-   Revenue.
-   Clients.
-   Operations.
-   Approvals.
-   Intelligence.
-   Reports.

Operations navigation:

-   Dashboard.
-   CRM.
-   Clients.
-   Spaces.
-   Contracts.
-   Billing.
-   Payments.
-   Bookings.
-   Visitors.
-   Helpdesk.
-   People.
-   Facilities.
-   Procurement.
-   Reports.
-   Website (blogs, testimonials, SEO).
-   Settings.

Client navigation:

-   Home.
-   Bookings.
-   Visitors.
-   Tickets.
-   Invoices.
-   Documents.
-   Team.
-   Community.
-   Account.

Use permission-aware navigation, but remember that hiding a menu item is
not authorization. The server and database must still enforce access.

## 18.4 Global command bar

The existing plan already includes a `⌘K` quick jump. Extend it into a
command bar that can search:

-   Clients.
-   Leads.
-   Contracts.
-   Invoices.
-   Tickets.
-   Inventory.
-   Employees.
-   Vendors.
-   Reports.

Later, add natural-language read queries using permission-aware
structured tools.

------------------------------------------------------------------------

# 19. Implementation roadmap

v2 noted that the original 17-week estimate was ambitious. v3 adds a
rework phase, splits Phase 1 into three gated releases, moves the job
foundation earlier and gives rough estimates. Treat the phases as a
sequence of gates, not fixed dates.

## 19.1 Phase sequence and rough estimates

| Phase | Name | Rough estimate | Gate |
| --- | --- | --- | --- |
| 0 | Foundation close-out | 1 week | Deployed, secrets rotated, staging live |
| 0.5 | Rework and platform foundations | 2--3 weeks | Permission and RLS tests pass |
| 1A | Lead to contract | 3--4 weeks | Lead becomes a client with a signed contract and allocation |
| 1B | Billing, payments and job foundation | 4--5 weeks | First live billing run, reconciled |
| 1C | Expenses, approvals and CEO v1 | 3--4 weeks | CEO sees revenue, collections and centre performance |
| 2 | Client portal and helpdesk | 4 weeks | All current clients live on the portal |
| 3 | People and facilities | 4 weeks | Staff run attendance and checklists on their phones |
| 4 | Automation, bookings and intelligence | 4--5 weeks | Rules run reliably; daily briefing in use |
| 5 | Enterprise readiness and expansion | 3--4 weeks | Second city configured without code changes |

Total: roughly 28--34 weeks for one developer working with AI
assistance. These are estimates; re-estimate after the §22 decisions and
again at the end of Phase 0.5.

## 19.2 Phase 0 --- Foundation close-out

**Status:** built and checked locally (§2.1); commit and deployment
pending.

Scope:

-   Commit, push and deploy the Phase 0 work; validate production.
-   Rotate exposed secrets and credentials (NH-001).
-   Create a staging Supabase project with sample data; move local
    development off production.
-   Verify RLS with real authenticated sessions, including negative tests.
-   Enter actual inventory for every centre.
-   Assign staff roles and scopes.
-   Add monitoring and backup checks; document deployment and recovery.
-   Start third-party onboarding (§17.7).

**Exit criteria:**

-   Production build and deployment verified.
-   Owner login tested; staff access tested by role and centre.
-   RLS verified with negative tests.
-   Inventory populated.
-   Staging in use for development and demos.
-   Backup and restore procedure documented.
-   No exposed service-role secret in client bundles or the repository.

## 19.3 Phase 0.5 --- Rework and platform foundations

**Objective:** fix the Phase 0 choices that conflict with this blueprint
before Phase 1 builds on them.

Scope:

-   Apply the tenancy decision (§14.1).
-   `legal_entities` and `gst_registrations`; link centres to a GST
    registration; migrate and remove `cities.gstin` and
    `cities.legal_entity_name`.
-   Permission catalogue; rewrite Phase 0 policies and server checks;
    replace `is_admin()` for leads, blogs and testimonials; keep the
    Editor role.
-   `inventory_allocations` with an exclusion constraint; occupancy from
    allocations.
-   Audit log table and write pattern.
-   Test harness: RLS negative tests and calculation unit tests.

**Exit criteria:**

-   Cross-centre access is denied in tests for every Phase 0 table.
-   Every centre is linked to a GST registration.
-   Occupancy is derived from allocations.
-   Permission and inventory changes are written to the audit log.

## 19.4 Phase 1A --- Lead to contract

Scope:

-   CRM pipeline built on the existing `leads` table (§5.1), tours,
    follow-ups and lead ownership.
-   Quotes with discount approval requests (minimal approval engine).
-   Companies, contacts and the document vault.
-   Onboarding checklists per plan type.
-   Contracts with versions; e-signature or uploaded signed copy.
-   Inventory allocation from the contract.
-   Import of existing clients and contracts (§19.11).

**Exit criteria:**

-   A new lead can become a client with a signed contract.
-   Inventory is allocated with history and overlap protection.
-   Existing clients and contracts are imported and checked on staging.

## 19.5 Phase 1B --- Billing, payments and job foundation

Scope:

-   Transactional outbox, durable queue, worker and idempotency keys.
-   Tax configuration (SAC, rates, place of supply) per GST registration.
-   Invoice series that continue each registration's current numbering.
-   Billing calculation service with unit tests.
-   Staged monthly billing run (§6.1), proforma, credit and debit notes.
-   Invoice PDFs and dispatch through the queue.
-   Razorpay payment links and webhook processing (signature,
    idempotency, quarantine).
-   Payment allocations, partial payments and the TDS ledger.
-   Reminders and receivables ageing.
-   Opening balances import; basic Tally or Zoho export.

**Exit criteria:**

-   A draft invoice is calculated, reviewed, approved, issued and
    dispatched.
-   A payment is received, allocated and reconciled.
-   A duplicate webhook does not create a duplicate payment.
-   Opening balances reconcile with the books at cut-over.
-   One billing cycle has run in parallel with the current process and
    matched (§19.11).

## 19.6 Phase 1C --- Expenses, approvals and CEO v1

Scope:

-   Vendor master and vendor contracts.
-   Expenses and vendor bills with their workflow (§6.4).
-   Approval engine: matrix, thresholds, maker-checker and history
    (delegation can follow later).
-   Financial reporting: collections, ageing, centre revenue and expenses.
-   CEO Command Centre v1 and Action Centre (§4.8).

**Exit criteria:**

-   The CEO can see revenue, collections, receivables, occupancy and
    centre expenses.
-   Approvals enforce maker-checker separation and keep full history.
-   Contribution is shown only after the overhead method is decided.
-   Financial adjustments are traceable.

## 19.7 Phase 2 --- Client portal and helpdesk

**Objective:** reduce routine staff dependency.

Scope:

-   Client admin and member access; company team management.
-   Invoices, payments and document access.
-   Bookings where ready.
-   Ticketing and SLA.
-   Email integration on the Phase 1B queue.
-   WhatsApp foundation, once Meta approval is in place.
-   Client feedback; English and Hindi templates.

**Exit criteria:**

-   Existing clients can access their own company data.
-   Client users cannot access another company's records.
-   Tickets are assigned and escalated.
-   Email replies remain threaded.
-   Client notifications are recorded.

## 19.8 Phase 3 --- People and facilities

**Objective:** standardise centre execution.

Scope:

-   Employee records, attendance, shifts, rosters and leave.
-   Opening, closing and housekeeping checklists.
-   Asset register, maintenance and incident management.
-   Facilities use of the vendor master; consumables and procurement.
-   Mobile-first layouts and installable PWA basics for staff.

**Exit criteria:**

-   Centre managers can see shift coverage.
-   Staff complete attendance, tasks and checklists on their phones.
-   Missed checklists are escalated.
-   Maintenance history is traceable.
-   Stock and vendor activity is recorded.

## 19.9 Phase 4 --- Automation, bookings and intelligence

**Objective:** automate repeatable work and improve executive insight.

Scope:

-   Configurable rules engine on the Phase 1B queue: versions, dry run,
    pause and resume, approval gates.
-   Booking engine with database-level conflict prevention.
-   Visitor QR passes.
-   WhatsApp workflows.
-   Daily executive briefing.
-   AI-assisted agents (§12).
-   Client health score, revenue yield analytics and cash-flow
    forecasts.
-   Full centre comparison and board pack.

**Exit criteria:**

-   Rules execute reliably with retries and audit history.
-   Sensitive actions require appropriate approval.
-   Bookings cannot overlap.
-   The CEO receives useful, traceable management insights.
-   AI output is permission-aware and separates facts from
    recommendations.

## 19.10 Phase 5 --- Enterprise readiness and expansion

**Objective:** support additional cities and larger operations.

Scope:

-   E-invoicing provider integration.
-   Accounting integration beyond exports.
-   UPI Autopay and eNACH, if selected.
-   Access hardware integration.
-   Full double-entry ledger, only if approved (§6.3).
-   Advanced compliance and multi-state expansion.
-   Client portal PWA (the staff PWA ships in Phase 3).
-   Advanced analytics and operational resilience.

**Exit criteria:**

-   New centre onboarding is configuration-led.
-   Legal entity and GST registration workflows are tested.
-   Accounting and payment reconciliations are stable.
-   Access integration has failure and revocation handling.
-   Recovery and security controls are validated.

## 19.11 Data migration and go-live

Before the first live billing run:

1.  **Inventory:** every desk, cabin and room per centre (Phase 0).
2.  **Clients:** companies, contacts, GSTIN, PAN and billing addresses,
    imported from a template spreadsheet with validation.
3.  **Contracts:** current terms, dates, lock-in, rates and allocated
    units, imported as contracts and allocations.
4.  **Opening balances per client:** outstanding invoices (or one opening
    balance per client), deposits held, advances and TDS receivable,
    agreed with the CA and reconciled to the books at a cut-over date.
5.  **Invoice numbering:** each GST registration's new series continues
    from the last number issued in the current books for that financial
    year.
6.  **Website leads:** the public form keeps working; history moves into
    the CRM.
7.  **Parallel run:** one billing cycle produced in NeoHub OS alongside
    the current process and compared before switching.
8.  **Cut-over checklist and rollback plan.**

Imports are recorded in `data_import_batches` with row-level validation
errors and are rehearsed on staging first.

------------------------------------------------------------------------

# 20. Testing and quality strategy

## 20.1 Unit tests

Test:

-   Proration.
-   GST calculations.
-   Discounts.
-   Rounding.
-   TDS.
-   Late fees.
-   Deposits.
-   Refund calculations.
-   Booking credit consumption.
-   Renewal dates.
-   SLA timing.
-   Permission decisions.

## 20.2 Integration tests

Test:

-   Razorpay webhook verification.
-   Duplicate payment event.
-   Out-of-order payment event.
-   Partial payment allocation.
-   Refund and reversal.
-   Email inbound ticket creation.
-   WhatsApp delivery failure.
-   Queue retry.
-   Accounting export.
-   E-invoice provider failure.

## 20.3 Authorization tests

For every critical record type, test:

-   Owner access.
-   City manager access to assigned city.
-   Centre manager access to assigned centre.
-   Staff access to unassigned centre denied.
-   Client admin access to own company.
-   Client member access to permitted records only.
-   Anonymous access denied.
-   Service role usage restricted to server-side operations.

## 20.4 End-to-end workflows

Critical workflows:

1.  Lead to signed contract.
2.  Contract to inventory allocation.
3.  Contract to invoice.
4.  Invoice to payment.
5.  Payment to reconciliation.
6.  Contract expiry to renewal.
7.  Client ticket to SLA resolution.
8.  Visitor registration to check-out.
9.  Employee attendance to roster report.
10. Maintenance request to verified completion.
11. Expense request to approved payment.
12. CEO alert to delegated and completed action.

## 20.5 Non-functional testing

-   Concurrent booking.
-   Concurrent billing run.
-   Queue backlog.
-   Provider downtime.
-   Database connection exhaustion.
-   Large client data volume.
-   Dashboard query performance.
-   Mobile usability.
-   Accessibility.
-   Backup restoration.
-   Security and penetration testing.

## 20.6 User acceptance, training and go-live

-   UAT on staging by each role (owner, city and centre manager, finance,
    sales, front desk, HR, client admin) against the phase exit criteria,
    with sign-off recorded.
-   Role-based training and short written guides, in Hindi where needed.
-   Go-live checklist per phase: data imported and reconciled,
    permissions reviewed, integrations in live mode, monitoring on,
    rollback plan ready, support contact named.
-   A hypercare period after each go-live with a daily issue review.

------------------------------------------------------------------------

# 21. Success metrics

Do not measure success by the number of modules built. Measure actual
business improvement.

  Business area       Suggested KPI
  ------------------- ---------------------------------------------
  Sales               Lead response time
  Sales               Lead-to-tour conversion
  Sales               Tour-to-contract conversion
  Revenue             MRR growth
  Revenue             Effective rate per occupied seat
  Collections         Collection rate
  Collections         Overdue receivables
  Space               Occupancy by inventory type
  Profitability       Centre contribution
  Retention           Renewal rate
  Retention           Client churn
  Support             First response time
  Support             SLA attainment
  Operations          Checklist completion
  Facilities          Repeat maintenance incidents
  People              Shift coverage
  Automation          Successful execution rate
  Automation          Manual tasks avoided
  Client experience   Satisfaction score
  Executive           Time required to understand business status

Each KPI needs a written formula, owner, source data, reporting
frequency and target.

------------------------------------------------------------------------

# 22. Management decisions required

The following decisions must be resolved before final architecture and
detailed estimation.

## Business and legal structure

-   **Tenancy:** will NeoHub OS serve only NeoHub, or be offered to
    other coworking operators (§14.1)?
-   Is NeoHub operated by one legal entity or multiple entities?
-   Which GST registrations apply to each centre?
-   Can one legal entity operate multiple cities?
-   Can one company have contracts at multiple centres?
-   Are virtual office services governed by separate agreements?

## Commercial policy

-   Billing in advance or arrears?
-   Invoice generation date?
-   Payment due days?
-   Deposit policy?
-   Late fee policy?
-   Discount approval thresholds?
-   Lock-in and notice-period defaults?
-   Renewal escalation rules?
-   Cancellation and refund rules?
-   Overhead allocation method for centre contribution (§6.4)?
-   Cut-over date and opening-balance method: open invoices or one
    balance per client (§19.11)?

## Space and booking policy

-   Are meeting room credits included in plans?
-   Are credits shared across company members?
-   What is the cancellation window?
-   Are no-shows charged?
-   Are day passes sold online?
-   Are rooms bookable by non-members?
-   Are access hardware integrations required at launch?

## People and finance

-   Direct employees versus outsourced staff?
-   Attendance method?
-   Full payroll or payroll export only?
-   Who approves vendor bills?
-   Who approves procurement?
-   What accounting platform is currently used?
-   What budget and expense categories are needed?

## Executive governance

-   Who has final approval authority?
-   Are there separate city heads or directors?
-   What financial thresholds require CEO approval?
-   Can approvals be delegated?
-   Which KPIs should appear on the CEO dashboard?
-   Should the CEO briefing be daily, weekly or both?

## Technology and integrations

-   Email provider.
-   Payment gateway.
-   WhatsApp provider and number.
-   E-sign provider.
-   Accounting system.
-   Access-control hardware.
-   Hosting and database plan.
-   Data residency and retention requirements.
-   E-sign at launch, or accept uploaded signed copies?
-   Staging environment owner and sample data for demos.

------------------------------------------------------------------------

# 23. Priority matrix

## P0 --- Must be addressed before or during the first commercial release

-   Credential rotation and security review.
-   Verified RLS and permission model.
-   Legal entity and GST registration architecture.
-   CRM and client lifecycle.
-   Contract and inventory allocation history.
-   Billing and payment integrity.
-   Audit log.
-   Financial approval workflows.
-   Expense tracking.
-   CEO Command Centre v1.
-   Backup and restore strategy.
-   Staging environment; local development off production.
-   Tenancy decision.
-   Queue and outbox foundation (Phase 1B).
-   Data migration, opening balances and invoice-number continuity.

## P1 --- High value after core commercial workflows

-   Client portal.
-   Helpdesk and SLA.
-   WhatsApp and email.
-   Automation engine.
-   Vendor bills and procurement.
-   Centre profitability.
-   Daily CEO briefing.
-   Staff and facility workflows.
-   Payment reconciliation.
-   Staff mobile layouts and PWA basics (Phase 3).

## P2 --- Strategic enhancement

-   Client health scoring.
-   AI agents.
-   Natural-language analytics.
-   Revenue yield recommendations.
-   Cash-flow forecasting.
-   Advanced visitor management.
-   Access-control hardware.
-   Energy analytics.
-   PWA and member experience improvements.

## P3 --- Optional expansion

-   Digital signage.
-   Meeting room display panels.
-   Cafeteria ordering.
-   Parking integrations.
-   Partner marketplace.
-   Advanced predictive maintenance.
-   Community networking and loyalty features.

------------------------------------------------------------------------

# 24. Risks and mitigations

  -----------------------------------------------------------------------
  Risk                    Potential impact        Mitigation
  ----------------------- ----------------------- -----------------------
  Incorrect GST or TDS    Financial and           CA-reviewed
  logic                   compliance exposure     configurable rules and
                                                  tests

  Overly broad staff      Client and business     Permission matrix and
  permissions             data exposure           RLS tests

  Duplicate webhook       Incorrect financial     Idempotency and
  processing              state                   reconciliation

  Failed scheduled        Missed or duplicated    Staged billing and
  billing                 invoices                durable jobs

  Inaccurate dashboard    Poor management         Metric definitions and
  metrics                 decisions               source reconciliation

  Automation sends wrong  Client dissatisfaction  Approval gates,
  messages                                        templates and dry runs

  AI invents business     Loss of trust           Grounded data retrieval
  facts                                           and source references

  Uncontrolled feature    Delayed launch          Prioritised roadmap and
  expansion                                       release gates

  Provider outage         Operational             Retry, fallback and
                          interruption            manual procedures

  Weak backup strategy    Data loss               Restore testing and
                                                  documented RPO/RTO

  Over-engineered         Increased complexity    Modular monolith
  microservices                                   initially

  Centre-specific         Difficult expansion     Configuration-driven
  hardcoding                                      operating policies
  -----------------------------------------------------------------------

------------------------------------------------------------------------

# 25. Recommended first CEO demonstration

The first demonstration should not attempt to show every planned module.

It should tell one coherent business story.

## Demonstration flow

### Screen 1 --- Executive overview

Show:

-   Total occupancy.
-   MRR.
-   Collection rate.
-   Outstanding receivables.
-   Centre comparison.
-   Critical alerts.

### Screen 2 --- Centre profitability

Show:

-   Revenue.
-   Direct expenses.
-   Contribution.
-   Occupancy.
-   Revenue per occupied seat.
-   Performance trend.

### Screen 3 --- Client lifecycle

Show:

-   New lead.
-   Tour.
-   Quote.
-   Contract.
-   Inventory allocation.
-   Invoice.
-   Payment.

### Screen 4 --- CEO Action Centre

Show:

-   Overdue payment.
-   Renewal at risk.
-   Repeated complaint.
-   Approval request.
-   Recommended action.

### Screen 5 --- Automation

Demonstrate:

-   Contract renewal alert.
-   Invoice reminder.
-   SLA escalation.
-   Daily briefing generation.

### Screen 6 --- Executive intelligence

Ask:

-   Which centre needs attention today?
-   What is the biggest collection risk?
-   Which contracts should sales prioritise?
-   What are the pending CEO decisions?

All demo data should be clearly labelled as sample data unless connected
to verified production records.

Run the demo on the staging environment with seeded sample data. Screens
5 and 6 depend on Phase 4 capabilities and can be shown as clickable
prototypes until then.

------------------------------------------------------------------------

# 26. Final recommendation

NeoHub OS should be developed around four signature capabilities:

1.  **Commercial control:** CRM, contracts, billing, payments and
    financial integrity.
2.  **Executive intelligence:** CEO Command Centre, profitability,
    forecasts and approvals.
3.  **Operational automation:** workflows, tasks, facilities, HR and
    communication.
4.  **Client experience:** self-service portal, bookings, visitors and
    helpdesk.

The strongest product strategy is not to build the largest possible
feature list. It is to make the business measurably easier to operate.

A successful NeoHub OS should enable the CEO to:

-   Understand every centre without calling every manager.
-   See financial and operational risks early.
-   Approve important decisions from one place.
-   Know which clients need attention.
-   Understand which centres are profitable and why.
-   Trust that routine work is being completed.
-   Expand into a new centre without rebuilding the software.

**The product's ultimate promise:**

> One platform. Every centre. Complete operational visibility.
> Intelligent decisions. Less manual management.

------------------------------------------------------------------------

# Appendix A --- Suggested delivery artefacts

Before Phase 1 implementation, produce and review:

1.  Product requirements document (PRD).
2.  User journey maps.
3.  Role and permission matrix.
4.  Database ER diagram.
5.  Data dictionary.
6.  API contract.
7.  Event catalogue.
8.  Automation rule catalogue.
9.  Financial calculation specification.
10. GST and TDS validation notes from the CA.
11. CEO Command Centre wireframe.
12. Admin and client portal wireframes.
13. Integration specifications.
14. Security threat model.
15. Test plan.
16. Deployment and rollback guide.
17. Monitoring and incident response guide.
18. Phase-wise estimates and acceptance criteria.
19. Data migration specification and import templates.
20. Operating cost model (§17.8).
21. UAT plan and go-live checklist.

# Appendix B --- Recommended first implementation backlog

  ------------------------------------------------------------------------
  ID                Work item         Priority          Acceptance outcome
  ----------------- ----------------- ----------------- ------------------
  NH-001            Rotate exposed    P0                Old credentials
                    credentials                         invalidated and
                                                        new secrets
                                                        secured

  NH-002            Verify RLS and    P0                Cross-centre
                    staff scopes                        access tests pass

  NH-003            Legal entity      P0                Finance records
                    model                               reference correct
                                                        entity

  NH-004            Permission        P0                Server and
                    catalogue                           database enforce
                                                        permissions

  NH-005            Company and       P0                Company records
                    contacts                            and contacts can
                                                        be managed

  NH-006            CRM pipeline      P0                Lead lifecycle and
                                                        ownership work

  NH-007            Contract versions P0                Contract changes
                                                        remain traceable

  NH-008            Inventory         P0                Allocation history
                    allocations                         and overlap checks
                                                        work

  NH-009            Billing           P0                Calculation tests
                    calculation                         pass
                    service                             

  NH-010            Invoice approval  P0                Draft and issued
                                                        states are
                                                        controlled

  NH-011            Payment event     P0                Duplicate webhook
                    processing                          does not duplicate
                                                        payment

  NH-012            Payment           P0                Partial and
                    allocation                          multiple invoice
                                                        allocation work

  NH-013            Expense records   P0                Centre expenses
                                                        can be categorised
                                                        and reported

  NH-014            Approval engine   P0                Approval
                                                        thresholds and
                                                        history work

  NH-015            Audit log         P0                Critical changes
                                                        are traceable

  NH-016            CEO overview      P0                Core KPIs and
                                                        centre comparison
                                                        display

  NH-017            CEO action centre P1                Business
                                                        exceptions are
                                                        assigned and
                                                        tracked

  NH-018            Client portal     P1                Client data is
                                                        isolated

  NH-019            Ticket and SLA    P1                Tickets route and
                    engine                              escalate

  NH-020            Durable           P1                Jobs retry safely
                    automation                          and are observable

  NH-021            Daily briefing    P1                Executive summary
                                                        uses verified
                                                        records

  NH-022            Facilities and    P1                Centre routines
                    checklists                          are tracked

  NH-023            Procurement       P1                Purchase approvals
                                                        and stock records
                                                        work

  NH-024            Booking engine    P1                Concurrent
                                                        bookings cannot
                                                        double-book

  NH-025            AI assistant      P2                Permission-aware
                                                        answers cite
                                                        source records
  ------------------------------------------------------------------------

### v3 additions and changes

| ID | Work item | Priority | Acceptance outcome |
| --- | --- | --- | --- |
| NH-000 | Staging environment | P0 | Local work and demos never touch production |
| NH-026 | Tenancy decision applied | P0 | Decision recorded; schema follows it |
| NH-027 | Queue and outbox foundation (Phase 1B) | P0 | Jobs are durable, idempotent and retried |
| NH-028 | Data migration and opening balances | P0 | Imported balances reconcile with the books at cut-over |
| NH-029 | Invoice series continuity | P0 | New numbers continue each GST registration's current series |
| NH-030 | Existing website leads migration | P0 | Website form keeps working; history preserved |
| NH-031 | Vendor master (Phase 1C) | P0 | Vendor bills reference vendor records |
| NH-032 | Third-party onboarding started | P0 | Razorpay, email domain, e-sign and WhatsApp applications submitted |
| NH-033 | Editor role in the permission catalogue | P1 | Editors manage website content only |
| NH-034 | Staff mobile layouts and PWA basics (Phase 3) | P1 | Attendance and checklists work on phones |
| NH-035 | UAT and go-live checklist | P1 | Each phase signed off by role owners |

Changed items: NH-002, NH-003, NH-004 and NH-008 move to Phase 0.5.
NH-020 now covers only the configurable rules engine (Phase 4); its queue
foundation is NH-027 (Phase 1B).

------------------------------------------------------------------------

**End of document**

**Document status:** v3, proposed for NeoHub management and technical
review. Business rules, compliance treatment, provider choices, delivery
estimates and final permissions remain subject to confirmation.
