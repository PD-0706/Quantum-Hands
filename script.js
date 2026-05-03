import {
  FilesetResolver,
  HandLandmarker
} from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs";

const video = document.getElementById("cam");
const canvas = document.getElementById("fx");
const ctx = canvas.getContext("2d");
const startBtn = document.getElementById("startBtn");
const startScreen = document.getElementById("start");
const gestureMsg = document.getElementById("gestureMsg");

let handLandmarker;
let running = false;
let t = 0;

const HAND_CONNECTIONS = [
  [0,1],[1,2],[2,3],[3,4],
  [0,5],[5,6],[6,7],[7,8],
  [5,9],[9,10],[10,11],[11,12],
  [9,13],[13,14],[14,15],[15,16],
  [13,17],[17,18],[18,19],[19,20],
  [0,17]
];

function resize() {
  canvas.width = innerWidth;
  canvas.height = innerHeight;
}
resize();
addEventListener("resize", resize);

async function setupCamera() {
  const stream = await navigator.mediaDevices.getUserMedia({
    video: {
      width: 1280,
      height: 720,
      facingMode: "user"
    },
    audio: false
  });

  video.srcObject = stream;
  await video.play();
}

async function setupHandTracking() {
  const vision = await FilesetResolver.forVisionTasks(
    "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
  );

  handLandmarker = await HandLandmarker.createFromOptions(vision, {
    baseOptions: {
      modelAssetPath:
        "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task"
    },
    runningMode: "VIDEO",
    numHands: 2
  });
}

function mapPoint(p) {
  return {
    x: (1 - p.x) * canvas.width,
    y: p.y * canvas.height
  };
}

function dist(a,b){
  return Math.hypot(a.x-b.x,a.y-b.y);
}

function isFingerExtended(pts, tip, pip) {
  return pts[tip].y < pts[pip].y;
}

function showGesture(text) {
  gestureMsg.textContent = text;
  gestureMsg.style.opacity = 1;

  clearTimeout(showGesture.timer);
  showGesture.timer = setTimeout(() => {
    gestureMsg.style.opacity = 0;
  }, 1200);
}

function detectGesture(pts, bothHands = false) {
  const thumb = pts[4];
  const index = pts[8];
  const middle = pts[12];
  const ring = pts[16];
  const pinky = pts[20];

  const indexUp = isFingerExtended(pts, 8, 6);
  const middleUp = isFingerExtended(pts, 12, 10);
  const ringUp = isFingerExtended(pts, 16, 14);
  const pinkyUp = isFingerExtended(pts, 20, 18);

  const allUp = indexUp && middleUp && ringUp && pinkyUp;
  const fist = !indexUp && !middleUp && !ringUp && !pinkyUp;

  // BOTH HANDS
  if (bothHands) return "AWESOME 🙌";

  // THUMBS UP
  if (thumb.y < pts[3].y && fist) {
    return "THUMBS UP 👍";
  }

  // THUMBS DOWN
  if (thumb.y > pts[3].y && fist) {
    return "NOPE 👎";
  }

  // OK SIGN
  if (dist(thumb,index) < 35 && middleUp && ringUp) {
    return "NICE 👌";
  }

  // LITTLE BIT
  if (dist(thumb,index) < 20 && !ringUp && !pinkyUp) {
    return "LITTLE BIT 🤏";
  }

  // SWAG / CALL ME
  if (pinkyUp && !indexUp && !middleUp && !ringUp) {
    return "SWAG 🤙";
  }

  // ROCK / YOO
  if (indexUp && pinkyUp && !middleUp && !ringUp) {
    return "YOO 🤘";
  }

  // PEACE
  if (indexUp && middleUp && !ringUp && !pinkyUp) {
    return "PEACE ✌️";
  }

  // ONE SEC
  if (indexUp && !middleUp && !ringUp && !pinkyUp) {
    return "ONE SEC ☝️";
  }

  // HELLO
  if (allUp) {
    return "HELLO 🖐";
  }

  // POWER FIST
  if (fist) {
    return "POWER ✊";
  }

  // VULCAN STYLE
  if (indexUp && middleUp && ringUp && !pinkyUp) {
    return "LIVE LONG 🖖";
  }

  return null;
}
function drawLine(a, b, hue) {
  const passes = [
    { w:18, a:0.08 },
    { w:6, a:0.2 },
    { w:1, a:0.5 }
  ];

  for (let pass of passes) {
    ctx.strokeStyle = `hsla(${hue},70%,50%,${pass.a})`;
    ctx.lineWidth = pass.w;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
}

function drawOrb(p, hue) {
  const g = ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,32);
  g.addColorStop(0, `hsla(${hue},60%,55%,0.45)`);
  g.addColorStop(0.5, `hsla(${hue},70%,40%,0.2)`);
  g.addColorStop(1, `hsla(${hue},70%,30%,0)`);

  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(p.x,p.y,32,0,Math.PI*2);
  ctx.fill();
}

function drawArc(a,b,hue){
  ctx.strokeStyle = `hsla(${hue},60%,55%,0.5)`;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(a.x,a.y);

  for(let i=1;i<8;i++){
    let x=a.x+(b.x-a.x)*i/8+(Math.random()*20-10);
    let y=a.y+(b.y-a.y)*i/8+(Math.random()*20-10);
    ctx.lineTo(x,y);
  }

  ctx.lineTo(b.x,b.y);
  ctx.stroke();
}

function render() {
  if (!running) return;

  requestAnimationFrame(render);
  t += 0.016;

  ctx.globalCompositeOperation = "destination-out";
  ctx.fillStyle = "rgba(0,0,0,0.18)";
  ctx.fillRect(0,0,canvas.width,canvas.height);

  ctx.globalCompositeOperation = "lighter";

  if(video.readyState < 2) return;

  const result = handLandmarker.detectForVideo(video, performance.now());

  let tips = [];
  let detectedGesture = null;

  if(result.landmarks){
    result.landmarks.forEach((hand, hi)=>{
      const hue = hi === 0 ? 130 : 90;
      const pts = hand.map(mapPoint);

      const gesture = detectGesture(
        pts,
        result.landmarks.length === 2
      );

      if (gesture) detectedGesture = gesture;

      HAND_CONNECTIONS.forEach(([a,b])=>{
        drawLine(pts[a],pts[b],hue);
      });

      pts.forEach(p=>{
        ctx.fillStyle=`hsla(${hue},60%,50%,0.5)`;
        ctx.beginPath();
        ctx.arc(p.x,p.y,2.5,0,Math.PI*2);
        ctx.fill();
      });

      [4,8,12,16,20].forEach(i=>{
        drawOrb(pts[i],hue);
        tips.push(pts[i]);
      });

      if(dist(pts[4],pts[8]) < 50){
        drawArc(pts[4],pts[8],hue);
      }
    });
  }

  if(tips.length >= 10){
    for(let i=0;i<5;i++){
      drawLine(tips[i], tips[i+5], 110 + Math.sin(t+i)*30);
    }
  }

  if (detectedGesture) {
    showGesture(detectedGesture);
  }
}

startBtn.addEventListener("click", async () => {
  startScreen.remove();
  await setupCamera();
  await setupHandTracking();
  running = true;
  render();
});
