const elements = {
  cameraBox: document.getElementById("cameraBox"),
  scanNowBtn: document.getElementById("scanNowBtn"),
  copyBtn: document.getElementById("copyBtn"),
  resetBtn: document.getElementById("resetBtn"),
  statusPill: document.getElementById("statusPill"),
  cameraPlaceholder: document.getElementById("cameraPlaceholder"),
  cameraMessage: document.getElementById("cameraMessage"),
  cameraHint: document.getElementById("cameraHint"),
  cameraView: document.getElementById("cameraView"),
  previewImage: document.getElementById("previewImage"),
  selectionOverlay: document.getElementById("selectionOverlay"),
  selectionBox: document.getElementById("selectionBox"),
  captureCanvas: document.getElementById("captureCanvas"),
  resultText: document.getElementById("resultText"),
};

const state = {
  stream: null,
  capturedImage: "",
  ocrText: "",
  isProcessing: false,
  cameraReady: false,
  ocrWorker: null,
  selection: {
    x: 0.1,
    y: 0.28,
    width: 0.8,
    height: 0.32,
  },
  pointerSession: null,
};

const MIN_SELECTION_WIDTH = 0.26;
const MIN_SELECTION_HEIGHT = 0.16;

function setCameraMessage(message, hint = "") {
  elements.cameraMessage.textContent = message;
  elements.cameraHint.textContent = hint;
}

function setStatusPill(text) {
  elements.statusPill.textContent = text;
}

function showPlaceholder() {
  elements.cameraPlaceholder.classList.remove("is-hidden");
  elements.cameraView.classList.add("is-hidden");
  elements.previewImage.classList.add("is-hidden");
  elements.selectionOverlay.classList.add("is-hidden");
}

function showCamera() {
  elements.cameraPlaceholder.classList.add("is-hidden");
  elements.previewImage.classList.add("is-hidden");
  elements.cameraView.classList.remove("is-hidden");
  elements.selectionOverlay.classList.remove("is-hidden");
}

function showPreview() {
  elements.cameraPlaceholder.classList.add("is-hidden");
  elements.cameraView.classList.add("is-hidden");
  elements.previewImage.classList.remove("is-hidden");
  elements.selectionOverlay.classList.add("is-hidden");
}

function updateButtons() {
  const hasCapturedImage = Boolean(state.capturedImage);
  const hasOcrText = Boolean(state.ocrText);
  const busy = state.isProcessing;
  const canReset = hasCapturedImage || hasOcrText;

  elements.scanNowBtn.disabled = busy || !state.cameraReady;
  elements.copyBtn.disabled = busy || !hasOcrText;
  elements.resetBtn.disabled = busy || !canReset;
}

function clearResult() {
  state.ocrText = "";
  elements.resultText.value = "";
}

