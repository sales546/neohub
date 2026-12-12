-- NeoHub OS phases 1–5: CRM, companies, contracts, billing, payments, client portal, helpdesk,
-- HRMS, facilities, bookings, visitors, community, automation, compliance.
-- Single tenant (NeoHub only). Access = permission (role_permissions) + scope (staff_scopes).

-- 1. Permissions ----------------------------------------------------------------

INSERT INTO public.permissions (key, description) VALUES
  ('crm.company.read', 'Read client companies, contacts and documents'),
  ('crm.company.manage', 'Add and edit client companies, contacts, documents and portal users'),
  ('crm.quote.manage', 'Create and send quotes'),
  ('crm.discount.approve', 'Approve quotes with a discount above the limit'),
  ('contracts.read', 'Read contracts'),
  ('contracts.manage', 'Create and change contracts'),
  ('billing.read', 'Read invoices, payments and credit notes'),
  ('billing.manage', 'Create and edit draft invoices, run monthly billing'),
  ('billing.approve', 'Issue invoices and credit notes'),
  ('payments.manage', 'Record payments and TDS'),
  ('tickets.read', 'Read helpdesk tickets'),
  ('tickets.manage', 'Reply to, assign and close tickets'),
  ('helpdesk.settings.manage', 'Manage ticket categories, SLA policies and canned replies'),
  ('hr.read', 'Read employee records including salary and bank details'),
  ('hr.manage', 'Add and edit employees, leave types, holidays and payroll'),
  ('hr.roster.manage', 'Manage shifts and rosters, see attendance in scope'),
  ('leave.approve', 'Approve leave in scope'),
  ('facilities.read', 'Read assets, vendors, maintenance and stock'),
  ('facilities.manage', 'Manage assets, vendors, maintenance, stock and checklists'),
  ('checklists.run', 'Complete daily checklists'),
  ('bookings.manage', 'Manage room bookings and day passes'),
  ('visitors.manage', 'Register visitors and deliveries'),
  ('community.manage', 'Post announcements and events'),
  ('automation.manage', 'Turn automation rules on and off'),
  ('reports.read', 'See reports'),
  ('compliance.manage', 'Handle data requests and accounting exports'),
  ('settings.manage', 'Change billing and company settings')
ON CONFLICT (key) DO NOTHING;

INSERT INTO public.role_permissions (role, permission)
SELECT r.role, p.key FROM public.permissions p CROSS JOIN (VALUES ('admin'), ('owner')) AS r(role)
ON CONFLICT DO NOTHING;

INSERT INTO public.role_permissions (role, permission)
SELECT v.role, v.permission FROM (VALUES
  ('city_manager', 'crm.company.read'), ('city_manager', 'crm.company.manage'), ('city_manager', 'crm.quote.manage'),
  ('city_manager', 'crm.discount.approve'), ('city_manager', 'contracts.read'), ('city_manager', 'contracts.manage'),
  ('city_manager', 'billing.read'), ('city_manager', 'tickets.read'), ('city_manager', 'tickets.manage'),
  ('city_manager', 'hr.roster.manage'), ('city_manager', 'leave.approve'), ('city_manager', 'facilities.read'),
  ('city_manager', 'facilities.manage'), ('city_manager', 'checklists.run'), ('city_manager', 'bookings.manage'),
  ('city_manager', 'visitors.manage'), ('city_manager', 'community.manage'), ('city_manager', 'reports.read'),
  ('centre_manager', 'crm.company.read'), ('centre_manager', 'crm.company.manage'), ('centre_manager', 'crm.quote.manage'),
  ('centre_manager', 'contracts.read'), ('centre_manager', 'billing.read'), ('centre_manager', 'tickets.read'),
  ('centre_manager', 'tickets.manage'), ('centre_manager', 'hr.roster.manage'), ('centre_manager', 'leave.approve'),
  ('centre_manager', 'facilities.read'), ('centre_manager', 'facilities.manage'), ('centre_manager', 'checklists.run'),
  ('centre_manager', 'bookings.manage'), ('centre_manager', 'visitors.manage'), ('centre_manager', 'community.manage'),
  ('centre_manager', 'reports.read'),
  ('finance', 'crm.company.read'), ('finance', 'contracts.read'), ('finance', 'billing.read'), ('finance', 'billing.manage'),
  ('finance', 'billing.approve'), ('finance', 'payments.manage'), ('finance', 'reports.read'), ('finance', 'compliance.manage'),
  ('sales', 'crm.company.read'), ('sales', 'crm.company.manage'), ('sales', 'crm.quote.manage'), ('sales', 'contracts.read'),
  ('front_desk', 'crm.company.read'), ('front_desk', 'tickets.read'), ('front_desk', 'tickets.manage'),
  ('front_desk', 'bookings.manage'), ('front_desk', 'visitors.manage'), ('front_desk', 'checklists.run'),
  ('facility', 'tickets.read'), ('facility', 'tickets.manage'), ('facility', 'checklists.run'), ('facility', 'facilities.read'),
  ('hr', 'hr.read'), ('hr', 'hr.manage'), ('hr', 'hr.roster.manage'), ('hr', 'leave.approve'), ('hr', 'reports.read')
) AS v(role, permission)
ON CONFLICT DO NOTHING;

