<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Quantum Hands</title>
  <link rel="stylesheet" href="styles.css">
</head>
<body>

<div id="start">
  <button id="startBtn">Activate Camera</button>
</div>

<div id="hud">QUANTUM HANDS // move your hands</div>
<div id="gestureMsg"></div>
<video id="cam" playsinline muted></video>
<canvas id="fx"></canvas>

<script type="module" src="script.js"></script>

</body>
</html>
