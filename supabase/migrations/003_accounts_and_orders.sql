-- RC Services - comptes clients et commandes
--
-- Nécessite la migration 002 (fonction public.is_admin).
--
-- Règle de base : le navigateur ne fixe jamais un prix, des frais de port,
-- un stock ni un paiement. Les commandes sont créées et payées uniquement
-- par des fonctions réservées au serveur (rôle service_role).

BEGIN;

-- ============================================================
-- PROFILS
-- L'e-mail et le mot de passe restent dans auth.users (Supabase Auth).
-- Le rôle admin n'est pas ici : il reste dans app_metadata.
-- ============================================================

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  first_name text NOT NULL DEFAULT '' CHECK (char_length(first_name) <= 80),
  last_name text NOT NULL DEFAULT '' CHECK (char_length(last_name) <= 80),
  phone text NOT NULL DEFAULT '' CHECK (char_length(phone) <= 40),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Les valeurs trop longues sont coupées : une inscription ne doit pas
-- échouer à cause du profil.
CREATE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles (id, first_name, last_name, phone)
  VALUES (
    NEW.id,
    left(trim(coalesce(NEW.raw_user_meta_data ->> 'first_name', '')), 80),
    left(trim(coalesce(NEW.raw_user_meta_data ->> 'last_name', '')), 80),
    left(trim(coalesce(NEW.raw_user_meta_data ->> 'phone', '')), 40)
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Comptes créés avant cette migration.
INSERT INTO public.profiles (id)
SELECT id FROM auth.users
ON CONFLICT (id) DO NOTHING;

-- ============================================================
-- ADRESSES
-- ============================================================

CREATE TABLE public.addresses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid()
    REFERENCES public.profiles (id) ON DELETE CASCADE,
  recipient_name text NOT NULL
    CHECK (char_length(trim(recipient_name)) BETWEEN 1 AND 160),
  line1 text NOT NULL CHECK (char_length(trim(line1)) BETWEEN 1 AND 200),
  line2 text NOT NULL DEFAULT '' CHECK (char_length(line2) <= 200),
  postal_code text NOT NULL
    CHECK (char_length(trim(postal_code)) BETWEEN 2 AND 12),
  city text NOT NULL CHECK (char_length(trim(city)) BETWEEN 1 AND 100),
  country_code char(2) NOT NULL DEFAULT 'FR'
    CHECK (country_code ~ '^[A-Z]{2}$'),
  phone text NOT NULL CHECK (char_length(trim(phone)) BETWEEN 6 AND 40),
  is_default boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_addresses_user ON public.addresses (user_id);
CREATE UNIQUE INDEX addresses_one_default
  ON public.addresses (user_id) WHERE is_default;

-- ============================================================
-- STOCK DES PIÈCES (table existante "sales")
-- ============================================================

ALTER TABLE public.sales
  ADD COLUMN stock_quantity integer NOT NULL DEFAULT 1
    CHECK (stock_quantity >= 0),
  ADD COLUMN is_shippable boolean NOT NULL DEFAULT false,
  -- Poids du colis, emballage compris : il sert à calculer les frais de port.
  ADD COLUMN weight_grams integer CHECK (weight_grams > 0),
  ADD CONSTRAINT sales_shippable_needs_weight
    CHECK (NOT is_shippable OR weight_grams IS NOT NULL);

UPDATE public.sales SET stock_quantity = 0 WHERE is_sold;

-- is_sold reste utilisé par le site actuel : il suit désormais le stock.
-- Cocher "vendu" met le stock à 0 ; le décocher remet au moins 1.
CREATE FUNCTION public.sync_sale_stock()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.is_sold THEN
      NEW.stock_quantity := 0;
    END IF;
  ELSIF NEW.stock_quantity = OLD.stock_quantity
    AND NEW.is_sold IS DISTINCT FROM OLD.is_sold
  THEN
    NEW.stock_quantity := CASE
      WHEN NEW.is_sold THEN 0
      ELSE greatest(OLD.stock_quantity, 1)
    END;
  END IF;

  NEW.is_sold := NEW.stock_quantity = 0;
  RETURN NEW;
END;
$$;

CREATE TRIGGER sales_sync_stock
  BEFORE INSERT OR UPDATE ON public.sales
  FOR EACH ROW EXECUTE FUNCTION public.sync_sale_stock();

-- ============================================================
-- FRAIS DE PORT
-- Grille par tranche de poids, saisie par l'admin. Sans grille,
-- la livraison est indisponible. Aucun tarif n'est prérempli.
-- ============================================================

CREATE TABLE public.shipping_rates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  carrier text NOT NULL DEFAULT 'chronopost',
  max_weight_grams integer NOT NULL CHECK (max_weight_grams > 0),
  price numeric(10, 2) NOT NULL CHECK (price >= 0),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (carrier, max_weight_grams)
);

