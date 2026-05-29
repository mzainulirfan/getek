const elements = {
  scanNowBtn: document.getElementById("scanNowBtn"),
  copyBtn: document.getElementById("copyBtn"),
  resetBtn: document.getElementById("resetBtn"),
  cameraPlaceholder: document.getElementById("cameraPlaceholder"),
  cameraMessage: document.getElementById("cameraMessage"),
  cameraHint: document.getElementById("cameraHint"),
  cameraView: document.getElementById("cameraView"),
  previewImage: document.getElementById("previewImage"),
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
};

function setCameraMessage(message, hint = "") {
  elements.cameraMessage.textContent = message;
  elements.cameraHint.textContent = hint;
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

  elements.scanNowBtn.disabled = busy || !state.cameraReady;
  elements.copyBtn.disabled = busy || !hasOcrText;
  elements.resetBtn.disabled = busy || !canReset;
}

function clearResult() {
  state.ocrText = "";
  elements.resultText.value = "";
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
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
  } else {
    showPlaceholder();
    setCameraMessage(
      "Kamera belum aktif.",
      "Refresh halaman atau izinkan akses kamera untuk memulai scan."
    );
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
  } catch (error) {
    state.cameraReady = false;
    showPlaceholder();

    if (error && (error.name === "NotAllowedError" || error.name === "SecurityError")) {
      setCameraMessage(
        "Akses kamera ditolak.",
        "Aktifkan izin kamera di browser lalu refresh halaman."
      );
    } else {
      setCameraMessage("Kamera gagal dibuka.", "Coba refresh halaman lalu ulangi lagi.");
    }
  }

  updateButtons();
}

function captureImage() {
  if (!state.cameraReady || !state.stream) {
    showPlaceholder();
    setCameraMessage("Kamera belum siap.", "Refresh halaman atau tunggu kamera aktif.");
    updateButtons();
    return;
  }

  const { videoWidth, videoHeight } = elements.cameraView;
  if (!videoWidth || !videoHeight) {
    setCameraMessage("Kamera belum siap.", "Tunggu preview kamera muncul penuh lalu scan lagi.");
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
    }
  } catch (error) {
    state.ocrText = "";
    elements.resultText.value = "Gagal membaca teks. Coba ambil gambar yang lebih jelas.";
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

elements.scanNowBtn.addEventListener("click", captureAndRunOcr);
elements.copyBtn.addEventListener("click", copyResult);
elements.resetBtn.addEventListener("click", resetForRescan);

showPlaceholder();
setCameraMessage("Menyiapkan kamera...", "Izinkan akses kamera jika diminta browser.");
updateButtons();
startCamera();

window.addEventListener("beforeunload", () => {
  if (state.ocrWorker) {
    state.ocrWorker.terminate();
  }
});
