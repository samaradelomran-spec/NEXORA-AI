-- Serialize TRON settlement attempts by normalized transaction hash.
-- This closes the race where the same confirmed transfer could be presented
-- to two different invoices concurrently before either invoice stored its TXID.
create or replace function public.nexora_settle_tron_invoice(
  p_invoice_id uuid,
  p_txid text,
  p_sender_address text,
  p_block_timestamp_ms bigint,
  p_confirmed_amount numeric
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  inv public.payment_invoices%rowtype;
  new_balance bigint;
  normalized_txid text;
begin
  if p_invoice_id is null then return jsonb_build_object('settled', false, 'reason', 'invoice_id_required'); end if;
  if p_txid is null or p_txid !~* '^[0-9a-f]{64}$' then return jsonb_build_object('settled', false, 'reason', 'invalid_transaction_id'); end if;
  if p_sender_address is null or p_sender_address !~ '^T[1-9A-HJ-NP-Za-km-z]{33}$' then return jsonb_build_object('settled', false, 'reason', 'invalid_sender_address'); end if;
  if p_block_timestamp_ms is null or p_block_timestamp_ms <= 0 or p_confirmed_amount is null or p_confirmed_amount <= 0 then
    return jsonb_build_object('settled', false, 'reason', 'invalid_transfer_data');
  end if;

  normalized_txid := lower(p_txid);
  -- Lock by normalized TXID before locking the invoice row: concurrent attempts
  -- to settle different invoices with the same chain transaction now serialize.
  perform pg_advisory_xact_lock(hashtextextended('nexora-tron-tx:' || normalized_txid, 0));

  select * into inv from public.payment_invoices where id = p_invoice_id for update;
  if not found then return jsonb_build_object('settled', false, 'reason', 'invoice_not_found'); end if;
  if inv.status = 'paid' then
    if lower(coalesce(inv.txid, '')) = normalized_txid then return jsonb_build_object('settled', true, 'duplicate', true); end if;
    return jsonb_build_object('settled', false, 'reason', 'invoice_already_paid');
  end if;
  if inv.status <> 'pending' then return jsonb_build_object('settled', false, 'reason', 'invoice_not_pending'); end if;
  if p_confirmed_amount <> inv.usdt_amount then return jsonb_build_object('settled', false, 'reason', 'amount_mismatch'); end if;
  if p_block_timestamp_ms < (extract(epoch from inv.created_at) * 1000)::bigint
     or p_block_timestamp_ms > (extract(epoch from inv.expires_at) * 1000)::bigint then
    return jsonb_build_object('settled', false, 'reason', 'outside_invoice_window');
  end if;
  if exists (select 1 from public.payment_invoices where lower(txid) = normalized_txid and id <> p_invoice_id) then
    return jsonb_build_object('settled', false, 'reason', 'transaction_already_used');
  end if;

  new_balance := public.nexora_adjust_credits(
    inv.owner_id, inv.credits, 'شراء باقة ' || inv.package_code || ' عبر USDT TRC20',
    null, 'purchase', 'tron:' || normalized_txid,
    jsonb_build_object('invoice_id', inv.id, 'txid', normalized_txid, 'network', 'TRON', 'token', 'USDT', 'amount', inv.usdt_amount)
  );
  update public.payment_invoices
    set status = 'paid', txid = normalized_txid, sender_address = p_sender_address,
        block_timestamp_ms = p_block_timestamp_ms, paid_at = now()
    where id = p_invoice_id;
  return jsonb_build_object('settled', true, 'balance', new_balance, 'credits', inv.credits);
end;
$$;

revoke all on function public.nexora_settle_tron_invoice(uuid,text,text,bigint,numeric) from public, anon, authenticated;
grant execute on function public.nexora_settle_tron_invoice(uuid,text,text,bigint,numeric) to service_role;