-- Renvoie NULL quand aucune tranche ne couvre ce poids.
CREATE FUNCTION public.shipping_fee_for(weight_grams integer)
RETURNS numeric
LANGUAGE sql
STABLE
SET search_path = ''
AS $$
  SELECT r.price
  FROM public.shipping_rates r
  WHERE r.is_active
    AND r.carrier = 'chronopost'
    AND r.max_weight_grams >= shipping_fee_for.weight_grams
  ORDER BY r.max_weight_grams
  LIMIT 1
$$;

-- ============================================================
-- COMMANDES
-- Les coordonnées, l'adresse et les prix sont copiés dans la commande :
-- modifier un profil ou une pièce ne réécrit pas l'historique.
-- Supprimer un compte conserve ses commandes (obligations comptables).
-- ============================================================

CREATE TABLE public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number bigint GENERATED ALWAYS AS IDENTITY (START WITH 1000) UNIQUE,
  user_id uuid REFERENCES public.profiles (id) ON DELETE SET NULL,

  status text NOT NULL DEFAULT 'pending_payment' CHECK (status IN (
    'pending_payment', 'paid', 'preparing', 'ready_for_pickup',
    'shipped', 'completed', 'cancelled'
  )),
  fulfillment_method text NOT NULL
    CHECK (fulfillment_method IN ('pickup', 'delivery')),

  customer_name text NOT NULL,
  customer_email text NOT NULL,
  customer_phone text NOT NULL DEFAULT '',

  ship_recipient_name text,
  ship_line1 text,
  ship_line2 text,
  ship_postal_code text,
  ship_city text,
  ship_country_code char(2),
  ship_phone text,

  items_total numeric(10, 2) NOT NULL CHECK (items_total >= 0),
  shipping_fee numeric(10, 2) NOT NULL DEFAULT 0 CHECK (shipping_fee >= 0),
  total numeric(10, 2) GENERATED ALWAYS AS (items_total + shipping_fee) STORED,
  total_weight_grams integer,

  payment_provider text,
  payment_reference text,
  paid_at timestamptz,
  refunded_at timestamptz,
  -- Passé ce délai, une commande non payée peut libérer son stock.
  expires_at timestamptz NOT NULL DEFAULT now() + interval '60 minutes',

  carrier text,
  tracking_number text,
  tracking_email_sent_at timestamptz,

  shipped_at timestamptz,
  completed_at timestamptz,
  cancelled_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT orders_delivery_has_address CHECK (
    fulfillment_method <> 'delivery' OR (
      ship_recipient_name IS NOT NULL AND ship_line1 IS NOT NULL
      AND ship_postal_code IS NOT NULL AND ship_city IS NOT NULL
      AND ship_country_code IS NOT NULL AND ship_phone IS NOT NULL
    )
  ),
  CONSTRAINT orders_pickup_is_free CHECK (
    fulfillment_method <> 'pickup' OR shipping_fee = 0
  ),
  CONSTRAINT orders_progress_requires_payment CHECK (
    status IN ('pending_payment', 'cancelled') OR paid_at IS NOT NULL
  ),
  CONSTRAINT orders_ready_is_pickup CHECK (
    status <> 'ready_for_pickup' OR fulfillment_method = 'pickup'
  ),
  CONSTRAINT orders_shipped_has_tracking CHECK (
    status <> 'shipped' OR (
      fulfillment_method = 'delivery'
      AND coalesce(trim(carrier), '') <> ''
      AND coalesce(trim(tracking_number), '') <> ''
    )
  )
);

CREATE INDEX idx_orders_user ON public.orders (user_id, created_at DESC);
CREATE INDEX idx_orders_status ON public.orders (status, created_at DESC);
CREATE UNIQUE INDEX orders_payment_reference
  ON public.orders (payment_provider, payment_reference)
  WHERE payment_reference IS NOT NULL;

CREATE TABLE public.order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders (id) ON DELETE CASCADE,
  sale_id uuid REFERENCES public.sales (id) ON DELETE SET NULL,
  title text NOT NULL,
  unit_price numeric(10, 2) NOT NULL CHECK (unit_price >= 0),
  quantity integer NOT NULL CHECK (quantity > 0),
  line_total numeric(10, 2) GENERATED ALWAYS AS (unit_price * quantity) STORED
);

