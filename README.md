# KOR · Gece Nöbeti

Three.js ile yapılmış tek oyunculu, üç boyutlu bir arena oyunu. KOR.html dosyasını WebGL 2 destekleyen masaüstü tarayıcısında aç. İnternet bağlantısı gerekmez.

| İşlem | Klavye | Standart gamepad |
| --- | --- | --- |
| Başla / seç / devam et | Enter | A / × |
| Hareket | WASD | Sol çubuk |
| Bakış | Fare veya ok tuşları | Sağ çubuk |
| Hedef kilidini aç / kapat | F veya orta tık | R3 |
| Hedef değiştir | Z / X | LB / RB veya kilitliyken sağ çubuğu yana it |
| Kılıç veya kor tabancası | Q | Y / △ |
| Seri saldırı veya ateş | Sol tık veya J | RT / R2 |
| Güç biriktir / ağır saldırı | L tuşunu tut ve bırak | X / □ tut ve bırak |
| Yönlü seri | A veya D ile sol tık / J | Sol çubuğu yana it ve RT / R2 |
| Kalkanla it | K + J veya sağ ve sol tık | LT + RT / L2 + R2 |
| Kalkanı kaldır | Sağ tık veya K | LT / L2 |
| Atıl | Boşluk | A / × |
| Duraklat / devam et | Esc | Start / Options |
| Güç seçimi | A ve D veya sağ ve sol oklar | Sol çubuk veya yön pedi |
| Menüde gezin | Ok tuşları veya WASD | Sol çubuk veya yön pedi |
| Geri dön | Esc | B / ○ |
| Molada ana menü | Ana menü seçeneği ve Enter | Ana menü seçeneği ve A / × |

Altın renkli satır seçimi gösterir. Birer satır geçmek için yön tuşuna dokun. Listede ilerlemek için yukarı veya aşağı yönünü basılı tut. Ayarlar ekranında sağ ve sol ile ses, titreşim ve bakış hassasiyetini değiştirebilirsin. Tarayıcı izin veriyorsa tercihler bu cihazda saklanır.

Oyun birinci şahıs kamerasıyla başlar. Fareyi etkinleştirmek için oyun alanına tıkla. Saldırı tuşunu basılı tutarak art arda saldırabilirsin. Kılıç öndeki birden fazla düşmana vurur. Kor tabancası nişangâhı takip eder. Kilitliyken kamera hedefe döner. Hedef düştüğünde yakında veya görüş yönünde başka bir düşman varsa kilit ona geçer. Radarın üstü baktığın yönü gösterir.

## v0.31 · Nöbet evi

Ana menüde **Nöbet evi** ile hikâyeli sefere veya zindana gir. Normal ve sonsuz oyun **Sefer ve gelişim** üzerinden seçilir. Her yeni oyun, önceki dalga kaydının üzerine yazar.

- Hikâyeli sefer altı bölgede 30 dalga sürer. Her beşinci dalgada farklı bir liderle dövüşürsün. Koçbaşı, takviye çağırma, muhafız çağırma, alev halkası, yavaşlatma ve yaylım ateşi saldırılarına dikkat et. Bölümler arasında demirci, tüccar veya dinlenme seçeneklerinden birini kullan. Hikâye kısa görev metinleriyle ilerler. İsteğe bağlı Türkçe anlatım cihazın konuşma motorunu kullanır.
- Zindanda sütun sıraları ve geçitler her dalgada yeniden üretilir. Aynı kayda dönersen aynı düzeni görürsün.
- Zırh rengi ve nişan seçimi seferden önce yapılır. Kartal hız, Kurt hasar, Ayı can verir. Çelik, Bakır, Safir ve Yosun renkleri kalkanı ve birinci şahıs zırhını etkiler.
- **Mod** ile örnek dosya `mods/duello.json` yüklenebilir. JSON içindeki damage, speed ve enemyHealth değerleri 0,4 ile 2,5 arasında çarpanlardır. Modlar kod çalıştırmaz. Modlu skorlar haftalık listeye girmez.

### Silah çarkı

Tab veya oyun kolunda Back / Share ile aç. Sağ çubuk, yön tuşları veya fareyle seç. A / × veya Enter ile kuşan. Esc veya B / ○ ile iptal et. Back / Share başka bir eyleme atanmışsa bu kısayol devre dışıdır.

![Silah çarkı](docs/wheel.png)

