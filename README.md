# 🎨 Kontrast Tablosu

![Kontrast Tablosu bilgisayarda](ekran.png)

![Kontrast Tablosu telefonda](ekran-telefon.png)

Aklıma bu geldi: bir renk paleti seçerken renklerin yan yana güzel durup durmadığına bakıyoruz, ama birbirinin üstünde **okunup okunmadığına** pek bakmıyoruz. Koyu zeminde kırmızı yazı havalı görünür; ama okunuyor mu? Ben bunun için bir tablo yaptım. Paletimi yapıştırıyorum; her rengin her zeminde yazı olarak WCAG ölçüsünü geçip geçmediğini tek bakışta görüyorum. Geçmeyenler için tonu koruyup en yakın geçen rengi öneriyor ve sonuçlardan bir DESIGN.md parçası çıkarıyor.

## Ben nasıl kullanıyorum?

1. `index.html` dosyasına çift tıklıyorum; sayfa tarayıcıda açılıyor, sunucu gerekmiyor. İlk açılışta kendi koyu temalı Efendi paletim yüklü geliyor.
2. **Palet** kutusuna her satıra bir renk yazıyorum. Şu yazımların hepsini okuyor:
   - `ad: #renk`
   - CSS'teki gibi `--ad: #renk;`
   - sadece `#renk` ya da üç haneli `#f83`
3. **Hedef** olarak normal yazı için AA (4,5:1), AAA (7:1) ya da büyük yazı ve simgeler için 3:1 seçiyorum.
4. **Tablo**da satırlar yazı rengi, sütunlar zemin. Her hücrede o zemin üstünde o renkle "Aa" yazıyor ve kontrast oranı var. Seçtiğim hedefi geçen hücrede ✓, sadece büyük yazıya uygun olanda **B**, hiç geçmeyende ✕ işareti var. Renkler olduğu gibi gösteriliyor, yani nasıl göründüğüne kendim de bakabiliyorum.
5. Bir hücreye tıklayınca altta o çiftin büyük, normal ve küçük yazıyla önizlemesi çıkıyor. Geçmiyorsa yanında önerilen renk ve onun önizlemesi var. **Palete ekle** ile önerilen rengi `kırmızı-yazi` gibi bir adla palete ekliyorum.
6. **DESIGN.md parçası** kutusunda belirteç tablosu ve okunabilir yazı–zemin çiftleri hazır. **Kopyala** ile alıp tasarım dosyama yapıştırıyorum.

## Ben içeride ne yaptım?

- `core.mjs` bütün hesabı yapıyor, `app.mjs` sadece ekranı çiziyor. Stiller `style.css`'te, sayfanın iskeleti `sayfa.html`'de.
- **Tek dosya:** `node yap.mjs` bu dört dosyayı birleştirip içine her şeyin gömülü olduğu `index.html`'i üretiyor. Tarayıcılar, dosyaya çift tıklanarak açılan bir sayfada ayrı bir JavaScript modül dosyasını güvenlik gereği yüklemiyor; gömülü olunca bu sorun kalkıyor. Kaynak dosyalardan birini değiştirirsem `node yap.mjs`'i yeniden çalıştırıyorum.
- **Göreli parlaklık:** her sRGB kanalını doğrusal ışığa çeviriyorum (0,04045 eşiği ve 2,4 üssü), sonra 0,2126·R + 0,7152·G + 0,0722·B. Gözümüz yeşile en duyarlı olduğu için onun ağırlığı en büyük.
- **Kontrast oranı:** (açık olanın parlaklığı + 0,05) / (koyu olanın parlaklığı + 0,05). 1:1 ile 21:1 arasında.
- **Seviyeler:**
  - normal yazı için AA 4,5, AAA 7;
  - büyük yazı (18 pt ya da 14 pt kalın) ve simgeler için 3.
- **Oranı aşağı kesiyorum:** ekranda "4,50" yazıp aslında 4,499 olan bir çift geçmiş sanılmasın diye oranı yuvarlamıyor, aşağı kesiyorum.
- **Renk düzeltme:**
  - Rengi OKLCH renk uzayına çeviriyorum. Bu uzay, insan gözünün açıklık algısına RGB'den çok daha yakın.
  - Tonu (h) ve doygunluğu (C) koruyup sadece açıklığı (L) değiştiriyorum. İkiye bölme yöntemiyle hedef orana ulaşılan en yakın açıklığı arıyorum.
  - Açma ve koyultma iki yönü de deniyor; açıklığı daha az değiştireni seçiyorum.
  - Yeni renk ekranın gösterebileceği renk aralığının dışına düşerse doygunluğu azaltarak içeri alıyorum.
  - Tam sayıya yuvarlanınca hedefin altına düşerse küçük adımlarla biraz daha ilerletiyorum.
- **DESIGN.md:** belirteç tablosunu ve en az 3:1 olan çiftleri, "her boyutta yazı" ya da "sadece büyük yazı ve simge" diye etiketleyip yazıyorum.

## Ben neyi sınadım?

Ben `node test.mjs` komutunu çalıştırdım. **17 kontrol** geçti.

- **Bilinen değerler:**
  - Beyazın parlaklığı 1, siyahın 0; siyah–beyaz 21:1, aynı renk 1:1.
  - `#777` beyaz üstünde 4,48, yani AA'ya kıl payı yetmiyor. Ekranda 4,50 değil 4,47 yazıyor.
  - Beyaz üstünde AA geçen en açık gri olarak bilinen `#767676` gerçekten geçiyor.
  - Kontrast iki yönde aynı.
