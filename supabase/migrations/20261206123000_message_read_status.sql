BEGIN;

ALTER TABLE public.messages
  ADD COLUMN IF NOT EXISTS read_at timestamptz;

DROP POLICY IF EXISTS "Recipients mark their messages as read"
ON public.messages;
CREATE POLICY "Recipients mark their messages as read"
ON public.messages FOR UPDATE TO authenticated
USING (recipient_id = (SELECT auth.uid()))
WITH CHECK (
  recipient_id = (SELECT auth.uid())
  AND read_at IS NOT NULL
);

GRANT SELECT (id, listing_id, sender_id, recipient_id, body, read_at, created_at)
  ON public.messages TO authenticated;
GRANT UPDATE (read_at) ON public.messages TO authenticated;

COMMIT;