Kılıç ve tabancaya ek olarak mızrak, balta, çekiç, çift kılıç ve yay var. Her silah sekiz düşman yendiğinde o sefer için evrim geçirir. Silah çarkında yıldız görürsün. Ağırlık savurma süresini ve darbeyi etkiler. Mızrağın menzili uzundur. Yayın oku uçuş sırasında düşer. Komboları önceki eşya ve element yetenekleriyle birleştirebilirsin.

- Sağ çubuğa yatay yön vererek veya yan adım atarak savuruş yönünü seç. Dikey hareket üstten saldırı yapar. Saldırı anında ekrandaki oku kalkanla eşleştirerek savuştur. Kilitliyken savunma veya saldırı basılı olmadığında sağ çubuk hedef değiştirir.
- Silah teması izdüşümde iki hareketli çizgi parçasının mesafesinden hesaplanır. Zamanında kesişen darbeler seken silah ve kıvılcım üretir. İki başarılı gard darbesi savunmayı kırar. Ağır vuruşla gardı geçmek veya karşı saldırı yapmak silahsızlandırır. Baş, göğüs ve bacak bölgeleri nişan yüksekliğinden tahmin edilir.
- Düşmanlar yakınlarındaki kayıplara tepki verir. Ağır şövalyeler menzilli müttefiklerini korumaya çalışır. Sürekli blok düellocunun sahte saldırı yapmasına yol açabilir.
- Kamera hareketini azaltma, yüksek kontrast, otomatik hedef, kan izleri ve sinematik renkler Nöbet evi içindedir. Grafik testi beş saniye boyunca menüde ölçtüğü kare hızına göre profil seçer. WebGPU seçeneği, destek varsa WebGL sahnesine renk ve keskinlik geçişi uygular. Grafik sürücüsü ve Vulkan seçimi uygulamanın kontrolünde değildir. HDR ara tamponlar ton eşlemesiyle ekrana aktarılır.
- Desteklenen DualSense cihazlarında macOS uygulaması için tetik direnci ayrıca açılabilir. Darbe yönü iki motorun titreşim ağırlıklarını değiştirir.

### İki kişilik sunucu, kayıt ve sıralama

Tarayıcı sürümünde bu özellikler için Bun kurulu bir bilgisayarda proje klasöründen çalıştır.

```sh
bun run online
```

Hazır KOR.html sunulur. Aynı bilgisayardan http://127.0.0.1:5173 adresine gir. Nöbet evi → İki oyuncu bölümünde oda aç. Kodu ikinci oyuncuya ilet. İkinci oyuncu aynı sunucuda kodu girip Katıl seçer. Ev sahibi ana menüye dönüp seferi başlatır. İkinci oyuncu destek atıcısıdır. WASD ve ok tuşları veya çubuklarla hareket edip J veya RT ile ateş eder. Esc ile ayrılır. Düşmanlar ev sahibini hedefler. İlerleme, yükseltmeler ve sağlık ev sahibinde yönetilir. Ev sahibi duraklattığında destek oyuncusu bekler. Tarayıcı arka plana geçince oyun duraklayabilir.

Sunucu varsayılan olarak yalnızca bu bilgisayarda dinler. Uzak oyuncular için aynı sunucuyu erişim denetimli bir HTTPS ters vekilinin arkasında, WebSocket aktarımıyla çalıştır. KOR_ORIGIN değerini tarayıcıdaki tam köke ayarla. Örnek komut `KOR_ORIGIN=https://oyun.example.org PORT=5173 bun run online`. Ortak hizmet veya herkese açık sunucu kurulmaz. Sıralama istemciden gelen skora güvenir. Sunucu güvenilen bir grup için tasarlanmıştır.

Kayıt yüklemek için HTTPS veya localhost üzerinde en az 16 karakterli benzersiz bir parola gir. Kayıtlar istemcide şifrelenir. Diğer cihazda aynı sunucuda aynı parolayla Kaydı getir seçeneğini kullan. Onay verirsen yerel profil, ayarlar ve dalga kaydı değiştirilir. Kayıp parola kurtarılamaz. Sunucu verileri kor.sqlite içinde tutulur. Haftalık sıralama pazartesi UTC başlangıcında yenilenir. Puan her dalga için 100 ve yenilen her düşman için 10 puandır.

### patch.gg

Patch sürümü tek oyunculu HTML oyunudur; Patch sunucusuna ağ veya WebSocket özelliği eklemez.

```sh
bun run patch:prepare
bun run patch:validate
bun run patch:publish
```

