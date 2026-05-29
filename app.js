const elements = {
  openCameraBtn: document.getElementById("openCameraBtn"),
  captureBtn: document.getElementById("captureBtn"),
  scanBtn: document.getElementById("scanBtn"),
  copyBtn: document.getElementById("copyBtn"),
  resetBtn: document.getElementById("resetBtn"),
  cameraPlaceholder: document.getElementById("cameraPlaceholder"),
  cameraView: document.getElementById("cameraView"),
  previewImage: document.getElementById("previewImage"),
  captureCanvas: document.getElementById("captureCanvas"),
  resultText: document.getElementById("resultText"),
  statusText: document.getElementById("statusText"),
  statusBadge: document.getElementById("statusBadge"),
};

const state = {
  stream: null,
  capturedImage: "",
  ocrText: "",
  isProcessing: false,
  cameraReady: false,
};

const statusMap = {
  idle: { badge: "Siap", text: "Kamera belum aktif. Klik tombol Buka Kamera." },
  cameraActive: { badge: "Kamera Aktif", text: "Kamera aktif. Arahkan ke teks lalu ambil gambar." },
  captured: { badge: "Gambar Siap", text: "Gambar berhasil diambil. Klik Baca Teks untuk memulai OCR." },
  processing: { badge: "Memproses", text: "Memproses teks..." },
  success: { badge: "Berhasil", text: "Teks berhasil dibaca." },
  empty: {
    badge: "Teks Kosong",
    text: "Teks belum terdeteksi. Pastikan gambar tidak blur dan pencahayaan cukup.",
  },
  copied: { badge: "Tersalin", text: "Teks berhasil disalin." },
  copyFallback: { badge: "Salin Manual", text: "Gagal menyalin teks. Silakan salin manual." },
  noCameraSupport: {
    badge: "Tidak Didukung",
    text: "Browser tidak mendukung akses kamera di perangkat ini.",
  },
  cameraDenied: {
    badge: "Izin Ditolak",
    text: "Akses kamera ditolak. Aktifkan izin kamera di browser.",
  },
  cameraError: { badge: "Gagal", text: "Kamera gagal dibuka. Coba lagi." },
  noImage: { badge: "Belum Ada Gambar", text: "Ambil gambar terlebih dahulu." },
  ocrError: {
    badge: "OCR Gagal",
    text: "Gagal membaca teks. Coba ambil gambar yang lebih jelas.",
  },
};

function setStatus(key) {
  const nextStatus = statusMap[key] || statusMap.idle;
  elements.statusBadge.textContent = nextStatus.badge;
  elements.statusText.textContent = nextStatus.text;
}

function showPlaceholder() {
  elements.cameraPlaceholder.classList.remove("is-hidden");
  elements.cameraView.classList.add("is-hidden");
  elements.previewImage.classList.add("is-hidden");
}

function showCamera() {
  elements.cameraPlaceholder.classList.add("is-hidden");
  elements.previewImage.classList.add("is-hidden");
  elements.cameraView.classList.remove("is-hidden");
}

function showPreview() {
  elements.cameraPlaceholder.classList.add("is-hidden");
  elements.cameraView.classList.add("is-hidden");
  elements.previewImage.classList.remove("is-hidden");
}

function updateButtons() {
  const hasCapturedImage = Boolean(state.capturedImage);
  const hasOcrText = Boolean(state.ocrText);
  const busy = state.isProcessing;
  const canReset = hasCapturedImage || hasOcrText;

  elements.openCameraBtn.disabled = busy;
  elements.captureBtn.disabled = busy || !state.cameraReady;
  elements.scanBtn.disabled = busy || !hasCapturedImage;
  elements.copyBtn.disabled = busy || !hasOcrText;
  elements.resetBtn.disabled = busy || !canReset;
}

function clearResult() {
  state.ocrText = "";
  elements.resultText.value = "";
}

function resetForRescan() {
  state.capturedImage = "";
  clearResult();

  if (state.stream && state.cameraReady) {
    showCamera();
    setStatus("cameraActive");
  } else {
    showPlaceholder();
    setStatus("idle");
  }

  updateButtons();
}

async function startCamera() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    state.cameraReady = false;
    setStatus("noCameraSupport");
    updateButtons();
    return;
  }

  setStatus("cameraActive");

  const preferredConstraints = {
    video: {
      facingMode: { ideal: "environment" },
    },
    audio: false,
  };

  try {
    if (state.stream) {
      state.stream.getTracks().forEach((track) => track.stop());
      state.stream = null;
      state.cameraReady = false;
    }

    let stream;

    try {
      stream = await navigator.mediaDevices.getUserMedia(preferredConstraints);
    } catch (error) {
      if (error && (error.name === "NotAllowedError" || error.name === "SecurityError")) {
        throw error;
      }

      stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
    }

    state.stream = stream;
    state.cameraReady = true;
    state.capturedImage = "";
    clearResult();

    elements.cameraView.srcObject = stream;
    await elements.cameraView.play();
    showCamera();
    setStatus("cameraActive");
  } catch (error) {
    state.cameraReady = false;

    if (error && (error.name === "NotAllowedError" || error.name === "SecurityError")) {
      setStatus("cameraDenied");
    } else {
      setStatus("cameraError");
    }
  }

  updateButtons();
}

function captureImage() {
  if (!state.cameraReady || !state.stream) {
    setStatus("cameraError");
    updateButtons();
    return;
  }

  const { videoWidth, videoHeight } = elements.cameraView;
  if (!videoWidth || !videoHeight) {
    setStatus("cameraError");
    return;
  }

  const context = elements.captureCanvas.getContext("2d");
  elements.captureCanvas.width = videoWidth;
  elements.captureCanvas.height = videoHeight;
  context.drawImage(elements.cameraView, 0, 0, videoWidth, videoHeight);

  state.capturedImage = elements.captureCanvas.toDataURL("image/jpeg", 0.92);
  clearResult();

  elements.previewImage.src = state.capturedImage;
  showPreview();
  setStatus("captured");
  updateButtons();
}

async function runOcr() {
  if (!state.capturedImage) {
    setStatus("noImage");
    updateButtons();
    return;
  }

  state.isProcessing = true;
  clearResult();
  setStatus("processing");
  updateButtons();

  try {
    const result = await Tesseract.recognize(state.capturedImage, "eng");
    const normalizedText = result.data.text.trim();

    state.ocrText = normalizedText;
    elements.resultText.value = normalizedText;

    if (normalizedText) {
      setStatus("success");
    } else {
      setStatus("empty");
    }
  } catch (error) {
    state.ocrText = "";
    elements.resultText.value = "";
    setStatus("ocrError");
  } finally {
    state.isProcessing = false;
    updateButtons();
  }
}

async function copyResult() {
  if (!state.ocrText) {
    return;
  }

  if (navigator.clipboard && navigator.clipboard.writeText) {
    try {
      await navigator.clipboard.writeText(state.ocrText);
      setStatus("copied");
      return;
    } catch (error) {
      // Fall through to manual selection guidance.
    }
  }

  elements.resultText.focus();
  elements.resultText.select();
  setStatus("copyFallback");
}

elements.openCameraBtn.addEventListener("click", startCamera);
elements.captureBtn.addEventListener("click", captureImage);
elements.scanBtn.addEventListener("click", runOcr);
elements.copyBtn.addEventListener("click", copyResult);
elements.resetBtn.addEventListener("click", resetForRescan);

showPlaceholder();
setStatus("idle");
updateButtons();
