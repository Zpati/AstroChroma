# AstroChroma — Türkçe Kullanım Kılavuzu

Bu kılavuz, **AstroChroma** masaüstü uygulamasını kullanarak ham teleskop (**FITS**) ve gece gökyüzü fotoğraflarını nasıl renklendireceğinizi, hizalayacağınızı ve netleştireceğinizi adım adım açıklar.

---

## 1. Başlarken

1. [Releases (Yayınlar)](https://github.com/Zpati/AstroChroma/releases) sayfasından en güncel `AstroChroma-Portable.exe` dosyasını indirin.
2. Kurulum gerektirmez; doğrudan çift tıklayarak çalıştırın.
3. Uygulama açıldığında örnek olarak **Messier 8 (Denizkulağı Bulutsusu)** verisi otomatik yüklenir; böylece tüm araçları hemen deneyebilirsiniz.

---

## 2. Veri ve Fotoğraf Yükleme

Sol paneldeki **01. Filtreli R/G/B veya Kamera Verisi** kutusuna dosyalarınızı sürükleyip bırakın veya tıklayarak seçin:

- **FITS Dosyaları (`.fits`, `.fit`, `.fts`):**
  - MicroObservatory (`Own.pl`) veya başka bir teleskoptan aldığınız **Kırmızı (Red)**, **Yeşil (Green)**, **Mavi (Blue)** ya da dar bant (**Hα**, **O-III**, **S-II**) dosyalarını birlikte seçebilirsiniz.
  - AstroChroma, FITS başlıklarını okuyarak filtre türünü otomatik tanır ve yıldızları birbiriyle hizalar.
- **Telefon / DSLR Fotoğrafları (`.jpg`, `.png`, `.webp`):**
  - Renkli bir gece gökyüzü fotoğrafı yüklerseniz uygulama görüntüyü otomatik olarak **R, G, B** kanallarına ayırır ve işlemenize hazır hale getirir.
- **Hazır Örnekler:**
  - `M8 Denizkulağı`, `M42 Avcı`, `M57 Halka`, `M51 Girdap` ve `Jüpiter` butonlarıyla dahili veri setleri arasında geçiş yapabilirsiniz.

---

## 3. Çalışma Modları

Üst soldaki anahtardan iki farklı mod arasında geçiş yapabilirsiniz:

### A) Otopilot Modu (Hızlı & Kolay)
Yeni başlayanlar ve tek tıkla sonuç almak isteyenler için idealdir:
1. **Tek Tık NASA Otopilot Kalibrasyonu** butonuna basın; arka plan, kontrast ve renk dengesi otomatik optimize edilir.
2. **02. Gerçek SPCC & Gaz Paletleri** bölümünden istediğiniz görünümü seçin:
   - **Doğal Gerçek Renk:** Optik RGB ve gerçek yıldız renkleri.
   - **Hubble Paleti (SHO):** Klasik altın-amber ve turkuaz derin uzay tonları.
   - **Dar Bant (HOO):** H-Alfa kızılı ve O-III camgöbeği.
   - **NASA Monokrom:** IRAF ZScale tabanlı keskin siyah-beyaz görünüm.

### B) Uzman Paneli (İnce Ayar & Bilimsel Kontrol)
Görüntü işleme hattının her aşamasını manuel kontrol etmek için **Uzman Paneli** sekmesine geçin:
- **2B Gradyan Temizliği (ABE):** Işık kirliliğini ve köşe kararmalarını (vinyet) temizler.
- **IRAF ZScale Otomatik Sınırlar:** Zayıf bulutsu detaylarını kaybetmeden dinamik aralığı ayarlar.
- **MTF & Arcsinh Esnetme:** `ARCSINH`, `LOG`, `SQRT` veya `LINEAR` eğrileriyle orta ton dengesini (`m`) ve dinamik aralığı (`Q`) belirleyin.
- **Yıldız Beyaz Dengesi (LinearFit) & RL PSF Deconvolution:** Yıldız renklerini dengeler ve Richardson-Lucy algoritmasıyla ince yapıları netleştirir.
- **NASA SPCC Doğrulama Raporu:** Renk kalibrasyonu ve sinyal-gürültü oranı (**SNR**) özetini görüntüler.

---

## 4. Görüntü İnceleme ve Dışa Aktarma

- **Üst Araç Çubuğu:**
  - **Önce / Sonra:** İşlenmemiş ham veri ile işlenmiş görüntüyü yan yana/bölünmüş ekranda karşılaştırın.
  - **Ölçüm Halkası & Analiz:** Görüntü üzerinde imleci gezdirerek `RA / DEC` koordinatlarını ve piksel `ADU` değerlerini okuyun.
  - **Yakınlaştırma:** `1:1`, `Sığdır` ve `+ / -` butonlarıyla detayı inceleyin.
- **Teleskop Kataloğu & Own.pl Rehberi:** Üst menüden kendi gerçek teleskop pozlamalarınızı nasıl isteyeceğinizi öğrenebilirsiniz.
- **Yüksek Kalite İndir:** Sağ üstteki **Yüksek Kalite İndir** butonuna tıklayarak sonucunuzu PNG/JPEG formatında bilgisayarınıza kaydedin.