`patch:prepare` komutu oyunu derleyip tek sayfalı dağıtımı `dist-patch/index.html` olarak oluşturur. Dağıtım klasörüne proje ve sürüm bilgilerini içeren `patch.json` de yazılır. Patch sürümünde çevrim içi oda ve sunucu özellikleri kapalıdır. Patch'e yayınlamadan önce `PCH_TOKEN` ortamına `publish` kapsamlı bir API anahtarı tanımlayabilirsin. Tarife ek bir alan gerekmez; üst seviyede `index.html` bulunması tarayıcı oyununu tanımlar.

### Masaüstü paketleri

- Windows x64 çalıştırılabilir dosyası HTML oyununu içerir. Açıldığında yerel uygulama önbelleğine çıkarır ve Edge veya Chrome uygulama penceresinde açar. Uygun tarayıcı bulunamazsa varsayılan tarayıcıyı çağırır. Go ile yeniden derlemek için `sh tools/windows.sh` çalıştır.
- Mac sürümünü yeniden üretmek için `sh tools/mac.sh` kullan. Her iki masaüstü paketi de çevrimdışı oynanır. Ağ özellikleri için yukarıdaki URL'yi kullan.


## v0.24 · Oyun kolu ve menüler

Kayıt varsa ana menü **Devam et** satırında açılır. **Yeni sefer** mevcut dalga kaydının üzerine yazar.

![KOR ana menüsü](docs/menu.png)

Ayarlar ekranında iki çubuğun ölü bölge ve hassasiyet eğrisi uygulandıktan sonraki konumlarını görebilirsin. Üstteki çizgiler fiziksel tetiklerin basıncını gösterir. Dikey eksen seçeneği sadece sağ çubuğu etkiler. Titreşimi açtığında destekleyen cihazlarda kısa bir deneme yapılır.

![Oyun kolu ayarları](docs/gamepad.png)

**Kol ataması** satırında sağ ve sol ile eylemi seç. A veya × ile atamayı başlatıp istediğin düğmeye bas. Start veya Options ile iptal edebilirsin. Menü tuşları sabittir. Kolun bağlantısı kesilirse oyun duraklar.

## v0.23 · Yeni sefer seçenekleri

**Sefer ve gelişim** listesini aşağı kaydır. Sağ ve sol tuşları veya yön pedi ile seçenekleri değiştirebilirsin.

- **Düzen** seçeneğini Değişken yaparsan yeni seferde siperler ve düşmanların geliş sırası yeniden üretilir. Haritanın ana mimarisi korunur. Kayda dönersen düzen kaldığı yerden devam eder.
- **Kan yemini** alınan hasarı %45 artırır. Her düşman bir ek sikke verir.
- **Uzmanlık** bölümünde Kılıç, Muhafız veya Simya yolunu seç. Yetenek öğren ile seçili yolda üç mühür karşılığı bir basamak ilerle. Her yol üç basamaklıdır. Yeni seferde sadece seçili yolun açılmış becerileri etkinleşir.
- **Günlük görev** bulunduğun gün için belirlenen haritada beş dalgalık bir sefer başlatır. Bir seferde 20 düşman yendiğinde o gün bir kez dört mühür kazanırsın. Yeni oyun gibi önceki dalga kaydının üzerine yazar.
- İlk seferde hareket, hedef kilidi, saldırı, kalkan ve atılma adımlarını tamamla. Eğitim oyun akışını durdurmaz. Ara dalgalarda rastgele bir olay düşman hızını, geliri veya can yenilemeyi değiştirir.

**Envanter ve başarılar** mola menüsündedir. Sağ ve sol ile sayfa değiştir. Kazanılan eşyalar otomatik etkinleşir. Önceki sürüm kayıtlarındaki kazanılmış değerler korunur. Eski kayıtta bulunmayan eşya adları geriye dönük listelenemez.

Mağazada dört nadirlikte 104 etki ve altı yadigâr bulunur. Ateş ek hasar verir, buz yavaşlatır, yıldırım kısa süre sersemletir, gölge can kazandırır. Edindiğin elementler sırayla uygulanır. Üç saniye içinde aynı düşmana farklı bir elementle vurduğunda ek hasar verirsin. Efsanevi eşya grup bonusuna ek olarak kritik şansı, hasar azaltma, ek atış veya can kazandırır.

**Fotoğraf modu** mola menüsünde zamanı durdurur ve elleri gizler. WASD veya sol çubukla ilerle, oklar veya sağ çubukla bak. Q ve E veya tetiklerle görüş açısını değiştir. Enter veya A ile açıklamayı gizle. Görüntüyü sistemin ekran görüntüsü aracıyla kaydet. Esc veya B ile molaya dön.

