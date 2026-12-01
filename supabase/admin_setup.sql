-- À exécuter à la main dans l'éditeur SQL de Supabase.
-- Ce fichier n'est volontairement pas une migration.

-- 1. Contrôler qui s'est déclaré admin avec l'ancien système.
--    Un compte inconnu ici doit être traité comme suspect.
SELECT id, email, created_at, last_sign_in_at
FROM auth.users
WHERE raw_user_meta_data ->> 'is_admin' = 'true';

-- 2. Donner le rôle aux seuls comptes de confiance.
--    Remplacer l'adresse, puis retirer les "--".
--    Ne jamais recopier automatiquement l'ancien drapeau : n'importe quel
--    utilisateur a pu se l'attribuer.
--
-- UPDATE auth.users
-- SET raw_app_meta_data =
--   coalesce(raw_app_meta_data, '{}'::jsonb) || '{"is_admin": true}'::jsonb
-- WHERE email = 'adresse-de-l-admin@exemple.fr';

-- 3. Vérifier qu'aucun rendez-vous actif n'en chevauche un autre.
--    La requête doit ne renvoyer aucune ligne avant la migration 002.
SELECT a.id, a.scheduled_at, a.duration_minutes,
       b.id AS autre_id, b.scheduled_at AS autre_debut,
       b.duration_minutes AS autre_duree
FROM public.appointments a
JOIN public.appointments b ON a.id < b.id
WHERE a.status IN ('pending', 'confirmed')
  AND b.status IN ('pending', 'confirmed')
  AND a.scheduled_at < b.scheduled_at + b.duration_minutes * interval '1 minute'
  AND b.scheduled_at < a.scheduled_at + a.duration_minutes * interval '1 minute';

-- 4. Après la migration 002, se déconnecter puis se reconnecter sur le site :
--    le nouveau rôle n'apparaît que dans une nouvelle session.

-- 5. Créneaux restés ouverts alors qu'un rendez-vous actif les occupe, par
--    exemple si les nouvelles fonctions ont tourné avant la migration 002.
--    La requête les liste.
SELECT s.id, s.starts_at, a.id AS rendez_vous
FROM public.appointment_slots s
JOIN public.appointments a
  ON a.status IN ('pending', 'confirmed')
  AND s.starts_at >= a.scheduled_at
  AND s.starts_at < a.scheduled_at + a.duration_minutes * interval '1 minute';

--    Pour les fermer, après avoir relu la liste, retirer les "--".
--
-- DELETE FROM public.appointment_slots s
-- USING public.appointments a
-- WHERE a.status IN ('pending', 'confirmed')
--   AND s.starts_at >= a.scheduled_at
--   AND s.starts_at < a.scheduled_at + a.duration_minutes * interval '1 minute';
