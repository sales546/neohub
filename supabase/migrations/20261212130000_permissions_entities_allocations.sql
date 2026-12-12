-- NeoHub OS phase 0.5: permission catalogue, legal entities and GST registrations,
-- inventory allocations with history, and an append-only audit log.
-- Single tenant (NeoHub only): no organisation_id.

-- 1. Permission catalogue ------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.permissions (
  key text PRIMARY KEY,
  description text NOT NULL
);

CREATE TABLE IF NOT EXISTS public.role_permissions (
  role text NOT NULL,
  permission text NOT NULL REFERENCES public.permissions(key) ON DELETE CASCADE,
  PRIMARY KEY (role, permission)
);

INSERT INTO public.permissions (key, description) VALUES
  ('locations.city.manage', 'Add and edit cities'),
  ('locations.centre.create', 'Add and remove centres'),
  ('locations.centre.update', 'Edit centre details in scope'),
  ('locations.inventory.manage', 'Add and edit desks, cabins and rooms in scope'),
  ('inventory.allocation.manage', 'Allocate inventory to clients in scope'),
  ('finance.entity.manage', 'Manage legal entities and GST registrations'),
  ('crm.lead.read', 'Read leads'),
  ('crm.lead.update', 'Update lead status'),
  ('content.blog.manage', 'Manage blog posts and categories'),
  ('content.testimonial.manage', 'Manage testimonials'),
  ('content.seo.manage', 'Use SEO tools and snapshots'),
  ('staff.manage', 'Manage staff, roles and scopes'),
  ('audit.read', 'Read the audit log')
ON CONFLICT (key) DO UPDATE SET description = EXCLUDED.description;

INSERT INTO public.role_permissions (role, permission)
SELECT r.role, p.key
FROM (VALUES ('admin'), ('owner')) AS r(role)
CROSS JOIN public.permissions p
ON CONFLICT DO NOTHING;

INSERT INTO public.role_permissions (role, permission) VALUES
  ('city_manager', 'locations.centre.update'),
  ('city_manager', 'locations.inventory.manage'),
  ('city_manager', 'inventory.allocation.manage'),
  ('city_manager', 'crm.lead.read'),
  ('city_manager', 'crm.lead.update'),
  ('centre_manager', 'locations.inventory.manage'),
  ('centre_manager', 'inventory.allocation.manage'),
  ('centre_manager', 'crm.lead.read'),
  ('centre_manager', 'crm.lead.update'),
  ('sales', 'crm.lead.read'),
  ('sales', 'crm.lead.update'),
  ('editor', 'content.blog.manage'),
  ('editor', 'content.testimonial.manage'),
  ('editor', 'content.seo.manage')
ON CONFLICT DO NOTHING;

CREATE OR REPLACE FUNCTION public.has_permission(perm text)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_users au
    JOIN public.role_permissions rp ON rp.role = au.role
    WHERE au.user_id = auth.uid() AND rp.permission = perm
  );
$$;