**Ayarlar** listesinin sonunda Dil / Language ve Müzik bulunur. Müzik düşman yoğunluğu, can ve lider evresine tepki verir. Nefes ve nabız dayanıklılık ve can azaldığında duyulur. Harita, ayak sesi filtrelerini ve yankı miktarını değiştirir.

Yüksek ve Ultra ayarlarında kayan noktalı renk tamponu desteği varsa zırhlarda ekran alanı yansımaları, zamansal kenar yumuşatma ve kamera hareketi bulanıklığı kullanılır. Ekran dışında kalan nesneler bu yansımalarda görünmez. Taş döşemenin kabartması mevcut ortam kapanımı dokusundan tahmin edilir. Açık haritalarda ışık ve gökyüzü 130 saniyede bir döngüyü tamamlar.

Yürüyüş eşleştirme, iki kayıtlı klipte hız, önceki poz ve adım evresini karşılaştırır. Kale ve katedraldeki basamak ve rampalara ayaklar uyarlanır. Canlı düşmanlarda darbe sonrası gövde, baş ve kollar yay ve sönüm kuvvetleriyle dengelenir. Tam gövde serbest fizik ölümde etkinleşir. Pelerin ve düşen ekipman siperlerle çarpışır.

### macOS

Apple Silicon sürümü sistemin WebKit motorunu kullanır. Tarayıcı ve uygulama ayrı yerel kayıtlar tutar. Uygulama yerel imzalıdır. Apple noter onayı yoktur. Derlemek için macOS üzerinde proje dizininde önce `bun run build`, sonra `sh tools/mac.sh` çalıştır. Otomatik oyun testleri `bun test.ts` ile yürütülür.

## v0.22 · Bölgeler ve zırhlar

**Sefer ve gelişim → Harita** satırında sağ ve sol ile bölgeyi değiştir. Geri dönüp oyuna başla. Seçtiğin harita sefer boyunca sabit kalır. Devam et seçeneği kayıttaki haritayı açar. Önceki sürüm kayıtları Terk edilmiş kale ile açılır.

Kalenin açık avlusuna ek olarak Lanetli orman, Yeraltı mezarlığı, Volkanik tapınak, Donmuş köy ve Gotik katedral var. Ağaç gövdeleri ve sütunlar hareketi, hedef kilidini ve saldırıları keser. Siper yerleri haritaya göre değişir. Kar, köz ve ateş böcekleri bölgeye özgüdür.

Dokuz düşman tipi aynı temel şövalye modelinden türetilmiştir. Gövde geometrisi, omuzluklar ve başlıklar role göre değişir. Ortak iskelet, hareket yakalama verileri ve ölüm fiziği korunur.

## v0.21 · Sefer ve gelişim

Ana menüde **Sefer ve gelişim** bölümünde sağ ve sol ile sınıf ve mod seç. Sonra Geri ve Oyuna başla seçeneklerini kullan. Şövalye temel sınıftır. Muhafız 35 ek canla başlar ve blokta daha az kalkan gücü harcar. Gezgin hızlı hareket eder ve dayanıklılığını hızlı toplar. Köz avcısı tabancayla başlar, atış aralığı daha kısadır.

Beş dalgalık normal modda son hedef Kül Lordu’dur. Sonsuz modda her beşinci dalgada bu düşman geri döner. Devler daha dayanıklıdır. Çift kılıçlılar üçlü seri yapar. Ağır şövalye, çift kılıçlı ve lider önden gelen hafif vuruşları engelleyebilir veya savuşturabilir. Okçu ve büyücü uzaktan saldırır. Liderin canı üçte iki ve üçte bir eşiğini geçtikçe hız ve saldırı sayısı artar.

### Alışveriş ve kayıt

Düşmanlar sikke verir. Önce alt sıradaki mağazadan istediğin kadar, bütçenin yettiği ölçüde satın al. Her kart bir kez alınır. Yukarı ve aşağı ile sıra değiştir. Üstteki üç ücretsiz karttan biri sonraki dalgayı başlatır. 16 sürekli ve 88 koşula bağlı etki dört nadirlikte sunulur. Bunlara ek olarak eski altı yadigâr da çıkabilir. Aynı gruptan iki seçim sefer sonuna kadar süren bir bonus verir.

| Grup | İki seçimle açılan bonus |
| --- | --- |
| Alev | %25 daha yüksek hasar |
| Demir | 40 ek azami can |
| Fırtına | Atılma bekleme süresinde %25 azalma |
| Ay | Başarılı vuruş başına 2 can |

