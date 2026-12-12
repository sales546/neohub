-- NeoHub OS phase 0: cities, centres, bookable inventory and city/centre-scoped staff roles.
-- Existing roles keep working: 'admin' = full access (same as 'owner'), 'editor' = content only.

-- 1. Staff roles ------------------------------------------------------------

ALTER TABLE public.admin_users DROP CONSTRAINT IF EXISTS admin_users_role_check;
ALTER TABLE public.admin_users
  ADD CONSTRAINT admin_users_role_check CHECK (role IN (
    'admin', 'owner', 'editor',
    'city_manager', 'centre_manager', 'finance', 'sales', 'front_desk', 'facility', 'hr'
  ));

-- 2. Locations -------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.cities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  state text NOT NULL,
  legal_entity_name text,
  gstin text CHECK (gstin IS NULL OR gstin ~ '^[0-9]{2}[A-Z0-9]{13}$'),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.centres (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  city_id uuid NOT NULL REFERENCES public.cities(id) ON DELETE RESTRICT,
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  address text NOT NULL,
  pincode text,
  phone text,
  hours text,
  is_24h boolean NOT NULL DEFAULT false,
  seat_capacity integer CHECK (seat_capacity IS NULL OR seat_capacity >= 0),
  public_page_path text,
  google_maps_url text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_centres_city ON public.centres (city_id);

CREATE TABLE IF NOT EXISTS public.inventory_units (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  centre_id uuid NOT NULL REFERENCES public.centres(id) ON DELETE RESTRICT,
  kind text NOT NULL CHECK (kind IN ('desk', 'cabin', 'meeting_room', 'conference_hall', 'virtual_office')),
  code text NOT NULL,
  seats integer NOT NULL DEFAULT 1 CHECK (seats >= 0),
  monthly_rate numeric(12, 2) CHECK (monthly_rate IS NULL OR monthly_rate >= 0),
  hourly_rate numeric(12, 2) CHECK (hourly_rate IS NULL OR hourly_rate >= 0),
  status text NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'reserved', 'occupied', 'blocked')),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (centre_id, code)
);

CREATE INDEX IF NOT EXISTS idx_inventory_centre ON public.inventory_units (centre_id);

