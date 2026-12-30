-- Canteen Gan En — Migrasi #21: server mencocokkan harga pesanan orang tua
-- Jalankan di Supabase SQL Editor SESUDAH migration_18. Aman dijalankan ulang. Tidak mengubah data apa pun, hanya penjaga pesanan BARU.
--
-- Sebelum ini harga dan total dikirim dari HP orang tua dan dipercaya begitu saja, jadi orang yang paham teknis bisa mengirim harga palsu.
-- Sekarang tiap makanan harus ada di menu tanggal itu (atau Buku Menu) dengan harga yang sama, dan total harus pas.
-- Penjualan dan perubahan oleh kasir tidak terpengaruh.

create or replace function kirim_preorder(p jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  r transaksi;
  hasil jsonb;
  it jsonb;
  tgl date;
  jumlah numeric := 0;
begin
  -- Hanya pesanan Pre-order baru, belum dibayar. Penanda lain dikosongkan. Penjaga sesi, stok, validasi, dan laju tetap berlaku (trigger).
  r := jsonb_populate_record(
         null::transaksi,
         (p - 'cancelled_at' - 'deleted_at' - 'billed_at' - 'paid_at' - 'packed_at')
         || jsonb_build_object('source', 'preorder', 'paid', false, 'packed', false)
       );

  select service_date into tgl from app_state where id = 1;
  if jsonb_typeof(r.items) is distinct from 'array' then
    raise exception 'Isi pesanan tidak valid.' using errcode = 'P0001';
  end if;
  for it in select * from jsonb_array_elements(r.items) loop
    if not exists (
      select 1
      from (
        select nama, price, variants from menu_harian where tanggal = tgl and tersedia_preorder
        union all
        select name, price, variants from menu
      ) m
      where m.nama = it ->> 'name'
        and (
          (coalesce(it ->> 'variant', '') = '' and m.price = (it ->> 'price')::numeric)
          or exists (
            select 1 from jsonb_array_elements(coalesce(m.variants, '[]'::jsonb)) v
            where coalesce(v ->> 'name', '') = coalesce(it ->> 'variant', '')
              and (v ->> 'price')::numeric = (it ->> 'price')::numeric
          )
        )
    ) then
      raise exception 'Harga % baru berubah. Muat ulang halaman, lalu pesan lagi.', coalesce(it ->> 'name', 'menu') using errcode = 'P0001';
    end if;
    jumlah := jumlah + (it ->> 'price')::numeric * (it ->> 'qty')::numeric;
  end loop;
  if r.total is distinct from jumlah then
    raise exception 'Total pesanan tidak cocok. Muat ulang halaman, lalu pesan lagi.' using errcode = 'P0001';
  end if;

  insert into transaksi select (r).* returning to_jsonb(transaksi.*) into hasil;
  return hasil;
end;
$$;
revoke all on function kirim_preorder(jsonb) from public;
grant execute on function kirim_preorder(jsonb) to anon, authenticated;