- **Seviye eşikleri:** 7; 6,99; 4,5; 4,49; 3; 2,99 değerleri doğru seviyeye düşüyor.
- **OKLCH:** beyazın açıklığı 1, siyahınki 0; grilerin doygunluğu 0.
- **Düzeltme:**
  - Zaten geçen bir çift değişmiyor.
  - 400 rastgele renk çiftinde ve üç hedefte (toplam 1200 deneme) önerilen renk her seferinde hedefi geçiyor.
  - 151 denemede zemin öyle bir ortada kalıyordu ki ne siyah ne beyaz yetiyordu. Araç orada uydurma bir öneri vermek yerine "zemini değiştir" diyor. Bunun gerçekten imkânsız olduğunu da testte siyah ve beyazla kontrol ettim.
- **Palet okuma:** farklı yazımlar ve hatalı satır numaraları.
- **DESIGN.md:** sadece en az 3:1 olan çiftleri listeliyor; birbirine çok yakın iki gri hiç girmiyor.

Kendi paletimde bulduğum:

- Efendi paletinin 10 renginden çıkan 90 çiftin 38'i normal yazı için AA'yı geçiyor.
- **Kırmızım (`#c8322b`) koyu zeminde yazı olarak 3,75:1**; sadece büyük başlıkta kullanılabilir. Araç tonunu koruyup `#d84238`'i öneriyor (4,52:1). Ben de koyu zeminde kırmızı yazı gerektiğinde bunu kullanacağım.

Ben uygulamayı tarayıcıda da açtım. Önerilen rengi palete eklemeyi, hedefi AAA'ya çevirmeyi, hücreye tıklayıp ayrıntıyı değiştirmeyi, bozuk satırın numarasının yazılmasını ve renk adındaki özel karakterlerin sayfada güvenle gösterilmesini denedim. Telefon boyutunda (375 piksel) sayfa yana taşmıyor; tablo dar ekranda kendi içinde kayıyor.

Denerken bulduklarım:

- **Soluk hücreler yanıltıyordu:** ilk sürümde geçmeyen hücreleri yarı saydam yapmıştım. Ama bir kontrast aracında hücrenin rengini değiştirmek, gördüğün şeyi yanlış yapar. Renkleri olduğu gibi bıraktım, sadece köşeye ✕ ya da B işareti koydum.
- **Zayıf bir test:** DESIGN.md testine yazdığım bir satır hiçbir şeyi denetlemiyordu. Onu, listedeki çift sayısını gerçekten sayan bir kontrolle değiştirdim.
- **Çift tıklayınca boş geliyordu:** yayından sonra `index.html`'i dosya olarak açınca sayfanın iskeleti ve renkleri geliyor ama tablo boş kalıyordu. Sebep, tarayıcının dosyadan açılan sayfada ayrı modül dosyasını (`app.mjs`) yüklememesi. Stili ve betiği `index.html`'in içine gömdüm; ekran görüntüsüyle çift tıklanmış halini de denedim. Testlere de `index.html`'in kaynak dosyalarla aynı olup olmadığını ve ayrı dosya yüklemediğini denetleyen iki kontrol ekledim. `style.css`'e tek satır ekleyip denedim; test bunu hemen yakaladı.

Benim sınırlarım var:

- **Sadece WCAG 2 ölçüsü var:** yeni önerilen APCA ölçüsü yazı kalınlığını ve boyutunu daha iyi hesaba katar; ben onu hesaplamıyorum.
- **Saydamlık ve gölge yok:** saydam renkler ve gölge gibi etkiler hesaba girmiyor.
- **Renk körlüğü yok:** renk körlüğü benzetimi yok; iki rengin birbirinden ayırt edilmesi ayrı bir konu.
- **Önerilen renk tasarımcının gözü değil:** sadece en yakın matematiksel çözüm; markanın havasına uyup uymadığına insan bakmalı.

## Ben bunları nereden öğrendim?

- Kontrast oranı, göreli parlaklık ve AA/AAA eşikleri: W3C, *Web Content Accessibility Guidelines (WCAG) 2.1*, başarı ölçütleri 1.4.3 ve 1.4.6, ve "relative luminance" tanımı.
- sRGB'den doğrusal ışığa dönüşüm: IEC 61966-2-1 sRGB standardı.
- OKLab / OKLCH renk uzayı ve dönüşüm katsayıları: Björn Ottosson, "A perceptual color space for image processing", 2020.

## Ben bugünün kaynaklarına nasıl baktım?

Ben 6 Aralık 2026 saat 10.20 Türkiye vaktinde [GitHub Trending günlük listesine](https://github.com/trending?since=daily) baktım. Gördüğüm 14 repo arasında ilk sıradaki [Infisical/infisical](https://github.com/Infisical/infisical) "bugün 499 yıldız" almıştı. Günün en çok yıldız alanı ise, tanınmış tasarım sistemlerinin DESIGN.md dosyalarını toplayan [VoltAgent/awesome-design-md](https://github.com/VoltAgent/awesome-design-md) idi ("bugün 1.600 yıldız"). Benim fikrim buradan çıktı. Ben onların içeriğini kopyalamadım; sadece bir paletten DESIGN.md parçası üretme fikrini aldım. Bu liste bütün GitHub'ın kesin sıralaması değildir.

Ben aynı anda [Trends24 dünya listesine](https://trends24.in/) baktım. İlk sıralar Japonya'daki bir at yarışıyla ilgiliydi. Projeme eklemedim. Bu liste üçüncü taraf bir anlık görünümdür; bütün günün kesin en çok konuşulan konusu demem.

Ben [Reddit r/popular Top/Today listesine](https://www.reddit.com/r/popular/top/?t=day) de bakmak istedim ama ulaşamadım. 10.20'de denedim; Reddit boş liste döndürdü. Bu yüzden bugün Reddit'in ilk sırasını yazamıyorum.

Ben bu projeyi MIT lisansı ile paylaşıyorum.