-- Which cities or centres a non-owner staff member can see. One row = one city OR one centre.
CREATE TABLE IF NOT EXISTS public.staff_scopes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.admin_users(user_id) ON DELETE CASCADE,
  city_id uuid REFERENCES public.cities(id) ON DELETE CASCADE,
  centre_id uuid REFERENCES public.centres(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((city_id IS NULL) <> (centre_id IS NULL))
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_staff_scope ON public.staff_scopes (user_id, coalesce(city_id, centre_id));

CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_cities_updated ON public.cities;
CREATE TRIGGER trg_cities_updated BEFORE UPDATE ON public.cities
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
DROP TRIGGER IF EXISTS trg_centres_updated ON public.centres;
CREATE TRIGGER trg_centres_updated BEFORE UPDATE ON public.centres
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
DROP TRIGGER IF EXISTS trg_inventory_updated ON public.inventory_units;
CREATE TRIGGER trg_inventory_updated BEFORE UPDATE ON public.inventory_units
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- 3. Access helpers (SECURITY DEFINER so policies can read admin_users and staff_scopes) ----

CREATE OR REPLACE FUNCTION public.staff_role()
RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT role FROM public.admin_users WHERE user_id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.is_org_admin()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT coalesce(public.staff_role() IN ('admin', 'owner'), false);
$$;

CREATE OR REPLACE FUNCTION public.can_access_centre(target uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT public.is_org_admin() OR EXISTS (
    SELECT 1
    FROM public.staff_scopes s
    JOIN public.centres c ON c.id = target
    WHERE s.user_id = auth.uid()
      AND (s.centre_id = target OR s.city_id = c.city_id)
  );
$$;

CREATE OR REPLACE FUNCTION public.can_access_city(target uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT public.is_org_admin() OR EXISTS (
    SELECT 1
    FROM public.staff_scopes s
    LEFT JOIN public.centres c ON c.id = s.centre_id
    WHERE s.user_id = auth.uid()
      AND (s.city_id = target OR c.city_id = target)
  );
$$;

-- City managers edit centres in their city; centre managers edit inventory in their centre.
CREATE OR REPLACE FUNCTION public.can_manage_centre(target uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT public.is_org_admin()
    OR (public.staff_role() IN ('city_manager', 'centre_manager') AND public.can_access_centre(target));
$$;

REVOKE ALL ON FUNCTION public.staff_role(), public.is_org_admin(), public.can_access_centre(uuid),
  public.can_access_city(uuid), public.can_manage_centre(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.staff_role(), public.is_org_admin(), public.can_access_centre(uuid),
  public.can_access_city(uuid), public.can_manage_centre(uuid) TO authenticated;

-- 4. Row-level security ----------------------------------------------------

ALTER TABLE public.cities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.centres ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_units ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_scopes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Staff read their cities" ON public.cities;
CREATE POLICY "Staff read their cities" ON public.cities
  FOR SELECT TO authenticated USING (public.can_access_city(id));
DROP POLICY IF EXISTS "Owners manage cities" ON public.cities;
CREATE POLICY "Owners manage cities" ON public.cities
  FOR ALL TO authenticated USING (public.is_org_admin()) WITH CHECK (public.is_org_admin());

DROP POLICY IF EXISTS "Staff read their centres" ON public.centres;
CREATE POLICY "Staff read their centres" ON public.centres
  FOR SELECT TO authenticated USING (public.can_access_centre(id));
DROP POLICY IF EXISTS "Owners add or remove centres" ON public.centres;
CREATE POLICY "Owners add or remove centres" ON public.centres
  FOR ALL TO authenticated USING (public.is_org_admin()) WITH CHECK (public.is_org_admin());
DROP POLICY IF EXISTS "City managers edit centres" ON public.centres;
CREATE POLICY "City managers edit centres" ON public.centres
  FOR UPDATE TO authenticated
  USING (public.staff_role() = 'city_manager' AND public.can_access_centre(id))
  WITH CHECK (public.staff_role() = 'city_manager' AND public.can_access_city(city_id));

DROP POLICY IF EXISTS "Staff read inventory" ON public.inventory_units;
CREATE POLICY "Staff read inventory" ON public.inventory_units
  FOR SELECT TO authenticated USING (public.can_access_centre(centre_id));
DROP POLICY IF EXISTS "Managers edit inventory" ON public.inventory_units;
CREATE POLICY "Managers edit inventory" ON public.inventory_units
  FOR ALL TO authenticated
  USING (public.can_manage_centre(centre_id)) WITH CHECK (public.can_manage_centre(centre_id));

DROP POLICY IF EXISTS "Owners manage scopes" ON public.staff_scopes;
CREATE POLICY "Owners manage scopes" ON public.staff_scopes
  FOR ALL TO authenticated USING (public.is_org_admin()) WITH CHECK (public.is_org_admin());
DROP POLICY IF EXISTS "Staff read own scopes" ON public.staff_scopes;
CREATE POLICY "Staff read own scopes" ON public.staff_scopes
  FOR SELECT TO authenticated USING (user_id = auth.uid());

-- 5. Seed: Lucknow and its three centres (from lib/siteData.js) ------------

INSERT INTO public.cities (name, slug, state)
VALUES ('Lucknow', 'lucknow', 'Uttar Pradesh')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.centres (city_id, name, slug, address, pincode, phone, hours, is_24h, seat_capacity, public_page_path)
SELECT c.id, v.name, v.slug, v.address, '226010', '+91 70004 81286', v.hours, v.is_24h, v.seats, v.page
FROM public.cities c
CROSS JOIN (VALUES
  ('Cyber Heights', 'cyber-heights',
   '2nd Floor, Levana Cyber Heights, TC-212, opposite Indira Gandhi Pratishthan, Vibhuti Khand, Gomti Nagar, Lucknow',
   '9 am–5 pm', false, 130, '/levana-cyber-heights'),
  ('Bhavya Corporate Tower', 'bhavya-corporate-tower',
   '4th Floor, Bhavya Corporate Tower, Vijaipur Colony, Vibhuti Khand, Gomti Nagar, Lucknow',
   'Open 24 hours', true, 500, '/bhavya-corporate-tower'),
  ('Experion', 'experion',
   '6th Floor, Experion, 611, Vibhuti Khand, Gomti Nagar, Lucknow',
   '9 am–10 pm', false, 300, '/experion')
) AS v(name, slug, address, hours, is_24h, seats, page)
WHERE c.slug = 'lucknow'
ON CONFLICT (slug) DO NOTHING;