Dalga bitiminde bir mühür, normal modun son zaferinde üç mühür kazanırsın. Kalıcı can ve hasar geliştirmeleri üçer mühürdür. Tarayıcı izin veriyorsa profil, tercihler, son dalganın başlangıcı ve mağaza seçimleri yerel olarak saklanır. **Sefer ve gelişim → Devam et** ile geri dön. Yeni oyun mevcut sefer kaydının üzerine yazar. Ölüm veya normal mod zaferi sefer kaydını siler. Mühürler, rekor ve kalıcı geliştirmeler kalır. Tarayıcı değişikliği veya yerel HTML dosyasının taşınması kayda erişimi etkileyebilir.

### Dövüş ve karakter

Aşağı bakarak hareket eden bacakları ve zırhı görebilirsin. Birinci şahıs gövdesi ve yakın plan eller ayrı katmanlardır. Tutuş için parmak eklemlerinde ters kinematik, pelerinlerde kısıtlı parçacık simülasyonu kullanılır. Aşınma izleri o seferde birikir. Düşman sınıfları ortak iskelet ve zırh modelini kullanır.

Ağır saldırı 1,1 saniyede tam güce ulaşır. Kalkan itişi 16 dayanıklılık harcar. Üçüncü vuruş ek güç kazanır. Son iki yönü değiştirerek tamamlanan çapraz seri dayanıklılık verir. Ağır bitiriş daha fazla hasar verir. Yakında bitirici darbelerde kamera, el hareketi ve zaman yavaşlaması birlikte çalışır.

### Çevre ve performans

Yağmur hafifler, diner ve yeniden başlar. Şimşekten sonra gök gürültüsü duyulur. Hava sesi, damlalar ve sis birlikte değişir. Avludaki tahta sandıklar parçalanabilir. Duvarlar ve kemerler sabittir.

Ayarlar bölümünde dört grafik profili, FPS göstergesi, dinamik çözünürlük, ölü bölge ve hassasiyet eğrisi bulunur. En düşük profilde SSAO, bloom ve hacimsel ışık geçişi kapanır. Uzak düşmanlar sadeleştirilmiş modellerle ve daha seyrek poz güncellemeleriyle çizilir. Dinamik çözünürlük ölçülen kare hızına göre ölçeği değiştirir.

Klavye veya kol ataması satırında sağ ve sol ile eylemi seç. Onayla ve yeni tuşa bas. Bir tuş zaten atanmışsa iki eylem yer değiştirir. Esc atamayı iptal eder. Oyun kolunun standart tuş düzeni kullanılır. Düğme simgeleri tarayıcının bildirdiği cihaz adına göre seçilir. Titreşim uyumlu tarayıcı ve donanım gerektirir.

## v0.15 · Yağmur ve ışık

Rüzgârla hareket eden yağmurun şiddeti zamanla değişir. Damlaların yere değdiği konumda halkalar oluşur. Halkalar ıslak taşlarda daha belirgindir.

Ay ışığının siste nasıl dağıldığı, kamera ile görünen yüzey arasındaki 18 noktada ayın gölge haritasından hesaplanır. Ekran uzayında ortam gölgeleme (SSAO), yakındaki yüzeylerle dar boşlukların gölgelerini derinleştirir. Bloom, parlak alanların ışığını komşu piksellere yayar. Bu işlemlerden sonra eller ve arayüz çizilir.

Işık ve SSAO her eksende yarı çözünürlükte, bloom dörtte bir çözünürlükte hesaplanır. 2,4 milyon pikseli aşan çizim yüzeylerinde sahnenin ek çoklu örneklemesi kapanır. HDR renk tamponu desteklenmiyorsa standart renk tamponu kullanılır.

## v0.14 · Islak zeminde hareketli yansımalar

Zeminin altındaki sanal kamera her oyun karesinde düşmanları ve ekipmanlarını çizer. Animasyon ve fizik aynı gövdeyi kullandığından yansıma adımları ve düşüşleri izler. Arayüz, saldırı işaretleri ve yapay temas gölgeleri bu katmana girmez. Yansıma taşın normal haritasına göre kırılır. Islaklık, bakış açısı ve pürüzlülük yansımanın görünürlüğünü ve keskinliğini değiştirir.

Yansıma görüntüsü ekranın her ekseninde en fazla %56 çözünürlükte ve uzun kenarı en fazla 960 piksel olacak şekilde işlenir. 9 ile 21 metre arasında kademeli olarak kaybolur. Bu geçişte gölgeler ikinci kez çizilmez. Avlu ve gökyüzü için sabit HDR çevre haritası kullanılmaya devam eder.

