-- RC Services - sécurité et intégrité des rendez-vous
--
-- AVANT d'exécuter ce fichier, lire supabase/admin_setup.sql :
-- sans app_metadata.is_admin, plus aucun compte n'a les droits d'administration.
--
-- La contrainte anti-chevauchement échoue (et rien n'est appliqué) si des
-- rendez-vous actifs se chevauchent déjà. La requête de contrôle est dans
-- supabase/admin_setup.sql.

BEGIN;

-- ============================================================
-- RÔLE ADMIN
-- user_metadata est modifiable par l'utilisateur lui-même,
-- app_metadata ne l'est que côté serveur.
-- ============================================================

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SET search_path = ''
AS $$
  SELECT coalesce(auth.jwt() -> 'app_metadata' ->> 'is_admin', '') = 'true'
$$;

DROP POLICY IF EXISTS "Admin write sales" ON public.sales;
CREATE POLICY "Admin write sales" ON public.sales
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admin write gallery" ON public.gallery_images;
CREATE POLICY "Admin write gallery" ON public.gallery_images
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admin write slots" ON public.appointment_slots;
CREATE POLICY "Admin write slots" ON public.appointment_slots
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admin full appointments" ON public.appointments;
CREATE POLICY "Admin full appointments" ON public.appointments
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Les demandes publiques passent uniquement par la fonction
-- appointment-request, qui vérifie le captcha.
DROP POLICY IF EXISTS "Public insert appointments" ON public.appointments;

DROP POLICY IF EXISTS "Admin manage sales images" ON storage.objects;
CREATE POLICY "Admin manage sales images" ON storage.objects
  FOR ALL
  USING (bucket_id = 'sales' AND public.is_admin())
  WITH CHECK (bucket_id = 'sales' AND public.is_admin());

DROP POLICY IF EXISTS "Admin manage gallery images" ON storage.objects;
CREATE POLICY "Admin manage gallery images" ON storage.objects
  FOR ALL
  USING (bucket_id = 'gallery' AND public.is_admin())
  WITH CHECK (bucket_id = 'gallery' AND public.is_admin());

-- ============================================================
-- PAS DE DOUBLE RÉSERVATION
-- La base refuse deux rendez-vous actifs qui se chevauchent,
-- même quand deux demandes arrivent au même instant.
-- ============================================================

-- IMMUTABLE est exact ici : on n'ajoute que des minutes,
-- le résultat ne dépend donc pas du fuseau horaire.
CREATE OR REPLACE FUNCTION public.appointment_range(
  starts_at timestamptz,
  duration_minutes integer
)
RETURNS tstzrange
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
  SELECT tstzrange(starts_at, starts_at + duration_minutes * interval '1 minute')
$$;

ALTER TABLE public.appointments
  ADD CONSTRAINT appointments_no_overlap
  EXCLUDE USING gist (
    public.appointment_range(scheduled_at, duration_minutes) WITH &&
  )
  WHERE (status IN ('pending', 'confirmed'));

-- ============================================================
-- CRÉNEAUX
-- Toutes les heures d'un rendez-vous sont retirées ou rouvertes
-- dans la même transaction que le rendez-vous.
-- ============================================================

CREATE OR REPLACE FUNCTION public.sync_appointment_slots()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF TG_OP = 'UPDATE'
    AND OLD.scheduled_at = NEW.scheduled_at
    AND OLD.duration_minutes = NEW.duration_minutes
    AND (OLD.status IN ('pending', 'confirmed'))
      = (NEW.status IN ('pending', 'confirmed'))
  THEN
    RETURN NULL;
  END IF;

  IF TG_OP IN ('UPDATE', 'DELETE') THEN
    IF OLD.status IN ('pending', 'confirmed') THEN
      INSERT INTO public.appointment_slots (starts_at, duration_minutes)
      SELECT hour_start, 60
      FROM generate_series(
        OLD.scheduled_at,
        OLD.scheduled_at + (OLD.duration_minutes - 60) * interval '1 minute',
        interval '1 hour'
      ) AS hour_start
      ON CONFLICT (starts_at) DO NOTHING;
    END IF;
  END IF;

  IF TG_OP IN ('INSERT', 'UPDATE') THEN
    IF NEW.status IN ('pending', 'confirmed') THEN
      DELETE FROM public.appointment_slots
      WHERE starts_at >= NEW.scheduled_at
        AND starts_at < NEW.scheduled_at
          + NEW.duration_minutes * interval '1 minute';
    END IF;
  END IF;

  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS appointments_sync_slots ON public.appointments;
CREATE TRIGGER appointments_sync_slots
  AFTER INSERT OR UPDATE OR DELETE ON public.appointments
  FOR EACH ROW EXECUTE FUNCTION public.sync_appointment_slots();

COMMIT;
