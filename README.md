<div align="center">

<img src="docs/images/logo.png" alt="AstroChroma Logo" width="132" />

# AstroChroma

**Derin Uzay & Astrofotografi Renklendirme ve Netleştirme Stüdyosu**  
*Deep-Space & Astrophotography Color Synthesis and Sharpening Studio*

[![Platform](https://img.shields.io/badge/Platform-Windows%20x64-0ea5e9?style=for-the-badge&logo=windows&logoColor=white)](https://github.com/Zpati/AstroChroma/releases)
[![Format](https://img.shields.io/badge/FITS%20%7C%20RGB%20%7C%20SHO%20%7C%20HOO-06b6d4?style=for-the-badge)](#ozellikler--features)
[![User Guide TR](https://img.shields.io/badge/K%C4%B1lavuz-T%C3%BCrk%C3%A7e-10b981?style=for-the-badge)](docs/USER_GUIDE_TR.md)
[![User Guide EN](https://img.shields.io/badge/Guide-English-6366f1?style=for-the-badge)](docs/USER_GUIDE_EN.md)

[Türkçe Kullanım Kılavuzu](docs/USER_GUIDE_TR.md) • [English User Guide](docs/USER_GUIDE_EN.md) • [Sürümler / Releases](https://github.com/Zpati/AstroChroma/releases)

</div>

---

## AstroChroma Nedir?

**AstroChroma**, teleskoplardan (örneğin Harvard-Smithsonian *MicroObservatory / Own.pl* ve NASA arşivleri) elde edilen ham **FITS** pozlamalarını ve akıllı telefon/DSLR ile çekilen gece gökyüzü fotoğraflarını tek tıkla gerçek renkli (**True-Color RGB**) veya bilimsel dar bant (**Hubble SHO / HOO**) derin uzay görüntülerine dönüştüren masaüstü uygulamasıdır.

> **AstroChroma** is a standalone desktop studio that transforms raw telescope **FITS** exposures (*MicroObservatory / Own.pl*, NASA archives) and smartphone/DSLR night-sky photos into calibrated **True-Color RGB** or **Hubble SHO / HOO** deep-space images.

---

## Program İçi Görüntüler / Screenshots

### 1. NASA Otopilot & Stüdyo Görünümü
Tek tıkla otomatik kalibrasyon, yıldız hizalama, palet seçimi ve hazır teleskop veri setleri (*M8 Denizkulağı, M42 Avcı, M57 Halka, M51 Girdap, Jüpiter*).

<div align="center">
  <img src="docs/images/screenshot-sho.png" alt="AstroChroma Otopilot Stüdyo Görünümü" width="100%" />
</div>

### 2. Uzman Paneli (NASA Pipeline & JS9)
2B Gradyan Temizliği (ABE), IRAF ZScale otomatik sınırlar, MTF & Arcsinh esnetme, Yıldız Beyaz Dengesi (LinearFit), Richardson-Lucy PSF Deconvolution netleştirme ve SPCC doğrulama raporu.

<div align="center">
  <img src="docs/images/screenshot-uzman.png" alt="AstroChroma Uzman Paneli Görünümü" width="100%" />
</div>

---

## Özellikler / Features

| Özellik / Feature | Açıklama | Description |
| :--- | :--- | :--- |
| **Çoklu Format Desteği** | 16/32-bit FITS (`.fits`, `.fit`, `.fts`) ve JPG, PNG, WebP, GIF | 16/32-bit FITS and standard JPG, PNG, WebP, GIF support |
| **Otomatik Yıldız Hizalama** | R / G / B / Hα / O-III / S-II kanallarını yıldızlara göre hizalar | Automatic star-based alignment across multi-filter channels |
| **NASA SPCC & Gaz Paletleri** | Doğal Gerçek Renk (RGB), Hubble (SHO), Dar Bant (HOO), Monokrom | True-Color RGB, Hubble SHO, Narrowband HOO & Monochrome |
| **Gelişmiş Netleştirme** | 2B ABE arka plan temizliği, Arcsinh germe, RL PSF Deconvolution | 2D ABE background extraction, Arcsinh stretch, RL Deconvolution |
| **Bilimsel Analiz Araçları** | Ölçüm halkası, RA/DEC & ADU piksel okuma, önce/sonra karşılaştırma | Measurement ring, RA/DEC & ADU readout, before/after split view |

---

## Kullanım Kılavuzları / User Guides

- 🇹🇷 **[Türkçe Kullanım Kılavuzu](docs/USER_GUIDE_TR.md)** — Dosya yükleme, Otopilot kalibrasyonu, Uzman Paneli ayarları ve yüksek kalite dışa aktarma rehberi.
- 🇬🇧 **[English User Guide](docs/USER_GUIDE_EN.md)** — Step-by-step guide for loading FITS/camera images, Autopilot & Expert controls, and exporting results.

---

## Geliştiriciler / Contributors

<div align="center">

<a href="https://github.com/Zpati">
  <img src="https://img.shields.io/badge/Zpati-Proje%20Kurucusu%20%26%20Geli%C5%9Ftirici-0ea5e9?style=for-the-badge&logo=github&logoColor=white" alt="Zpati" />
</a>
&nbsp;&nbsp;
<a href="https://github.com/ShinniUwU">
  <img src="https://img.shields.io/badge/ShinniUwU%20(Hana%20B.)-Katk%C4%B1da%20Bulunan%20%26%20Geli%C5%9Ftirici-8b5cf6?style=for-the-badge&logo=github&logoColor=white" alt="ShinniUwU (Hana B.)" />
</a>

<br /><br />

<a href="https://github.com/Zpati">
  <img src="https://images.weserv.nl/?url=avatars.githubusercontent.com/Zpati?v=4&w=88&h=88&fit=cover&mask=circle" width="88" alt="Zpati" />
</a>
&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;
<a href="https://github.com/ShinniUwU">
  <img src="https://images.weserv.nl/?url=avatars.githubusercontent.com/ShinniUwU?v=4&w=88&h=88&fit=cover&mask=circle" width="88" alt="ShinniUwU (Hana B.)" />
</a>

</div>