function renderSelection() {
  const left = `${state.selection.x * 100}%`;
  const top = `${state.selection.y * 100}%`;
  const right = `${(state.selection.x + state.selection.width) * 100}%`;
  const bottom = `${(state.selection.y + state.selection.height) * 100}%`;

  elements.selectionOverlay.style.setProperty("--scan-left", left);
  elements.selectionOverlay.style.setProperty("--scan-top", top);
  elements.selectionOverlay.style.setProperty("--scan-right", right);
  elements.selectionOverlay.style.setProperty("--scan-bottom", bottom);
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function clampSelection(selection) {
  const width = clamp(selection.width, MIN_SELECTION_WIDTH, 0.96);
  const height = clamp(selection.height, MIN_SELECTION_HEIGHT, 0.86);
  const x = clamp(selection.x, 0.02, 0.98 - width);
  const y = clamp(selection.y, 0.05, 0.95 - height);

  return { x, y, width, height };
}

function applySelection(nextSelection) {
  state.selection = clampSelection(nextSelection);
  renderSelection();
}

function getSourceDimensions() {
  if (elements.cameraView.videoWidth && elements.cameraView.videoHeight) {
    return {
      width: elements.cameraView.videoWidth,
      height: elements.cameraView.videoHeight,
    };
  }

  if (elements.previewImage.naturalWidth && elements.previewImage.naturalHeight) {
    return {
      width: elements.previewImage.naturalWidth,
      height: elements.previewImage.naturalHeight,
    };
  }

  return null;
}

function getCropRegion() {
  const source = getSourceDimensions();
  if (!source) {
    return null;
  }

  const mediaRect = elements.cameraView.getBoundingClientRect();
  const selectionRect = elements.selectionBox.getBoundingClientRect();
  const mediaAspectRatio = source.width / source.height;
  const viewportAspectRatio = mediaRect.width / mediaRect.height;

  let renderedWidth = mediaRect.width;
  let renderedHeight = mediaRect.height;
  let offsetX = 0;
  let offsetY = 0;

  if (mediaAspectRatio > viewportAspectRatio) {
    renderedHeight = mediaRect.height;
    renderedWidth = renderedHeight * mediaAspectRatio;
    offsetX = (mediaRect.width - renderedWidth) / 2;
  } else {
    renderedWidth = mediaRect.width;
    renderedHeight = renderedWidth / mediaAspectRatio;
    offsetY = (mediaRect.height - renderedHeight) / 2;
  }

  const relativeLeft = selectionRect.left - mediaRect.left;
  const relativeTop = selectionRect.top - mediaRect.top;
  const relativeWidth = selectionRect.width;
  const relativeHeight = selectionRect.height;

  const scaleX = source.width / renderedWidth;
  const scaleY = source.height / renderedHeight;

  const sourceX = clamp((relativeLeft - offsetX) * scaleX, 0, source.width - 1);
  const sourceY = clamp((relativeTop - offsetY) * scaleY, 0, source.height - 1);
  const sourceWidth = clamp(relativeWidth * scaleX, 1, source.width - sourceX);
  const sourceHeight = clamp(relativeHeight * scaleY, 1, source.height - sourceY);

  return {
    x: sourceX,
    y: sourceY,
    width: sourceWidth,
    height: sourceHeight,
  };
}

function preprocessCapturedImage() {
  const sourceWidth = elements.captureCanvas.width;
  const sourceHeight = elements.captureCanvas.height;
  const longestSide = Math.max(sourceWidth, sourceHeight);
  const scale = longestSide < 1200 ? 2 : 1;
  const outputCanvas = document.createElement("canvas");
  const outputContext = outputCanvas.getContext("2d", { willReadFrequently: true });

  outputCanvas.width = sourceWidth * scale;
  outputCanvas.height = sourceHeight * scale;
  outputContext.drawImage(
    elements.captureCanvas,
    0,
    0,
    outputCanvas.width,
    outputCanvas.height
  );

  const imageData = outputContext.getImageData(0, 0, outputCanvas.width, outputCanvas.height);
  const { data } = imageData;
  let brightnessTotal = 0;

  for (let index = 0; index < data.length; index += 4) {
    const grayscale = Math.round(
      data[index] * 0.299 + data[index + 1] * 0.587 + data[index + 2] * 0.114
    );
    brightnessTotal += grayscale;
    data[index] = grayscale;
    data[index + 1] = grayscale;
    data[index + 2] = grayscale;
  }

  const averageBrightness = brightnessTotal / (data.length / 4);
  const threshold = clamp(averageBrightness, 135, 185);

  for (let index = 0; index < data.length; index += 4) {
    const grayscale = data[index];
    const contrastBoosted = clamp((grayscale - averageBrightness) * 1.9 + 128, 0, 255);
    const normalized = contrastBoosted > threshold ? 255 : 0;

    data[index] = normalized;
    data[index + 1] = normalized;
    data[index + 2] = normalized;
  }

  outputContext.putImageData(imageData, 0, 0);
  return outputCanvas;
}

function sanitizeOcrText(rawText) {
  const symbolOnlyLinePattern =
    /^[\s"'`.,:;|/\\~_*+=<>^()[\]{}\u2022\u00B7\u25AA\u25A0\u25CF\u25CB\u25E6\u25C6\u25BA\u25B6]+$/;
  const leadingBulletPattern =
    /^\s*[\u2022\u00B7\u25AA\u25A0\u25CF\u25CB\u25E6\u25C6\u25BA\u25B6]+\s*/;

  return rawText
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .map((line) => line.replace(leadingBulletPattern, ""))
    .filter((line) => line && !symbolOnlyLinePattern.test(line))
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

async function getOcrWorker() {
  if (state.ocrWorker) {
    return state.ocrWorker;
  }

  const worker = await Tesseract.createWorker("eng");
  await worker.setParameters({
    tessedit_pageseg_mode: Tesseract.PSM.SINGLE_BLOCK,
    preserve_interword_spaces: "1",
    user_defined_dpi: "300",
    tessedit_char_blacklist: "\u2022\u00B7\u25AA\u25A0\u25CF\u25CB\u25E6\u25C6\u25BA\u25B6",
  });

  state.ocrWorker = worker;
  return worker;
}

function resetForRescan() {
  state.capturedImage = "";
  clearResult();

  if (state.stream && state.cameraReady) {
    showCamera();
    setCameraMessage("Kamera aktif.", "Geser kotak scan agar pas di area teks.");
    setStatusPill("Siap scan");
  } else {
    showPlaceholder();
    setCameraMessage(
      "Kamera belum aktif.",
      "Refresh halaman atau izinkan akses kamera untuk memulai scan."
    );
    setStatusPill("Kamera mati");
  }

  updateButtons();
}

async function startCamera() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    state.cameraReady = false;
    showPlaceholder();
    setCameraMessage(
      "Browser tidak mendukung akses kamera.",
      "Coba buka aplikasi ini dari browser mobile yang lebih baru."
    );
    setStatusPill("Tidak didukung");
    updateButtons();
    return;
  }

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
    setCameraMessage("Kamera aktif.", "Geser kotak scan agar pas di area teks.");
    setStatusPill("Siap scan");
  } catch (error) {
    state.cameraReady = false;
    showPlaceholder();

    if (error && (error.name === "NotAllowedError" || error.name === "SecurityError")) {
      setCameraMessage(
        "Akses kamera ditolak.",
        "Aktifkan izin kamera di browser lalu refresh halaman."
      );
      setStatusPill("Izin ditolak");
    } else {
      setCameraMessage("Kamera gagal dibuka.", "Coba refresh halaman lalu ulangi lagi.");
      setStatusPill("Kamera gagal");
    }
  }

  updateButtons();
}

