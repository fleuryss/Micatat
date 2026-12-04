/* ─── DATA ─── */
const MENU = [
  { name:'Mie Ayam Original',   price:13000, cat:'mie' },
  { name:'Mie Yamin Manis',     price:14000, cat:'mie' },
  { name:'Mie Yamin Asin',      price:14000, cat:'mie' },
  { name:'Mie Ayam + Bakso',    price:17000, cat:'mie' },
  { name:'Kwetiaw Goreng',      price:14000, cat:'mie' },
  { name:'Pangsit Rebus',       price:12000, cat:'mie' },
  { name:'Pangsit Goreng',      price:12000, cat:'mie' },
  { name:'Bakso Kuah (Porsi)',   price:15000, cat:'lauk'},
  { name:'Ayam Lalapan + Nasi', price:17000, cat:'lauk'},
  { name:'Nasi Putih',          price: 5000, cat:'lauk'},
  { name:'Es Teh Manis',        price: 4000, cat:'minum'},
  { name:'Teh Hangat',          price: 3000, cat:'minum'},
  { name:'Es Jeruk',            price: 5000, cat:'minum'},
  { name:'Air Mineral',         price: 4000, cat:'minum'},
];

let cart = [];
let orders = JSON.parse(localStorage.getItem('mc_orders')||'[]');
let onlineData = JSON.parse(localStorage.getItem('mc_online')||'{"gofood":0,"grab":0,"shopee":0}');
let stokPrepped = JSON.parse(localStorage.getItem('mc_stok_prepped')||'{}');
let sim7Active = localStorage.getItem('mc_sim7') === 'true';

// Reset data setiap hari baru (cek tanggal)
const today = new Date().toDateString();
const storedDate = localStorage.getItem('mc_date');
if (storedDate !== today) {
  orders = [];
  onlineData = {gofood:0,"grab":0,"shopee":0};
  stokPrepped = {};
  localStorage.setItem('mc_date', today);
  persist();
}

function persist() {
  localStorage.setItem('mc_orders', JSON.stringify(orders));
  localStorage.setItem('mc_online', JSON.stringify(onlineData));
  localStorage.setItem('mc_stok_prepped', JSON.stringify(stokPrepped));
  localStorage.setItem('mc_sim7', sim7Active ? 'true' : 'false');
}

function fmt(n) { return 'Rp ' + n.toLocaleString('id-ID'); }

/* ─── NAVIGATION ─── */
function goTo(page) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('visible'));
  document.getElementById('page-' + page).classList.add('visible');
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.querySelector(`[data-nav="${page}"]`).classList.add('active');
  if (page === 'riwayat') renderHistory();
  if (page === 'laporan') renderReport();
  if (page === 'stok') renderStok();
}

/* ─── MENU GRID ─── */
let currentCat = 'semua';
function filterCat(cat, btn) {
  currentCat = cat;
  document.querySelectorAll('.cat-tab').forEach(t => t.classList.remove('active'));
  btn.classList.add('active');
  renderMenu();
}
function renderMenu() {
  const grid = document.getElementById('menuGrid');
  const items = currentCat === 'semua' ? MENU : MENU.filter(m => m.cat === currentCat);
  grid.innerHTML = items.map(m => `
    <div class="menu-card" onclick="addToCart('${m.name}',${m.price})">
      <div class="m-name">${m.name}</div>
      <div class="m-price">${fmt(m.price)}</div>
    </div>
  `).join('');
}
renderMenu();

/* ─── CART ─── */
function addToCart(name, price) {
  const ex = cart.find(i => i.name === name);
  if (ex) ex.qty++; else cart.push({name, price, qty:1});
  renderCart();
}
function chgQty(name, d) {
  const item = cart.find(i => i.name === name);
  if (!item) return;
  item.qty += d;
  if (item.qty <= 0) cart = cart.filter(i => i.name !== name);
  renderCart();
}
function clearCart() { cart = []; renderCart(); }
function cartTotal() { return cart.reduce((s,i) => s + i.price * i.qty, 0); }

