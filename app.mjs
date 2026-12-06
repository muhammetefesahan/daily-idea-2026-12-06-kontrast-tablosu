import { paletOku, matris, ozet, designMd, duzelt, kontrast, seviye, oranYaz, hexYaz, ORNEK_PALET } from './core.mjs';

const $ = id => document.getElementById(id);
const ANAHTAR = 'kontrast-tablosu-v1';
const kacama = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const SINIF = { AAA: 'aaa', AA: 'aa', 'AA büyük': 'buyuk', 'geçmez': 'gecmez' };

let durum = { palet: ORNEK_PALET, hedef: 4.5, secili: { on: 'red', arka: 'ink' } };
function kaydet() { try { localStorage.setItem(ANAHTAR, JSON.stringify(durum)); } catch { /* özel pencere */ } }
function yukle() {
  try {
    const d = JSON.parse(localStorage.getItem(ANAHTAR) || 'null');
    if (typeof d?.palet !== 'string') return;
    durum = { palet: d.palet.slice(0, 5000), hedef: [3, 4.5, 7].includes(d.hedef) ? d.hedef : 4.5, secili: { on: String(d.secili?.on ?? ''), arka: String(d.secili?.arka ?? '') } };
  } catch { /* bozuk */ }
}

$('palet').oninput = () => { durum.palet = $('palet').value; kaydet(); gec(); };
$('hedef').onchange = () => { durum.hedef = +$('hedef').value; kaydet(); ciz(); };
$('ornek').onclick = () => { durum.palet = ORNEK_PALET; durum.secili = { on: 'red', arka: 'ink' }; $('palet').value = durum.palet; kaydet(); ciz(); };
$('kopyala').onclick = async () => {
  try { await navigator.clipboard.writeText($('md').value); $('kopyaNot').textContent = 'Kopyalandı.'; }
  catch { $('md').select(); $('kopyaNot').textContent = 'Seçtim; ⌘C ile kopyala.'; }
};

let zaman = 0;
function gec() { clearTimeout(zaman); zaman = setTimeout(ciz, 120); }

function ciz() {
  const { renkler, hatalar } = paletOku(durum.palet);
  $('paletNot').innerHTML = `${renkler.length} renk okundu.${hatalar.length ? ` <span class="kotu">Okuyamadığım satırlar: ${hatalar.slice(0, 8).join(', ')}</span>` : ''}`;
  if (renkler.length < 2) {
    $('ozet').innerHTML = '<h2>En az iki renk lazım</h2>'; $('matris').innerHTML = ''; $('ayrinti').innerHTML = ''; $('md').value = ''; return;
  }
  const m = matris(renkler);
  const hedef = durum.hedef;
  // Özet: seçili hedefe göre kaç çift geçiyor
  const ciftler = m.flat().filter(h => !h.ayni);
  const gecen = ciftler.filter(h => h.oran >= hedef).length;
  const o = ozet(renkler);
  $('ozet').innerHTML = `<h2>${renkler.length} renk, ${ciftler.length} yazı–zemin çifti</h2>
    <div class="dev">${gecen} <small>çift ${hedefAdi(hedef)} geçiyor (%${Math.round((gecen / ciftler.length) * 100)})</small></div>
    <div class="kutular">
      <div class="aaa"><b>${o.aaa}</b><span>AAA</span></div>
      <div class="aa"><b>${o.aa}</b><span>AA</span></div>
      <div class="buyuk"><b>${o.buyuk}</b><span>sadece büyük yazı</span></div>
      <div class="gecmez"><b>${o.gecmez}</b><span>geçmez</span></div>
    </div>`;

  // Tablo
  $('matris').innerHTML = `<thead><tr><th></th>${renkler.map(r => `<th scope="col"><span class="ornek" style="background:${r.hex}"></span>${kacama(r.ad)}</th>`).join('')}</tr></thead><tbody>`
    + m.map((satir, i) => `<tr><th scope="row"><span class="ornek" style="background:${renkler[i].hex}"></span>${kacama(renkler[i].ad)}</th>${satir.map((h, j) => {
      if (h.ayni) return '<td class="ayni"></td>';
      const secili = durum.secili.on === renkler[i].ad && durum.secili.arka === renkler[j].ad;
      return `<td class="${SINIF[h.seviye.ad]}${h.oran >= hedef ? ' hedef' : ''}${secili ? ' secili' : ''}" style="background:${renkler[j].hex};color:${renkler[i].hex}" data-i="${i}" data-j="${j}" tabindex="0" title="${kacama(renkler[i].ad)} yazı, ${kacama(renkler[j].ad)} zemin: ${oranYaz(h.oran)}:1">
        <b>Aa</b><small>${oranYaz(h.oran)}</small></td>`;
    }).join('')}</tr>`).join('') + '</tbody>';
  $('matris').querySelectorAll('td[data-i]').forEach(td => {
    const sec = () => { durum.secili = { on: renkler[+td.dataset.i].ad, arka: renkler[+td.dataset.j].ad }; kaydet(); ciz(); };
    td.onclick = sec;
    td.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sec(); } };
  });

  // Ayrıntı
  let on = renkler.find(r => r.ad === durum.secili.on), arka = renkler.find(r => r.ad === durum.secili.arka);
  if (!on || !arka || on === arka) { on = renkler[0]; arka = renkler[1]; }
  ayrintiCiz(on, arka, hedef, renkler);
  $('md').value = designMd(renkler);
}