function captureImage() {
  if (!state.cameraReady || !state.stream) {
    showPlaceholder();
    setCameraMessage("Kamera belum siap.", "Refresh halaman atau tunggu kamera aktif.");
    setStatusPill("Belum siap");
    updateButtons();
    return;
  }

  const { videoWidth, videoHeight } = elements.cameraView;
  if (!videoWidth || !videoHeight) {
    setCameraMessage("Kamera belum siap.", "Tunggu preview kamera muncul penuh lalu scan lagi.");
    setStatusPill("Belum siap");
    return;
  }

  const cropRegion = getCropRegion();
  if (!cropRegion) {
    setCameraMessage("Area scan belum siap.", "Tunggu kamera aktif lalu coba scan lagi.");
    setStatusPill("Area belum siap");
    return;
  }

  const context = elements.captureCanvas.getContext("2d");
  elements.captureCanvas.width = Math.round(cropRegion.width);
  elements.captureCanvas.height = Math.round(cropRegion.height);
  context.drawImage(
    elements.cameraView,
    cropRegion.x,
    cropRegion.y,
    cropRegion.width,
    cropRegion.height,
    0,
    0,
    elements.captureCanvas.width,
    elements.captureCanvas.height
  );

  state.capturedImage = elements.captureCanvas.toDataURL("image/jpeg", 0.92);
  clearResult();

  elements.previewImage.src = state.capturedImage;
  showPreview();
  setStatusPill("Preview");
  updateButtons();
}

