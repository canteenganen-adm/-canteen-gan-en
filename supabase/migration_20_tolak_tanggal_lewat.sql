-- Canteen Gan En — Migrasi #20: tolak Pre-order bila hari layanannya sudah lewat
-- Jalankan di Supabase SQL Editor. Aman dijalankan ulang. Tidak mengubah data apa pun, hanya penjaga pesanan BARU.

create or replace function enforce_preorder_session()
returns trigger
language plpgsql
as $$
declare
  st app_state%rowtype;
  wib_now timestamp;
  wib_today date;
  wib_time time;
begin
  if new.source <> 'preorder' then
    return new;
  end if;

  select * into st from app_state where id = 1;

  if st.preorder_open is not true then
    raise exception 'Pre-order sedang ditutup.' using errcode = 'P0001';
  end if;

  wib_now := now() at time zone 'Asia/Jakarta';
  wib_today := wib_now::date;
  wib_time := wib_now::time;

  -- Hari layanan sudah LEWAT (saklar tertinggal menyala): tolak, jangan dicatat ke tanggal lama.
  if wib_today > st.service_date then
    raise exception 'Pre-order untuk tanggal ini sudah ditutup.' using errcode = 'P0001';
  end if;

  if wib_today = st.service_date and wib_time >= st.auto_close_time
     and (st.reopen_until is null or now() >= st.reopen_until) then
    raise exception 'Pre-order untuk tanggal ini sudah ditutup otomatis (lewat jam %).', to_char(st.auto_close_time, 'HH24:MI') using errcode = 'P0001';
  end if;

  new.service_date := st.service_date;

  return new;
end;
$$;
