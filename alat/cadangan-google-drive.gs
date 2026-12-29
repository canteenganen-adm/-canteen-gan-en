/* CADANGAN OTOMATIS KANTIN GAN EN ke Google Drive (pemilik 29 Des). Dipasang di script.google.com, HANYA MEMBACA database.
   Tiap hari jam 09 (sesudah PO subuh) dan jam 21: semua tabel jadi satu berkas di folder "Cadangan Kantin Gan En".
   Disimpan 7 hari terakhir + salinan terakhir tiap bulan; sisanya masuk Sampah Drive. Kalau gagal, Google mengirim email ke pemilik.
   Rahasia TIDAK ditulis di sini: isi di Setelan Project > Properti Skrip: URL, KUNCI (anon key), EMAIL, SANDI (akun kasir). Lalu jalankan `pasang` sekali. */
var FOLDER = "Cadangan Kantin Gan En", AWALAN = "kantin-", POLA = /^kantin-(\d{4}-\d{2}-\d{2})_\d{4}\.json\.gz$/;
var TABEL = { transaksi: "id", menu: "id", menu_harian: "id", menu_tetap: "item_id", menu_stok: "tanggal,item_id", kelas: "id", app_state: "id", catatan: "id" };

function pasang() {
  cadangkan(); // gagal di sini = jadwal tidak dibuat
  ScriptApp.getProjectTriggers().forEach(function (p) { if (p.getHandlerFunction() === "cadangkan") ScriptApp.deleteTrigger(p); });
  [9, 21].forEach(function (jam) { ScriptApp.newTrigger("cadangkan").timeBased().everyDays(1).atHour(jam).nearMinute(0).inTimezone("Asia/Jakarta").create(); });
}

function cadangkan() {
  var p = PropertiesService.getScriptProperties(), url = isi_(p, "URL").replace(/\/+$/, ""), kunci = isi_(p, "KUNCI");
  var masuk = ambil_(url + "/auth/v1/token?grant_type=password", { method: "post", contentType: "application/json", headers: { apikey: kunci }, payload: JSON.stringify({ email: isi_(p, "EMAIL"), password: isi_(p, "SANDI") }) });
  var kepala = { apikey: kunci, Authorization: "Bearer " + JSON.parse(masuk).access_token }, data = {}, jumlah = {};
  Object.keys(TABEL).forEach(function (nama) {
    var baris = [];
    for (;;) {
      var bagian = JSON.parse(ambil_(url + "/rest/v1/" + nama + "?select=*&order=" + TABEL[nama] + "&limit=1000&offset=" + baris.length, { headers: kepala }));
      baris = baris.concat(bagian);
      if (!bagian.length) break;
    }
    data[nama] = baris; jumlah[nama] = baris.length;
  });
  if (!jumlah.transaksi || !jumlah.menu) throw new Error("Cadangan kosong, tidak disimpan. Periksa akun kasir di Properti Skrip.");
  var cap = Utilities.formatDate(new Date(), "Asia/Jakarta", "yyyy-MM-dd_HHmm");
  var teks = JSON.stringify({ dibuat: new Date().toISOString(), jumlah: jumlah, data: data });
  var f = folder_();
  f.createFile(Utilities.gzip(Utilities.newBlob(teks, "application/json"), AWALAN + cap + ".json.gz"));
  rapikan_(f);
  console.log("Tersimpan " + cap + " " + JSON.stringify(jumlah));
}

function rapikan_(f) {
  var batas = Utilities.formatDate(new Date(Date.now() - 7 * 86400000), "Asia/Jakarta", "yyyy-MM-dd"), semua = [], akhir = {}, it = f.getFiles();
  while (it.hasNext()) { var b = it.next(), m = b.getName().match(POLA); if (m) semua.push({ b: b, nama: b.getName(), tgl: m[1] }); }
  semua.forEach(function (x) { var bln = x.tgl.slice(0, 7); if (!akhir[bln] || x.nama > akhir[bln]) akhir[bln] = x.nama; });
  semua.forEach(function (x) { if (x.tgl < batas && akhir[x.tgl.slice(0, 7)] !== x.nama) x.b.setTrashed(true); });
}
function folder_() {
  var p = PropertiesService.getScriptProperties(), id = p.getProperty("FOLDER_ID");
  if (id) return DriveApp.getFolderById(id);
  var f = DriveApp.createFolder(FOLDER); p.setProperty("FOLDER_ID", f.getId()); return f;
}
function isi_(p, k) { var v = (p.getProperty(k) || "").trim(); if (!v) throw new Error("Properti Skrip " + k + " belum diisi."); return v; }
function ambil_(url, opsi) {
  opsi.muteHttpExceptions = true;
  for (var n = 0; ; n++) {
    var r = UrlFetchApp.fetch(url, opsi), kode = r.getResponseCode();
    if (kode < 300) return r.getContentText();
    if (n === 2 || (kode < 500 && kode !== 429)) throw new Error("Server menjawab " + kode + " untuk " + url.split("?")[0].split("/").pop());
    Utilities.sleep(5000);
  }
}