REVOKE ALL ON FUNCTION public.has_permission(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_permission(text) TO authenticated;

ALTER TABLE public.permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.role_permissions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Staff read permissions" ON public.permissions;
CREATE POLICY "Staff read permissions" ON public.permissions
  FOR SELECT TO authenticated USING (public.is_admin());
DROP POLICY IF EXISTS "Staff read role permissions" ON public.role_permissions;
CREATE POLICY "Staff read role permissions" ON public.role_permissions
  FOR SELECT TO authenticated USING (public.is_admin());
DROP POLICY IF EXISTS "Staff managers edit role permissions" ON public.role_permissions;
CREATE POLICY "Staff managers edit role permissions" ON public.role_permissions
  FOR ALL TO authenticated
  USING (public.has_permission('staff.manage')) WITH CHECK (public.has_permission('staff.manage'));

-- 2. Replace role-name and is_admin() checks with permissions -------------------

-- Phase 0 helper kept for existing callers, now permission-based.
CREATE OR REPLACE FUNCTION public.can_manage_centre(target uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT public.has_permission('locations.inventory.manage') AND public.can_access_centre(target);
$$;

DROP POLICY IF EXISTS "Owners manage cities" ON public.cities;
DROP POLICY IF EXISTS "City managers manage cities" ON public.cities;
CREATE POLICY "Permitted staff manage cities" ON public.cities
  FOR ALL TO authenticated
  USING (public.has_permission('locations.city.manage'))
  WITH CHECK (public.has_permission('locations.city.manage'));

DROP POLICY IF EXISTS "Owners add or remove centres" ON public.centres;
DROP POLICY IF EXISTS "City managers edit centres" ON public.centres;
CREATE POLICY "Permitted staff add centres" ON public.centres
  FOR INSERT TO authenticated WITH CHECK (public.has_permission('locations.centre.create'));
CREATE POLICY "Permitted staff remove centres" ON public.centres
  FOR DELETE TO authenticated USING (public.has_permission('locations.centre.create'));
CREATE POLICY "Permitted staff edit centres in scope" ON public.centres
  FOR UPDATE TO authenticated
  USING (public.has_permission('locations.centre.update') AND public.can_access_centre(id))
  WITH CHECK (public.has_permission('locations.centre.update') AND public.can_access_city(city_id));

DROP POLICY IF EXISTS "Owners manage scopes" ON public.staff_scopes;
CREATE POLICY "Staff managers manage scopes" ON public.staff_scopes
  FOR ALL TO authenticated
  USING (public.has_permission('staff.manage')) WITH CHECK (public.has_permission('staff.manage'));

DROP POLICY IF EXISTS "Admins read admin_users" ON public.admin_users;
CREATE POLICY "Staff managers read staff" ON public.admin_users
  FOR SELECT TO authenticated USING (public.has_permission('staff.manage'));

DROP POLICY IF EXISTS "Admins manage leads" ON public.leads;
CREATE POLICY "Permitted staff read leads" ON public.leads
  FOR SELECT TO authenticated USING (public.has_permission('crm.lead.read'));
CREATE POLICY "Permitted staff update leads" ON public.leads
  FOR UPDATE TO authenticated
  USING (public.has_permission('crm.lead.update')) WITH CHECK (public.has_permission('crm.lead.update'));

DROP POLICY IF EXISTS "Admins manage testimonials" ON public.testimonials;
CREATE POLICY "Permitted staff manage testimonials" ON public.testimonials
  FOR ALL TO authenticated
  USING (public.has_permission('content.testimonial.manage'))
  WITH CHECK (public.has_permission('content.testimonial.manage'));

DROP POLICY IF EXISTS "Admins manage blog_post" ON public.blog_post;
CREATE POLICY "Permitted staff manage blog_post" ON public.blog_post
  FOR ALL TO authenticated
  USING (public.has_permission('content.blog.manage'))
  WITH CHECK (public.has_permission('content.blog.manage'));

DROP POLICY IF EXISTS "Admins manage blog_category" ON public.blog_category;
CREATE POLICY "Permitted staff manage blog_category" ON public.blog_category
  FOR ALL TO authenticated
  USING (public.has_permission('content.blog.manage'))
  WITH CHECK (public.has_permission('content.blog.manage'));

DROP POLICY IF EXISTS "Admins manage seo_snapshots" ON public.seo_snapshots;
CREATE POLICY "Permitted staff manage seo_snapshots" ON public.seo_snapshots
  FOR ALL TO authenticated
  USING (public.has_permission('content.seo.manage'))
  WITH CHECK (public.has_permission('content.seo.manage'));

-- 3. Legal entities and GST registrations ---------------------------------------
-- A city is geography, a centre is a location, a GST registration is tax structure.

CREATE TABLE IF NOT EXISTS public.legal_entities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  pan text CHECK (pan IS NULL OR pan ~ '^[A-Z]{5}[0-9]{4}[A-Z]$'),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.gst_registrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  legal_entity_id uuid NOT NULL REFERENCES public.legal_entities(id) ON DELETE RESTRICT,
  gstin text NOT NULL UNIQUE CHECK (gstin ~ '^[0-9]{2}[A-Z0-9]{13}$'),
  state text NOT NULL,
  state_code text GENERATED ALWAYS AS (left(gstin, 2)) STORED,
  registered_address text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_gst_registrations_entity ON public.gst_registrations (legal_entity_id);

ALTER TABLE public.centres
  ADD COLUMN IF NOT EXISTS gst_registration_id uuid REFERENCES public.gst_registrations(id) ON DELETE RESTRICT;

-- Move any GST data Phase 0 stored on cities, then drop those columns.
DO $$
DECLARE c record; entity uuid; reg uuid;
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'cities' AND column_name = 'gstin') THEN
    FOR c IN EXECUTE 'SELECT id, name, state, gstin, legal_entity_name FROM public.cities WHERE gstin IS NOT NULL' LOOP
      INSERT INTO public.legal_entities (name) VALUES (coalesce(c.legal_entity_name, 'NeoHub (' || c.name || ')'))
        ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name RETURNING id INTO entity;
      INSERT INTO public.gst_registrations (legal_entity_id, gstin, state) VALUES (entity, c.gstin, c.state)
        ON CONFLICT (gstin) DO UPDATE SET state = EXCLUDED.state RETURNING id INTO reg;
      UPDATE public.centres SET gst_registration_id = reg WHERE city_id = c.id AND gst_registration_id IS NULL;
    END LOOP;
    ALTER TABLE public.cities DROP COLUMN gstin;
    ALTER TABLE public.cities DROP COLUMN IF EXISTS legal_entity_name;
  END IF;
END $$;

DROP TRIGGER IF EXISTS trg_legal_entities_updated ON public.legal_entities;
CREATE TRIGGER trg_legal_entities_updated BEFORE UPDATE ON public.legal_entities
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
DROP TRIGGER IF EXISTS trg_gst_registrations_updated ON public.gst_registrations;
CREATE TRIGGER trg_gst_registrations_updated BEFORE UPDATE ON public.gst_registrations
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

ALTER TABLE public.legal_entities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gst_registrations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Staff read legal entities" ON public.legal_entities;
CREATE POLICY "Staff read legal entities" ON public.legal_entities
  FOR SELECT TO authenticated USING (public.is_admin());
DROP POLICY IF EXISTS "Finance owners manage legal entities" ON public.legal_entities;
CREATE POLICY "Finance owners manage legal entities" ON public.legal_entities
  FOR ALL TO authenticated
  USING (public.has_permission('finance.entity.manage')) WITH CHECK (public.has_permission('finance.entity.manage'));

DROP POLICY IF EXISTS "Staff read GST registrations" ON public.gst_registrations;
CREATE POLICY "Staff read GST registrations" ON public.gst_registrations
  FOR SELECT TO authenticated USING (public.is_admin());
DROP POLICY IF EXISTS "Finance owners manage GST registrations" ON public.gst_registrations;
CREATE POLICY "Finance owners manage GST registrations" ON public.gst_registrations
  FOR ALL TO authenticated
  USING (public.has_permission('finance.entity.manage')) WITH CHECK (public.has_permission('finance.entity.manage'));

-- 4. Inventory allocations with history -----------------------------------------
-- Occupancy now comes from active allocations; unit status only marks blocked/maintenance.

CREATE SCHEMA IF NOT EXISTS extensions;
CREATE EXTENSION IF NOT EXISTS btree_gist WITH SCHEMA extensions;

UPDATE public.inventory_units SET status = 'available' WHERE status IN ('reserved', 'occupied');
ALTER TABLE public.inventory_units DROP CONSTRAINT IF EXISTS inventory_units_status_check;
ALTER TABLE public.inventory_units
  ADD CONSTRAINT inventory_units_status_check CHECK (status IN ('available', 'blocked', 'maintenance'));

CREATE TABLE IF NOT EXISTS public.inventory_allocations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  inventory_unit_id uuid NOT NULL REFERENCES public.inventory_units(id) ON DELETE RESTRICT,
  -- shortcut: client stored as a name until Phase 1A adds companies; then add company_id and backfill.
  client_name text NOT NULL CHECK (length(trim(client_name)) > 0),
  seats integer NOT NULL DEFAULT 1 CHECK (seats > 0),
  starts_on date NOT NULL,
  ends_on date CHECK (ends_on IS NULL OR ends_on >= starts_on),
  monthly_rate numeric(12, 2) CHECK (monthly_rate IS NULL OR monthly_rate >= 0),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'ended', 'cancelled')),
  release_reason text,
  created_by uuid DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  -- The same unit can never have two overlapping live allocations.
  CONSTRAINT inventory_allocations_no_overlap EXCLUDE USING gist (
    inventory_unit_id WITH =,
    daterange(starts_on, ends_on, '[]') WITH &&
  ) WHERE (status <> 'cancelled')
);