## v0.13 · Gece ışığı ve malzemeler

Avluda ay ışığı 2048 × 2048 çözünürlüklü dinamik gölge üretir. Yakındaki meşale için ek bir 768 × 768 gölge haritası kullanılır. İki meşale arasında geçiş yaparken bu katkı kademeli azalır. Tüm meşaleler ışık vermeye devam eder.

Taşın normal, pürüzlülük ve ortam gölgeleme haritaları yer yer ıslak görünen bir zeminle birleşir. Metal ve deri yüzeyler ışığı farklı dağıtır. Yansımalar ay ve ateşlerin konumlarına göre önceden hesaplanan bir HDR çevre haritasından gelir. Sis, kamera uzaklığına ve yerden yüksekliğe göre değişir. Gürültü dokusu sis yoğunluğunu zamanla değiştirir.

## v0.12 · Konumsal ses

Stereo kulaklıkla oyna. Tarayıcı oyun koluyla başlattığında sesi etkinleştirmezse oyun alanına tıkla veya bir tuşa bas. Ayarlar menüsünden sesi açıp kapatabilirsin.

Web Audio HRTF dinleyicisi oyuncunun konumunu ve bakışını takip eder. Kılıç savrulurken ses hareket eder. Temas, blok, savuşturma ve kırılma ayrı seslerdir. Adımlar ayak basışıyla tetiklenir. Mesafeyle ses seviyesi ve tizler azalır. Kısa avlu yansımaları eklenir. Kalabalıkta yakın seslere öncelik verilir.