-- has_permission() reads role_permissions; scope checks reuse can_access_centre().
CREATE OR REPLACE FUNCTION public.can(perm text, centre uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT public.has_permission(perm) AND (centre IS NULL OR public.can_access_centre(centre));
$$;
REVOKE ALL ON FUNCTION public.can(text, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.can(text, uuid) TO authenticated;

-- 2. Settings -------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.app_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO public.app_settings (key, value) VALUES
  ('billing', '{"billing_day": 1, "due_days": 7, "sac": "997212", "gst_rate": 18, "late_fee_pct": 0, "discount_approval_pct": 10, "bank_details": ""}'),
  ('helpdesk', '{"support_email": "", "ack_template": "We have received your request {ticket}. Our team will respond within {first_response}."}')
ON CONFLICT (key) DO NOTHING;
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff read settings" ON public.app_settings FOR SELECT TO authenticated USING (public.is_admin());
CREATE POLICY "Settings managers edit settings" ON public.app_settings FOR ALL TO authenticated
  USING (public.has_permission('settings.manage')) WITH CHECK (public.has_permission('settings.manage'));

-- Centre opening hours drive SLA business-hours maths; lat/lng drive attendance geofencing.
ALTER TABLE public.centres
  ADD COLUMN IF NOT EXISTS opens_at time NOT NULL DEFAULT '09:00',
  ADD COLUMN IF NOT EXISTS closes_at time NOT NULL DEFAULT '21:00',
  ADD COLUMN IF NOT EXISTS lat numeric(9, 6),
  ADD COLUMN IF NOT EXISTS lng numeric(9, 6);

-- 3. CRM: leads pipeline, activities, companies, contacts, documents, quotes -----------

ALTER TABLE public.leads DROP CONSTRAINT IF EXISTS leads_status_check;
ALTER TABLE public.leads ADD CONSTRAINT leads_status_check CHECK (status IN
  ('new', 'contacted', 'tour_booked', 'toured', 'quote_sent', 'won', 'lost', 'qualified', 'closed', 'spam'));
ALTER TABLE public.leads
  ADD COLUMN IF NOT EXISTS centre_id uuid REFERENCES public.centres (id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS source text NOT NULL DEFAULT 'website'
    CHECK (source IN ('website', 'whatsapp', 'walk_in', 'phone', 'broker', 'referral', 'other')),
  ADD COLUMN IF NOT EXISTS assigned_to uuid REFERENCES auth.users (id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS next_follow_up_at timestamptz,
  ADD COLUMN IF NOT EXISTS tour_at timestamptz,
  ADD COLUMN IF NOT EXISTS lost_reason text,
  ADD COLUMN IF NOT EXISTS seats_needed int;
CREATE INDEX IF NOT EXISTS idx_leads_follow_up ON public.leads (next_follow_up_at) WHERE next_follow_up_at IS NOT NULL;

-- Staff can add walk-in / phone leads; reads are scoped by centre once a lead has one.
DROP POLICY IF EXISTS "Permitted staff read leads" ON public.leads;
DROP POLICY IF EXISTS "Permitted staff update leads" ON public.leads;
CREATE POLICY "Permitted staff read leads" ON public.leads FOR SELECT TO authenticated
  USING (public.can('crm.lead.read', centre_id));
CREATE POLICY "Permitted staff update leads" ON public.leads FOR UPDATE TO authenticated
  USING (public.can('crm.lead.update', centre_id)) WITH CHECK (public.can('crm.lead.update', centre_id));
CREATE POLICY "Permitted staff add leads" ON public.leads FOR INSERT TO authenticated
  WITH CHECK (public.can('crm.lead.update', centre_id));

CREATE TABLE IF NOT EXISTS public.lead_activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id uuid NOT NULL REFERENCES public.leads (id) ON DELETE CASCADE,
  kind text NOT NULL DEFAULT 'note' CHECK (kind IN ('note', 'call', 'tour', 'follow_up', 'stage')),
  body text NOT NULL,
  created_by uuid DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_lead_activities ON public.lead_activities (lead_id, created_at DESC);
CREATE OR REPLACE FUNCTION public.lead_centre(target uuid) RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$ SELECT centre_id FROM public.leads WHERE id = target $$;
ALTER TABLE public.lead_activities ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Lead readers read activities" ON public.lead_activities FOR SELECT TO authenticated
  USING (public.can('crm.lead.read', public.lead_centre(lead_id)));
CREATE POLICY "Lead editors add activities" ON public.lead_activities FOR INSERT TO authenticated
  WITH CHECK (public.can('crm.lead.update', public.lead_centre(lead_id)));

CREATE TABLE IF NOT EXISTS public.companies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  legal_name text NOT NULL CHECK (btrim(legal_name) <> ''),
  brand_name text,
  gstin text UNIQUE CHECK (gstin IS NULL OR gstin ~ '^[0-9]{2}[A-Z0-9]{13}$'),
  pan text CHECK (pan IS NULL OR pan ~ '^[A-Z]{5}[0-9]{4}[A-Z]$'),
  state_code text NOT NULL DEFAULT '09' CHECK (state_code ~ '^[0-9]{2}$'),
  billing_address text,
  billing_email text,
  phone text,
  centre_id uuid REFERENCES public.centres (id) ON DELETE SET NULL,
  lead_id uuid REFERENCES public.leads (id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'onboarding' CHECK (status IN ('onboarding', 'active', 'exited')),
  onboarding_done text[] NOT NULL DEFAULT '{}',
  dpdp_consent_at timestamptz,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TRIGGER trg_companies_touch BEFORE UPDATE ON public.companies FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE OR REPLACE FUNCTION public.company_centre(target uuid) RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$ SELECT centre_id FROM public.companies WHERE id = target $$;

CREATE TABLE IF NOT EXISTS public.company_contacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies (id) ON DELETE CASCADE,
  name text NOT NULL,
  email text,
  phone text,
  role text NOT NULL DEFAULT 'member' CHECK (role IN ('signatory', 'billing', 'admin', 'member')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_company_contacts_email ON public.company_contacts (lower(email));

CREATE TABLE IF NOT EXISTS public.company_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies (id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('agreement', 'kyc', 'gst_certificate', 'board_resolution', 'id_proof', 'tds_certificate', 'other')),
  file_path text NOT NULL,
  file_name text NOT NULL,
  expires_on date,
  uploaded_by uuid DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Client portal users: one row per login, tied to one company.
CREATE TABLE IF NOT EXISTS public.portal_users (
  user_id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  company_id uuid NOT NULL REFERENCES public.companies (id) ON DELETE CASCADE,
  email text NOT NULL,
  name text,
  role text NOT NULL DEFAULT 'member' CHECK (role IN ('admin', 'member')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION public.portal_company() RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$ SELECT company_id FROM public.portal_users WHERE user_id = auth.uid() $$;
CREATE OR REPLACE FUNCTION public.is_portal_admin() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.portal_users WHERE user_id = auth.uid() AND role = 'admin') $$;
REVOKE ALL ON FUNCTION public.portal_company(), public.is_portal_admin(), public.company_centre(uuid), public.lead_centre(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.portal_company(), public.is_portal_admin(), public.company_centre(uuid), public.lead_centre(uuid) TO authenticated;

ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff read companies in scope" ON public.companies FOR SELECT TO authenticated
  USING (public.can('crm.company.read', centre_id) OR id = public.portal_company());
CREATE POLICY "Staff manage companies in scope" ON public.companies FOR ALL TO authenticated
  USING (public.can('crm.company.manage', centre_id)) WITH CHECK (public.can('crm.company.manage', centre_id));

ALTER TABLE public.company_contacts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read company contacts" ON public.company_contacts FOR SELECT TO authenticated
  USING (public.can('crm.company.read', public.company_centre(company_id)) OR company_id = public.portal_company());
CREATE POLICY "Manage company contacts" ON public.company_contacts FOR ALL TO authenticated
  USING (public.can('crm.company.manage', public.company_centre(company_id)))
  WITH CHECK (public.can('crm.company.manage', public.company_centre(company_id)));

ALTER TABLE public.company_documents ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read company documents" ON public.company_documents FOR SELECT TO authenticated
  USING (public.can('crm.company.read', public.company_centre(company_id)) OR company_id = public.portal_company());
CREATE POLICY "Manage company documents" ON public.company_documents FOR ALL TO authenticated
  USING (public.can('crm.company.manage', public.company_centre(company_id)))
  WITH CHECK (public.can('crm.company.manage', public.company_centre(company_id)));
CREATE POLICY "Portal admins upload documents" ON public.company_documents FOR INSERT TO authenticated
  WITH CHECK (company_id = public.portal_company() AND public.is_portal_admin());

ALTER TABLE public.portal_users ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read portal users" ON public.portal_users FOR SELECT TO authenticated
  USING (public.can('crm.company.read', public.company_centre(company_id)) OR company_id = public.portal_company());
CREATE POLICY "Staff manage portal users" ON public.portal_users FOR ALL TO authenticated
  USING (public.can('crm.company.manage', public.company_centre(company_id)))
  WITH CHECK (public.can('crm.company.manage', public.company_centre(company_id)));
CREATE POLICY "Portal admins remove members" ON public.portal_users FOR DELETE TO authenticated
  USING (company_id = public.portal_company() AND public.is_portal_admin() AND user_id <> auth.uid());

CREATE TABLE IF NOT EXISTS public.quotes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  centre_id uuid NOT NULL REFERENCES public.centres (id) ON DELETE RESTRICT,
  lead_id uuid REFERENCES public.leads (id) ON DELETE SET NULL,
  company_id uuid REFERENCES public.companies (id) ON DELETE SET NULL,
  client_name text NOT NULL,
  items jsonb NOT NULL DEFAULT '[]',
  discount_pct numeric(5, 2) NOT NULL DEFAULT 0 CHECK (discount_pct BETWEEN 0 AND 100),
  valid_until date,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'pending_approval', 'approved', 'sent', 'accepted', 'rejected', 'expired')),
  approved_by uuid,
  notes text,
  created_by uuid DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TRIGGER trg_quotes_touch BEFORE UPDATE ON public.quotes FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
ALTER TABLE public.quotes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read quotes in scope" ON public.quotes FOR SELECT TO authenticated USING (public.can('crm.quote.manage', centre_id));
CREATE POLICY "Manage quotes in scope" ON public.quotes FOR ALL TO authenticated
  USING (public.can('crm.quote.manage', centre_id)) WITH CHECK (public.can('crm.quote.manage', centre_id));

-- Discounts above the limit need an approver; enforced in the database, not just the form.
CREATE OR REPLACE FUNCTION public.guard_quote_discount() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE lim numeric := coalesce((SELECT (value ->> 'discount_approval_pct')::numeric FROM public.app_settings WHERE key = 'billing'), 10);
BEGIN
  IF NEW.status IN ('approved', 'sent', 'accepted') AND NEW.discount_pct > lim
     AND NEW.approved_by IS NULL THEN
    RAISE EXCEPTION 'Discount above % percent needs approval', lim USING ERRCODE = '23514';
  END IF;
  IF NEW.approved_by IS DISTINCT FROM OLD.approved_by AND NEW.approved_by IS NOT NULL
     AND NOT public.has_permission('crm.discount.approve') THEN
    RAISE EXCEPTION 'Only approvers can approve discounts' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_quote_discount BEFORE INSERT OR UPDATE ON public.quotes FOR EACH ROW EXECUTE FUNCTION public.guard_quote_discount();

-- 4. Contracts --------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.contracts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies (id) ON DELETE RESTRICT,
  centre_id uuid NOT NULL REFERENCES public.centres (id) ON DELETE RESTRICT,
  plan text NOT NULL DEFAULT 'desk' CHECK (plan IN ('desk', 'cabin', 'virtual_office', 'meeting_credits', 'custom')),
  seats int NOT NULL DEFAULT 1 CHECK (seats >= 0),
  monthly_rate numeric(12, 2) NOT NULL CHECK (monthly_rate >= 0),
  starts_on date NOT NULL,
  ends_on date,
  lock_in_months int NOT NULL DEFAULT 0 CHECK (lock_in_months >= 0),
  notice_days int NOT NULL DEFAULT 30 CHECK (notice_days >= 0),
  escalation_pct numeric(5, 2) NOT NULL DEFAULT 0 CHECK (escalation_pct BETWEEN 0 AND 100),
  monthly_credits_hours int NOT NULL DEFAULT 0,
  deposit_amount numeric(12, 2) NOT NULL DEFAULT 0,
  deposit_received_on date,
  deposit_refunded_amount numeric(12, 2),
  deposit_deductions numeric(12, 2),
  deposit_refunded_on date,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'notice', 'ended')),
  notice_given_on date,
  exit_reason text,
  quote_id uuid REFERENCES public.quotes (id) ON DELETE SET NULL,
  notes text,
  created_by uuid DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (ends_on IS NULL OR ends_on >= starts_on)
);
CREATE INDEX IF NOT EXISTS idx_contracts_company ON public.contracts (company_id);
CREATE INDEX IF NOT EXISTS idx_contracts_ends ON public.contracts (ends_on) WHERE status IN ('active', 'notice');
CREATE TRIGGER trg_contracts_touch BEFORE UPDATE ON public.contracts FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
ALTER TABLE public.contracts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read contracts" ON public.contracts FOR SELECT TO authenticated
  USING (public.can('contracts.read', centre_id) OR company_id = public.portal_company());
CREATE POLICY "Manage contracts" ON public.contracts FOR ALL TO authenticated
  USING (public.can('contracts.manage', centre_id)) WITH CHECK (public.can('contracts.manage', centre_id));

ALTER TABLE public.inventory_allocations
  ADD COLUMN IF NOT EXISTS contract_id uuid REFERENCES public.contracts (id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS company_id uuid REFERENCES public.companies (id) ON DELETE SET NULL;

-- 5. Billing ------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.invoice_series (
  gst_registration_id uuid NOT NULL REFERENCES public.gst_registrations (id) ON DELETE RESTRICT,
  fy text NOT NULL CHECK (fy ~ '^[0-9]{2}-[0-9]{2}$'),
  kind text NOT NULL CHECK (kind IN ('tax', 'proforma', 'credit')),
  prefix text NOT NULL,
  next_number int NOT NULL DEFAULT 1,
  PRIMARY KEY (gst_registration_id, fy, kind)
);

CREATE TABLE IF NOT EXISTS public.invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL DEFAULT 'tax' CHECK (kind IN ('tax', 'proforma')),
  number text UNIQUE,
  company_id uuid NOT NULL REFERENCES public.companies (id) ON DELETE RESTRICT,
  contract_id uuid REFERENCES public.contracts (id) ON DELETE SET NULL,
  centre_id uuid NOT NULL REFERENCES public.centres (id) ON DELETE RESTRICT,
  gst_registration_id uuid REFERENCES public.gst_registrations (id) ON DELETE RESTRICT,
  issue_date date NOT NULL DEFAULT current_date,
  due_date date,
  period_start date,
  period_end date,
  supplier_state_code text,
  place_of_supply text NOT NULL,
  subtotal numeric(12, 2) NOT NULL DEFAULT 0,
  cgst numeric(12, 2) NOT NULL DEFAULT 0,
  sgst numeric(12, 2) NOT NULL DEFAULT 0,
  igst numeric(12, 2) NOT NULL DEFAULT 0,
  non_taxable numeric(12, 2) NOT NULL DEFAULT 0,
  round_off numeric(6, 2) NOT NULL DEFAULT 0,
  total numeric(12, 2) NOT NULL DEFAULT 0,
  amount_paid numeric(12, 2) NOT NULL DEFAULT 0,
  tds_amount numeric(12, 2) NOT NULL DEFAULT 0,
  credited_amount numeric(12, 2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'on_hold', 'issued', 'partially_paid', 'paid', 'cancelled')),
  converted_to uuid REFERENCES public.invoices (id),
  payment_link text,
  sent_at timestamptz,
  last_reminder_at timestamptz,
  issued_at timestamptz,
  issued_by uuid,
  notes text,
  created_by uuid DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_invoices_company ON public.invoices (company_id, issue_date DESC);
CREATE INDEX IF NOT EXISTS idx_invoices_status ON public.invoices (status, due_date);
-- One monthly invoice per contract per period, so a re-run of the billing run never doubles up.
CREATE UNIQUE INDEX IF NOT EXISTS uq_invoice_contract_period ON public.invoices (contract_id, period_start)
  WHERE kind = 'tax' AND status <> 'cancelled' AND contract_id IS NOT NULL;
CREATE TRIGGER trg_invoices_touch BEFORE UPDATE ON public.invoices FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TABLE IF NOT EXISTS public.invoice_lines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id uuid NOT NULL REFERENCES public.invoices (id) ON DELETE CASCADE,
  description text NOT NULL,
  sac text,
  quantity numeric(10, 2) NOT NULL DEFAULT 1,
  rate numeric(12, 2) NOT NULL,
  amount numeric(12, 2) NOT NULL,
  taxable boolean NOT NULL DEFAULT true, -- false for security deposits (not a supply)
  position int NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_invoice_lines ON public.invoice_lines (invoice_id, position);

CREATE TABLE IF NOT EXISTS public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id uuid NOT NULL REFERENCES public.invoices (id) ON DELETE RESTRICT,
  paid_on date NOT NULL DEFAULT current_date,
  amount numeric(12, 2) NOT NULL CHECK (amount >= 0),
  tds_amount numeric(12, 2) NOT NULL DEFAULT 0 CHECK (tds_amount >= 0),
  tds_certificate_received boolean NOT NULL DEFAULT false,
  -- 'adjustment' = settled from a paid proforma; not new cash, so collections reports skip it.
  method text NOT NULL DEFAULT 'bank' CHECK (method IN ('bank', 'upi', 'cash', 'cheque', 'card', 'razorpay', 'adjustment')),
  reference text,
  gateway_payment_id text UNIQUE,
  notes text,
  created_by uuid DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (amount + tds_amount > 0)
);

CREATE TABLE IF NOT EXISTS public.credit_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id uuid NOT NULL REFERENCES public.invoices (id) ON DELETE RESTRICT,
  number text UNIQUE,
  issue_date date NOT NULL DEFAULT current_date,
  taxable numeric(12, 2) NOT NULL CHECK (taxable > 0),
  tax numeric(12, 2) NOT NULL DEFAULT 0,
  total numeric(12, 2) NOT NULL,
  reason text NOT NULL,
  created_by uuid DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION public.invoice_centre(target uuid) RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$ SELECT centre_id FROM public.invoices WHERE id = target $$;
CREATE OR REPLACE FUNCTION public.invoice_company(target uuid) RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$ SELECT company_id FROM public.invoices WHERE id = target $$;
CREATE OR REPLACE FUNCTION public.invoice_editable(target uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT coalesce((SELECT status IN ('draft', 'on_hold') FROM public.invoices WHERE id = target), false) $$;
REVOKE ALL ON FUNCTION public.invoice_centre(uuid), public.invoice_company(uuid), public.invoice_editable(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.invoice_centre(uuid), public.invoice_company(uuid), public.invoice_editable(uuid) TO authenticated;

ALTER TABLE public.invoice_series ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Billing reads series" ON public.invoice_series FOR SELECT TO authenticated USING (public.has_permission('billing.read'));
CREATE POLICY "Entity managers manage series" ON public.invoice_series FOR ALL TO authenticated
  USING (public.has_permission('finance.entity.manage')) WITH CHECK (public.has_permission('finance.entity.manage'));

ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read invoices" ON public.invoices FOR SELECT TO authenticated
  USING (public.can('billing.read', centre_id)
    OR (company_id = public.portal_company() AND status NOT IN ('draft', 'on_hold')));
CREATE POLICY "Billing adds drafts" ON public.invoices FOR INSERT TO authenticated
  WITH CHECK (public.can('billing.manage', centre_id) AND status IN ('draft', 'on_hold') AND number IS NULL);
CREATE POLICY "Billing edits invoices" ON public.invoices FOR UPDATE TO authenticated
  USING (public.can('billing.manage', centre_id) OR public.can('billing.approve', centre_id))
  WITH CHECK (public.can('billing.manage', centre_id) OR public.can('billing.approve', centre_id));
CREATE POLICY "Billing deletes drafts" ON public.invoices FOR DELETE TO authenticated
  USING (public.can('billing.manage', centre_id) AND status = 'draft' AND number IS NULL);

ALTER TABLE public.invoice_lines ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read invoice lines" ON public.invoice_lines FOR SELECT TO authenticated
  USING (public.can('billing.read', public.invoice_centre(invoice_id))
    OR (public.invoice_company(invoice_id) = public.portal_company() AND NOT public.invoice_editable(invoice_id)));
CREATE POLICY "Edit lines of drafts" ON public.invoice_lines FOR ALL TO authenticated
  USING (public.can('billing.manage', public.invoice_centre(invoice_id)) AND public.invoice_editable(invoice_id))
  WITH CHECK (public.can('billing.manage', public.invoice_centre(invoice_id)) AND public.invoice_editable(invoice_id));

ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read payments" ON public.payments FOR SELECT TO authenticated
  USING (public.can('billing.read', public.invoice_centre(invoice_id)) OR public.invoice_company(invoice_id) = public.portal_company());
CREATE POLICY "Record payments" ON public.payments FOR INSERT TO authenticated
  WITH CHECK (public.can('payments.manage', public.invoice_centre(invoice_id)));
CREATE POLICY "Update payments" ON public.payments FOR UPDATE TO authenticated
  USING (public.can('payments.manage', public.invoice_centre(invoice_id)))
  WITH CHECK (public.can('payments.manage', public.invoice_centre(invoice_id)));

ALTER TABLE public.credit_notes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read credit notes" ON public.credit_notes FOR SELECT TO authenticated
  USING (public.can('billing.read', public.invoice_centre(invoice_id)) OR public.invoice_company(invoice_id) = public.portal_company());
-- Credit notes are created only through issue_credit_note() so they always get a number.

-- Issued invoices are frozen: amounts, lines and parties can't change after issue.
CREATE OR REPLACE FUNCTION public.guard_invoice() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.status NOT IN ('draft', 'on_hold') AND (
     NEW.subtotal, NEW.non_taxable, NEW.cgst, NEW.sgst, NEW.igst, NEW.total, NEW.company_id, NEW.issue_date, NEW.number, NEW.kind, NEW.gst_registration_id
  ) IS DISTINCT FROM (
     OLD.subtotal, OLD.non_taxable, OLD.cgst, OLD.sgst, OLD.igst, OLD.total, OLD.company_id, OLD.issue_date, OLD.number, OLD.kind, OLD.gst_registration_id
  ) THEN
    RAISE EXCEPTION 'Issued invoices cannot be changed; raise a credit note instead' USING ERRCODE = '23514';
  END IF;
  IF OLD.status = 'cancelled' AND NEW.status <> 'cancelled' THEN
    RAISE EXCEPTION 'Cancelled invoices stay cancelled' USING ERRCODE = '23514';
  END IF;
  -- Numbers and paid states come only from issue_invoice() / recompute_invoice(), which set this flag.
  IF coalesce(current_setting('app.invoice_write', true), '') <> 'on' AND (
       NEW.number IS DISTINCT FROM OLD.number
       OR (NEW.status IS DISTINCT FROM OLD.status AND NEW.status IN ('issued', 'partially_paid', 'paid'))) THEN
    RAISE EXCEPTION 'Issue invoices and record payments through the app, not by editing the row' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_invoice_guard BEFORE UPDATE ON public.invoices FOR EACH ROW EXECUTE FUNCTION public.guard_invoice();

-- Indian financial year label, e.g. 2026-12-12 -> '26-27'.
CREATE OR REPLACE FUNCTION public.fy_label(d date) RETURNS text
LANGUAGE sql IMMUTABLE AS $$
  SELECT to_char(make_date(y, 1, 1), 'YY') || '-' || to_char(make_date(y + 1, 1, 1), 'YY')
  FROM (SELECT CASE WHEN extract(month FROM d) >= 4 THEN extract(year FROM d)::int ELSE extract(year FROM d)::int - 1 END AS y) s
$$;

-- Gap-free numbering: the series row is locked and the number is taken in the same transaction as the issue.
CREATE OR REPLACE FUNCTION public.next_document_number(reg uuid, d date, doc_kind text) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE f text := public.fy_label(d); n int; p text;
BEGIN
  INSERT INTO public.invoice_series (gst_registration_id, fy, kind, prefix)
  VALUES (reg, f, doc_kind, CASE doc_kind WHEN 'tax' THEN 'NH' WHEN 'proforma' THEN 'PF' ELSE 'CN' END)
  ON CONFLICT DO NOTHING;
  UPDATE public.invoice_series SET next_number = next_number + 1
  WHERE gst_registration_id = reg AND fy = f AND kind = doc_kind
  RETURNING next_number - 1, prefix INTO n, p;
  RETURN p || '/' || f || '/' || lpad(n::text, 4, '0');
END $$;
REVOKE ALL ON FUNCTION public.next_document_number(uuid, date, text) FROM PUBLIC;

CREATE OR REPLACE FUNCTION public.issue_invoice(target uuid) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE inv public.invoices; num text;
BEGIN
  SELECT * INTO inv FROM public.invoices WHERE id = target FOR UPDATE;
  IF NOT FOUND OR NOT public.can('billing.approve', inv.centre_id) THEN
    RAISE EXCEPTION 'Not allowed to issue this invoice' USING ERRCODE = '42501';
  END IF;
  IF inv.status NOT IN ('draft', 'on_hold') THEN RAISE EXCEPTION 'Invoice is already issued' USING ERRCODE = '23514'; END IF;
  IF inv.gst_registration_id IS NULL THEN RAISE EXCEPTION 'Link the centre to a GST registration first' USING ERRCODE = '23514'; END IF;
  IF inv.total <= 0 THEN RAISE EXCEPTION 'Invoice total must be above zero' USING ERRCODE = '23514'; END IF;
  num := public.next_document_number(inv.gst_registration_id, inv.issue_date, inv.kind);
  PERFORM set_config('app.invoice_write', 'on', true);
  UPDATE public.invoices SET number = num, status = 'issued', issued_at = now(), issued_by = auth.uid() WHERE id = target;
  PERFORM public.recompute_invoice(target);
  RETURN num;
END $$;
REVOKE ALL ON FUNCTION public.issue_invoice(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.issue_invoice(uuid) TO authenticated;

-- Paid / credited totals always come from the rows, never typed in.
CREATE OR REPLACE FUNCTION public.recompute_invoice(target uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE paid numeric; tds numeric; credited numeric; inv public.invoices;
BEGIN
  SELECT coalesce(sum(amount), 0), coalesce(sum(tds_amount), 0) INTO paid, tds FROM public.payments WHERE invoice_id = target;
  SELECT coalesce(sum(total), 0) INTO credited FROM public.credit_notes WHERE invoice_id = target;
  SELECT * INTO inv FROM public.invoices WHERE id = target;
  PERFORM set_config('app.invoice_write', 'on', true);
  UPDATE public.invoices SET amount_paid = paid, tds_amount = tds, credited_amount = credited,
    status = CASE
      WHEN inv.status IN ('draft', 'on_hold', 'cancelled') THEN inv.status
      WHEN inv.total - paid - tds - credited <= 0.5 THEN 'paid'
      WHEN paid + tds + credited > 0 THEN 'partially_paid'
      ELSE 'issued' END
  WHERE id = target;
  PERFORM set_config('app.invoice_write', 'off', true);
END $$;
REVOKE ALL ON FUNCTION public.recompute_invoice(uuid) FROM PUBLIC;

CREATE OR REPLACE FUNCTION public.payments_recompute() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP IN ('UPDATE', 'DELETE') THEN PERFORM public.recompute_invoice(OLD.invoice_id); END IF;
  IF TG_OP IN ('INSERT', 'UPDATE') THEN PERFORM public.recompute_invoice(NEW.invoice_id); END IF;
  RETURN NULL;
END $$;
CREATE TRIGGER trg_payments_recompute AFTER INSERT OR UPDATE OR DELETE ON public.payments FOR EACH ROW EXECUTE FUNCTION public.payments_recompute();
CREATE TRIGGER trg_credit_recompute AFTER INSERT OR UPDATE OR DELETE ON public.credit_notes FOR EACH ROW EXECUTE FUNCTION public.payments_recompute();

-- Payments only against issued invoices.
CREATE OR REPLACE FUNCTION public.guard_payment() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF (SELECT status FROM public.invoices WHERE id = NEW.invoice_id) NOT IN ('issued', 'partially_paid', 'paid') THEN
    RAISE EXCEPTION 'Payments can only be recorded against issued invoices' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_payment_guard BEFORE INSERT ON public.payments FOR EACH ROW EXECUTE FUNCTION public.guard_payment();

CREATE OR REPLACE FUNCTION public.issue_credit_note(target uuid, taxable_amount numeric, tax_amount numeric, why text) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE inv public.invoices; num text; open_amount numeric;
BEGIN
  SELECT * INTO inv FROM public.invoices WHERE id = target FOR UPDATE;
  IF NOT FOUND OR NOT public.can('billing.approve', inv.centre_id) THEN
    RAISE EXCEPTION 'Not allowed' USING ERRCODE = '42501';
  END IF;
  IF inv.kind <> 'tax' OR inv.status NOT IN ('issued', 'partially_paid', 'paid') THEN
    RAISE EXCEPTION 'Credit notes need an issued tax invoice' USING ERRCODE = '23514';
  END IF;
  open_amount := inv.total - inv.credited_amount;
  IF taxable_amount <= 0 OR taxable_amount + tax_amount > open_amount + 0.5 THEN
    RAISE EXCEPTION 'Credit note is more than the invoice balance' USING ERRCODE = '23514';
  END IF;
  num := public.next_document_number(inv.gst_registration_id, current_date, 'credit');
  INSERT INTO public.credit_notes (invoice_id, number, taxable, tax, total, reason)
  VALUES (target, num, taxable_amount, tax_amount, taxable_amount + tax_amount, why);
  RETURN num;
END $$;
REVOKE ALL ON FUNCTION public.issue_credit_note(uuid, numeric, numeric, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.issue_credit_note(uuid, numeric, numeric, text) TO authenticated;

-- 6. Helpdesk ------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.ticket_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  routes_to text NOT NULL DEFAULT 'centre_manager',
  is_active boolean NOT NULL DEFAULT true
);
INSERT INTO public.ticket_categories (name, routes_to) VALUES
  ('Wi-Fi / IT', 'facility'), ('Housekeeping', 'facility'), ('Electrical', 'facility'), ('Air conditioning', 'facility'),
  ('Access card', 'front_desk'), ('Billing', 'finance'), ('Food & beverage', 'front_desk'), ('Other', 'centre_manager')
ON CONFLICT (name) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.sla_policies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid REFERENCES public.ticket_categories (id) ON DELETE CASCADE,
  priority text NOT NULL CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  first_response_mins int NOT NULL CHECK (first_response_mins > 0),
  resolution_mins int NOT NULL CHECK (resolution_mins > 0),
  UNIQUE NULLS NOT DISTINCT (category_id, priority)
);
INSERT INTO public.sla_policies (category_id, priority, first_response_mins, resolution_mins) VALUES
  (NULL, 'urgent', 15, 240), (NULL, 'high', 30, 480), (NULL, 'medium', 60, 1440), (NULL, 'low', 240, 4320)
ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS public.canned_replies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid REFERENCES public.ticket_categories (id) ON DELETE SET NULL,
  title text NOT NULL,
  body text NOT NULL,
  language text NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'hi'))
);

CREATE SEQUENCE IF NOT EXISTS public.ticket_number_seq START 1001;
GRANT USAGE ON SEQUENCE public.ticket_number_seq TO authenticated;
CREATE TABLE IF NOT EXISTS public.tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  number int NOT NULL UNIQUE DEFAULT nextval('public.ticket_number_seq'),
  centre_id uuid NOT NULL REFERENCES public.centres (id) ON DELETE RESTRICT,
  company_id uuid REFERENCES public.companies (id) ON DELETE SET NULL,
  category_id uuid REFERENCES public.ticket_categories (id) ON DELETE SET NULL,
  priority text NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  subject text NOT NULL CHECK (btrim(subject) <> ''),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'waiting_on_client', 'resolved', 'closed')),
  source text NOT NULL DEFAULT 'front_desk' CHECK (source IN ('portal', 'email', 'front_desk', 'whatsapp', 'phone')),
  requester_name text,
  requester_email text,
  assigned_to uuid REFERENCES auth.users (id) ON DELETE SET NULL,
  escalation_level int NOT NULL DEFAULT 1 CHECK (escalation_level BETWEEN 1 AND 4),
  first_response_due timestamptz,
  resolution_due timestamptz,
  first_responded_at timestamptz,
  resolved_at timestamptz,
  paused_at timestamptz,
  breach_warned_at timestamptz,
  rating int CHECK (rating BETWEEN 1 AND 5),
  rating_comment text,
  email_thread_id text,
  created_by uuid DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_tickets_open ON public.tickets (centre_id, status, resolution_due);
