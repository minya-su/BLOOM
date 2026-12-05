
import { HandLandmarker, FilesetResolver } from
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs";

const WASM_URL = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm";
const MODEL_URL = "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";

const video = document.getElementById("video");
const overlay = document.getElementById("overlay");
const ctx = overlay.getContext("2d");
const statusText = document.getElementById("status");
const preview = document.getElementById("preview");

window.handState = { visible: false, openness: 0 };

let handLandmarker;
let lastVideoTime = -1;
let lastDetection = 0;

async function start() {
  try {
    statusText.textContent = "Загружаю модель…";
    const vision = await FilesetResolver.forVisionTasks(WASM_URL);
    handLandmarker = await HandLandmarker.createFromOptions(vision, {
      baseOptions: { modelAssetPath: MODEL_URL, delegate: "GPU" },
      runningMode: "VIDEO",
      numHands: 1
    });

    statusText.textContent = "Разреши доступ к камере";
    video.srcObject = await navigator.mediaDevices.getUserMedia({
      video: { width: 640, height: 480 }
    });
    await video.play();

    overlay.width = video.videoWidth;
    overlay.height = video.videoHeight;
    detect();
  } catch (error) {
    console.error(error);
    statusText.textContent = "Ошибка: " + error.message;
  }
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

function getOpenness(points) {
  const wrist = points[0];
  const palm = distance(wrist, points[9]);
  const tips = [8, 12, 16, 20];

  let sum = 0;
  for (const i of tips) sum += distance(wrist, points[i]);
  const ratio = sum / tips.length / palm;

  return Math.min(1, Math.max(0, (ratio - 1.0) / 0.9));
}

function drawPoints(points) {
  ctx.fillStyle = "#ffb3cd";
  for (const p of points) {
    ctx.beginPath();
    ctx.arc(p.x * overlay.width, p.y * overlay.height, 7, 0, Math.PI * 2);
    ctx.fill();
  }
}

function detect() {
  const now = performance.now();
  if (video.currentTime !== lastVideoTime && now - lastDetection > 50) {
    lastVideoTime = video.currentTime;
    lastDetection = now;
    const result = handLandmarker.detectForVideo(video, performance.now());
    ctx.clearRect(0, 0, overlay.width, overlay.height);

    if (result.landmarks.length > 0) {
      window.handState.visible = true;
      window.handState.openness = getOpenness(result.worldLandmarks[0]);
      drawPoints(result.landmarks[0]);
      statusText.textContent =
        "Рука: раскрытие " + Math.round(window.handState.openness * 100) + "%";
    } else {
      window.handState.visible = false;
      statusText.textContent = "Покажи руку (пока работает мышь)";
    }
  }
  requestAnimationFrame(detect);
}

window.addEventListener("keydown", (event) => {
  if (event.code === "KeyD") preview.classList.toggle("hidden");
});

start();
