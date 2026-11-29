<div align="center">

<br />
<img src="docs/images/logo.png" alt="AstroChroma Logo" width="128" />

# AstroChroma

**Derin Uzay & Astrofotografi Renklendirme ve Netleştirme Stüdyosu**  
*Deep-Space & Astrophotography Color Synthesis and Sharpening Studio*

<br />

[![Language](https://img.shields.io/badge/Language-English-0ea5e9?style=for-the-badge)](README.md)
[![Türkçe](https://img.shields.io/badge/Dil-T%C3%BCrk%C3%A7e-10b981?style=for-the-badge)](README.tr.md)
[![Platform](https://img.shields.io/badge/Windows-x64%20Portable-0284c7?style=for-the-badge&logo=windows&logoColor=white)](https://github.com/Zpati/AstroChroma/releases)
[![Formats](https://img.shields.io/badge/Formats-FITS%20%7C%20RGB%20%7C%20SHO%20%7C%20HOO-06b6d4?style=for-the-badge)](#desteklenen-formatlar--supported-formats)
[![TR Guide](https://img.shields.io/badge/K%C4%B1lavuz-T%C3%BCrk%C3%A7e-10b981?style=for-the-badge)](docs/USER_GUIDE_TR.md)
[![EN Guide](https://img.shields.io/badge/Guide-English-6366f1?style=for-the-badge)](docs/USER_GUIDE_EN.md)

<br />

[✨ Özellikler](#-özellikler--features) • [📸 Ekran Görüntüleri](#-program-i̇çi-görüntüler--screenshots) • [📘 Kullanım Kılavuzları](#-kullanım-kılavuzları--user-guides) • [👥 Geliştiriciler](#-geliştiriciler--contributors) • [⬇️ İndir / Releases](https://github.com/Zpati/AstroChroma/releases)

</div>

---

## 🌌 AstroChroma Nedir?

**AstroChroma**, teleskoplardan (*MicroObservatory / Own.pl*, NASA arşivleri) alınan ham **FITS** pozlamalarını ve akıllı telefon/DSLR ile çekilen gece gökyüzü fotoğraflarını tek tıkla **RGB birleştirme** veya bilimsel dar bant (**Hubble SHO / HOO**) derin uzay görüntülerine dönüştüren masaüstü stüdyosudur. Ölçüme dayalı renk yalnızca filtreli veya renkli kamera verisinde elde edilir; tek siyah-beyaz karede renkler **yapaydır**.

> **AstroChroma** transforms raw telescope **FITS** exposures (*MicroObservatory / Own.pl*, NASA archives) and smartphone/DSLR night-sky photos into **RGB composite** or **Hubble SHO / HOO** deep-space imagery in one click.

---

## 🧪 Desteklenen Formatlar / Supported Formats

<div align="center">

![FITS](https://img.shields.io/badge/16%2F32--bit-FITS%20%2F%20FIT%20%2F%20FTS-0f172a?style=flat-square&labelColor=0ea5e9)
![Raster](https://img.shields.io/badge/Kamera-JPG%20%2F%20PNG%20%2F%20WebP%20%2F%20GIF-0f172a?style=flat-square&labelColor=06b6d4)
![ABE](https://img.shields.io/badge/Kalibrasyon-2D%20ABE%20%2B%20ZScale-0f172a?style=flat-square&labelColor=6366f1)
![Stretch](https://img.shields.io/badge/Esnetme-Arcsinh%20%2B%20MTF-0f172a?style=flat-square&labelColor=8b5cf6)
![Deconv](https://img.shields.io/badge/Netle%C5%9Ftirme-RL%20PSF%20Deconvolution-0f172a?style=flat-square&labelColor=10b981)
![SPCC](https://img.shields.io/badge/Renk-Y%C4%B1ld%C4%B1z%20dengesi%20%2B%20SCNR-0f172a?style=flat-square&labelColor=f59e0b)

</div>

---

## ✨ Özellikler / Features

- **⚡ Tek Tık Otopilot:** Arka plan temizliği, yıldız hizalama, yıldıza göre beyaz dengesi ve dinamik aralık kalibrasyonunu otomatik uygular.
- **🔭 Otomatik Yıldız Hizalama:** Çoklu filtre (`R / G / B / Hα / O-III / S-II`) pozlamalarını yıldız noktalarına göre piksel hassasiyetinde hizalar.
- **✨ Sönük Gaz Güçlendirme & Kozmetik Temizlik:** Ölçülen kanallardan sönük bulutsu gazını belirginleştirir ve tek satırlık sensör kusurlarını otomatik temizler.
- **🎨 Bilimsel Gaz Paletleri & Siyah-Beyaz Renklendirme:** RGB Birleştirme (`RGB`), Hubble (`SHO`), Dar Bant (`HOO`), Monokrom, ayrıca tek kanallı görüntüler için parlaklık ve yapıya dayalı **yapay** renklendirme.
- **🧮 Kalibrasyon ve Birleştirme:** Dark / flat / bias düzeltmesi ve yıldız hizalamalı (yalnızca öteleme) sigma-kırpmalı birleştirme.
- **💾 Doğrusal Dışa Aktarma:** Hizalanmış veri 16-bit TIFF veya 32-bit FITS olarak kaydedilir.
- **🔬 Uzman Paneli & JS9 Analiz Araçları:** Diyafram Fotometrisi (`Flux / SNR`), Işık Yoğunluğu Kesiti, 3B Yüzey Parlaklık Haritası, 9×9 Piksel Matrisi ve `RA/DEC` koordinat okuması.
- **🖼️ Süper Çözünürlük & Dışa Aktarma:** `1×`, `2× HD` ve `4× Ultra` ölçekleme ile yüksek çözünürlüklü PNG/JPEG dışa aktarma.

---

## 📸 Program İçi Görüntüler / Screenshots

### 1. Otopilot — 3 Sütunlu Stüdyo Görünümü
*Sol panelde veri & otopilot, ortada sabit derin uzay görüntüleyici, sağ panelde ise paletler ve ince ayar kaydırıcıları.*

<div align="center">
  <img src="docs/images/screenshot-sho.png" alt="AstroChroma Otopilot Stüdyo Görünümü" width="100%" />
</div>

### 2. Uzman Paneli — İşlem Hattı & JS9 Kontrolleri
*2B Gradyan Temizliği (ABE), IRAF ZScale otomatik sınırlar, MTF & Arcsinh esnetme, LinearFit ve Richardson-Lucy PSF Deconvolution.*

<div align="center">
  <img src="docs/images/screenshot-uzman.png" alt="AstroChroma Uzman Paneli Görünümü" width="100%" />
</div>

---

## 📘 Kullanım Kılavuzları / User Guides

- 🇹🇷 **[Türkçe Kullanım Kılavuzu](docs/USER_GUIDE_TR.md)** — Dosya yükleme, Otopilot kalibrasyonu, Uzman Paneli ayarları ve yüksek kalite dışa aktarma rehberi.
- 🇬🇧 **[English User Guide](docs/USER_GUIDE_EN.md)** — Step-by-step guide for loading FITS/camera images, Autopilot & Expert controls, and exporting results.

---

## 👥 Geliştiriciler / Contributors

<div align="center">

<a href="https://github.com/Zpati">
  <img src="https://images.weserv.nl/?url=avatars.githubusercontent.com/Zpati?v=4&w=92&h=92&fit=cover&mask=circle" width="92" alt="Zpati" />
</a>
&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;
<a href="https://github.com/ShinniUwU">
  <img src="https://images.weserv.nl/?url=avatars.githubusercontent.com/ShinniUwU?v=4&w=92&h=92&fit=cover&mask=circle" width="92" alt="ShinniUwU (Hana B.)" />
</a>

<br />

<a href="https://github.com/Zpati">
  <img src="https://img.shields.io/badge/Zpati-Proje%20Kurucusu%20%26%20Geli%C5%9Ftirici-0ea5e9?style=for-the-badge&logo=github&logoColor=white" alt="Zpati" />
</a>
&nbsp;&nbsp;
<a href="https://github.com/ShinniUwU">
  <img src="https://img.shields.io/badge/ShinniUwU%20(Hana%20B.)-Katk%C4%B1da%20Bulunan%20%26%20Geli%C5%9Ftirici-8b5cf6?style=for-the-badge&logo=github&logoColor=white" alt="ShinniUwU (Hana B.)" />
</a>

</div>
