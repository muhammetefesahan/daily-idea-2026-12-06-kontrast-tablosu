// Kontrast Tablosu: bir paletteki her yazı rengi–zemin rengi çiftinin WCAG 2 kontrast oranı,
// geçmeyen çiftler için tonu koruyup sadece açıklığını değiştirerek en yakın geçen rengi önerme,
// ve sonuçlardan bir DESIGN.md parçası üretme.

// ---------- Renk okuma ----------
// "#ff8a3d", "ff8a3d", "#f83" -> { r, g, b } (0–255). Geçersizse null.
export function hexOku(yazi) {
  let s = String(yazi).trim().replace(/^#/, '').toLowerCase();
  if (/^[0-9a-f]{3}$/.test(s)) s = s.split('').map(c => c + c).join('');
  if (!/^[0-9a-f]{6}$/.test(s)) return null;
  return { r: parseInt(s.slice(0, 2), 16), g: parseInt(s.slice(2, 4), 16), b: parseInt(s.slice(4, 6), 16) };
}
export const hexYaz = ({ r, g, b }) => '#' + [r, g, b].map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');

// ---------- WCAG 2 ----------
// sRGB kanalını doğrusal ışığa çevir
const dogrusal = c => { const v = c / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
export function goreliParlaklik({ r, g, b }) { return 0.2126 * dogrusal(r) + 0.7152 * dogrusal(g) + 0.0722 * dogrusal(b); }
export function kontrast(a, b) {
  const la = goreliParlaklik(a), lb = goreliParlaklik(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}
// Seviye: normal yazı için AA 4,5 / AAA 7; büyük yazı (18 pt ya da 14 pt kalın) için AA 3 / AAA 4,5
export function seviye(oran) {
  if (oran >= 7) return { ad: 'AAA', normal: true, buyuk: true };
  if (oran >= 4.5) return { ad: 'AA', normal: true, buyuk: true };
  if (oran >= 3) return { ad: 'AA büyük', normal: false, buyuk: true };
  return { ad: 'geçmez', normal: false, buyuk: false };
}
// Oranı aşağı doğru kes: 4,499 "4,50" görünüp geçmiş sanılmasın
export const oranYaz = o => (Math.floor(o * 100) / 100).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// ---------- OKLab / OKLCH (tonu koruyarak açıklık değiştirmek için) ----------
function rgbOklab({ r, g, b }) {
  const R = dogrusal(r), G = dogrusal(g), B = dogrusal(b);
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  return {
    L: 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
    a: 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
    b: 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s,
  };
}
const geri = v => { const x = Math.max(0, Math.min(1, v)); return 255 * (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055); };
function oklabRgbHam({ L, a, b }) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.2914855480 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s];
}
// Renk aralığı dışına çıkarsa doygunluğu (kroma) azaltarak içeri al
function oklchRgb(L, C, h) {
  let lo = 0, hi = C;
  const dene = c => oklabRgbHam({ L, a: c * Math.cos(h), b: c * Math.sin(h) });
  const icinde = v => v.every(x => x >= -1e-6 && x <= 1 + 1e-6);
  if (!icinde(dene(C))) {
    for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (icinde(dene(m))) lo = m; else hi = m; }
    C = lo;
  }
  const [R, G, B] = dene(C);
  return { r: Math.round(geri(R)), g: Math.round(geri(G)), b: Math.round(geri(B)) };
}
export function oklch(rgb) { const { L, a, b } = rgbOklab(rgb); return { L, C: Math.hypot(a, b), h: Math.atan2(b, a) }; }