function renderCart() {
  const body = document.getElementById('cartBody');
  const totalEl = document.getElementById('totalDisplay');
  const btnC = document.getElementById('btnCash');
  const btnQ = document.getElementById('btnQris');

  if (!cart.length) {
    body.innerHTML = '<div class="cart-empty"><span class="ce-icon">🛒</span>Ketuk menu di kiri<br>untuk mulai mencatat</div>';
    totalEl.textContent = 'Rp 0';
    btnC.disabled = btnQ.disabled = true;
    return;
  }
  body.innerHTML = cart.map(i => `
    <div class="cart-row">
      <div class="cr-info">
        <div class="cr-name">${i.name}</div>
        <div class="cr-sub">${fmt(i.price)} × ${i.qty} = ${fmt(i.price*i.qty)}</div>
      </div>
      <div class="qty-ctrl">
        <button class="btn-q" onclick="chgQty('${i.name}',-1)">−</button>
        <span class="qty-num">${i.qty}</span>
        <button class="btn-q" onclick="chgQty('${i.name}',1)">+</button>
      </div>
    </div>
  `).join('');
  totalEl.textContent = fmt(cartTotal());
  btnC.disabled = btnQ.disabled = false;
}

/* ─── PAYMENT ─── */
function payCash() {
  if (confirm(`Konfirmasi pembayaran TUNAI\n${fmt(cartTotal())}?`)) confirmPay('Tunai');
}
function openQris() {
  document.getElementById('qrisAmount').textContent = fmt(cartTotal());
  document.getElementById('qrisModal').classList.add('open');
}
function closeModal() { document.getElementById('qrisModal').classList.remove('open'); }

function confirmPay(method) {
  const order = {
    id: 'TRX-' + String(orders.length + 1).padStart(3,'0'),
    time: new Date().toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit',second:'2-digit'}),
    items: cart.map(i => ({...i})),
    total: cartTotal(),
    method
  };
  orders.push(order);
  persist();
  updateRecap();
  closeModal();
  cart = [];
  renderCart();
  showToast(`${order.id} — ${fmt(order.total)} [${method}] tercatat ✓`);
}

function updateRecap() {
  document.getElementById('recapCount').textContent = orders.length;
  document.getElementById('recapTotal').textContent = fmt(orders.reduce((s,o) => s + o.total, 0));
  document.getElementById('navBadge').textContent = orders.length;
}
updateRecap();

function showToast(msg) {
  const t = document.getElementById('toast');
  document.getElementById('toastMsg').textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 3000);
}

/* ─── RIWAYAT ─── */
function renderHistory() {
  const filter = document.getElementById('filterMethod').value;
  const list = filter === 'all' ? orders : orders.filter(o => o.method === filter);
  const body = document.getElementById('historyBody');

  if (!list.length) {
    body.innerHTML = '<tr><td colspan="6" class="trx-empty">Tidak ada transaksi yang cocok.</td></tr>';
    return;
  }
  body.innerHTML = list.slice().reverse().map(o => {
    const items = o.items.map(i => `${i.name} ×${i.qty}`).join(', ');
    const pillClass = o.method === 'Tunai' ? 'pill-tunai' : 'pill-qris';
    return `<tr>
      <td style="font-weight:700;font-size:.82rem">${o.id}</td>
      <td>${o.time}</td>
      <td style="max-width:220px">${items}</td>
      <td><span class="pill ${pillClass}">${o.method}</span></td>
      <td style="font-weight:700">${fmt(o.total)}</td>
      <td><button class="btn-text" style="color:var(--c-red,#dc2626)" onclick="deleteOrder('${o.id}')">🗑️ Hapus</button></td>
    </tr>`;
  }).join('');
}