[Kenney Vleugels · RPG Sounds](https://opengameart.org/content/50-rpg-sound-effects) kayıtları CC0 lisanslıdır. Adım, kumaş, deri, metal ve darbe kayıtları kesildi, katmanlandı ve sentetik rezonanslarla birleştirildi. 24 kHz mono örnekler assets/foley.json içinde bulunur. Normal derleme için sesleri yeniden üretmek gerekmez. Kaynak ZIP içindeki OGG klasörü, Python 3 ve FFmpeg ile yeniden üretmek için `python3 tools/foley.py /path/to/OGG` çalıştırıp oyunu derle.

## v0.11 · Düşman hareketleri

Kalabalıkta iki düşman yakına girmeye çalışır. Diğerleri çevrende yer değiştirir. Düşmanlar sırayla saldırır. Sırayı mesafe, bekleme süresi ve önceki saldırıdan toparlanma belirler. Hızlı düşmanlar yay çizerek yaklaşır. Ağır düşmanlar son hareket yönüne göre yolunu kesmeye çalışır. Saldırı başladığında yön sabitlenir.

Adım döngüsü gidilen mesafeye göre ilerler. Geri çekilirken tersine döner. Yan adımlarda kalça hareket yönüne dönerken gövde ve baş oyuncuyu takip eder. Bu geçişler mevcut hareket yakalama kayıtları üzerine kodla eklenmiştir.

## Dövüş

Kılıçla saldırıyı sürdürdüğünde üç vuruşluk seri yaparsın. Son vuruş daha uzun sürer ve daha güçlüdür. Düşman kolunu kaldırıp başının üstünde turuncu bir işaret belirdiğinde saldırıya hazırlanır. Darbe gelmeden menzilden çıkabilir, yana atılabilir veya kalkanını kaldırabilirsin. Uyumlu gamepad ve tarayıcılarda darbeler titreşimle hissedilir.

Altın çubuk dayanıklılığını gösterir. Seri saldırıda her vuruş 12, ağır saldırı 30, atılma 22 puan harcar. Son harcamadan 0,62 saniye sonra yenilenme başlar. Kalkan açıkken daha yavaş dolar. RT / R2 basıncı seri kılıç vuruşlarının gücünü etkiler. Ağır vuruş daha dar bir alana iner. Kırmızı yay hasarın geldiği yönü gösterir. Hızlı düşmanlar iki, son dalgadaki lider üç saldırıyı peş peşe yapabilir.

Kalkan önden gelen darbeleri keser. Blok sırasında yavaşlarsın. Saldırı düğmesi kalkan itişine dönüşür. Darbeden hemen önce kalkanı kaldırırsan düşmanı geri iter ve hasar verirsin. Tam zamanında savuşturduktan sonra 1,15 saniye içinde kalkanı indirip kılıçla saldırırsan dayanıklılık harcamadan güçlü bir karşı saldırı yaparsın. Mavi kalkan çubuğu kalkanı indirdiğinde dolar. Kalkan kırılırsa 1,45 saniye sonra 40 dayanıklılıkla geri gelir.

Turkuaz çubuk dolduğunda ve en az 22 dayanıklılığın varsa yeniden atılabilirsin. Yeşil kristaller 15 can yeniler. İlk dört dalgada 24 saniye boyunca yaratıklar gelir. Kalanları temizle ve bir güç seç. Her yeni dalgada 20 can yenilenir ve hasarın %19 artar. Beşinci dalgada büyük boynuzlu yaratığı yen.

Gamepad'i bağladıktan sonra oyun sekmesi açıkken bir tuşa bas. Üst köşede bağlantı durumu görünür. Tarayıcı yerel dosyadan gamepad erişimi vermiyorsa aşağıdaki yerel sunucuyu kullan.

## Geliştirme

Bun ve npm kurulu bir sistemde proje klasöründe çalıştır.

```sh
npm ci
bun run dev
```

http://127.0.0.1:5173 adresini aç. Kaynakları düzenledikten sonra sayfayı yenile. Dağıtılabilir KOR.html dosyasını yeniden oluşturmak için `bun run build` çalıştır.

- game.js oyun döngüsü, girişler, düşmanlar ve güçlendirmeleri yönetir.
- surfaces.js taş ve orman dokularını ve gökyüzünü üretir.
- weather.js yağmuru ve yere düşen damlaların halkalarını üretir.
- post.js hacimsel ay ışığını, SSAO ve bloom efektlerini uygular.
- reflections.js yansıma kamerasını ve ıslak zeminle birleşen görüntüyü yönetir.
- lighting.js çevre yansımalarını, zemin pürüzlülüğünü ve yükseklik sisini yönetir.
- world.js sahneyi, modelleri ve kamerayı oluşturur.
- index.html arayüz şablonudur.
- build.ts Three.js ve oyun kodunu HTML dosyasına ekler.

Üçüncü taraf kütüphane lisansı THREE-LICENSE.txt içindedir.

Oyun mantığı testlerini çalıştırmak için `bun test.ts` kullan.

## 0.4 sürümündeki modeller

`assets/` içindeki altı GLB dosyası derleme sırasında HTML'e gömülür. Oyun açılışta bunları yerel olarak yükler. `boot.js` yükleme sırasını, `models.js` zırh iskeletini ve ekipmanları, `gloves.js` eldivenli ellerin üç farklı tutuşunu oluşturur.

Mint'in CC0 1.0 lisanslı modelleri aşağıda listelenmiştir. Zırhın eklemleri, animasyonları ve elde tutuş pozları bu proje için hazırlandı.

| Dosya | Kaynak |
| --- | --- |
| knight.glb | [Medieval Knight Armor](https://mint.gg/free-3d-models/medieval-knight-armor) |
| helm.glb | [Medieval Knight Helmet](https://mint.gg/free-3d-models/medieval-knight-helmet) |
| great.glb | [Crusader Great Helm](https://mint.gg/free-3d-models/great-helm-crusader-helmet) |
| estoc.glb | [Estoc Sword](https://mint.gg/free-3d-models/estoc-sword) |
| shield.glb | [Round Wooden Viking Shield](https://mint.gg/free-3d-models/round-wooden-viking-shield) |
| blaster.glb | [Sci-Fi Energy Blaster Pistol](https://mint.gg/free-3d-models/sci-fi-energy-blaster-pistol) |

## 0.5 sürümünde hareket ve çevre

- `motion.js` yürüyüşte mesafeye göre adım evresini hesaplar. Kalça, diz ve bilek açılarını botun hedef konumuna göre çözer. Düşman hamlesinin hazırlık ve toparlanma süreleri oyun mantığından gelir.
- Birinci şahıs kılıç hareketleri üç ayrı anahtar kare dizisinden üretilir. Bilek ile önkol ayrı yönlendirilir.
- `courtyard.js` meşale alevlerini, sarmaşıkları ve rüzgârda hareket eden sancakları oluşturur.
- Avluda Poly Haven'ın [Cobblestone Floor 001](https://polyhaven.com/a/cobblestone_floor_001) ve [Rock Wall 02](https://polyhaven.com/a/rock_wall_02) dokuları kullanılır. Altı JPG dosyası derlemeye gömülür.
- `bun test.ts` dövüş mantığı, 48 düşmanlı grup hareketi, saldırı sırası, ayak basışı, üç kılıç hareketinin sürekliliği ve düşman saldırısının temas anını kontrol eder.

## 0.6 · Hareket yakalama

[CMU Graphics Lab, denek 02](https://mocap.cs.cmu.edu/search.php?subjectnumber=2) kayıtları 120 Hz hızında örneklenmiştir. Önceki sürümün elle tanımlanmış savurma pozları kaldırıldı.

- Yürüyüş için 02_01 kaydının 65–200 arası örnekleri döngüye alındı. İlerlemeyi oyun yönetir. Ayağın yerle temasında ters kinematik, zırhlı modelin bacak uzunluğuna göre ayak konumunu düzeltir.
- Hızlı düşmanlar için 02_03 koşu kaydının 10–100 arası örnekleri kullanılır.
- 02_07 kaydından 827–933, 1050–1162 ve 350–458 aralıkları kullanılır. Aralıklar sıfırdan sayılır. Temas örnekleri 885, 1114 ve 411 olarak seçildi. Düşmanlar sırayla bu üç kesiti kullanır. Oyuncunun üç vuruşu da aynı kayıttan gelir.
- Kamera için sağ bilek konumu ve iki bilek arasındaki doğrultu kullanılır. Sol el kalkanı tutar. Hareketler oyundaki hasar zamanlarına göre hızlandırılır ve başlangıç pozuyla harmanlanır. Kılıç için bağımsız bir izleme kaydı yoktur.
- `assets/mocap.json` oyuna göre işlenmiş veridir. Ham dosyalar pakete dahil edilmemiştir. Yeniden üretmek için 02.asf, 02_01.amc, 02_03.amc, 02_07.amc, 23.asf ve 23_12.amc dosyalarının bulunduğu klasörü `bun tools/capture.js /klasor/yolu` komutuna verip ardından `bun run build` çalıştır.

[Kaynak ve kullanım koşulları](https://mocap.cs.cmu.edu/). Veriler dönüştürülmüş hâlleri dahil kendi başlarına tekrar satılamaz.

The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.

## 0.7 · Darbe tepkileri ve düşüşler (önceki sürüm)

`tools/asf.js` iskeletleri çözer. `tools/capture.js` aynı komutla hem hareketleri hem de `assets/reactions.json` dosyasını üretir. Kaynaklar CMU Graphics Lab arşivindeki iki ek kayıttır.

- [23_12](https://mocap.cs.cmu.edu/search.php?subjectnumber=23) çarpışmada dengesini kaybeden kişinin 2–92 arası örnekleri, darbe sonrası sendelemeye uyarlandı.
- [90_18](https://mocap.cs.cmu.edu/search.php?subjectnumber=90) geriye düşüşün 65–223 arası örnekleri, ölüm animasyonuna uyarlandı.

`reactions.js` temas anının iki yanında kılıcın konumunu örnekler. Kamera ve hedefin dönüşünü hesaba katarak yönü belirler. Hafif darbelerden sonra düşman hareketine döner. Son darbede düşüş kaydı vuruş yönüne döndürülür. Üçüncü vuruşun aşağı yönlü bileşeni gövdenin daha fazla kapanmasını sağlar. Önceki sürümdeki can ve hasar değerleri korunur. Dayanıklı düşmanlarda sendelemeyi, ilk dalgada tek vuruşta yenilenlerde ise doğrudan düşüşü görebilirsin.

## 0.8 · Ragdoll fiziği

Hayatta kalan düşmanlarda hareket yakalama verisiyle hazırlanan sendeleme korunur. Son darbede 0.7 sürümünün kayıtlı düşüşü devreden çıkar. `ragdoll.js` o anki iskelet pozundan 11 fizik gövdesi ve 10 eklem kurar. Kılıcın temas anındaki hızı, yönü ve vuruş gücü düşüşü etkiler. Kütle karakterin boyutuyla değişir.

Simülasyon saniyede 120 sabit adımla çalışır. Düşen bedenler zemin, arena sınırı ve diğer düşmüş bedenlerle çarpışır. Düşen ekipman zemin ve sınırla etkileşir. Oyuncu ve ayaktaki düşmanlar yerdeki bedenlere takılmaz. Bedenler ve ekipmanları 4,5 saniye sonra veya dalga değişiminde temizlenir.

Fizik motoru cannon-es 0.20.0. MIT lisansı CANNON-LICENSE.txt içinde yer alır. `bun test.ts` yön, şiddet, temas, durulma ve sahne temizliği kontrollerini de çalıştırır.
