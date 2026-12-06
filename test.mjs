import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { uret } from './yap.mjs';
import { hexOku, hexYaz, goreliParlaklik, kontrast, seviye, oranYaz, oklch, duzelt, paletOku, matris, ozet, designMd, ORNEK_PALET } from './core.mjs';

let sayac = 0;
const kontrol = (ad, fn) => { try { fn(); sayac++; } catch (e) { console.error('✗ ' + ad); throw e; } };
const yakin = (a, b, tol, ad = '') => assert.ok(Math.abs(a - b) <= tol, `${ad} ${a} ≉ ${b} (±${tol})`);
const H = hexOku;

// ---------- Okuma ----------
kontrol('Hex okuma: 6 hane, 3 hane, # olmadan', () => {
  assert.deepEqual(H('#ff8a3d'), { r: 255, g: 138, b: 61 });
  assert.deepEqual(H('F83'), { r: 255, g: 136, b: 51 });
  for (const s of ['#12345', 'zzzzzz', '', '#1234567']) assert.equal(H(s), null, s);
});
kontrol('Hex yazma gidiş dönüş', () => assert.equal(hexYaz(H('#0D0709')), '#0d0709'));

// ---------- WCAG ----------
kontrol('Beyazın parlaklığı 1, siyahın 0', () => { yakin(goreliParlaklik(H('#fff')), 1, 1e-12); assert.equal(goreliParlaklik(H('#000')), 0); });
kontrol('Siyah–beyaz 21:1, aynı renk 1:1', () => { yakin(kontrast(H('#000'), H('#fff')), 21, 1e-9); assert.equal(kontrast(H('#5fd7ff'), H('#5fd7ff')), 1); });
kontrol('#777 beyaz üstünde 4,48: AA’ya kıl payı yetmez', () => {
  const o = kontrast(H('#777'), H('#fff'));
  yakin(o, 4.48, 0.005);
  assert.equal(seviye(o).ad, 'AA büyük');
  assert.equal(oranYaz(o), '4,47');
});
kontrol('#767676 beyaz üstünde AA geçer (bilinen en açık gri)', () => assert.ok(kontrast(H('#767676'), H('#fff')) >= 4.5));
kontrol('Kontrast simetrik', () => yakin(kontrast(H('#ff8a3d'), H('#1a0d10')), kontrast(H('#1a0d10'), H('#ff8a3d')), 1e-12));
kontrol('Seviye eşikleri', () => {
  assert.deepEqual([7, 6.99, 4.5, 4.49, 3, 2.99].map(o => seviye(o).ad), ['AAA', 'AA', 'AA', 'AA büyük', 'AA büyük', 'geçmez']);
});

// ---------- OKLCH ve düzeltme ----------
kontrol('OKLCH: beyazın açıklığı 1, siyahınki 0, griler doygunluksuz', () => {
  yakin(oklch(H('#fff')).L, 1, 1e-6); yakin(oklch(H('#000')).L, 0, 1e-6); yakin(oklch(H('#808080')).C, 0, 1e-6);
});
kontrol('Zaten geçen çift değişmez', () => assert.equal(duzelt(H('#fff1d2'), H('#0d0709')).degisti, false));
kontrol('Efendi kırmızısı koyu zeminde yazı olarak geçmiyor; düzeltilmiş hali geçiyor ve tonu aynı kalıyor', () => {
  const kir = H('#c8322b'), zem = H('#0d0709');
  assert.ok(kontrast(kir, zem) < 4.5);
  const d = duzelt(kir, zem);
  assert.ok(d.oran >= 4.5 && d.oran < 4.8, `oran ${d.oran}`);
  assert.equal(d.yon, 'açık');
  yakin(oklch(d.renk).h, oklch(kir).h, 0.05, 'ton');
});
kontrol('400 rastgele çiftte düzeltme hedefi tutturur ya da imkânsızsa null döner', () => {
  let s = 17;
  const r = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return Math.floor((s / 4294967296) * 256); };
  let yok = 0;
  for (let k = 0; k < 400; k++) {
    const on = { r: r(), g: r(), b: r() }, arka = { r: r(), g: r(), b: r() };
    for (const hedef of [3, 4.5, 7]) {
      const d = duzelt(on, arka, hedef);
      if (!d) { yok++; assert.ok(kontrast({ r: 255, g: 255, b: 255 }, arka) < hedef && kontrast({ r: 0, g: 0, b: 0 }, arka) < hedef, `çift ${k}: imkânsız değildi`); continue; }
      assert.ok(d.oran >= hedef, `çift ${k} hedef ${hedef}: ${d.oran}`);
    }
  }
  console.log(`  (1200 denemenin ${yok} tanesinde ne siyah ne beyaz hedefe yetiyordu)`);
});

// ---------- Palet ----------
kontrol('Palet okuma: farklı yazımlar, hatalı satır numaraları', () => {
  const { renkler, hatalar } = paletOku('--gold: #ffcf3a;\n#abc\nmavi #12f\n\nbozuk\nad: #12345g\n// not');
  assert.deepEqual(renkler.map(r => [r.ad, r.hex]), [['gold', '#ffcf3a'], ['#aabbcc', '#aabbcc'], ['mavi', '#1122ff']]);
  assert.deepEqual(hatalar, [5, 6]);
});
kontrol('Efendi paleti: 10 renk, 90 çift', () => {
  const { renkler } = paletOku(ORNEK_PALET);
  assert.equal(renkler.length, 10);
  const o = ozet(renkler);
  assert.equal(o.toplam, 90);
  assert.equal(o.aaa + o.aa + o.buyuk + o.gecmez, 90);
  assert.equal(matris(renkler).length, 10);
});
kontrol('DESIGN.md: belirteç tablosu ve sadece en az 3:1 olan çiftler', () => {
  const { renkler } = paletOku('siyah: #000\nbeyaz: #fff\ngri: #777');
  const md = designMd(renkler);
  assert.match(md, /\| `siyah` \| `#000000` \|/);
  assert.match(md, /\| `beyaz` \| `siyah` \| 21,00 \| her boyutta yazı \|/);
  assert.match(md, /\| `gri` \| `beyaz` \| 4,47 \| sadece büyük yazı ve simge \|/);
  // 3 renkten 6 çift çıkar, hepsi en az 3:1
  assert.equal(md.split('\n').filter(l => /^\| `.+` \| `.+` \| \d/.test(l)).length, 6);
  const az = designMd(paletOku('a: #777\nb: #888').renkler);
  assert.equal(az.split('\n').filter(l => /^\| `.+` \| `.+` \| \d/.test(l)).length, 0, 'birbirine yakın griler listeye girmez');
});

kontrol('index.html güncel: sayfa.html + style.css + core.mjs + app.mjs’ten üretilenle aynı (değilse: node yap.mjs)', () => {
  assert.equal(readFileSync(new URL('index.html', import.meta.url), 'utf8'), uret());
});
kontrol('index.html ayrı modül dosyası yüklemiyor (çift tıklayınca çalışsın)', () => {
  const h = readFileSync(new URL('index.html', import.meta.url), 'utf8');
  assert.ok(!/<script[^>]+src=/.test(h) && !/href="style\.css"/.test(h));
});

console.log(`${sayac} kontrol geçti.`);
