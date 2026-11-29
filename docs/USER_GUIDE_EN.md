# AstroChroma — English User Guide

This guide walks you through calibrating, stacking, colorizing, sharpening, and exporting raw telescope (**FITS**) exposures or night-sky camera photos in **AstroChroma**.

---

## 1. Getting Started

1. Download the latest `AstroChroma-Portable.exe` from the [Releases](https://github.com/Zpati/AstroChroma/releases) page.
2. No installation is required — double-click the `.exe` to launch the studio.
3. Use the **`TR | EN`** toggle in the top-right header to switch between English and Turkish at any time.

---

## 2. Loading Data & Photos

Drag and drop your files into the **01. Filtered R/G/B or Camera Data** dropzone on the left panel, or click to browse:

- **FITS Exposures (`.fits`, `.fit`, `.fts`):**
  - Open multi-filter monochrome exposures (**Red**, **Green**, **Blue**, **Hα**, **O-III**, **S-II**) or 3-plane RGB FITS cubes.
  - The `FILTER` header is prioritized for channel detection, and stars are aligned automatically.
- **Smartphone / DSLR Photos (`.jpg`, `.png`, `.webp`):**
  - Color night-sky photos are automatically separated into **R, G, B** channels.
- **Built-in Sample Datasets:**
  - Switch between `M8 Denizkulağı`, `M42 Avcı`, `M57 Halka`, `M51 Girdap`, and `Jüpiter` at any time.

---

## 3. Frame Stacking (Dark / Flat / Bias)

Click **Stack Frames** in the top navigation bar to combine multiple raw **FITS** exposures:

1. **Light Frames:** Add the FITS exposures you want to stack.
2. **Dark / Flat / Bias Frames (Optional):** Add calibration frames to correct thermal noise, hot pixels, and vignetting.
3. AstroChroma aligns stars (translation-only) and performs sigma-clipped stacking, loading the stacked result directly into the studio.

---

## 4. Workspace Modes & Colorization

### A) Autopilot Mode
1. Click **1-Click Autopilot Calibration** to automatically balance background levels, stretch, and star-based white balance.
2. Choose a palette in the right panel:
   - **RGB Composite (RGB):** Optical RGB with star-balanced colors.
   - **Hubble Palette (SHO):** `S-II → R`, `Hα → G`, `O-III → B`.
   - **Narrowband (HOO):** `Hα → R`, `O-III → G/B`.
   - **Monochrome (ZScale):** Crisp IRAF ZScale grayscale.
   - *Note: When using single-channel Monochrome mode, applied colors are **artificial** (synthesized from brightness and morphology).*
3. Use the **Faint Gas Boost** slider in the right panel to bring out faint nebula emission from measured channels.

### B) Expert Panel & Analysis Tools
- Manually fine-tune **2D Gradient Extraction (ABE), IRAF ZScale, MTF & Arcsinh Stretch, LinearFit, and Richardson-Lucy PSF Deconvolution**.
- **Analysis Menu:** Aperture Photometry (`Flux / SNR`), Line Cut Intensity Plot, 3D Surface Luminance Plot, 9×9 Pixel Matrix, and **Color Balance Report (estimated)**.

---

## 5. Exporting

Click **Export High-Res** in the top-right corner to export in two modes:
- **Visual Export (PNG / JPEG):** Includes all display stretch, color, and super-resolution (`1×`, `2× HD`, `4× Ultra`) settings.
- **Linear Scientific Export (16-bit TIFF / 32-bit FITS):** Saves the aligned linear data without display stretch—ideal for further processing in PixInsight, Siril, or other astrophotography tools.