CREATE INDEX idx_order_items_order ON public.order_items (order_id);
CREATE INDEX idx_order_items_sale ON public.order_items (sale_id);

-- ============================================================
-- CYCLE DE VIE D'UNE COMMANDE
-- Une commande annulée ou terminée ne change plus de statut.
-- Une commande expédiée ne peut plus être annulée (c'est un retour).
-- ============================================================

CREATE FUNCTION public.check_order_transition()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF NEW.status = OLD.status THEN
    RETURN NEW;
  END IF;

  IF NOT coalesce(NEW.status = ANY (CASE OLD.status
    WHEN 'pending_payment' THEN ARRAY['paid', 'cancelled']
    WHEN 'paid' THEN
      ARRAY['preparing', 'ready_for_pickup', 'shipped', 'cancelled']
    WHEN 'preparing' THEN ARRAY['ready_for_pickup', 'shipped', 'cancelled']
    WHEN 'ready_for_pickup' THEN ARRAY['completed', 'cancelled']
    WHEN 'shipped' THEN ARRAY['completed']
    ELSE ARRAY[]::text[]
  END), false)
  THEN
    RAISE EXCEPTION 'Changement de statut impossible : % vers %.',
      OLD.status, NEW.status
      USING ERRCODE = 'check_violation';
  END IF;

  IF NEW.status = 'shipped' THEN
    NEW.shipped_at := now();
  ELSIF NEW.status = 'completed' THEN
    NEW.completed_at := now();
  ELSIF NEW.status = 'cancelled' THEN
    NEW.cancelled_at := now();
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER orders_check_transition
  BEFORE UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.check_order_transition();

CREATE FUNCTION public.restock_cancelled_order()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  UPDATE public.sales s
  SET stock_quantity = s.stock_quantity + i.quantity
  FROM public.order_items i
  WHERE i.order_id = NEW.id AND s.id = i.sale_id;
  RETURN NULL;
END;
$$;

CREATE TRIGGER orders_restock
  AFTER UPDATE OF status ON public.orders
  FOR EACH ROW
  WHEN (NEW.status = 'cancelled' AND OLD.status <> 'cancelled')
  EXECUTE FUNCTION public.restock_cancelled_order();

-- ============================================================
-- FONCTIONS RÉSERVÉES AU SERVEUR
-- ============================================================

-- Crée la commande et réserve le stock en une seule transaction.
-- p_items : [{"id": "<uuid de la pièce>", "quantity": 2}, ...]
CREATE FUNCTION public.create_order(
  p_user_id uuid,
  p_items jsonb,
  p_fulfillment_method text,
  p_address_id uuid DEFAULT NULL
)
RETURNS public.orders
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_profile public.profiles;
  v_email text;
  v_address public.addresses;
  v_item record;
  v_sale public.sales;
  v_items_total numeric(10, 2) := 0;
  v_weight integer := 0;
  v_fee numeric(10, 2) := 0;
  v_order public.orders;
BEGIN
  IF p_fulfillment_method IS NULL
    OR p_fulfillment_method NOT IN ('pickup', 'delivery')
  THEN
    RAISE EXCEPTION 'Mode de réception invalide.';
  END IF;

  IF jsonb_typeof(p_items) IS DISTINCT FROM 'array'
    OR jsonb_array_length(p_items) NOT BETWEEN 1 AND 50
  THEN
    RAISE EXCEPTION 'Le panier est vide ou trop grand.';
  END IF;

  IF EXISTS (
    SELECT 1 FROM jsonb_array_elements(p_items) AS e
    WHERE coalesce(e ->> 'quantity', '') !~ '^[1-9][0-9]?$'
      OR e ->> 'id' IS NULL
  ) THEN
    RAISE EXCEPTION 'Quantité ou pièce invalide.';
  END IF;

  -- Ce verrou met en file les commandes simultanées d'un même client.
  SELECT * INTO v_profile
  FROM public.profiles WHERE id = p_user_id FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Compte introuvable.';
  END IF;

  IF v_profile.first_name = '' OR v_profile.last_name = '' THEN
    RAISE EXCEPTION 'Complétez votre prénom et votre nom avant de commander.';
  END IF;

  -- Limite le blocage du stock par des commandes jamais payées.
  IF (
    SELECT count(*) FROM public.orders
    WHERE user_id = p_user_id
      AND status = 'pending_payment'
      AND expires_at > now()
  ) >= 3 THEN
    RAISE EXCEPTION 'Trop de commandes en attente de paiement.';
  END IF;

  SELECT email INTO v_email FROM auth.users WHERE id = p_user_id;

  IF p_fulfillment_method = 'delivery' THEN
    SELECT * INTO v_address
    FROM public.addresses
    WHERE id = p_address_id AND user_id = p_user_id;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Adresse de livraison introuvable.';
    END IF;

    IF v_address.country_code <> 'FR'
      OR v_address.postal_code !~ '^[0-9]{5}$'
      OR v_address.postal_code ~ '^9[78]'
    THEN
      RAISE EXCEPTION 'Livraison limitée à la France métropolitaine.';
    END IF;
  END IF;

  -- Verrouillage des pièces toujours dans le même ordre, pour éviter
  -- que deux commandes se bloquent mutuellement.
  PERFORM 1 FROM public.sales
  WHERE id IN (
    SELECT (e ->> 'id')::uuid FROM jsonb_array_elements(p_items) AS e
  )
  ORDER BY id
  FOR UPDATE;

  FOR v_item IN
    SELECT (e ->> 'id')::uuid AS sale_id,
           sum((e ->> 'quantity')::integer)::integer AS quantity
    FROM jsonb_array_elements(p_items) AS e
    GROUP BY 1
  LOOP
    SELECT * INTO v_sale FROM public.sales WHERE id = v_item.sale_id;

    IF NOT FOUND OR v_sale.price <= 0 THEN
      RAISE EXCEPTION 'Une pièce du panier n''est plus disponible.';
    END IF;

    IF v_sale.stock_quantity < v_item.quantity THEN
      RAISE EXCEPTION 'Stock insuffisant pour "%" (reste %).',
        v_sale.title, v_sale.stock_quantity;
    END IF;

    IF p_fulfillment_method = 'delivery' THEN
      IF NOT v_sale.is_shippable THEN
        RAISE EXCEPTION '"%" ne peut pas être livré : choisissez le retrait.',
          v_sale.title;
      END IF;
      v_weight := v_weight + v_sale.weight_grams * v_item.quantity;
    END IF;

    v_items_total := v_items_total + v_sale.price * v_item.quantity;
  END LOOP;

  IF p_fulfillment_method = 'delivery' THEN
    v_fee := public.shipping_fee_for(v_weight);

    IF v_fee IS NULL THEN
      RAISE EXCEPTION
        'Livraison indisponible pour ce poids : choisissez le retrait.';
    END IF;
  END IF;

  INSERT INTO public.orders (
    user_id, fulfillment_method,
    customer_name, customer_email, customer_phone,
    ship_recipient_name, ship_line1, ship_line2,
    ship_postal_code, ship_city, ship_country_code, ship_phone,
    items_total, shipping_fee, total_weight_grams
  )
  VALUES (
    p_user_id, p_fulfillment_method,
    v_profile.first_name || ' ' || v_profile.last_name,
    v_email, v_profile.phone,
    v_address.recipient_name, v_address.line1, v_address.line2,
    v_address.postal_code, v_address.city, v_address.country_code,
    v_address.phone,
    v_items_total, v_fee,
    CASE WHEN p_fulfillment_method = 'delivery' THEN v_weight END
  )
  RETURNING * INTO v_order;

  INSERT INTO public.order_items (order_id, sale_id, title, unit_price, quantity)
  SELECT v_order.id, s.id, s.title, s.price, requested.quantity
  FROM (
    SELECT (e ->> 'id')::uuid AS sale_id,
           sum((e ->> 'quantity')::integer)::integer AS quantity
    FROM jsonb_array_elements(p_items) AS e
    GROUP BY 1
  ) AS requested
  JOIN public.sales s ON s.id = requested.sale_id;

  UPDATE public.sales s
  SET stock_quantity = s.stock_quantity - i.quantity
  FROM public.order_items i
  WHERE i.order_id = v_order.id AND s.id = i.sale_id;

  RETURN v_order;
END;
$$;

-- À appeler après vérification de la signature du prestataire de paiement.
-- Renvoie 'paid', 'already_paid' (notification répétée) ou
-- 'refund_required' (paiement reçu pour une commande annulée ou déjà payée).
CREATE FUNCTION public.mark_order_paid(
  p_order_id uuid,
  p_provider text,
  p_reference text,
  p_amount numeric
)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_order public.orders;
BEGIN
  IF coalesce(trim(p_provider), '') = ''
    OR coalesce(trim(p_reference), '') = ''
  THEN
    RAISE EXCEPTION 'Référence de paiement manquante.';
  END IF;

  SELECT * INTO v_order
  FROM public.orders WHERE id = p_order_id FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Commande introuvable.';
  END IF;

  IF v_order.payment_provider = p_provider
    AND v_order.payment_reference = p_reference
  THEN
    RETURN CASE
      WHEN v_order.status = 'cancelled' THEN 'refund_required'
      ELSE 'already_paid'
    END;
  END IF;

  IF v_order.paid_at IS NOT NULL THEN
    RETURN 'refund_required';
  END IF;

  IF p_amount IS DISTINCT FROM v_order.total THEN
    RAISE EXCEPTION 'Montant payé différent du total de la commande.';
  END IF;

  UPDATE public.orders
  SET payment_provider = p_provider,
      payment_reference = p_reference,
      paid_at = now(),
      status = CASE
        WHEN status = 'pending_payment' THEN 'paid'
        ELSE status
      END
  WHERE id = p_order_id;

  RETURN CASE
    WHEN v_order.status = 'cancelled' THEN 'refund_required'
    ELSE 'paid'
  END;
END;
$$;

-- Libère le stock des commandes non payées. À planifier côté serveur.
-- La session de paiement doit expirer avant orders.expires_at.
CREATE FUNCTION public.cancel_expired_orders()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_count integer;
BEGIN
  UPDATE public.orders
  SET status = 'cancelled'
  WHERE status = 'pending_payment' AND expires_at <= now();

  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$;

REVOKE ALL ON FUNCTION public.create_order(uuid, jsonb, text, uuid)
  FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.mark_order_paid(uuid, text, text, numeric)
  FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.cancel_expired_orders()
  FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.create_order(uuid, jsonb, text, uuid)
  TO service_role;
GRANT EXECUTE ON FUNCTION public.mark_order_paid(uuid, text, text, numeric)
  TO service_role;
GRANT EXECUTE ON FUNCTION public.cancel_expired_orders() TO service_role;

-- ============================================================
-- UPDATED_AT
-- ============================================================

CREATE TRIGGER profiles_updated_at BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER addresses_updated_at BEFORE UPDATE ON public.addresses
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER shipping_rates_updated_at BEFORE UPDATE ON public.shipping_rates
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER orders_updated_at BEFORE UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- ============================================================
-- DROITS
-- Deux barrières : les droits SQL disent quelles actions et colonnes sont
-- possibles, les politiques RLS disent sur quelles lignes.
-- ============================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shipping_rates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.profiles, public.addresses, public.shipping_rates,
  public.orders, public.order_items
  FROM anon, authenticated;

GRANT ALL ON public.profiles, public.addresses, public.shipping_rates,
  public.orders, public.order_items
  TO service_role;

GRANT SELECT ON public.profiles TO authenticated;
GRANT UPDATE (first_name, last_name, phone)
  ON public.profiles TO authenticated;

CREATE POLICY "Read own profile or admin" ON public.profiles
  FOR SELECT TO authenticated
  USING (id = auth.uid() OR public.is_admin());
CREATE POLICY "Update own profile" ON public.profiles
  FOR UPDATE TO authenticated
  USING (id = auth.uid()) WITH CHECK (id = auth.uid());

-- L'atelier n'a pas besoin du carnet d'adresses : l'adresse utile est
-- copiée dans chaque commande.
GRANT SELECT, INSERT, UPDATE, DELETE ON public.addresses TO authenticated;

CREATE POLICY "Manage own addresses" ON public.addresses
  FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

GRANT SELECT ON public.shipping_rates TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.shipping_rates TO authenticated;

CREATE POLICY "Public read shipping rates" ON public.shipping_rates
  FOR SELECT USING (true);
CREATE POLICY "Admin write shipping rates" ON public.shipping_rates
  FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Aucun droit d'insertion ni de suppression sur les commandes. L'admin ne
-- peut modifier que le suivi : ni les montants, ni le paiement.
GRANT SELECT ON public.orders, public.order_items TO authenticated;
GRANT UPDATE (status, carrier, tracking_number)
  ON public.orders TO authenticated;

CREATE POLICY "Read own orders or admin" ON public.orders
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());
CREATE POLICY "Admin update orders" ON public.orders
  FOR UPDATE TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Read own order items or admin" ON public.order_items
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.orders o
    WHERE o.id = order_items.order_id
      AND (o.user_id = auth.uid() OR public.is_admin())
  ));

COMMIT;
