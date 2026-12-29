/* Server tiruan untuk uji offline: statis (4555) + API mirip PostgREST (4556). Tidak menyentuh Supabase asli. */
const http = require("http"), fs = require("fs"), path = require("path");
const akar = process.argv[2];
const jenis = { ".js": "text/javascript", ".css": "text/css", ".html": "text/html", ".webp": "image/webp", ".png": "image/png" };
let web, api;
const sekarang = new Date().toISOString(), hari = new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Jakarta"}).format(new Date());
const baris = [["Aldo Santoso","2A","SD","Istirahat 1",[["nasi goreng","M"],["es teh"]],1],["Brenda Wijaya","5C","SD","Istirahat 2",[["mie ayam"]]],["Calvin Lie","TK B","TK","Pulang",[["bakso","S"],["air mineral"]]],["Dina Hartono","8A","SMP","Istirahat 1",[["nasi ayam"]]],["Bu Maria Kristiani Setiawati","","Guru/Karyawan","Istirahat 1",[["soto ayam"]]]].map(([nama,kelas,tingkat,ambil,isi,ok],i)=>({id:"t"+i,created_at:new Date(Date.now()-(9-i)*60000).toISOString(),service_date:hari,order_no:"PO-TES00"+i,source:"preorder",paid:false,packed:!!ok,packed_at:ok?sekarang:null,total:12000,customer:{nama,kelas,tingkat},items:isi.map(([name,variant])=>({name,variant,price:12000,qty:1})),waktu_ambil:ambil}));
baris.length=0;const sek=(n,k,w,h)=>{for(let i=0;i<h;i++){const d="2026-12-"+String(i+1).padStart(2,"0");if([0,6].includes(new Date(d+"T00:00:00").getDay()))continue;baris.push({id:n+i,created_at:d+"T00:30:00Z",service_date:d,order_no:"P"+n+i,source:"preorder",paid:false,packed:true,packed_at:null,total:27000,customer:{nama:n,kelas:k,tingkat:"SD",wa:w},items:[{name:"nasi goreng spesial telur",price:15000,qty:1},{name:"es teh manis",price:12000,qty:1}],waktu_ambil:"Istirahat 1"});}};sek("Acelynn Agatha Lie","9B","0811111111",24);sek("Alice Agatha Lie","6A","0811111111",10);sek("Bryan Alvaro","3A","0822222222",3);for(let i=0;i<48;i++)sek("Murid "+String(i).padStart(2,"0")+" Panjang","1C","08330000"+String(i).padStart(2,"0"),3);for(const b of baris)if(b.customer.nama.startsWith("Bryan")||b.customer.nama.startsWith("Murid 47"))b.billed_at="2026-12-22T23:30:00+00:00";
const contohB=baris[0];baris.length=0;{let k=0;for(const [bl,n] of [["2026-10",31],["2026-11",30],["2026-12",27]])for(let d=1;d<=n;d++){const tg=bl+"-"+String(d).padStart(2,"0"),w=new Date(tg+"T00:00:00").getDay();if(w===0||w===6)continue;for(const [src,tot,paid] of [["preorder",820000+d*9000,true],["penjualan",390000+d*5000,true],["preorder",bl==="2026-12"?230000:12000,false]]){k++;const NM=[["Alice Agatha Lie","3A"],["Bartholomeus Alexander Kusumawardhana","9B"],["Clara Wijaya","5A"],["Darren Hartono","9B"],["Evelyn Santoso","2A"],["Felix Gunawan","8A"],["Grace Lim","1B"]];baris.push({...contohB,id:"z"+k,order_no:"Z"+k,customer:{nama:NM[k%7][0],kelas:NM[k%7][1],tingkat:"SD",wa:"0811"},created_at:tg+"T03:30:00Z",service_date:src==="preorder"?tg:null,source:src,paid,billed_at:src==="preorder"&&(paid||k%2)?tg+"T03:45:00Z":null,paid_at:paid?new Date(Date.parse(tg+"T04:00:00Z")+(src==="preorder"?k%(bl==="2026-12"?5:8):0)*864e5).toISOString():null,total:tot,cancelled_at:null,deleted_at:null})}}[["Alice Agatha Lie","3A",[["nasi goreng spesial telur","",1],["es teh manis","",1]]],["Bartholomeus Alexander Kusumawardhana","9B",[["nasi goreng spesial telur","",2],["ayam bakar madu","L",1]]],["Clara Wijaya","5A",[["sup tomyam sayur + bakso","S",1]]],["Darren Hartono","9B",[["ayam bakar madu","S",1],["bakso","",1]]],["Evelyn Santoso","2A",[["nasi goreng spesial telur","",1]]],["Felix Gunawan","8A",[["mie goreng jawa","",1],["tempe orek","",3]]],["Alice Agatha Lie","3A",[["nasi goreng spesial telur","",1]]]].forEach(([n,k,it],i)=>baris.push({...contohB,id:"po"+i,order_no:"PO-28DES0"+i,customer:{nama:n,kelas:k,tingkat:"SD",wa:"0811"},created_at:hari+"T00:1"+i+":00Z",service_date:hari,source:"preorder",paid:false,packed:false,packed_at:null,billed_at:i%2?hari+"T04:20:00Z":null,items:it.map(([name,variant,qty])=>({name,variant:variant||undefined,price:15000,qty,note:i===1?"tidak pedas":undefined})),total:it.reduce((a,b)=>a+15000*b[2],0),cancelled_at:null,deleted_at:null}));baris.push({...contohB,id:"silang",order_no:"X1",created_at:"2026-11-30T03:00:00Z",service_date:"2026-12-01",source:"preorder",paid:true,paid_at:null,total:99000,cancelled_at:null,deleted_at:null});baris.push({...contohB,id:"hariini",order_no:"H1",created_at:new Date().toISOString(),service_date:hari,source:"penjualan",paid:true,paid_at:null,total:170000,cancelled_at:null,deleted_at:null});for(let q=0;q<3;q++)baris.push({...contohB,id:"s"+q,order_no:"S"+q,deleted_at:"2026-12-26T03:00:00Z"})}
const saring=(u)=>{let o=baris;const c=u.searchParams.getAll("created_at");for(const x of c){const[op,...v]=x.split(".");const w=new Date(v.join(".")).getTime();o=o.filter(b=>{const z=new Date(b.created_at).getTime();return op==="gte"?z>=w:op==="lt"?z<w:true})}const d=u.searchParams.get("deleted_at");if(d==="is.null")o=o.filter(b=>!b.deleted_at);else if(d)o=o.filter(b=>b.deleted_at);if(u.searchParams.get("paid")==="eq.true")o=o.filter(b=>b.paid);return o};
const sesi={buka:true,jam:"23:59:00"};
const log = [];
const layani = () => {
  web = http.createServer((q, r) => {
    let p = path.join(akar, decodeURIComponent(q.url.split("?")[0]));
    if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) p = path.join(akar, "index.html");
    r.writeHead(200, { "content-type": jenis[path.extname(p)] || "application/octet-stream" }); fs.createReadStream(p).pipe(r);
  }).listen(4555);
  api = http.createServer((q, r) => {
    const h = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*", "content-type": "application/json" };
    if (q.method === "OPTIONS") { r.writeHead(204, h); return r.end(); }
    const u = new URL(q.url, "http://x"), tabel = u.pathname.split("/").pop();
    let isi = "";
    q.on("data", (d) => (isi += d));
    q.on("end", () => {
      let out = [];
      if (q.method === "PATCH" && tabel === "transaksi") {
        const ids = (u.searchParams.get("id") || "").replace(/^(in\.\(|eq\.)|\)$/g, "").replace(/"/g, "").split(",");
        const patch = JSON.parse(isi); log.push({ ids, patch });
        for (const b of baris) if (ids.includes(b.id)) Object.assign(b, patch);
        out = ids.map((id) => ({ id }));
      } else if (tabel === "transaksi") out = saring(u);
      else if (tabel === "catatan") { const t0=Date.now(); global.T0=global.T0||t0; const L=[["Alice Agatha Lie 3A","ubah",{paid:true},27000,"Mama"],["Benny Wijaya 7B","tambah",{source:"preorder"},18000,"Pemesan"],["Clara 5A","ubah",{billed_at:"x"},27000,"Ching"],["Bartholomeus Alexander Kusumawardhana 9B","ubah",{cancelled_at:"x"},142000,"Papa"],["Dina Hartono 8A","tambah",{source:"penjualan"},12000,"Mama"]].map(([k,a,s,r,w],i)=>({id:50-i,waktu:new Date(global.T0-(i+1)*400000).toISOString(),tabel:"transaksi",aksi:a,baris_id:"q"+i,ket:k+" · Rp"+r+" · preorder",siapa:w,hp:"x",sebelum:{},sesudah:s})); if(t0-global.T0>30000&&!global.B){global.B=1;const n=new Date().toISOString();baris.push({...contohB,id:"baru",source:"preorder",paid:true,paid_at:n,created_at:n,service_date:hari,total:1500000,cancelled_at:null,deleted_at:null})}if(t0-global.T0>30000)L.unshift({id:60,waktu:new Date().toISOString(),tabel:"transaksi",aksi:"ubah",baris_id:"n",ket:"Evelyn 2A · Rp1500000 · preorder",siapa:"Mama",hp:"y",sebelum:{},sesudah:{paid:true}}); out=u.searchParams.get('limit')==='60'?[...L,...L.map((x,i)=>({...x,id:20-i,waktu:new Date(Date.now()-864e5-i*6e5).toISOString()})),{id:3,waktu:new Date(Date.now()-864e5*2).toISOString(),tabel:'login',aksi:'masuk',baris_id:null,ket:'x',siapa:'Papa',hp:'',sebelum:null,sesudah:null},{id:2,waktu:new Date(Date.now()-864e5*2).toISOString(),tabel:'app_state',aksi:'ubah',baris_id:'1',ket:'x',siapa:'Papa',hp:'',sebelum:{},sesudah:{preorder_open:true}}]:L; for(const v of u.searchParams.getAll('waktu')){const[o,...r]=v.split('.');const w=Date.parse(r.join('.'));out=out.filter(x=>o==='gte'?Date.parse(x.waktu)>=w:Date.parse(x.waktu)<w)}const kq=u.searchParams.get('ket');if(kq)out=out.filter(x=>x.ket.toLowerCase().includes(kq.replace(/^ilike\./,'').replace(/%/g,'')));const sp=u.searchParams.get('siapa');if(sp)out=out.filter(x=>x.siapa&&sp.includes(x.siapa));if(u.searchParams.get('sesudah->>paid'))out=out.filter(x=>x.sesudah?.paid) }
      else if (tabel === "menu") out = ["Nasi Goreng","Ayam Goreng Kremes Paha Potong","Ayam Goreng Mentega Dada Potong","Ayam Bakar Madu Paha Potong","Sup Tomyam Sayur + Bakso","Mie Goreng Jawa Spesial Pakai Telur","Tempe Orek","Bakso","Nasi Uduk Komplit Ayam Goreng"].map((name,i)=>({id:"m"+i,name,category:i<5?"Lauk":"Utama",price:12000+i*1000,variants:i%4===1?[{id:"a",label:"S",price:10000},{id:"b",label:"L",price:15000}]:[],channels:{ots:true,preorder:true,sales:true},available:true,archived:false,active:true}));
      else if (tabel === "kelas") out = ["1A","1B","2A","2B","3A"].map((n,i)=>({id:"k"+i,tingkat:"SD",nama:n}));
      else if (tabel === "app_state") out = { id: 1, preorder_open: sesi.buka, service_date: sesi.tgl||hari, auto_close_time: sesi.jam, pickup_presets: ["Istirahat 1","Istirahat 2","Pulang"], pickup_schedules: [{name:"Istirahat 1",defaultTime:"09:30"},{name:"Istirahat 2",defaultTime:"12:00",byTingkat:{TK:"11:30"}}], wa_akhir:"🪷 感恩 Gan En 😊", nama_kantin: "Kantin Uji" };
      r.writeHead(200, h); r.end(JSON.stringify(out));
    });
  }).listen(4556);
};
layani();
/* Kendali: GET 4557/mati | /hidup | /log */
const soket = new Set();
const lacak = () => [web, api].forEach((s) => s.on("connection", (c) => { soket.add(c); c.on("close", () => soket.delete(c)); }));
lacak();
http.createServer((q, r) => {
  if (q.url.startsWith("/atur")) { const u=new URL(q.url,"http://x"); sesi.buka=u.searchParams.get("buka")==="1"; sesi.jam=u.searchParams.get("jam"); sesi.tgl=u.searchParams.get("tgl")||undefined; }
  if (q.url === "/mati") { web.close(); api.close(); soket.forEach((c) => c.destroy()); }
  if (q.url === "/hidup") { layani(); lacak(); }
  r.writeHead(200, { "content-type": "application/json", "access-control-allow-origin": "*" });
  r.end(JSON.stringify(log));
}).listen(4557);