CREATE TRIGGER trg_tickets_touch BEFORE UPDATE ON public.tickets FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TABLE IF NOT EXISTS public.ticket_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id uuid NOT NULL REFERENCES public.tickets (id) ON DELETE CASCADE,
  kind text NOT NULL DEFAULT 'comment' CHECK (kind IN ('comment', 'status', 'assign', 'escalate', 'system')),
  body text NOT NULL,
  internal boolean NOT NULL DEFAULT false,
  author_kind text NOT NULL DEFAULT 'staff' CHECK (author_kind IN ('staff', 'client', 'system')),
  author_id uuid DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_ticket_events ON public.ticket_events (ticket_id, created_at);

CREATE OR REPLACE FUNCTION public.ticket_centre(target uuid) RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$ SELECT centre_id FROM public.tickets WHERE id = target $$;
CREATE OR REPLACE FUNCTION public.ticket_company(target uuid) RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$ SELECT company_id FROM public.tickets WHERE id = target $$;
REVOKE ALL ON FUNCTION public.ticket_centre(uuid), public.ticket_company(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.ticket_centre(uuid), public.ticket_company(uuid) TO authenticated;

ALTER TABLE public.ticket_categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone signed in reads categories" ON public.ticket_categories FOR SELECT TO authenticated
  USING (public.is_admin() OR public.portal_company() IS NOT NULL);
CREATE POLICY "Helpdesk admins manage categories" ON public.ticket_categories FOR ALL TO authenticated
  USING (public.has_permission('helpdesk.settings.manage')) WITH CHECK (public.has_permission('helpdesk.settings.manage'));
ALTER TABLE public.sla_policies ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed in reads SLA" ON public.sla_policies FOR SELECT TO authenticated
  USING (public.is_admin() OR public.portal_company() IS NOT NULL);
CREATE POLICY "Helpdesk admins manage SLA" ON public.sla_policies FOR ALL TO authenticated
  USING (public.has_permission('helpdesk.settings.manage')) WITH CHECK (public.has_permission('helpdesk.settings.manage'));
ALTER TABLE public.canned_replies ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Ticket staff read canned replies" ON public.canned_replies FOR SELECT TO authenticated USING (public.has_permission('tickets.read'));
CREATE POLICY "Helpdesk admins manage canned replies" ON public.canned_replies FOR ALL TO authenticated
  USING (public.has_permission('helpdesk.settings.manage')) WITH CHECK (public.has_permission('helpdesk.settings.manage'));

ALTER TABLE public.tickets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read tickets" ON public.tickets FOR SELECT TO authenticated
  USING (public.can('tickets.read', centre_id) OR (company_id IS NOT NULL AND company_id = public.portal_company()));
CREATE POLICY "Staff manage tickets" ON public.tickets FOR ALL TO authenticated
  USING (public.can('tickets.manage', centre_id)) WITH CHECK (public.can('tickets.manage', centre_id));
CREATE POLICY "Clients raise tickets" ON public.tickets FOR INSERT TO authenticated
  WITH CHECK (company_id = public.portal_company() AND source = 'portal' AND centre_id = public.company_centre(company_id));
-- Clients may only rate or reopen their own ticket; the column list is enforced by the trigger below.
CREATE POLICY "Clients rate own tickets" ON public.tickets FOR UPDATE TO authenticated
  USING (company_id = public.portal_company()) WITH CHECK (company_id = public.portal_company());

CREATE OR REPLACE FUNCTION public.guard_client_ticket_update() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF public.is_admin() THEN RETURN NEW; END IF;
  IF (NEW.centre_id, NEW.company_id, NEW.category_id, NEW.priority, NEW.subject, NEW.assigned_to, NEW.escalation_level,
      NEW.first_response_due, NEW.resolution_due, NEW.first_responded_at, NEW.source)
     IS DISTINCT FROM
     (OLD.centre_id, OLD.company_id, OLD.category_id, OLD.priority, OLD.subject, OLD.assigned_to, OLD.escalation_level,
      OLD.first_response_due, OLD.resolution_due, OLD.first_responded_at, OLD.source)
     OR (NEW.status IS DISTINCT FROM OLD.status AND NOT (OLD.status IN ('resolved', 'waiting_on_client') AND NEW.status IN ('open', 'closed'))) THEN
    RAISE EXCEPTION 'Clients can only rate, close or reopen tickets' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_ticket_client_guard BEFORE UPDATE ON public.tickets FOR EACH ROW EXECUTE FUNCTION public.guard_client_ticket_update();

ALTER TABLE public.ticket_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff read ticket events" ON public.ticket_events FOR SELECT TO authenticated
  USING (public.can('tickets.read', public.ticket_centre(ticket_id))
    OR (NOT internal AND public.ticket_company(ticket_id) = public.portal_company()));
CREATE POLICY "Staff add ticket events" ON public.ticket_events FOR INSERT TO authenticated
  WITH CHECK (public.can('tickets.manage', public.ticket_centre(ticket_id)) AND author_kind = 'staff');
CREATE POLICY "Clients comment on own tickets" ON public.ticket_events FOR INSERT TO authenticated
  WITH CHECK (public.ticket_company(ticket_id) = public.portal_company() AND author_kind = 'client' AND kind = 'comment' AND NOT internal);

-- 7. Notifications (in-app, per staff user) -------------------------------------------

CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  title text NOT NULL,
  body text,
  link text,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON public.notifications (user_id, created_at DESC);
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own notifications" ON public.notifications FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Mark own notifications read" ON public.notifications FOR UPDATE TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- 8. HRMS ------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.vendors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  kind text NOT NULL DEFAULT 'other' CHECK (kind IN ('housekeeping', 'security', 'maintenance', 'it', 'pantry', 'other')),
  contact_name text,
  phone text,
  email text,
  contract_until date,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.employees (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid UNIQUE REFERENCES auth.users (id) ON DELETE SET NULL,
  name text NOT NULL,
  email text,
  phone text,
  centre_id uuid REFERENCES public.centres (id) ON DELETE SET NULL,
  job_title text,
  manager_id uuid REFERENCES public.employees (id) ON DELETE SET NULL,
  vendor_id uuid REFERENCES public.vendors (id) ON DELETE SET NULL,
  joined_on date,
  exited_on date,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'exited')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TRIGGER trg_employees_touch BEFORE UPDATE ON public.employees FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- Salary, bank and ID details live apart so only HR can read them.
CREATE TABLE IF NOT EXISTS public.employee_private (
  employee_id uuid PRIMARY KEY REFERENCES public.employees (id) ON DELETE CASCADE,
  monthly_salary numeric(12, 2),
  bank_account text,
  ifsc text CHECK (ifsc IS NULL OR ifsc ~ '^[A-Z]{4}0[A-Z0-9]{6}$'),
  pan text CHECK (pan IS NULL OR pan ~ '^[A-Z]{5}[0-9]{4}[A-Z]$'),
  aadhaar_last4 text CHECK (aadhaar_last4 IS NULL OR aadhaar_last4 ~ '^[0-9]{4}$'),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION public.employee_centre(target uuid) RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$ SELECT centre_id FROM public.employees WHERE id = target $$;
CREATE OR REPLACE FUNCTION public.my_employee_id() RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$ SELECT id FROM public.employees WHERE user_id = auth.uid() $$;
REVOKE ALL ON FUNCTION public.employee_centre(uuid), public.my_employee_id() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.employee_centre(uuid), public.my_employee_id() TO authenticated;

ALTER TABLE public.employees ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read employees" ON public.employees FOR SELECT TO authenticated
  USING (public.has_permission('hr.read') OR public.can('hr.roster.manage', centre_id) OR user_id = auth.uid());
CREATE POLICY "HR manages employees" ON public.employees FOR ALL TO authenticated
  USING (public.has_permission('hr.manage')) WITH CHECK (public.has_permission('hr.manage'));
ALTER TABLE public.employee_private ENABLE ROW LEVEL SECURITY;
CREATE POLICY "HR reads private details" ON public.employee_private FOR SELECT TO authenticated USING (public.has_permission('hr.read'));
CREATE POLICY "HR manages private details" ON public.employee_private FOR ALL TO authenticated
  USING (public.has_permission('hr.manage')) WITH CHECK (public.has_permission('hr.manage'));

CREATE TABLE IF NOT EXISTS public.attendance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid NOT NULL REFERENCES public.employees (id) ON DELETE CASCADE,
  centre_id uuid REFERENCES public.centres (id) ON DELETE SET NULL,
  day date NOT NULL,
  check_in timestamptz NOT NULL DEFAULT now(),
  check_out timestamptz,
  method text NOT NULL DEFAULT 'app' CHECK (method IN ('app', 'geo', 'qr', 'manual')),
  is_late boolean NOT NULL DEFAULT false,
  note text,
  UNIQUE (employee_id, day)
);
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read attendance" ON public.attendance FOR SELECT TO authenticated
  USING (public.has_permission('hr.read') OR public.can('hr.roster.manage', centre_id) OR employee_id = public.my_employee_id());
CREATE POLICY "Staff check in themselves" ON public.attendance FOR INSERT TO authenticated
  WITH CHECK ((employee_id = public.my_employee_id() AND method <> 'manual') OR public.has_permission('hr.manage'));
CREATE POLICY "Staff check out themselves" ON public.attendance FOR UPDATE TO authenticated
  USING (employee_id = public.my_employee_id() OR public.has_permission('hr.manage'))
  WITH CHECK (employee_id = public.my_employee_id() OR public.has_permission('hr.manage'));

CREATE TABLE IF NOT EXISTS public.shifts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  centre_id uuid NOT NULL REFERENCES public.centres (id) ON DELETE CASCADE,
  name text NOT NULL,
  starts_at time NOT NULL,
  ends_at time NOT NULL
);
CREATE TABLE IF NOT EXISTS public.roster_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shift_id uuid NOT NULL REFERENCES public.shifts (id) ON DELETE CASCADE,
  employee_id uuid NOT NULL REFERENCES public.employees (id) ON DELETE CASCADE,
  day date NOT NULL,
  UNIQUE (employee_id, day)
);
CREATE OR REPLACE FUNCTION public.shift_centre(target uuid) RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$ SELECT centre_id FROM public.shifts WHERE id = target $$;
REVOKE ALL ON FUNCTION public.shift_centre(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.shift_centre(uuid) TO authenticated;
ALTER TABLE public.shifts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff read shifts in scope" ON public.shifts FOR SELECT TO authenticated
  USING (public.is_admin() AND public.can_access_centre(centre_id));
CREATE POLICY "Roster managers manage shifts" ON public.shifts FOR ALL TO authenticated
  USING (public.can('hr.roster.manage', centre_id)) WITH CHECK (public.can('hr.roster.manage', centre_id));
ALTER TABLE public.roster_assignments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read rosters" ON public.roster_assignments FOR SELECT TO authenticated
  USING ((public.is_admin() AND public.can_access_centre(public.shift_centre(shift_id))) OR employee_id = public.my_employee_id());
CREATE POLICY "Roster managers assign" ON public.roster_assignments FOR ALL TO authenticated
  USING (public.can('hr.roster.manage', public.shift_centre(shift_id)))
  WITH CHECK (public.can('hr.roster.manage', public.shift_centre(shift_id)));

CREATE TABLE IF NOT EXISTS public.leave_types (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  days_per_year numeric(5, 1) NOT NULL DEFAULT 12,
  is_paid boolean NOT NULL DEFAULT true
);
INSERT INTO public.leave_types (name, days_per_year, is_paid) VALUES
  ('Casual leave', 12, true), ('Sick leave', 6, true), ('Unpaid leave', 0, false)
ON CONFLICT (name) DO NOTHING;
CREATE TABLE IF NOT EXISTS public.holidays (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  city_id uuid REFERENCES public.cities (id) ON DELETE CASCADE,
  day date NOT NULL,
  name text NOT NULL,
  UNIQUE NULLS NOT DISTINCT (city_id, day)
);
CREATE TABLE IF NOT EXISTS public.leave_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid NOT NULL REFERENCES public.employees (id) ON DELETE CASCADE,
  leave_type_id uuid NOT NULL REFERENCES public.leave_types (id) ON DELETE RESTRICT,
  starts_on date NOT NULL,
  ends_on date NOT NULL,
  days numeric(5, 1) NOT NULL CHECK (days > 0),
  reason text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'cancelled')),
  decided_by uuid,
  decided_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (ends_on >= starts_on)
);
ALTER TABLE public.leave_types ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff read leave types" ON public.leave_types FOR SELECT TO authenticated USING (public.is_admin());
CREATE POLICY "HR manages leave types" ON public.leave_types FOR ALL TO authenticated
  USING (public.has_permission('hr.manage')) WITH CHECK (public.has_permission('hr.manage'));
