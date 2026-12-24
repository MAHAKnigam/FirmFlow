-- Run in the FirmFlow Supabase SQL editor before using the invoice screen.
-- Creates an atomic invoice from a customer and line items.
create or replace function public.create_sales_invoice(
 p_company_id uuid, p_invoice_date date, p_due_date date,
 p_notes text, p_items jsonb, p_finalize boolean default false
) returns uuid language plpgsql security invoker set search_path = public as $$
declare
 v_id uuid; v_state text; v_firm_state text; v_intra boolean;
 v_item jsonb; v_product record; v_rate numeric; v_qty numeric; v_gst numeric;
 v_taxable numeric; v_cgst numeric; v_sgst numeric; v_igst numeric;
 v_t numeric:=0; v_c numeric:=0; v_s numeric:=0; v_i numeric:=0;
 v_fy text; v_year integer;
begin
 if auth.uid() is null or not public.can_manage_companies() then raise exception 'Not authorized'; end if;
 if p_invoice_date is null or (p_due_date is not null and p_due_date < p_invoice_date) then raise exception 'Invalid invoice dates'; end if;
 select state into v_state from companies where id=p_company_id and is_customer=true;
 if not found then raise exception 'Customer not found'; end if;
 select state into v_firm_state from firm_settings where is_primary=true limit 1;
 if coalesce(trim(v_state),'')='' or coalesce(trim(v_firm_state),'')='' then raise exception 'Set customer and firm states first'; end if;
 v_intra:=lower(trim(v_state))=lower(trim(v_firm_state));
 if p_items is null or jsonb_typeof(p_items)<>'array' then raise exception 'Invalid items'; end if;
 if jsonb_array_length(p_items)=0 then raise exception 'Add at least one item'; end if;
 v_year:=extract(year from p_invoice_date)::integer;
 if extract(month from p_invoice_date)<4 then v_year:=v_year-1; end if;
 v_fy:=v_year::text||'-'||right((v_year+1)::text,2);
 insert into sales_invoices(invoice_number,financial_year,company_id,invoice_date,due_date,status,notes,created_by)
 values('DRAFT-'||gen_random_uuid()::text,v_fy,p_company_id,p_invoice_date,p_due_date,'draft',p_notes,auth.uid()) returning id into v_id;
 for v_item in select value from jsonb_array_elements(p_items) loop
  select * into v_product from products where id=(v_item->>'product_id')::uuid and is_active=true;
  if not found then raise exception 'Product not found or inactive'; end if;
  v_qty:=(v_item->>'quantity')::numeric; v_rate:=(v_item->>'rate')::numeric; v_gst:=v_product.gst_rate;
  if v_qty is null or v_qty<=0 or v_rate is null or v_rate<0 or v_gst is null or v_gst<0 or v_gst>100 then raise exception 'Invalid quantity, rate or GST'; end if;
  v_qty:=round(v_qty,3); v_rate:=round(v_rate,2);
  if v_qty<=0 then raise exception 'Quantity too small'; end if;
  v_taxable:=round(v_qty*v_rate,2);
  if v_intra then v_cgst:=round(v_taxable*v_gst/200,2); v_sgst:=v_cgst; v_igst:=0;
  else v_cgst:=0; v_sgst:=0; v_igst:=round(v_taxable*v_gst/100,2); end if;
  insert into sales_invoice_items(invoice_id,product_name,product_size,hsn_code,quantity,unit,rate,gst_rate,taxable_amount,cgst_amount,sgst_amount,igst_amount,total_amount)
  values(v_id,v_product.product_name,v_product.product_size,v_product.hsn_code,v_qty,coalesce(v_product.unit,'PCS'),v_rate,v_gst,v_taxable,v_cgst,v_sgst,v_igst,v_taxable+v_cgst+v_sgst+v_igst);
  v_t:=v_t+v_taxable; v_c:=v_c+v_cgst; v_s:=v_s+v_sgst; v_i:=v_i+v_igst;
 end loop;
 update sales_invoices set taxable_amount=v_t,cgst_amount=v_c,sgst_amount=v_s,igst_amount=v_i,total_amount=v_t+v_c+v_s+v_i where id=v_id;
 if p_finalize then
  update sales_invoices set status='finalized' where id=v_id;
 end if;
 return v_id;
end; $$;
revoke all on function public.create_sales_invoice(uuid,date,date,text,jsonb,boolean) from public;
grant execute on function public.create_sales_invoice(uuid,date,date,text,jsonb,boolean) to authenticated;
