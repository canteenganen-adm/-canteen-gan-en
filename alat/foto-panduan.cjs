/* Mengambil ulang foto Panduan Bergambar dari aplikasi memakai DATA CONTOH. Jalankan setelah tampilan berubah: lihat CLAUDE.md, "Buku Panduan". */
const { spawn } = require("child_process"), fs = require("fs"), path = require("path");const S=require('os').tmpdir(),tidur=(m)=>new Promise(r=>setTimeout(r,m));
(async()=>{const chrome=spawn("C:/Program Files/Google/Chrome/Application/chrome.exe",["--headless=new","--remote-debugging-port="+(9300+ +process.argv[2]%100)+"","--user-data-dir="+path.join(S,"profil-"+process.argv[2]+Date.now()),"--window-size=414,715","--no-first-run","about:blank"],{stdio:"ignore"});
try{let t;for(let i=0;i<50&&!t;i++){await tidur(200);try{t=(await(await fetch("http://127.0.0.1:"+(9300+ +process.argv[2]%100)+"/json")).json()).find(x=>x.type==="page")}catch{}}
const ws=new WebSocket(t.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let n=0;const tg=new Map(),galat=[];ws.onmessage=m=>{const d=JSON.parse(m.data);if(d.id)tg.get(d.id)?.(d);if(d.method==="Runtime.exceptionThrown")galat.push(d.params.exceptionDetails.exception?.description?.slice(0,200))};
const cdp=(method,params={})=>new Promise(r=>{const id=++n;tg.set(id,r);ws.send(JSON.stringify({id,method,params}))});
const js=async e=>{const r=await cdp("Runtime.evaluate",{expression:e,awaitPromise:true,returnByValue:true});return r.result?.exceptionDetails?"GALAT "+r.result.exceptionDetails.exception?.description:r.result?.result?.value};
const foto=async f=>fs.writeFileSync(path.join(S,f),Buffer.from((await cdp("Page.captureScreenshot")).result.data,"base64"));
const lb=l=>js(`(()=>{const b=[...document.querySelectorAll('button')].find(b=>(b.getAttribute('aria-label')||b.textContent).trim().startsWith(${JSON.stringify(l)}));if(!b)return 'TIDAK ADA '+${JSON.stringify(l)};b.click()})()`).then(x=>x&&console.log(x));
const uk=(w,h)=>cdp("Emulation.setDeviceMetricsOverride",{width:w,height:h,deviceScaleFactor:2,mobile:true});
const buka=async g=>{await js(`localStorage.setItem('ganen_gaya_kantin',${JSON.stringify(g)})`);await cdp("Page.reload");await tidur(1100);await js("document.querySelector('[data-testid=tab-kantin]').click()");await tidur(450)};
const luber=()=>js(`(()=>{const o=[];const g=document.querySelector('[data-masuk]');const L=innerWidth;g.querySelectorAll('*').forEach(e=>{if(e.closest('[data-gulir]')||e.closest('svg'))return;const r=e.getBoundingClientRect();if(r.width&&e.children.length===0&&(r.right>L-3||r.left<2))o.push('tepi '+e.textContent);if(e.scrollWidth>e.clientWidth+1&&e.clientWidth)o.push('luber '+(e.textContent||e.tagName).slice(0,30)+' '+e.scrollWidth+'>'+e.clientWidth)});const T=[...g.querySelectorAll('div,button,span,b')].filter(e=>e.children.length===0&&e.textContent.trim()&&!e.closest('[data-gulir]')).map(e=>{const a=document.createRange();a.selectNodeContents(e);return[e.textContent,a.getBoundingClientRect()]});for(let i=0;i<T.length;i++)for(let j=i+1;j<T.length;j++){const a=T[i][1],b=T[j][1];if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>9)o.push('TINDIH '+T[i][0]+' x '+T[j][0])}const s=document.querySelector('[data-testid=tab-kantin]').getBoundingClientRect().top;const p=[...document.querySelectorAll('button')].find(b=>(b.getAttribute('aria-label')||'').startsWith('Sampah')).getBoundingClientRect().bottom;return 'tinggi atas '+Math.round(g.offsetHeight)+' sisa ke nav '+Math.round(s-p)+' '+(o.join('; ')||'rapi')})()`);
const usap=async(dx,f)=>{const y=200;await cdp("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:200,y}]});for(let i=1;i<=6;i++){await cdp("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:200+dx*i/6,y}]});await tidur(16)}if(f)await foto(f);await cdp("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});await tidur(700)};
await cdp("Page.enable");await cdp("Runtime.enable");await cdp("Emulation.setTouchEmulationEnabled",{enabled:true});const LB=+process.argv[2],F=process.argv[3];await uk(LB,LB<400?640:760);
await cdp("Page.navigate",{url:"http://localhost:4555/dapur-gan-en"});await tidur(1200);await js("localStorage.setItem('ganen_siapa','Mama')");await buka("x");const T=Date.now();await tidur(2300);await foto(F+"1.png");

const geser=async(sel,dx)=>{const r=JSON.parse(await js("(()=>{const e="+sel+";const r=e.getBoundingClientRect();return JSON.stringify([r.left+r.width/2,r.top+r.height/2])})()"));await cdp("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:r[0],y:r[1]}]});for(let z=1;z<=8;z++){await cdp("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:r[0]+dx*z/8,y:r[1]}]});await tidur(20)}await cdp("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});await tidur(500)};
const LB_FOTO=390,TG=700;await cdp("Emulation.setDeviceMetricsOverride",{width:LB_FOTO,height:TG,deviceScaleFactor:1.5,mobile:true});
const OUT=path.resolve(__dirname,"../public/panduan/kasir"),hasil=[];
await js("localStorage.setItem('ganen_siapa','Mama');localStorage.setItem('ganen_sorot',JSON.stringify({sudah:['preorder','penjualan','tagihan','tagih','panjang','lunaskan','struk','strukBatal','menu','kantin']}))");
const muat=async()=>{await cdp("Page.reload");await tidur(1600);await js("(()=>{const s=document.createElement('style');s.textContent='*::-webkit-scrollbar{display:none!important}';document.head.append(s)})()")},tab=async id=>{await js("document.querySelector('[data-testid=tab-"+id+"]').click()");await tidur(800)};
/* cari barang: selektor CSS, atau "=tulisan" untuk tombol dengan awalan tulisan itu */
const EL=s=>s[0]==="="?"[...document.querySelectorAll('button')].filter(b=>b.offsetParent&&b.innerText.trim().startsWith("+JSON.stringify(s.slice(1))+")).at(-1)":"[...document.querySelectorAll("+JSON.stringify(s)+")].find(e=>e.getClientRects().length)";
const klik=async(s,jeda=600)=>{const r=await js("(()=>{const e="+EL(s)+";if(!e)return 'TIDAK ADA';e.click()})()");if(r)throw new Error(r+" "+s);await tidur(jeda)};
/** satu topik = satu POTONGAN gambar: [atas, bawah] dalam px layar 390x700; tunjuk = satu barang yang dilingkari (boleh kosong) */
const Bab=async(judul,isi,[y0,y1],tunjuk)=>{const X0=8,LEBAR=374;
await js("(()=>{const w=document.createTreeWalker(document.body,4);let n;while(n=w.nextNode())if(/\\d{10}/.test(n.data))n.data=n.data.replace(/\\d{10}/g,'1234567890');document.querySelectorAll('textarea').forEach(e=>{e.value=e.value.replace(/\\d{10}/g,'1234567890').replace(/a\\.n\\.[^\\n]*/gi,'a.n. Nama Contoh')})})()");
let kotak=null;if(tunjuk){const p=await js("(()=>{const e="+EL(tunjuk)+";if(!e)return null;const r=e.getBoundingClientRect();return [r.left,r.top,r.width,r.height]})()");if(!p||p[1]+p[3]<y0||p[1]>y1)throw new Error("tidak terlihat: "+tunjuk+" "+p);
const q=5;p[2]+=Math.min(0,p[0]-q-X0-2);p[0]=Math.max(p[0],X0+q+2);kotak=[(p[0]-q-X0)/LEBAR,(p[1]-q-y0)/(y1-y0),(p[2]+2*q)/LEBAR,(p[3]+2*q)/(y1-y0)].map(v=>+(v*100).toFixed(1))}
const foto=(hasil.length+1)+".webp";fs.writeFileSync(path.join(OUT,foto),Buffer.from((await cdp("Page.captureScreenshot",{format:"webp",quality:82,clip:{x:X0,y:y0,width:LEBAR,height:y1-y0,scale:1.4}})).result.data,"base64"));hasil.push({judul,isi,foto,lebar:LEBAR,tinggi:y1-y0,tunjuk:kotak})};
/** potongan mengikuti letak barangnya, jadi tidak meleset kalau tinggi kartunya berubah */
const ukur=async(sel)=>(await js("(()=>{const r=document.querySelector("+JSON.stringify(sel)+").getBoundingClientRect();return [Math.round(r.top)-8,Math.round(r.bottom)+8]})()"));
await fetch("http://127.0.0.1:4557/atur?buka=1&jam=23:59");
await muat();await tab("penjualan");await klik("[data-sorot=jajan]:not([data-ukuran])");await klik("=Lihat Pesanan");
await Bab("Mencatat penjualan","Ketuk makanannya, lalu Lihat Pesanan. Pilih Tunai kalau langsung dibayar, atau Tagihan kalau belum.",[480,690]);
await muat();await tab("tagihan");
await Bab("Menagih lewat WhatsApp","Di tab Transaksi, ketuk Tagih. Pesannya sudah terisi, tinggal ketuk Buka WA.",[4,128],'[aria-label="Tagih semua yang masih utang"]');
await geser("document.querySelector('[data-sorot=utang]')",-170);
await Bab("Menandai sudah bayar","Geser namanya ke kiri, ketuk Lunas, lalu pilih tanggalnya.",[258,410],"[aria-label=Lunas]");
await muat();await tab("preorder");
await Bab("Menyiapkan pre-order","Centang kotaknya kalau pesanan sudah dikemas. Jumlah porsi ada di ikon panci di atas.",[338,476],'[aria-label^="Tandai "][aria-label$=" sudah dikemas"]');
await muat();await tab("menu");await klik('[aria-label="Tersedia di Pre-order"]');
await Bab("Mengatur menu","Garpu kuning berarti bisa dipesan orang tua. Keranjang kuning berarti ada di Penjualan. Setelah itu ketuk Simpan.",[318,402]);
await muat();await tab("menu");await klik('[aria-label="Tambah menu atau Menu Tetap"]');await klik("=Menu Tetap");
await js("(()=>{const i=document.querySelector('[aria-label=\"Cari menu untuk ditambahkan\"]');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(i,'goreng');i.dispatchEvent(new Event('input',{bubbles:true}))})()");await tidur(400);await js("document.querySelector('[aria-label=\"Menu Tetap\"] [role=checkbox]').click()");await tidur(300);
await Bab("Menu yang ada setiap hari","Di tab Menu, ketuk tanda tambah, pilih Menu Tetap, lalu centang makanannya. Cukup sekali.",[318,438]);
await muat();await tab("kantin");await js("[...document.querySelectorAll('button')].filter(b=>/perlu dicek/.test(b.parentElement.innerText)&&b.querySelector('svg')&&!b.innerText.trim()).at(-1)?.click()");await tidur(400);
await Bab("Melihat uang masuk","Di tab Kantin, usap kartunya untuk bulan lain. Ketuk untuk rincian dan unduh laporan.",await ukur("[data-depan]"));
await js("document.querySelector('.kantin-kapsul').scrollIntoView({block:'center'})");await tidur(400);
await Bab("Pengaturan lain","Edit untuk memperbaiki nama pesanan. Waktu untuk jam ambil. Draf WA untuk isi pesan tagihan. Sampah untuk mengembalikan yang terhapus.",await ukur(".kantin-kapsul"));
fs.writeFileSync(path.resolve(__dirname,"../src/lib/bukuPanduan.ts"),"/* DIBUAT OTOMATIS oleh alat/foto-panduan.cjs. Ubah kalimatnya di sana. tunjuk = [kiri, atas, lebar, tinggi] dalam persen. */\nexport type BabPanduan = { judul: string; isi: string; foto: string; lebar: number; tinggi: number; tunjuk: number[] | null };\nexport const BUKU_PANDUAN: BabPanduan[] = "+JSON.stringify(hasil,null,1)+";\n");
console.log(hasil.length+" topik");
console.log("galat:",galat.length?galat:"tidak ada");ws.close()}finally{chrome.kill()}process.exit(0)})();
