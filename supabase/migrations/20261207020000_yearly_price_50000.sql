BEGIN;
DROP POLICY IF EXISTS "payments_insert_own" ON public.payment_requests;
CREATE POLICY "payments_insert_own" ON public.payment_requests
FOR INSERT TO authenticated
WITH CHECK (
  auth.uid() = user_id
  AND status = 'pending'
  AND reviewed_at IS NULL
  AND reviewed_by IS NULL
  AND admin_note IS NULL
  AND length(trim(payment_reference)) > 0
  AND (
    (plan_type = 'monthly' AND amount = (
      SELECT subscription_price FROM public.admin_settings WHERE id = 1
    ))
    OR (plan_type = 'yearly' AND amount = 50000)
  )
);
NOTIFY pgrst, 'reload schema';
COMMIT;
