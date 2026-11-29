# AstroChroma — Türkçe Kullanım Kılavuzu

Bu kılavuz, **AstroChroma** masaüstü uygulamasını kullanarak ham teleskop (**FITS**) ve gece gökyüzü fotoğraflarını nasıl kalibre edeceğinizi, birleştireceğinizi, renklendireceğinizi ve dışa aktaracağınızı adım adım açıklar.

---

## 1. Başlarken

1. [Releases (Yayınlar)](https://github.com/Zpati/AstroChroma/releases) sayfasından en güncel `AstroChroma-Portable.exe` dosyasını indirin.
2. Kurulum gerektirmez; doğrudan çift tıklayarak çalıştırın.
3. Sağ üstteki **`TR | EN`** anahtarından uygulama dilini istediğiniz zaman Türkçe ve İngilizce arasında değiştirebilirsiniz.

---

## 2. Veri ve Fotoğraf Yükleme

Sol paneldeki **01. Filtreli R/G/B veya Kamera Verisi** kutusuna dosyalarınızı sürükleyip bırakın veya tıklayarak seçin:

- **FITS Dosyaları (`.fits`, `.fit`, `.fts`):**
  - Çoklu filtre (**Red**, **Green**, **Blue**, **Hα**, **O-III**, **S-II**) pozlamalarını veya 3 düzlemli RGB FITS küplerini doğrudan açabilirsiniz.
  - `FILTER` başlığı öncelikli olarak okunur; yıldızlar otomatik hizalanır.
- **Telefon / DSLR Fotoğrafları (`.jpg`, `.png`, `.webp`):**
  - Renkli gece gökyüzü fotoğrafları otomatik olarak **R, G, B** kanallarına ayrılır.
- **Hazır Örnekler:**
  - `M8 Denizkulağı`, `M42 Avcı`, `M57 Halka`, `M51 Girdap` ve `Jüpiter` butonlarıyla dahili veri setleri arasında geçiş yapabilirsiniz.

---

## 3. Kare Birleştirme (Stack Frames — Dark / Flat / Bias)

Üst menüdeki **Kare Birleştir** butonuna tıklayarak birden fazla ham **FITS** karesini birleştirebilirsiniz:

1. **Light (Ana) Kareler:** Birleştirilecek FITS pozlamalarını ekleyin.
2. **Dark / Flat / Bias Kareleri (İsteğe bağlı):** Sensör gürültüsü, sıcak piksel ve vinyet düzeltmesi için kalibrasyon karelerini ekleyin.
3. Uygulama yıldızları öteleme (translation) bazında hizalayıp sigma-kırpmalı (sigma-clipping) birleştirme yapar ve sonucu doğrudan stüdyoya yükler.

---

## 4. Çalışma Modları ve Renklendirme

### A) Otopilot Modu
1. **Tek Tık Otopilot Kalibrasyonu** butonuna basın; arka plan, kontrast ve yıldıza göre beyaz dengesi otomatik ayarlanır.
2. Sağ panelden palet seçin:
   - **Doğal RGB Birleştirme:** Optik RGB ve yıldıza göre dengelenmiş renkler.
   - **Hubble Paleti (SHO):** `S-II → R`, `Hα → G`, `O-III → B`.
   - **Dar Bant (HOO):** `Hα → R`, `O-III → G/B`.
   - **Monokrom (ZScale):** IRAF ZScale siyah-beyaz.
   - *Not: Tek siyah-beyaz kare modunda uygulanan renkler parlaklık ve yapıya dayalı **yapay renk** modelidir.*
3. Sağ paneldeki **Sönük Gaz Güçlendirme** kaydırıcısı ile sönük bulutsu gazlarını belirginleştirebilirsiniz.

### B) Uzman Paneli & Analiz Araçları
- **2B Gradyan Temizliği (ABE), IRAF ZScale, MTF & Arcsinh Esnetme, LinearFit ve Richardson-Lucy PSF Deconvolution** ile tüm işlem hattını manuel kontrol edebilirsiniz.
- **Analiz Menüsü:** Diyafram Fotometrisi (`Flux / SNR`), Işık Yoğunluğu Kesiti, 3B Yüzey Parlaklık Haritası, 9×9 Piksel Matrisi ve **Renk Dengesi Raporu (tahmini)**.

---

## 5. Dışa Aktarma

Sağ üstteki **Yüksek Kalite İndir** butonuna tıklayarak iki farklı formatta kayıt alabilirsiniz:
- **Görsel Çıktı (PNG / JPEG):** Ekrandaki tüm renk, germe ve süper çözünürlük (`1×`, `2× HD`, `4× Ultra`) ayarlarıyla.
- **Doğrusal Bilimsel Çıktı (16-bit TIFF / 32-bit FITS):** Görünüm ayarları uygulanmamış, yalnızca hizalanmış ham/doğrusal veri olarak (PixInsight, Siril vb. yazılımlarda ileri işleme için).