ALTER TABLE public.holidays ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff read holidays" ON public.holidays FOR SELECT TO authenticated USING (public.is_admin());
CREATE POLICY "HR manages holidays" ON public.holidays FOR ALL TO authenticated
  USING (public.has_permission('hr.manage')) WITH CHECK (public.has_permission('hr.manage'));
ALTER TABLE public.leave_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read leave" ON public.leave_requests FOR SELECT TO authenticated
  USING (employee_id = public.my_employee_id() OR public.has_permission('hr.read')
    OR public.can('leave.approve', public.employee_centre(employee_id)));
CREATE POLICY "Apply for own leave" ON public.leave_requests FOR INSERT TO authenticated
  WITH CHECK ((employee_id = public.my_employee_id() AND status = 'pending') OR public.has_permission('hr.manage'));
CREATE POLICY "Approvers decide leave" ON public.leave_requests FOR UPDATE TO authenticated
  USING (public.can('leave.approve', public.employee_centre(employee_id)) OR public.has_permission('hr.manage')
    OR (employee_id = public.my_employee_id() AND status = 'pending'))
  WITH CHECK (public.can('leave.approve', public.employee_centre(employee_id)) OR public.has_permission('hr.manage')
    OR (employee_id = public.my_employee_id() AND status = 'cancelled'));

