BEGIN;

CREATE OR REPLACE FUNCTION public.admin_cancel_ticket(
    p_ticket_id UUID
)
RETURNS BIGINT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_time public.showtimes%ROWTYPE;
    v_ticket public.ticket_reservations%ROWTYPE;
    v_released BIGINT;
BEGIN
    IF auth.uid() IS NULL
       OR NOT COALESCE(public.is_admin(), false) THEN
        RAISE EXCEPTION 'Administrator access required';
    END IF;

    -- Match the booking function's locking order: showtime first.
    SELECT st.*
    INTO v_time
    FROM public.showtimes st
    JOIN public.ticket_reservations tr ON tr.showtime_id = st.id
    WHERE tr.id = p_ticket_id
    FOR UPDATE OF st;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Ticket reservation not found';
    END IF;

    SELECT *
    INTO v_ticket
    FROM public.ticket_reservations
    WHERE id = p_ticket_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Ticket reservation not found';
    END IF;

    IF v_ticket.status = 'cancelled' THEN
        RETURN 0;
    END IF;

    IF v_ticket.status <> 'confirmed' THEN
        RAISE EXCEPTION 'Ticket reservation cannot be cancelled';
    END IF;

    IF v_time.starts_at <= clock_timestamp()
       AND v_time.status <> 'cancelled' THEN
        RAISE EXCEPTION 'Cannot cancel a ticket after the show has started';
    END IF;

    UPDATE public.ticket_reservations
    SET status = 'cancelled'
    WHERE id = p_ticket_id;

    UPDATE public.reserved_seats
    SET released_at = clock_timestamp()
    WHERE reservation_id = p_ticket_id
      AND released_at IS NULL;

    GET DIAGNOSTICS v_released = ROW_COUNT;

    RETURN v_released;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_cancel_ticket(UUID)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.admin_cancel_ticket(UUID)
TO authenticated;

REVOKE INSERT, UPDATE, DELETE
ON public.ticket_reservations, public.reserved_seats
FROM PUBLIC, anon, authenticated;

COMMIT;