const hedefAdi = h => (h === 7 ? 'AAA hedefini' : h === 3 ? 'büyük yazı hedefini' : 'AA hedefini');

function ayrintiCiz(on, arka, hedef, renkler) {
  const o = kontrast(on.rgb, arka.rgb), sv = seviye(o);
  const d = duzelt(on.rgb, arka.rgb, hedef);
  const ad = kacama(on.ad), zad = kacama(arka.ad);
  const onizleme = (yazi, zemin) => `<div class="onizleme" style="background:${zemin};color:${yazi}"><p class="buyuk-yazi">Büyük başlık</p><p>Normal boyda bir paragraf. Okunuyor mu?</p><p class="kucuk-yazi">Küçük not yazısı · 13 piksel</p></div>`;
  $('ayrinti').innerHTML = `<h2>${ad} yazı, ${zad} zemin</h2>
    <div class="ikili">
      <div>${onizleme(on.hex, arka.hex)}
        <p class="oran"><b>${oranYaz(o)}:1</b> <span class="rozet ${SINIF[sv.ad]}">${sv.ad}</span></p>
        <p class="not">${sv.normal ? 'Her boyutta yazı için uygun.' : sv.buyuk ? 'Sadece büyük yazı (18 pt ya da 14 pt kalın) ve simgeler için uygun.' : 'Yazı için uygun değil; süs ya da kenarlık olarak kullan.'}</p>
      </div>
      <div>${!d ? `<p class="not">Bu zeminde ${hedefAdi(hedef)} tutturmak için ne siyah ne beyaz yetiyor; zemini değiştirmek gerekir.</p>` : d.degisti
        ? `${onizleme(hexYaz(d.renk), arka.hex)}
          <p class="oran"><b>${oranYaz(d.oran)}:1</b> <span class="rozet ${SINIF[seviye(d.oran).ad]}">${seviye(d.oran).ad}</span></p>
          <p class="not">Öneri: <b class="kod">${hexYaz(d.renk)}</b>. ${ad} renginin tonunu koruyup biraz daha ${d.yon} yaptım.</p>
          <button type="button" id="ekle" class="ikinci">Palete “${ad}-yazi” diye ekle</button>`
        : `<p class="not">Bu çift ${hedefAdi(hedef)} zaten geçiyor; değişiklik gerekmiyor.</p>`}
      </div>
    </div>`;
  const b = $('ekle');
  if (b) b.onclick = () => {
    const yeni = `${on.ad}-yazi`;
    if (!renkler.some(r => r.ad === yeni)) durum.palet = durum.palet.replace(/\s*$/, '') + `\n${yeni}: ${hexYaz(d.renk)}`;
    durum.secili = { on: yeni, arka: arka.ad };
    $('palet').value = durum.palet; kaydet(); ciz();
  };
}

if (!new URLSearchParams(location.search).has('ornek')) yukle();
$('palet').value = durum.palet;
$('hedef').value = String(durum.hedef);
ciz();