-- 9. Facilities and checklists --------------------------------------------------------

ALTER TABLE public.vendors ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read vendors" ON public.vendors FOR SELECT TO authenticated
  USING (public.has_permission('facilities.read') OR public.has_permission('hr.read'));
CREATE POLICY "Manage vendors" ON public.vendors FOR ALL TO authenticated
  USING (public.has_permission('facilities.manage')) WITH CHECK (public.has_permission('facilities.manage'));

CREATE TABLE IF NOT EXISTS public.assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  centre_id uuid NOT NULL REFERENCES public.centres (id) ON DELETE CASCADE,
  name text NOT NULL,
  category text NOT NULL DEFAULT 'other' CHECK (category IN ('ac', 'it', 'network', 'furniture', 'electrical', 'kitchen', 'other')),
  serial_no text,
  purchased_on date,
  vendor_id uuid REFERENCES public.vendors (id) ON DELETE SET NULL,
  amc_until date,
  service_every_days int,
  next_service_on date,
  issued_to uuid REFERENCES public.employees (id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'working' CHECK (status IN ('working', 'needs_repair', 'retired')),
  notes text
);
CREATE TABLE IF NOT EXISTS public.maintenance_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  centre_id uuid NOT NULL REFERENCES public.centres (id) ON DELETE CASCADE,
  asset_id uuid REFERENCES public.assets (id) ON DELETE SET NULL,
  vendor_id uuid REFERENCES public.vendors (id) ON DELETE SET NULL,
  title text NOT NULL,
  due_on date NOT NULL,
  done_on date,
  cost numeric(12, 2),
  notes text
);
CREATE TABLE IF NOT EXISTS public.consumables (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  centre_id uuid NOT NULL REFERENCES public.centres (id) ON DELETE CASCADE,
  name text NOT NULL,
  unit text NOT NULL DEFAULT 'pcs',
  quantity numeric(10, 2) NOT NULL DEFAULT 0,
  reorder_level numeric(10, 2) NOT NULL DEFAULT 0,
  UNIQUE (centre_id, name)
);
CREATE TABLE IF NOT EXISTS public.checklists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  centre_id uuid NOT NULL REFERENCES public.centres (id) ON DELETE CASCADE,
  name text NOT NULL,
  frequency text NOT NULL DEFAULT 'daily' CHECK (frequency IN ('daily', 'weekly')),
  due_by time NOT NULL DEFAULT '10:00',
  items text[] NOT NULL,
  needs_photo boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true
);
CREATE TABLE IF NOT EXISTS public.checklist_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  checklist_id uuid NOT NULL REFERENCES public.checklists (id) ON DELETE CASCADE,
  day date NOT NULL,
  done_items text[] NOT NULL DEFAULT '{}',
  photo_path text,
  completed_by uuid DEFAULT auth.uid(),
  completed_at timestamptz,
  UNIQUE (checklist_id, day)
);
CREATE OR REPLACE FUNCTION public.checklist_centre(target uuid) RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$ SELECT centre_id FROM public.checklists WHERE id = target $$;
REVOKE ALL ON FUNCTION public.checklist_centre(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.checklist_centre(uuid) TO authenticated;

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['assets', 'maintenance_jobs', 'consumables'] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format($p$CREATE POLICY "Read %1$s in scope" ON public.%1$I FOR SELECT TO authenticated USING (public.can('facilities.read', centre_id) OR public.can('facilities.manage', centre_id))$p$, t);
    EXECUTE format($p$CREATE POLICY "Manage %1$s in scope" ON public.%1$I FOR ALL TO authenticated USING (public.can('facilities.manage', centre_id)) WITH CHECK (public.can('facilities.manage', centre_id))$p$, t);
  END LOOP;
END $$;
ALTER TABLE public.checklists ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read checklists in scope" ON public.checklists FOR SELECT TO authenticated
  USING (public.can('checklists.run', centre_id) OR public.can('facilities.manage', centre_id));
CREATE POLICY "Manage checklists" ON public.checklists FOR ALL TO authenticated
  USING (public.can('facilities.manage', centre_id)) WITH CHECK (public.can('facilities.manage', centre_id));
ALTER TABLE public.checklist_runs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read checklist runs" ON public.checklist_runs FOR SELECT TO authenticated
  USING (public.can('checklists.run', public.checklist_centre(checklist_id)) OR public.can('facilities.manage', public.checklist_centre(checklist_id)));
CREATE POLICY "Run checklists" ON public.checklist_runs FOR ALL TO authenticated
  USING (public.can('checklists.run', public.checklist_centre(checklist_id)))
  WITH CHECK (public.can('checklists.run', public.checklist_centre(checklist_id)));

-- 10. Bookings, visitors, community -------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  centre_id uuid NOT NULL REFERENCES public.centres (id) ON DELETE CASCADE,
  inventory_unit_id uuid REFERENCES public.inventory_units (id) ON DELETE CASCADE,
  kind text NOT NULL DEFAULT 'room' CHECK (kind IN ('room', 'day_pass')),
  company_id uuid REFERENCES public.companies (id) ON DELETE SET NULL,
  guest_name text,
  guest_phone text,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  credits_hours numeric(6, 2) NOT NULL DEFAULT 0,
  amount numeric(12, 2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'cancelled', 'completed')),
  invoice_id uuid REFERENCES public.invoices (id) ON DELETE SET NULL, -- set once billed as an add-on
  created_by uuid DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (ends_at > starts_at),
  CHECK (kind = 'day_pass' OR inventory_unit_id IS NOT NULL),
  CONSTRAINT bookings_no_overlap EXCLUDE USING gist (inventory_unit_id WITH =, tstzrange(starts_at, ends_at) WITH &&)
    WHERE (status <> 'cancelled' AND inventory_unit_id IS NOT NULL)
);
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read bookings" ON public.bookings FOR SELECT TO authenticated
  USING (public.can('bookings.manage', centre_id) OR (company_id IS NOT NULL AND company_id = public.portal_company()));