CREATE INDEX IF NOT EXISTS idx_allocations_unit ON public.inventory_allocations (inventory_unit_id);

DROP TRIGGER IF EXISTS trg_allocations_updated ON public.inventory_allocations;
CREATE TRIGGER trg_allocations_updated BEFORE UPDATE ON public.inventory_allocations
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE OR REPLACE FUNCTION public.unit_centre(unit uuid)
RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT centre_id FROM public.inventory_units WHERE id = unit;
$$;
REVOKE ALL ON FUNCTION public.unit_centre(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.unit_centre(uuid) TO authenticated;

ALTER TABLE public.inventory_allocations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Staff read allocations in scope" ON public.inventory_allocations;
CREATE POLICY "Staff read allocations in scope" ON public.inventory_allocations
  FOR SELECT TO authenticated USING (public.can_access_centre(public.unit_centre(inventory_unit_id)));
DROP POLICY IF EXISTS "Permitted staff manage allocations in scope" ON public.inventory_allocations;
CREATE POLICY "Permitted staff manage allocations in scope" ON public.inventory_allocations
  FOR ALL TO authenticated
  USING (public.has_permission('inventory.allocation.manage') AND public.can_access_centre(public.unit_centre(inventory_unit_id)))
  WITH CHECK (public.has_permission('inventory.allocation.manage') AND public.can_access_centre(public.unit_centre(inventory_unit_id)));

-- 5. Append-only audit log ------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.audit_log (
  id bigserial PRIMARY KEY,
  at timestamptz NOT NULL DEFAULT now(),
  actor uuid,
  action text NOT NULL,
  entity text NOT NULL,
  entity_id text,
  before jsonb,
  after jsonb
);

CREATE INDEX IF NOT EXISTS idx_audit_entity ON public.audit_log (entity, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_at ON public.audit_log (at DESC);

CREATE OR REPLACE FUNCTION public.audit_row()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  old_row jsonb := CASE WHEN TG_OP IN ('UPDATE', 'DELETE') THEN to_jsonb(OLD) END;
  new_row jsonb := CASE WHEN TG_OP IN ('INSERT', 'UPDATE') THEN to_jsonb(NEW) END;
BEGIN
  INSERT INTO public.audit_log (actor, action, entity, entity_id, before, after)
  VALUES (auth.uid(), lower(TG_OP), TG_TABLE_NAME, coalesce(new_row, old_row) ->> TG_ARGV[0], old_row, new_row);
  RETURN coalesce(NEW, OLD);
END;
$$;

DO $$
DECLARE t record;
BEGIN
  FOR t IN SELECT * FROM (VALUES
    ('admin_users', 'user_id'), ('staff_scopes', 'id'), ('role_permissions', 'permission'),
    ('cities', 'id'), ('centres', 'id'), ('inventory_units', 'id'), ('inventory_allocations', 'id'),
    ('legal_entities', 'id'), ('gst_registrations', 'id')
  ) AS v(tbl, key) LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_audit ON public.%I', t.tbl);
    EXECUTE format('CREATE TRIGGER trg_audit AFTER INSERT OR UPDATE OR DELETE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.audit_row(%L)', t.tbl, t.key);
  END LOOP;
END $$;

ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.audit_log FROM anon, authenticated;

DROP POLICY IF EXISTS "Auditors read audit log" ON public.audit_log;
CREATE POLICY "Auditors read audit log" ON public.audit_log
  FOR SELECT TO authenticated USING (public.has_permission('audit.read'));