async function runOcr() {
  if (!state.capturedImage) {
    updateButtons();
    return;
  }

  state.isProcessing = true;
  clearResult();
  elements.resultText.value = "Memproses teks...";
  setStatusPill("Membaca");
  updateButtons();

  try {
    const worker = await getOcrWorker();
    const processedCanvas = preprocessCapturedImage();
    const result = await worker.recognize(processedCanvas);
    const normalizedText = sanitizeOcrText(result.data.text);

    state.ocrText = normalizedText;
    elements.resultText.value = normalizedText;

    if (!normalizedText) {
      elements.resultText.value =
        "Teks belum terdeteksi. Pastikan gambar tidak blur dan pencahayaan cukup.";
      setStatusPill("Tidak terbaca");
    } else {
      setStatusPill("Selesai");
    }
  } catch (error) {
    state.ocrText = "";
    elements.resultText.value = "Gagal membaca teks. Coba ambil gambar yang lebih jelas.";
    setStatusPill("OCR gagal");
  } finally {
    state.isProcessing = false;
    updateButtons();
  }
}

async function captureAndRunOcr() {
  captureImage();

  if (!state.capturedImage) {
    return;
  }

  await runOcr();
}

async function copyResult() {
  if (!state.ocrText) {
    return;
  }

  if (navigator.clipboard && navigator.clipboard.writeText) {
    try {
      await navigator.clipboard.writeText(state.ocrText);
      return;
    } catch (error) {
      // Fall through to manual selection guidance.
    }
  }

  elements.resultText.focus();
  elements.resultText.select();
}

function beginSelectionPointer(event) {
  if (!state.cameraReady || state.isProcessing) {
    return;
  }

  const handle = event.target.dataset.handle || "move";
  const rect = elements.cameraBox.getBoundingClientRect();
  state.pointerSession = {
    mode: handle,
    pointerId: event.pointerId,
    startX: event.clientX,
    startY: event.clientY,
    rect,
    initial: { ...state.selection },
  };

  elements.selectionBox.setPointerCapture(event.pointerId);
  event.preventDefault();
}

function moveSelectionPointer(event) {
  if (!state.pointerSession || event.pointerId !== state.pointerSession.pointerId) {
    return;
  }

  const { mode, startX, startY, rect, initial } = state.pointerSession;
  const deltaX = (event.clientX - startX) / rect.width;
  const deltaY = (event.clientY - startY) / rect.height;

  if (mode === "move") {
    applySelection({
      ...initial,
      x: initial.x + deltaX,
      y: initial.y + deltaY,
    });
    return;
  }

  let left = initial.x;
  let top = initial.y;
  let right = initial.x + initial.width;
  let bottom = initial.y + initial.height;

  if (mode.includes("w")) {
    left = clamp(initial.x + deltaX, 0.02, right - MIN_SELECTION_WIDTH);
  }

  if (mode.includes("e")) {
    right = clamp(right + deltaX, left + MIN_SELECTION_WIDTH, 0.98);
  }

  if (mode.includes("n")) {
    top = clamp(initial.y + deltaY, 0.05, bottom - MIN_SELECTION_HEIGHT);
  }

  if (mode.includes("s")) {
    bottom = clamp(bottom + deltaY, top + MIN_SELECTION_HEIGHT, 0.95);
  }

  applySelection({
    x: left,
    y: top,
    width: right - left,
    height: bottom - top,
  });
}

function endSelectionPointer(event) {
  if (!state.pointerSession || event.pointerId !== state.pointerSession.pointerId) {
    return;
  }

  if (elements.selectionBox.hasPointerCapture(event.pointerId)) {
    elements.selectionBox.releasePointerCapture(event.pointerId);
  }

  state.pointerSession = null;
}

elements.scanNowBtn.addEventListener("click", captureAndRunOcr);
elements.copyBtn.addEventListener("click", copyResult);
elements.resetBtn.addEventListener("click", resetForRescan);
elements.selectionBox.addEventListener("pointerdown", beginSelectionPointer);
elements.selectionBox.addEventListener("pointermove", moveSelectionPointer);
elements.selectionBox.addEventListener("pointerup", endSelectionPointer);
elements.selectionBox.addEventListener("pointercancel", endSelectionPointer);

showPlaceholder();
setCameraMessage("Menyiapkan kamera...", "Izinkan akses kamera jika diminta browser.");
setStatusPill("Menyiapkan");
renderSelection();
updateButtons();
startCamera();

window.addEventListener("beforeunload", () => {
  if (state.ocrWorker) {
    state.ocrWorker.terminate();
  }
});