CREATE POLICY "Staff manage bookings" ON public.bookings FOR ALL TO authenticated
  USING (public.can('bookings.manage', centre_id)) WITH CHECK (public.can('bookings.manage', centre_id));
CREATE POLICY "Clients book rooms at their centre" ON public.bookings FOR INSERT TO authenticated
  WITH CHECK (company_id = public.portal_company() AND centre_id = public.company_centre(company_id) AND kind = 'room' AND amount = 0);
CREATE POLICY "Clients cancel own bookings" ON public.bookings FOR UPDATE TO authenticated
  USING (company_id = public.portal_company() AND starts_at > now())
  WITH CHECK (company_id = public.portal_company() AND status = 'cancelled');

-- Portal users need to see which rooms exist at their centre to book them.
CREATE POLICY "Clients see rooms at their centre" ON public.inventory_units FOR SELECT TO authenticated
  USING (kind IN ('meeting_room', 'conference_hall') AND centre_id = public.company_centre(public.portal_company()));

CREATE TABLE IF NOT EXISTS public.visitors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  centre_id uuid NOT NULL REFERENCES public.centres (id) ON DELETE CASCADE,
  company_id uuid REFERENCES public.companies (id) ON DELETE SET NULL,
  kind text NOT NULL DEFAULT 'visitor' CHECK (kind IN ('visitor', 'delivery')),
  name text NOT NULL,
  phone text,
  host_name text,
  host_email text,
  expected_at timestamptz,
  checked_in_at timestamptz,
  checked_out_at timestamptz,
  pass_code text NOT NULL DEFAULT upper(substr(md5(gen_random_uuid()::text), 1, 6)),
  notes text,
  created_by uuid DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_visitors_day ON public.visitors (centre_id, expected_at);
