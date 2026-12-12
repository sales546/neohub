// Simple modules that are "a table plus an add/edit form". One config each; ResourceManager renders them
// and resource-actions.js saves them. Row-level security still decides what each user can read and write.

const PRIORITIES = [["low", "Low"], ["medium", "Medium"], ["high", "High"], ["urgent", "Urgent"]];
const ROLE_OPTIONS = [["centre_manager", "Centre manager"], ["facility", "Facility staff"], ["front_desk", "Front desk"], ["finance", "Finance"], ["city_manager", "City manager"]];

export const RESOURCES = {
  vendors: {
    table: "vendors", title: "Vendors", path: "/admin/facilities/vendors",
    description: "Housekeeping, security, maintenance and IT vendors with contract dates.",
    read: "facilities.read", write: "facilities.manage", order: ["name", true],
    fields: [
      { name: "name", label: "Name", required: true },
      { name: "kind", label: "Type", type: "select", options: [["housekeeping", "Housekeeping"], ["security", "Security"], ["maintenance", "Maintenance"], ["it", "IT"], ["pantry", "Pantry"], ["other", "Other"]] },
      { name: "contact_name", label: "Contact person" },
      { name: "phone", label: "Phone" },
      { name: "email", label: "Email", type: "email" },
      { name: "contract_until", label: "Contract until", type: "date" },
      { name: "notes", label: "Notes", type: "textarea" },
    ],
    columns: [["name", "Name"], ["kind", "Type", "status"], ["contact_name", "Contact"], ["phone", "Phone"], ["contract_until", "Contract until", "date"]],
  },
  assets: {
    table: "assets", title: "Assets", path: "/admin/facilities/assets", centre: true,
    description: "ACs, printers, routers and furniture per centre, with AMC and service dates.",
    read: "facilities.read", write: "facilities.manage", order: ["name", true],
    fields: [
      { name: "name", label: "Name", required: true },
      { name: "category", label: "Category", type: "select", options: [["ac", "Air conditioner"], ["it", "IT"], ["network", "Network"], ["furniture", "Furniture"], ["electrical", "Electrical"], ["kitchen", "Kitchen"], ["other", "Other"]] },
      { name: "serial_no", label: "Serial no." },
      { name: "purchased_on", label: "Purchased on", type: "date" },
      { name: "vendor_id", label: "AMC vendor", type: "ref", ref: "vendors" },
      { name: "amc_until", label: "AMC until", type: "date" },
      { name: "service_every_days", label: "Service every (days)", type: "number" },
      { name: "next_service_on", label: "Next service", type: "date" },
      { name: "status", label: "Status", type: "select", options: [["working", "Working"], ["needs_repair", "Needs repair"], ["retired", "Retired"]] },
      { name: "notes", label: "Notes", type: "textarea" },
    ],
    columns: [["name", "Name"], ["category", "Category", "status"], ["serial_no", "Serial"], ["amc_until", "AMC until", "date"], ["next_service_on", "Next service", "date"], ["status", "Status", "status"]],
  },
  maintenance: {
    table: "maintenance_jobs", title: "Maintenance", path: "/admin/facilities/maintenance", centre: true,
    description: "Preventive maintenance and repairs, with due dates and cost.",
    read: "facilities.read", write: "facilities.manage", order: ["due_on", true],
    fields: [
      { name: "title", label: "Job", required: true },
      { name: "asset_id", label: "Asset", type: "ref", ref: "assets" },
      { name: "vendor_id", label: "Vendor", type: "ref", ref: "vendors" },
      { name: "due_on", label: "Due on", type: "date", required: true },
      { name: "done_on", label: "Done on", type: "date" },
      { name: "cost", label: "Cost (₹)", type: "number" },
      { name: "notes", label: "Notes", type: "textarea" },
    ],
    columns: [["title", "Job"], ["asset_id", "Asset", "ref"], ["vendor_id", "Vendor", "ref"], ["due_on", "Due", "date"], ["done_on", "Done", "date"], ["cost", "Cost", "money"]],
  },
  stock: {
    table: "consumables", title: "Stock", path: "/admin/facilities/stock", centre: true,
    description: "Tea, coffee and stationery. Items at or below the reorder level are flagged.",
    read: "facilities.read", write: "facilities.manage", order: ["name", true],
    fields: [
      { name: "name", label: "Item", required: true },
      { name: "unit", label: "Unit", placeholder: "pcs, kg, packs" },
      { name: "quantity", label: "In stock", type: "number", required: true },
      { name: "reorder_level", label: "Reorder at", type: "number" },
    ],
    columns: [["name", "Item"], ["quantity", "In stock", "lowstock"], ["unit", "Unit"], ["reorder_level", "Reorder at"]],
  },
  checklists: {
    table: "checklists", title: "Checklist setup", path: "/admin/checklists/setup", centre: true,
    description: "Opening, closing and housekeeping routines. One item per line.",
    read: "facilities.manage", write: "facilities.manage", order: ["name", true],
    fields: [
      { name: "name", label: "Name", required: true, placeholder: "Opening routine" },
      { name: "frequency", label: "Repeats", type: "select", options: [["daily", "Daily"], ["weekly", "Weekly (Mondays)"]] },
      { name: "due_by", label: "Due by", type: "time", required: true },
      { name: "items", label: "Items (one per line)", type: "list", required: true },
      { name: "needs_photo", label: "Photo proof required", type: "checkbox" },
      { name: "is_active", label: "Active", type: "checkbox", default: true },
    ],
    columns: [["name", "Name"], ["frequency", "Repeats", "status"], ["due_by", "Due by"], ["items", "Items", "count"], ["is_active", "Active", "bool"]],
  },
  shifts: {
    table: "shifts", title: "Shifts", path: "/admin/hr/shifts", centre: true,
    description: "Shift timings per centre, used by the roster.",
    read: "hr.roster.manage", write: "hr.roster.manage", order: ["starts_at", true],
    fields: [
      { name: "name", label: "Name", required: true, placeholder: "Morning" },
      { name: "starts_at", label: "Starts", type: "time", required: true },
      { name: "ends_at", label: "Ends", type: "time", required: true },
    ],
    columns: [["name", "Shift"], ["starts_at", "Starts"], ["ends_at", "Ends"]],
  },
  "leave-types": {
    table: "leave_types", title: "Leave types", path: "/admin/hr/leave-types",
    description: "Yearly allowance per leave type. Unpaid leave reduces payroll.",
    read: "hr.manage", write: "hr.manage", order: ["name", true],
    fields: [
      { name: "name", label: "Name", required: true },
      { name: "days_per_year", label: "Days per year", type: "number", required: true },
      { name: "is_paid", label: "Paid", type: "checkbox", default: true },
    ],
    columns: [["name", "Type"], ["days_per_year", "Days a year"], ["is_paid", "Paid", "bool"]],
  },
  holidays: {
    table: "holidays", title: "Holidays", path: "/admin/hr/holidays",
    description: "Holiday calendar. Leave the city blank for holidays everywhere.",
    read: "hr.manage", write: "hr.manage", order: ["day", true],
    fields: [
      { name: "day", label: "Date", type: "date", required: true },
      { name: "name", label: "Holiday", required: true },
      { name: "city_id", label: "City", type: "ref", ref: "cities", blank: "All cities" },
    ],
    columns: [["day", "Date", "date"], ["name", "Holiday"], ["city_id", "City", "ref"]],
  },
  categories: {
    table: "ticket_categories", title: "Ticket categories", path: "/admin/helpdesk/categories",
    description: "Each category routes new tickets to a role at the client's centre.",
    read: "helpdesk.settings.manage", write: "helpdesk.settings.manage", order: ["name", true],
    fields: [
      { name: "name", label: "Name", required: true },
      { name: "routes_to", label: "Routes to", type: "select", options: ROLE_OPTIONS },
      { name: "is_active", label: "Active", type: "checkbox", default: true },
    ],
    columns: [["name", "Category"], ["routes_to", "Routes to", "status"], ["is_active", "Active", "bool"]],
  },
  sla: {
    table: "sla_policies", title: "SLA policies", path: "/admin/helpdesk/sla",
    description: "Response and resolution targets in business minutes. A blank category is the default for every category.",
    read: "helpdesk.settings.manage", write: "helpdesk.settings.manage", order: ["resolution_mins", true],
    fields: [
      { name: "category_id", label: "Category", type: "ref", ref: "ticket_categories", blank: "Default (all categories)" },
      { name: "priority", label: "Priority", type: "select", options: PRIORITIES },
      { name: "first_response_mins", label: "First response (minutes)", type: "number", required: true },
      { name: "resolution_mins", label: "Resolution (minutes)", type: "number", required: true },
    ],
    columns: [["category_id", "Category", "ref"], ["priority", "Priority", "status"], ["first_response_mins", "First response", "minutes"], ["resolution_mins", "Resolution", "minutes"]],
  },
  replies: {
    table: "canned_replies", title: "Canned replies", path: "/admin/helpdesk/replies",
    description: "Ready answers staff can insert into a ticket reply, in English or Hindi.",
    read: "helpdesk.settings.manage", write: "helpdesk.settings.manage", order: ["title", true],
    fields: [
      { name: "title", label: "Title", required: true },
      { name: "category_id", label: "Category", type: "ref", ref: "ticket_categories", blank: "Any category" },
      { name: "language", label: "Language", type: "select", options: [["en", "English"], ["hi", "Hindi"]] },
      { name: "body", label: "Reply", type: "textarea", required: true },
    ],
    columns: [["title", "Title"], ["category_id", "Category", "ref"], ["language", "Language", "status"]],
  },
  announcements: {
    table: "announcements", title: "Announcements", path: "/admin/community/announcements", centre: "optional",
    description: "Shown on the client portal. Leave the centre blank to post to every centre.",
    read: "community.manage", write: "community.manage", order: ["published_at", false],
    fields: [
      { name: "title", label: "Title", required: true },
      { name: "body", label: "Message", type: "textarea", required: true },
    ],
    columns: [["title", "Title"], ["centre_id", "Centre", "centre"], ["published_at", "Posted", "datetime"]],
  },
  events: {
    table: "events", title: "Events", path: "/admin/community/events", centre: "optional",
    description: "Community events. Clients RSVP from the portal.",
    read: "community.manage", write: "community.manage", order: ["starts_at", false],
    fields: [
      { name: "title", label: "Title", required: true },
      { name: "starts_at", label: "Starts", type: "datetime", required: true },
      { name: "capacity", label: "Capacity", type: "number" },
      { name: "description", label: "Details", type: "textarea" },
    ],
    columns: [["title", "Event"], ["centre_id", "Centre", "centre"], ["starts_at", "Starts", "datetime"], ["capacity", "Capacity"], ["id", "RSVPs", "rsvps"]],
  },
  "data-requests": {
    table: "data_requests", title: "Data requests (DPDP)", path: "/admin/compliance",
    description: "Export, correction and deletion requests under the DPDP Act. Respond within the due date.",
    read: "compliance.manage", write: "compliance.manage", order: ["due_on", true],
    fields: [
      { name: "requester_email", label: "Requester email", type: "email", required: true },
      { name: "company_id", label: "Company", type: "ref", ref: "companies", blank: "Not a client" },
      { name: "kind", label: "Request", type: "select", options: [["export", "Export my data"], ["correction", "Correct my data"], ["deletion", "Delete my data"], ["consent_withdrawal", "Withdraw consent"]] },
      { name: "status", label: "Status", type: "select", options: [["open", "Open"], ["in_progress", "In progress"], ["done", "Done"], ["rejected", "Rejected"]] },
      { name: "due_on", label: "Due on", type: "date" },
      { name: "notes", label: "Notes", type: "textarea" },
    ],
    columns: [["requester_email", "Requester"], ["company_id", "Company", "ref"], ["kind", "Request", "status"], ["status", "Status", "status"], ["due_on", "Due", "date"]],
  },
};

// Label column for each table a "ref" field can point at.
export const REF_LABELS = {
  vendors: "name", assets: "name", cities: "name", ticket_categories: "name", companies: "legal_name", employees: "name",
};
