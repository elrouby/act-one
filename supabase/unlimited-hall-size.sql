BEGIN;

-- Replace only single-column dimension checks, retaining all other constraints.
DO $$
DECLARE
    c RECORD;
BEGIN
    FOR c IN
        SELECT n.nspname, t.relname, pc.conname
        FROM pg_catalog.pg_constraint pc
        JOIN pg_catalog.pg_class t ON t.oid = pc.conrelid
        JOIN pg_catalog.pg_namespace n ON n.oid = t.relnamespace
        JOIN pg_catalog.pg_attribute a
          ON a.attrelid = t.oid
         AND pc.conkey = ARRAY[a.attnum]
        WHERE n.nspname = 'public'
          AND pc.contype = 'c'
          AND (
            (t.relname = 'halls'
                AND a.attname IN ('row_count', 'seats_per_row'))
            OR
            (t.relname = 'seats'
                AND a.attname IN ('row_number', 'seat_number'))
          )
    LOOP
        EXECUTE format(
          'ALTER TABLE %I.%I DROP CONSTRAINT %I',
          c.nspname, c.relname, c.conname
        );
    END LOOP;
END;
$$;

ALTER TABLE public.halls
    ADD CONSTRAINT halls_row_count_positive CHECK (row_count > 0),
    ADD CONSTRAINT halls_seats_per_row_positive CHECK (seats_per_row > 0);

ALTER TABLE public.seats
    ADD CONSTRAINT seats_row_number_positive CHECK (row_number > 0),
    ADD CONSTRAINT seats_seat_number_positive CHECK (seat_number > 0);

CREATE OR REPLACE FUNCTION public.admin_save_hall(
    p_hall_id UUID,
    p_name TEXT,
    p_kind TEXT,
    p_rows INTEGER,
    p_columns INTEGER,
    p_active BOOLEAN
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_hall_id UUID;
    v_old public.halls%ROWTYPE;
    v_layout_changed BOOLEAN;
BEGIN
    IF auth.uid() IS NULL
       OR NOT COALESCE(public.is_admin(), false) THEN
        RAISE EXCEPTION 'Administrator access required';
    END IF;

    IF p_name IS NULL OR trim(p_name) = '' THEN
        RAISE EXCEPTION 'Hall name is required';
    END IF;

    IF p_kind IS NULL OR p_kind NOT IN ('cinema', 'theatre') THEN
        RAISE EXCEPTION 'Invalid hall type';
    END IF;

    IF p_rows IS NULL OR p_columns IS NULL
       OR p_rows < 1 OR p_columns < 1 THEN
        RAISE EXCEPTION 'Rows and columns must be positive whole numbers';
    END IF;

    IF p_active IS NULL THEN
        RAISE EXCEPTION 'Hall status is required';
    END IF;

    IF p_hall_id IS NULL THEN
        INSERT INTO public.halls (
            name, kind, row_count, seats_per_row, is_active
        )
        VALUES (trim(p_name), p_kind, p_rows, p_columns, p_active)
        RETURNING id INTO v_hall_id;

        v_layout_changed := true;
    ELSE
        SELECT *
        INTO v_old
        FROM public.halls
        WHERE id = p_hall_id
        FOR UPDATE;

        IF NOT FOUND THEN
            RAISE EXCEPTION 'Hall not found';
        END IF;

        v_layout_changed := (
            v_old.row_count <> p_rows
            OR v_old.seats_per_row <> p_columns
        );

        IF (v_layout_changed OR v_old.kind <> p_kind)
           AND EXISTS (
               SELECT 1 FROM public.showtimes
               WHERE hall_id = p_hall_id
           ) THEN
            RAISE EXCEPTION 'Cannot resize a hall with scheduled shows';
        END IF;

        IF v_layout_changed THEN
            DELETE FROM public.seats
            WHERE hall_id = p_hall_id
              AND (row_number > p_rows OR seat_number > p_columns);
        END IF;

        UPDATE public.halls
        SET name = trim(p_name),
            kind = p_kind,
            row_count = p_rows,
            seats_per_row = p_columns,
            is_active = p_active
        WHERE id = p_hall_id;

        v_hall_id := p_hall_id;
    END IF;

    -- Only generate seats on initial creation or a layout change.
    -- Existing seat IDs are preserved when their coordinates still fit.
    IF v_layout_changed THEN
        INSERT INTO public.seats (
            hall_id, row_number, seat_number, seat_type, is_enabled
        )
        SELECT v_hall_id, r, c, 'standard', true
        FROM generate_series(1, p_rows) AS r
        CROSS JOIN generate_series(1, p_columns) AS c
        ON CONFLICT (hall_id, row_number, seat_number) DO NOTHING;
    END IF;

    RETURN v_hall_id;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_save_hall(
    UUID, TEXT, TEXT, INTEGER, INTEGER, BOOLEAN
) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.admin_save_hall(
    UUID, TEXT, TEXT, INTEGER, INTEGER, BOOLEAN
) TO authenticated;

REVOKE INSERT, UPDATE, DELETE
ON public.halls, public.seats
FROM PUBLIC, anon, authenticated;

COMMIT;
