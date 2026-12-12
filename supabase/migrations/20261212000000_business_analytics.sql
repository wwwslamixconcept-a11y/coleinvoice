-- Premium-only analytics endpoint; does not alter existing invoices or subscriptions.
create or replace function public.get_business_analytics()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null or not exists (
    select 1 from public.subscriptions s
    where s.user_id = uid and s.status = 'active'
      and s.plan_type in ('monthly','yearly') and s.expires_at > now()
  ) then
    raise exception 'Active Premium subscription required' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'documents', coalesce((select jsonb_agg(jsonb_build_object(
      'id', d.id, 'type', d.type, 'status', d.status, 'currency', d.currency,
      'created_at', d.created_at,
      'items', d.items, 'discount_type', d.discount_type,
      'discount_value', d.discount_value, 'tax_rate', d.tax_rate,
      'shipping', d.shipping, 'amount_paid', d.amount_paid,
      'template_id', d.template_id
    )) from public.documents d where d.user_id = uid), '[]'::jsonb),
    'payments', coalesce((select jsonb_agg(jsonb_build_object(
      'id', p.id, 'document_id', p.document_id, 'amount', p.amount, 'paid_at', p.paid_at
    )) from public.invoice_payments p join public.documents d on d.id = p.document_id
      where p.user_id = uid and d.user_id = uid and d.type = 'invoice'), '[]'::jsonb),
    'customer_count', (select count(*) from public.customers c where c.user_id = uid)
  );
end;
$$;
revoke all on function public.get_business_analytics() from public, anon;
grant execute on function public.get_business_analytics() to authenticated;
