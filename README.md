<div align="center">

<br />
<img src="docs/images/logo.png" alt="AstroChroma Logo" width="128" />

# AstroChroma

**Deep-Space & Astrophotography Color Synthesis and Sharpening Studio**

[![Language](https://img.shields.io/badge/Language-English-0ea5e9?style=for-the-badge)](README.md)
[![Türkçe](https://img.shields.io/badge/Dil-T%C3%BCrk%C3%A7e-10b981?style=for-the-badge)](README.tr.md)
[![Platform](https://img.shields.io/badge/Windows-x64%20Portable-0284c7?style=for-the-badge&logo=windows&logoColor=white)](https://github.com/Zpati/AstroChroma/releases)
[![EN Guide](https://img.shields.io/badge/User%20Guide-English-6366f1?style=for-the-badge)](docs/USER_GUIDE_EN.md)
[![TR Guide](https://img.shields.io/badge/K%C4%B1lavuz-T%C3%BCrk%C3%A7e-8b5cf6?style=for-the-badge)](docs/USER_GUIDE_TR.md)

<br />

[✨ Features](#-features) • [📸 Screenshots](#-screenshots) • [📘 User Guides](#-user-guides) • [👥 Contributors](#-contributors) • [⬇️ Download / Releases](https://github.com/Zpati/AstroChroma/releases)

</div>

---

## 🌌 What is AstroChroma?

**AstroChroma** is a standalone desktop studio that transforms raw telescope **FITS** exposures (*Harvard-Smithsonian MicroObservatory / Own.pl*, NASA archives) and smartphone/DSLR night-sky photos into **RGB composite** or **Hubble SHO / HOO** deep-space imagery in one click. Measured color is obtained from multi-filter or color-camera data; single monochrome frames use **artificial colorization** based on brightness and structure.

---

## 🧪 Supported Formats & Pipeline

<div align="center">

![FITS](https://img.shields.io/badge/16%2F32--bit-FITS%20%2F%20FIT%20%2F%20FTS-0f172a?style=flat-square&labelColor=0ea5e9)
![Raster](https://img.shields.io/badge/Camera-JPG%20%2F%20PNG%20%2F%20WebP%20%2F%20GIF-0f172a?style=flat-square&labelColor=06b6d4)
![ABE](https://img.shields.io/badge/Calibration-2D%20ABE%20%2B%20ZScale-0f172a?style=flat-square&labelColor=6366f1)
![Stretch](https://img.shields.io/badge/Stretch-Arcsinh%20%2B%20MTF-0f172a?style=flat-square&labelColor=8b5cf6)
![Deconv](https://img.shields.io/badge/Sharpening-RL%20PSF%20Deconvolution-0f172a?style=flat-square&labelColor=10b981)
![SPCC](https://img.shields.io/badge/Color-Star%20Color%20Balance%20%2B%20SCNR-0f172a?style=flat-square&labelColor=f59e0b)

</div>

---

## ✨ Features

- **⚡ 1-Click Autopilot:** Automatically performs background extraction, star alignment, star-based white balance, and dynamic range calibration.
- **🔭 Automatic Star Alignment:** Sub-pixel star registration across multi-filter (`R / G / B / Hα / O-III / S-II`) exposures and 3-plane RGB FITS cubes.
- **✨ Faint Gas Boost & Cosmetic Cleaning:** Enhances faint nebula emission from measured channels and cleans single-row sensor defects automatically.
- **🎨 Scientific Gas Palettes & Monochrome Colorization:** RGB Composite (`RGB`), Hubble (`SHO`), Narrowband (`HOO`), Monochrome, plus brightness/structure-based **artificial** colorization for single-channel frames.
- **🧮 Frame Calibration & Stacking:** Dark / flat / bias calibration and star-aligned (translation-only) sigma-clipped stacking via **Stack Frames**.
- **💾 Linear Scientific Export:** Export aligned linear data as **16-bit TIFF** or **32-bit FITS** (without display stretch), alongside high-resolution PNG/JPEG.
- **🔬 Expert Panel & JS9 Analysis Tools:** Aperture Photometry (`Flux / SNR`), Line Cut Intensity Plot, 3D Surface Luminance Plot, 9×9 Pixel Value Matrix, and `RA/DEC` coordinate readout.
- **🌐 Bilingual UI (`EN / TR`):** Instant Turkish and English interface switching right from the top bar.
- **🖼️ Super-Resolution:** `1×`, `2× HD`, and `4× Ultra` upscaling.

---

## 📸 Screenshots

### 1. Autopilot — 3-Column Studio Layout
*Data & Autopilot on the left, sticky deep-space viewport in the center, and palettes & fine-tuning sliders on the right.*

<div align="center">
  <img src="docs/images/screenshot-sho.png" alt="AstroChroma Autopilot Studio View" width="100%" />
</div>

### 2. Expert Panel — Processing Pipeline & JS9 Controls
*2D Gradient Extraction (ABE), IRAF ZScale auto-limits, MTF & Arcsinh stretch, LinearFit, and Richardson-Lucy PSF Deconvolution.*

<div align="center">
  <img src="docs/images/screenshot-uzman.png" alt="AstroChroma Expert Panel View" width="100%" />
</div>

---

## 📘 User Guides

- 🇺🇸 **[English User Guide](docs/USER_GUIDE_EN.md)** — Loading FITS/camera images, Frame Stacking, Autopilot & Expert controls, and linear TIFF/FITS export.
- 🇹🇷 **[Türkçe Kullanım Kılavuzu](docs/USER_GUIDE_TR.md)** — Dosya yükleme, Kare Birleştirme, Otopilot/Uzman Paneli ve doğrusal TIFF/FITS dışa aktarma rehberi.

---

## 👥 Contributors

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
  <img src="https://img.shields.io/badge/Zpati-Creator%20%26%20Lead%20Developer-0ea5e9?style=for-the-badge&logo=github&logoColor=white" alt="Zpati" />
</a>
&nbsp;&nbsp;
<a href="https://github.com/ShinniUwU">
  <img src="https://img.shields.io/badge/ShinniUwU%20(Hana%20B.)-Contributor%20%26%20Developer-8b5cf6?style=for-the-badge&logo=github&logoColor=white" alt="ShinniUwU (Hana B.)" />
</a>

</div>