// ---------- Düzeltme ----------
// Yazı rengini (on), zemin (arka) üzerinde en az "hedef" oranına ulaşacak şekilde değiştir:
// ton (h) ve doygunluk (C, gerekirse azalarak) korunur, sadece açıklık (L) kaydırılır.
// Hem açma hem koyultma denenir; açıklık farkı küçük olan seçilir.
export function duzelt(on, arka, hedef = 4.5) {
  if (kontrast(on, arka) >= hedef) return { renk: on, oran: kontrast(on, arka), degisti: false };
  const { L, C, h } = oklch(on);
  const yonler = [];
  for (const yon of [1, -1]) {
    const uc = yon > 0 ? 1 : 0;
    const renkL = l => oklchRgb(l, C, h);
    if (kontrast(renkL(uc), arka) < hedef) continue;   // bu yönde hiç yetişmiyor
    let a = L, b = uc;
    for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (kontrast(renkL(m), arka) >= hedef) b = m; else a = m; }
    // Yuvarlamadan sonra da geçtiğinden emin ol
    let l = b, renk = renkL(l);
    for (let i = 0; i < 50 && kontrast(renk, arka) < hedef; i++) { l = Math.max(0, Math.min(1, l + yon * 0.002)); renk = renkL(l); }
    yonler.push({ renk, oran: kontrast(renk, arka), fark: Math.abs(l - L), yon: yon > 0 ? 'açık' : 'koyu' });
  }
  if (!yonler.length) return null;
  yonler.sort((x, y) => x.fark - y.fark);
  return { ...yonler[0], degisti: true };
}

// ---------- Palet ----------
// Her satır: "ad: #renk", "ad #renk", "--ad: #renk;" ya da sadece "#renk"
export function paletOku(metin) {
  const renkler = [], hatalar = [];
  String(metin).split(/\r?\n/).forEach((satir, i) => {
    const s = satir.trim().replace(/;$/, '');
    if (!s || s.startsWith('//')) return;
    const m = s.match(/^(?:-{0,2}([^:#\s][^:#]*?)\s*[:=]?\s+)?(#?[0-9a-fA-F]{3,6})$/) || s.match(/^-{0,2}([^:#]+?)\s*:\s*(#?[0-9a-fA-F]{3,6})$/);
    const rgb = m ? hexOku(m[2]) : null;
    if (!rgb) { hatalar.push(i + 1); return; }
    const ad = (m[1] ?? '').trim() || hexYaz(rgb);
    renkler.push({ ad: ad.slice(0, 30), hex: hexYaz(rgb), rgb });
  });
  return { renkler, hatalar };
}

export function matris(renkler) {
  return renkler.map(on => renkler.map(arka => {
    const o = kontrast(on.rgb, arka.rgb);
    return { on: on.ad, arka: arka.ad, oran: o, seviye: seviye(o), ayni: on.hex === arka.hex };
  }));
}
export function ozet(renkler) {
  const m = matris(renkler).flat().filter(h => !h.ayni);
  const say = k => m.filter(h => h.seviye.ad === k).length;
  return { toplam: m.length, aaa: say('AAA'), aa: say('AA'), buyuk: say('AA büyük'), gecmez: say('geçmez') };
}

// DESIGN.md parçası: renk belirteçleri ve hangi yazı–zemin çiftinin hangi boyutta kullanılabileceği
export function designMd(renkler, baslik = 'Renkler') {
  const satir = [];
  satir.push(`## ${baslik}`, '', '| Belirteç | Değer |', '| --- | --- |');
  for (const r of renkler) satir.push(`| \`${r.ad}\` | \`${r.hex}\` |`);
  satir.push('', '### Okunabilir çiftler (WCAG 2)', '', '| Yazı | Zemin | Oran | Kullanım |', '| --- | --- | --- | --- |');
  const cift = matris(renkler).flat().filter(h => !h.ayni && h.seviye.buyuk).sort((a, b) => b.oran - a.oran);
  for (const h of cift) satir.push(`| \`${h.on}\` | \`${h.arka}\` | ${oranYaz(h.oran)} | ${h.seviye.normal ? 'her boyutta yazı' : 'sadece büyük yazı ve simge'} |`);
  satir.push('', 'Bu listede olmayan çiftleri yazı için kullanma; kontrastları 3:1\'in altında.');
  return satir.join('\n');
}

// Uydurma değil, Efendi paleti (koyu tema)
export const ORNEK_PALET = `ink: #0d0709
ink2: #1a0d10
border: #3a1a1e
cream: #fff1d2
gold: #ffcf3a
red: #c8322b
teal: #5fd7ff
green: #5fcf7a
orange: #ff8a3d
soft: #c9b9a0`;