function deleteOrder(id) {
  if (!confirm(`Hapus transaksi ${id}?`)) return;
  orders = orders.filter(o => o.id !== id);
  persist();
  updateRecap();
  renderHistory();
  renderReport();
  showToast(`${id} dihapus ✓`);
}
function exportCSV() {
  if (!orders.length) { alert('Belum ada data untuk diekspor.'); return; }
  let csv = 'ID,Waktu,Item,Metode,Total\n';
  orders.forEach(o => {
    const items = o.items.map(i => `${i.name} x${i.qty}`).join(' | ');
    csv += `${o.id},${o.time},"${items}",${o.method},${o.total}\n`;
  });
  const blob = new Blob([csv], {type:'text/csv'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `micatat-riwayat-${new Date().toISOString().slice(0,10)}.csv`;
  a.click();
}

/* ─── LAPORAN ─── */
function saveOnline() {
  onlineData.gofood = parseInt(document.getElementById('inGofood').value) || 0;
  onlineData.grab   = parseInt(document.getElementById('inGrab').value)   || 0;
  onlineData.shopee = parseInt(document.getElementById('inShopee').value) || 0;
  persist();
  renderReport();
  showToast('Pemasukan online disimpan ✓');
}

function renderReport() {
  const dineTotal = orders.reduce((s,o) => s + o.total, 0);
  const dineCount = orders.length;
  const onTotal = onlineData.gofood + onlineData.grab + onlineData.shopee;
  const grand = dineTotal + onTotal;

  // Stat cards
  document.getElementById('statDine').textContent = fmt(dineTotal);
  document.getElementById('statDineCount').textContent = dineCount;
  document.getElementById('statOnline').textContent = fmt(onTotal);
  document.getElementById('statGrand').textContent = fmt(grand);

  // Populate online inputs
  document.getElementById('inGofood').value = onlineData.gofood || '';
  document.getElementById('inGrab').value   = onlineData.grab   || '';
  document.getElementById('inShopee').value = onlineData.shopee || '';

  // Bar chart – smart label placement
  const max = Math.max(dineTotal, onlineData.gofood, onlineData.grab, onlineData.shopee, 1);
  function setBar(id, valId, value) {
    const pctNum = value / max * 100;
    const w = Math.max(pctNum, value > 0 ? 8 : 0);
    document.getElementById(id).style.width = w + '%';
    const valEl = document.getElementById(valId);
    valEl.textContent = fmt(value);
    // If bar is too narrow, put label outside (dark text); otherwise inside (white text)
    if (w < 20) { valEl.className = 'bar-val outside'; } else { valEl.className = 'bar-val inside'; }
  }
  setBar('barDine','barDineVal',dineTotal);
  setBar('barGofood','barGofoodVal',onlineData.gofood);
  setBar('barGrab','barGrabVal',onlineData.grab);
  setBar('barShopee','barShopeeVal',onlineData.shopee);

  // Breakdown table
  const tunaiTotal = orders.filter(o=>o.method==='Tunai').reduce((s,o)=>s+o.total,0);
  const qrisTotal  = orders.filter(o=>o.method==='QRIS').reduce((s,o)=>s+o.total,0);

  document.getElementById('breakdownBody').innerHTML = `
    <tr><td>💵 Dine-in (Tunai)</td><td style="text-align:right">${fmt(tunaiTotal)}</td></tr>
    <tr><td>📱 Dine-in (QRIS)</td><td style="text-align:right">${fmt(qrisTotal)}</td></tr>
    <tr><td>🟢 GoFood</td><td style="text-align:right">${fmt(onlineData.gofood)}</td></tr>
    <tr><td>🔵 GrabFood</td><td style="text-align:right">${fmt(onlineData.grab)}</td></tr>
    <tr><td>🟠 ShopeeFood</td><td style="text-align:right">${fmt(onlineData.shopee)}</td></tr>
  `;
  document.getElementById('breakdownFoot').innerHTML = `
    <tr><td>Total Pemasukan Hari Ini</td><td style="text-align:right;font-size:1.1rem;color:var(--c-brand-dark)">${fmt(grand)}</td></tr>
  `;
}

/* ─── ESTIMASI BAHAN BAKU (STOK BESOK) ─── */
// Data simulasi rata-rata 7 hari terakhir (untuk demo kondisi ≥ 7 hari)
const DEMO_7D_AVG = {
  mie: 24,      // Mie Ayam, Mie Yamin, Mie Ayam+Bakso
  lalapan: 11,  // Ayam Lalapan + Nasi
  bakso: 9,     // Bakso Kuah + Mie Ayam Bakso
  kwetiaw: 5,   // Kwetiaw Goreng
  pangsit: 7    // Pangsit Rebus & Goreng
};

function toggleSim7() {
  sim7Active = !sim7Active;
  persist();
  renderStok();
  showToast(sim7Active ? 'Mode Simulasi 7 Hari aktif ✓' : 'Kembali ke mode data aktual hari ini');
}

function togglePrep(id) {
  stokPrepped[id] = !stokPrepped[id];
  persist();
  renderStok();
}

function countTodayGroups() {
  const g = { mie:0, lalapan:0, bakso:0, kwetiaw:0, pangsit:0, totalFood:0 };
  orders.forEach(o => {
    o.items.forEach(it => {
      const n = it.name;
      if (n.includes('Mie')) { g.mie += it.qty; g.totalFood += it.qty; }
      if (n.includes('Bakso')) { g.bakso += it.qty; if (!n.includes('Mie')) g.totalFood += it.qty; }
      if (n.includes('Lalapan')) { g.lalapan += it.qty; g.totalFood += it.qty; }
      if (n.includes('Kwetiaw')) { g.kwetiaw += it.qty; g.totalFood += it.qty; }
      if (n.includes('Pangsit')) { g.pangsit += it.qty; g.totalFood += it.qty; }
    });
  });
  return g;
}

function roundHalf(val) {
  return Math.max(0.5, Math.ceil(val * 2) / 2);
}

function renderStok() {
  const condMult = parseFloat(document.getElementById('stokCond').value) || 1;
  const todayG = countTodayGroups();

  // Banner & Simulasi button state
  const banner = document.getElementById('stokBanner');
  const simBtn = document.getElementById('btnSim7');
  if (sim7Active) {
    banner.classList.add('mode-ready');
    document.getElementById('sbIcon').textContent = '✅';
    document.getElementById('sbTitle').textContent = 'Akurasi Tinggi (Berbasis Data Historis 7 Hari)';
    document.getElementById('sbDesc').textContent = 'Menggabungkan rata-rata 7 hari terakhir + penjualan aktual hari ini agar estimasi stabil dan mencegah bahan basi.';
    simBtn.classList.add('active');
    simBtn.textContent = '✓ Simulasi 7 Hari Aktif';
  } else {
    banner.classList.remove('mode-ready');
    document.getElementById('sbIcon').textContent = '⏳';
    document.getElementById('sbTitle').textContent = 'Estimasi Awal (Data < 7 Hari)';
    document.getElementById('sbDesc').textContent = 'Belum genap 7 hari pencatatan. Menggunakan data kasir hari ini (atau baseline minimal warung). Akurasi akan meningkat otomatis.';
    simBtn.classList.remove('active');
    simBtn.textContent = '🧪 Simulasi Data 7 Hari';
  }

  // Hitung porsi basis (jika hari ini kosong & bukan simulasi, pakai baseline minimal warung agar tetap informatif)
  const isEmptyToday = todayG.totalFood === 0;
  const basis = {
    mie:     sim7Active ? Math.round((DEMO_7D_AVG.mie * 0.7) + (todayG.mie || DEMO_7D_AVG.mie) * 0.3) : (todayG.mie || (isEmptyToday ? 15 : 0)),
    lalapan: sim7Active ? Math.round((DEMO_7D_AVG.lalapan * 0.7) + (todayG.lalapan || DEMO_7D_AVG.lalapan) * 0.3) : (todayG.lalapan || (isEmptyToday ? 8 : 0)),
    bakso:   sim7Active ? Math.round((DEMO_7D_AVG.bakso * 0.7) + (todayG.bakso || DEMO_7D_AVG.bakso) * 0.3) : (todayG.bakso || (isEmptyToday ? 6 : 0)),
    kwetiaw: sim7Active ? Math.round((DEMO_7D_AVG.kwetiaw * 0.7) + (todayG.kwetiaw || DEMO_7D_AVG.kwetiaw) * 0.3) : (todayG.kwetiaw || (isEmptyToday ? 4 : 0)),
    pangsit: sim7Active ? Math.round((DEMO_7D_AVG.pangsit * 0.7) + (todayG.pangsit || DEMO_7D_AVG.pangsit) * 0.3) : (todayG.pangsit || (isEmptyToday ? 5 : 0))
  };

  // Tambahkan buffer keamanan 5% + pengali kondisi hari
  const factor = 1.05 * condMult;
  const est = {
    mie:     Math.ceil(basis.mie * factor),
    lalapan: Math.ceil(basis.lalapan * factor),
    bakso:   Math.ceil(basis.bakso * factor),
    kwetiaw: Math.ceil(basis.kwetiaw * factor),
    pangsit: Math.ceil(basis.pangsit * factor)
  };
  const totalEstPortions = est.mie + est.lalapan + est.kwetiaw + est.pangsit + Math.max(0, est.bakso - Math.floor(est.mie * 0.3));

  // KPI
  document.getElementById('stokTodayPortions').textContent = todayG.totalFood + ' porsi';
  document.getElementById('stokTargetPortions').textContent = totalEstPortions + ' porsi';
  document.getElementById('stokBasisSub').textContent = (!sim7Active && isEmptyToday)
    ? 'Baseline awal warung (+5% buffer)'
    : 'Termasuk +5% cadangan aman';

  // Konversi ke satuan bahan baku familiar Warung Mi 021 (sesuai transkrip wawancara)
  const kgMie = roundHalf(est.mie / 10);              // 1 kg mie ≈ 10 porsi
  const kgAyamMie = roundHalf(est.mie / 12);          // 1 kg ayam toping ≈ 12 porsi (2-3 sendok/porsi)
  const ikatSayur = Math.max(1, Math.ceil((est.mie + est.lalapan + est.kwetiaw) / 14)); // ~14 porsi per ikat besar sawi+lalapan
  const potongAyam = est.lalapan;                     // 1 potong ayam per porsi lalapan
  const butirBakso = est.bakso * 4;                   // ~4 butir per porsi bakso

  const ingredients = [
    {
      id: 'mie',
      icon: '🍜',
      name: 'Mie Basah',
      qty: `${kgMie} kg`,
      tag: 'Belanja Harian',
      tagClass: 'tag-harian',
      note: `Untuk ±${est.mie} porsi (Mie Ayam, Mie Yamin, & Mie Bakso memakai mie yang sama).`
    },
    {
      id: 'ayam_mie',
      icon: '🍗',
      name: 'Ayam Toping Mie',
      qty: `${kgAyamMie} kg`,
      tag: 'Tahan Maks. 2 Hari',
      tagClass: 'tag-harian',
      note: `Takaran 2–3 sendok/porsi (±${est.mie} porsi). Bisa dihangatkan ulang jika bersisa.`
    },
    {
      id: 'sayur',
      icon: '🥬',
      name: 'Sayur Sawi & Lalapan',
      qty: `${ikatSayur} ikat besar`,
      tag: 'Harus Segar Harian',
      tagClass: 'tag-harian',
      note: `Tidak tahan di freezer — beli secukupnya untuk ±${est.mie + est.lalapan + est.kwetiaw} porsi agar tidak layu/basi.`
    },
    {
      id: 'ayam_lalapan',
      icon: '🍖',
      name: 'Ayam Potong (Lalapan)',
      qty: `${potongAyam} potong`,
      tag: 'Belanja Harian',
      tagClass: 'tag-harian',
      note: `Estimasi ${est.lalapan} porsi Ayam Lalapan (setara ±${roundHalf(potongAyam / 8)} ekor ayam potong 8).`
    },
    {
      id: 'bakso',
      icon: '🍢',
      name: 'Stok Bakso (Freezer)',
      qty: `${butirBakso} butir`,
      tag: 'Cek Stok Freezer',
      tagClass: 'tag-mingguan',
      note: `Kebutuhan besok ±${est.bakso} porsi. Bikin stok mingguan jika isi freezer sudah menipis.`
    }
  ];

  const readyCount = ingredients.filter(x => stokPrepped[x.id]).length;
  document.getElementById('stokPrepCount').textContent = `${readyCount} / ${ingredients.length}`;

  document.getElementById('stokGrid').innerHTML = ingredients.map(ing => {
    const isPrepped = !!stokPrepped[ing.id];
    return `
      <div class="stok-card ${isPrepped ? 'prepped' : ''}">
        <div class="stok-top">
          <div class="stok-name"><span>${ing.icon}</span>${ing.name}</div>
          <span class="stok-tag ${ing.tagClass}">${ing.tag}</span>
        </div>
        <div class="stok-qty">Siapkan ±${ing.qty}</div>
        <div class="stok-note">${ing.note}</div>
        <button class="btn-prep" onclick="togglePrep('${ing.id}')">
          ${isPrepped ? '✓ Sudah Disiapkan' : 'Tandai Sudah Siap'}
        </button>
      </div>
    `;
  }).join('');

  // Tabel rincian per kelompok menu
  document.getElementById('stokMenuBody').innerHTML = `
    <tr>
      <td>🍜 Mie Ayam / Yamin / Mie Bakso</td>
      <td style="text-align:right">${basis.mie} porsi</td>
      <td style="text-align:right;font-weight:700">${est.mie} porsi</td>
      <td style="text-align:right">Mie ${kgMie} kg · Ayam ${kgAyamMie} kg</td>
    </tr>
    <tr>
      <td>🍖 Ayam Lalapan + Nasi</td>
      <td style="text-align:right">${basis.lalapan} porsi</td>
      <td style="text-align:right;font-weight:700">${est.lalapan} porsi</td>
      <td style="text-align:right">${potongAyam} potong ayam · Lalapan</td>
    </tr>
    <tr>
      <td>🍢 Bakso Kuah &amp; Campur</td>
      <td style="text-align:right">${basis.bakso} porsi</td>
      <td style="text-align:right;font-weight:700">${est.bakso} porsi</td>
      <td style="text-align:right">${butirBakso} butir bakso (freezer)</td>
    </tr>
    <tr>
      <td>🥡 Kwetiaw &amp; Pangsit</td>
      <td style="text-align:right">${basis.kwetiaw + basis.pangsit} porsi</td>
      <td style="text-align:right;font-weight:700">${est.kwetiaw + est.pangsit} porsi</td>
      <td style="text-align:right">Kwetiaw ${est.kwetiaw} bks · Kulit pangsit</td>
    </tr>
  `;
}