# AstroChroma — English User Guide

This guide walks you through loading raw telescope (**FITS**) exposures or night-sky camera photos in **AstroChroma**, calibrating colors, aligning stars, sharpening details, and exporting the final image.

---

## 1. Getting Started

1. Download the latest `AstroChroma-Portable.exe` from the [Releases](https://github.com/Zpati/AstroChroma/releases) page.
2. No installation is required — double-click the `.exe` to launch the studio.
3. On startup, AstroChroma loads the **Messier 8 (Lagoon Nebula)** dataset automatically so you can explore every tool immediately.

---

## 2. Loading Data & Photos

Drag and drop your files into the **01. Filtreli R/G/B veya Kamera Verisi** dropzone on the left panel, or click to browse:

- **FITS Exposures (`.fits`, `.fit`, `.fts`):**
  - Select multiple monochrome filter exposures (**Red**, **Green**, **Blue**, or narrowband **Hα**, **O-III**, **S-II**) from MicroObservatory (`Own.pl`) or other observatories.
  - AstroChroma reads FITS headers, detects filters automatically, and aligns stars across channels.
- **Smartphone / DSLR Photos (`.jpg`, `.png`, `.webp`):**
  - Color night-sky photos are automatically split into **R, G, B** channels for calibration and sharpening.
- **Built-in Sample Datasets:**
  - Switch between `M8 Denizkulağı`, `M42 Avcı`, `M57 Halka`, `M51 Girdap`, and `Jüpiter` at any time.

---

## 3. Workspace Modes

Use the mode toggle at the top-left of the sidebar:

### A) Autopilot Mode (`Otopilot`)
Designed for fast, one-click results:
1. Click **Tek Tık NASA Otopilot Kalibrasyonu** to automatically balance background levels, stretch, and star white balance.
2. Choose a color palette under **02. Gerçek SPCC & Gaz Paletleri**:
   - **Doğal Gerçek Renk (True-Color RGB):** Optical RGB with natural star colors.
   - **Hubble Paleti (SHO):** Classic gold-amber and turquoise narrowband mapping.
   - **Dar Bant (HOO):** H-Alpha crimson and O-III cyan.
   - **NASA Monokrom:** High-contrast IRAF ZScale grayscale.

### B) Expert Panel (`Uzman Paneli`)
For full manual control over the scientific image-processing pipeline:
- **2D Gradient Extraction (ABE):** Removes light pollution gradients and vignetting.
- **IRAF ZScale Auto-Limits:** Automatically sets black/white clipping points without crushing faint nebulosity.
- **MTF & Arcsinh Stretch:** Fine-tune midtone balance (`m`) and dynamic range (`Q`) using `ARCSINH`, `LOG`, `SQRT`, or `LINEAR` curves.
- **Star White Balance (LinearFit) & RL PSF Deconvolution:** Balances channel intensities and sharpens fine structures via Richardson-Lucy deconvolution.
- **NASA SPCC Verification Report:** View color calibration diagnostics and Signal-to-Noise Ratio (**SNR**).

---

## 4. Inspecting & Exporting

- **Viewport Toolbar:**
  - **Önce / Sonra (Before / After):** Compare the raw input against the processed result.
  - **Ölçüm Halkası & Analiz:** Hover over the image to inspect `RA / DEC` coordinates and pixel `ADU` values.
  - **Zoom Controls:** Switch between `1:1`, `Sığdır` (Fit), and step zoom.
- **High-Quality Export:** Click **Yüksek Kalite İndir** in the top-right corner to save your final image as a high-resolution PNG or JPEG.
