-- HANYA MEMBACA. Pesanan orang tua yang masuk SETELAH hari layanannya lewat (tercatat di tanggal lama).
select created_at at time zone 'Asia/Jakarta' as masuk, service_date as tercatat_untuk,
       customer->>'nama' as nama, customer->>'kelas' as kelas, total, paid, packed
from transaksi
where source = 'preorder' and deleted_at is null
  and (created_at at time zone 'Asia/Jakarta')::date > service_date
order by created_at desc;
