# AstroChroma — Derin Uzay & Astrofotografi Görüntü İşleme Stüdyosu

**AstroChroma**, Harvard-Smithsonian Center for Astrophysics MicroObservatory (`Own.pl`) teleskop pozlamaları, NASA FITS dosyaları ve standart kamera/telefon gece gökyüzü fotoğraflarını (JPG, PNG, WebP, GIF) gerçek renkli (True-Color RGB) ve bilimsel paletli derin uzay görüntülerine dönüştüren masaüstü ve web uygulamasıdır.

## Öne Çıkan Özellikler

- **Çoklu Format Desteği:** 16-bit/32-bit FITS (`.fits`, `.fit`, `.fts`) ve RGB/monokrom raster görüntüler (`.jpg`, `.png`, `.webp`, `.gif`).
- **Otomatik Yıldız Hizalama:** Çoklu kanallar (R, G, B, L) arasında otomatik yıldız tespiti ve hizalama.
- **Bilimsel Germe & Kalibrasyon:** Arcsinh germe (stretch), arka plan nötralizasyonu, SPCC renk kalibrasyonu ve detay netleştirme.
- **Palet Modları:** Doğal RGB, Hubble SHO, HOO ve JS9 bilimsel renk haritaları.
- **Amatör & Uzman Modları:** Hızlı kaydırıcılarla kolay iyileştirme veya FITS başlık inceleme, piksel analizi ve ince ayar araçları.
- **Tek Dosya Windows `.exe`:** Electron ile çevrimdışı çalışabilen taşınabilir (Portable) masaüstü uygulaması.

## Yerel Geliştirme

**Gereksinimler:** Node.js (v20 veya üzeri önerilir)

```bash
npm install
npm run dev
```

Tip kontrolü ve üretim derlemesi için:

```bash
npm run lint
npm run build
```

## Windows `.exe` Derleme

Tek dosya taşınabilir `.exe` paketi oluşturmak için:

```bash
npm run build:exe
```

veya Windows'ta doğrudan [`build-exe.bat`](build-exe.bat) dosyasını çalıştırabilirsiniz. Çıktı `release/AstroChroma-1.0.0-Portable.exe` konumunda oluşturulur.

Ayrıca `main` dalına her `push` işleminde `.github/workflows/build-pc-exe.yml` üzerinden GitHub Actions otomatik olarak Windows `.exe` derlemesi yapar ve Artifact olarak sunar.