ALTER TABLE public.visitors ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read visitors" ON public.visitors FOR SELECT TO authenticated
  USING (public.can('visitors.manage', centre_id) OR (company_id IS NOT NULL AND company_id = public.portal_company()));
CREATE POLICY "Front desk manages visitors" ON public.visitors FOR ALL TO authenticated
  USING (public.can('visitors.manage', centre_id)) WITH CHECK (public.can('visitors.manage', centre_id));
CREATE POLICY "Clients pre-register visitors" ON public.visitors FOR INSERT TO authenticated
  WITH CHECK (company_id = public.portal_company() AND centre_id = public.company_centre(company_id) AND checked_in_at IS NULL);

CREATE TABLE IF NOT EXISTS public.announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  centre_id uuid REFERENCES public.centres (id) ON DELETE CASCADE,
  title text NOT NULL,
  body text NOT NULL,
  published_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid DEFAULT auth.uid()
);
CREATE TABLE IF NOT EXISTS public.events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  centre_id uuid REFERENCES public.centres (id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  starts_at timestamptz NOT NULL,
  capacity int,
  created_by uuid DEFAULT auth.uid()
);
CREATE TABLE IF NOT EXISTS public.event_rsvps (
  event_id uuid NOT NULL REFERENCES public.events (id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (event_id, user_id)
);
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read announcements" ON public.announcements FOR SELECT TO authenticated
  USING (public.is_admin() OR (public.portal_company() IS NOT NULL
    AND (centre_id IS NULL OR centre_id = public.company_centre(public.portal_company()))));
CREATE POLICY "Community managers post" ON public.announcements FOR ALL TO authenticated
  USING (public.can('community.manage', centre_id)) WITH CHECK (public.can('community.manage', centre_id));
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read events" ON public.events FOR SELECT TO authenticated
  USING (public.is_admin() OR (public.portal_company() IS NOT NULL
    AND (centre_id IS NULL OR centre_id = public.company_centre(public.portal_company()))));
CREATE POLICY "Community managers manage events" ON public.events FOR ALL TO authenticated
  USING (public.can('community.manage', centre_id)) WITH CHECK (public.can('community.manage', centre_id));
ALTER TABLE public.event_rsvps ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read RSVPs" ON public.event_rsvps FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.has_permission('community.manage'));
CREATE POLICY "RSVP for yourself" ON public.event_rsvps FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "Cancel own RSVP" ON public.event_rsvps FOR DELETE TO authenticated USING (user_id = auth.uid());

-- 11. Automation and compliance ---------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.automation_rules (
  key text PRIMARY KEY,
  name text NOT NULL,
  description text NOT NULL,
  enabled boolean NOT NULL DEFAULT false,
  params jsonb NOT NULL DEFAULT '{}',
  last_run_at timestamptz,
  last_result text
);
INSERT INTO public.automation_rules (key, name, description, enabled, params) VALUES
  ('invoice_reminders', 'Invoice reminders', 'Email clients before the due date, on it, and 3, 7 and 15 days after.', true, '{"days": [-3, 0, 3, 7, 15]}'),
  ('overdue_task', 'Overdue invoice alert', 'Invoice 7 days overdue: alert the city manager.', true, '{"days": 7}'),
  ('renewal_alerts', 'Renewal alerts', 'Contracts ending in 60, 30 and 7 days: alert sales and the centre manager.', true, '{"days": [60, 30, 7]}'),
  ('sla_escalation', 'SLA escalation', 'Warn before a ticket breaches its SLA, escalate one level after.', true, '{"warn_pct": 80}'),
  ('lead_reassign', 'Stale lead alert', 'Lead untouched for 24 hours: alert the owner.', true, '{"hours": 24}'),
  ('document_expiry', 'Document expiry', 'Client document expires in 30 days: ask the client for a new one.', true, '{"days": 30}'),
  ('missed_checklists', 'Missed checklists', 'Checklist not done by its due time: alert the centre manager.', true, '{}'),
  ('late_fee', 'Late fee', 'Add a late fee line to the next invoice for invoices paid late.', false, '{}')
ON CONFLICT (key) DO NOTHING;
ALTER TABLE public.automation_rules ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff read rules" ON public.automation_rules FOR SELECT TO authenticated USING (public.is_admin());
CREATE POLICY "Automation managers edit rules" ON public.automation_rules FOR UPDATE TO authenticated
  USING (public.has_permission('automation.manage')) WITH CHECK (public.has_permission('automation.manage'));

CREATE TABLE IF NOT EXISTS public.data_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES public.companies (id) ON DELETE SET NULL,
  requester_email text NOT NULL,
  kind text NOT NULL CHECK (kind IN ('export', 'correction', 'deletion', 'consent_withdrawal')),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'done', 'rejected')),
  due_on date NOT NULL DEFAULT (current_date + 30),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.data_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Compliance manages data requests" ON public.data_requests FOR ALL TO authenticated
  USING (public.has_permission('compliance.manage')) WITH CHECK (public.has_permission('compliance.manage'));

-- 12. Audit the new money, document, people and permission tables --------------------------

DO $$
DECLARE t record;
BEGIN
  FOR t IN SELECT * FROM (VALUES
    ('companies', 'id'), ('company_contacts', 'id'), ('company_documents', 'id'), ('portal_users', 'user_id'),
    ('quotes', 'id'), ('contracts', 'id'), ('invoices', 'id'), ('invoice_lines', 'id'), ('payments', 'id'),
    ('credit_notes', 'id'), ('invoice_series', 'fy'), ('employees', 'id'), ('employee_private', 'employee_id'),
    ('leave_requests', 'id'), ('app_settings', 'key'), ('automation_rules', 'key'), ('data_requests', 'id')
  ) AS v(tbl, key) LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_audit ON public.%I', t.tbl);
    EXECUTE format('CREATE TRIGGER trg_audit AFTER INSERT OR UPDATE OR DELETE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.audit_row(%L)', t.tbl, t.key);
  END LOOP;
END $$;

-- 13. Private file storage (Supabase only; skipped where the storage schema doesn't exist) ----

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'storage') THEN
    INSERT INTO storage.buckets (id, name, public) VALUES ('company-documents', 'company-documents', false), ('centre-files', 'centre-files', false)
    ON CONFLICT (id) DO NOTHING;
    -- company-documents/<company_id>/<file>; centre-files/<centre_id>/<file>
    EXECUTE $p$CREATE POLICY "Company files read" ON storage.objects FOR SELECT TO authenticated USING (
      bucket_id = 'company-documents' AND (
        public.can('crm.company.read', public.company_centre(((storage.foldername(name))[1])::uuid))
        OR ((storage.foldername(name))[1])::uuid = public.portal_company()))$p$;
    EXECUTE $p$CREATE POLICY "Company files write" ON storage.objects FOR INSERT TO authenticated WITH CHECK (
      bucket_id = 'company-documents' AND (
        public.can('crm.company.manage', public.company_centre(((storage.foldername(name))[1])::uuid))
        OR (((storage.foldername(name))[1])::uuid = public.portal_company() AND public.is_portal_admin())))$p$;
    EXECUTE $p$CREATE POLICY "Centre files read" ON storage.objects FOR SELECT TO authenticated USING (
      bucket_id = 'centre-files' AND public.is_admin() AND public.can_access_centre(((storage.foldername(name))[1])::uuid))$p$;
    EXECUTE $p$CREATE POLICY "Centre files write" ON storage.objects FOR INSERT TO authenticated WITH CHECK (
      bucket_id = 'centre-files' AND public.can('checklists.run', ((storage.foldername(name))[1])::uuid))$p$;
  END IF;
END $$;
