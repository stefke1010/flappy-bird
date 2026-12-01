const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const scoreEl = document.getElementById('score');
const bestScoreEl = document.getElementById('best-score');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayDesc = document.getElementById('overlay-desc');
const startBtn = document.getElementById('start-btn');

let bestScore = Number(localStorage.getItem('flappyBestScore')) || 0;
bestScoreEl.textContent = bestScore;

let audioCtx = null;

function playSound(type) {
  try {
    if (!audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AudioContextClass();
    }
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);

    const now = audioCtx.currentTime;

    if (type === 'flap') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.09);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.09);
      osc.start(now);
      osc.stop(now + 0.09);
    } else if (type === 'score') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(580, now);
      osc.frequency.setValueAtTime(860, now + 0.07);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.18);
      osc.start(now);
      osc.stop(now + 0.18);
    } else if (type === 'hit') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(180, now);
      osc.frequency.exponentialRampToValueAtTime(55, now + 0.25);
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.25);
      osc.start(now);
      osc.stop(now + 0.25);
    }
  } catch (e) {}
}

let bird = {
  x: 90,
  y: 260,
  radius: 16,
  velocity: 0,
  gravity: 0.42,
  jumpStrength: -7.4,
  rotation: 0
};

let pipes = [];
let clouds = [
  { x: 60, y: 90, scale: 1 },
  { x: 240, y: 150, scale: 0.8 },
  { x: 370, y: 70, scale: 1.1 }
];

let groundOffset = 0;
let score = 0;
let frameCount = 0;
let isRunning = false;
let animationId = null;

const pipeWidth = 62;
const pipeGap = 148;
const pipeSpeed = 2.6;

function resetGame() {
  bird.y = 260;
  bird.velocity = 0;
  bird.rotation = 0;
  pipes = [];
  score = 0;
  frameCount = 0;
  scoreEl.textContent = '0';
}

function startGame() {
  resetGame();
  isRunning = true;
  overlay.classList.add('hidden');
  flap();
  if (animationId) cancelAnimationFrame(animationId);
  loop();
}

function gameOver() {
  isRunning = false;
  playSound('hit');

  if (score > bestScore) {
    bestScore = score;
    localStorage.setItem('flappyBestScore', String(bestScore));
    bestScoreEl.textContent = bestScore;
  }

  overlayTitle.textContent = 'КРАЈ ИГРЕ';
  overlayDesc.textContent = 'Освојио си ' + score + ' поена! Рекорд: ' + bestScore;
  startBtn.textContent = 'Играј поново';
  overlay.classList.remove('hidden');
}

function flap() {
  if (!isRunning) return;
  bird.velocity = bird.jumpStrength;
  playSound('flap');
}

function spawnPipe() {
  const minHeight = 70;
  const maxHeight = canvas.height - 90 - pipeGap - minHeight;
  const topHeight = Math.floor(Math.random() * (maxHeight - minHeight + 1)) + minHeight;

  pipes.push({
    x: canvas.width,
    topHeight: topHeight,
    bottomY: topHeight + pipeGap,
    passed: false
  });
}

function update() {
  frameCount++;

  bird.velocity += bird.gravity;
  bird.y += bird.velocity;
  bird.rotation = Math.min(Math.PI / 4, Math.max(-Math.PI / 5, bird.velocity * 0.07));

  if (frameCount % 105 === 0) {
    spawnPipe();
  }

  for (let i = pipes.length - 1; i >= 0; i--) {
    const p = pipes.at(i);
    p.x -= pipeSpeed;

    const hitX = bird.x + bird.radius - 3 > p.x && bird.x - bird.radius + 3 < p.x + pipeWidth;
    const hitTop = bird.y - bird.radius + 3 < p.topHeight;
    const hitBottom = bird.y + bird.radius - 3 > p.bottomY;

    if (hitX && (hitTop || hitBottom)) {
      gameOver();
      return;
    }

    if (!p.passed && p.x + pipeWidth < bird.x) {
      p.passed = true;
      score++;
      scoreEl.textContent = score;
      playSound('score');
    }

    if (p.x + pipeWidth < 0) {
      pipes.splice(i, 1);
    }
  }

  for (let i = 0; i < clouds.length; i++) {
    const c = clouds.at(i);
    c.x -= 0.4;
    if (c.x < -80) c.x = canvas.width + 60;
  }

  groundOffset = (groundOffset + pipeSpeed) % 30;

  if (bird.y + bird.radius >= canvas.height - 70 || bird.y - bird.radius <= 0) {
    gameOver();
  }
}

function drawBackground() {
  const isNight = Math.floor(score / 10) % 2 === 1;
  const skyGrad = ctx.createLinearGradient(0, 0, 0, canvas.height);

  if (isNight) {
    skyGrad.addColorStop(0, '#090d16');
    skyGrad.addColorStop(1, '#1e293b');
  } else {
    skyGrad.addColorStop(0, '#0284c7');
    skyGrad.addColorStop(1, '#7dd3fc');
  }

  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = isNight ? 'rgba(255, 255, 255, 0.12)' : 'rgba(255, 255, 255, 0.75)';
  for (let i = 0; i < clouds.length; i++) {
    const c = clouds.at(i);
    ctx.beginPath();
    ctx.arc(c.x, c.y, 22 * c.scale, 0, Math.PI * 2);
    ctx.arc(c.x + 18 * c.scale, c.y - 6 * c.scale, 26 * c.scale, 0, Math.PI * 2);
    ctx.arc(c.x + 38 * c.scale, c.y, 20 * c.scale, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPipes() {
  for (let i = 0; i < pipes.length; i++) {
    const p = pipes.at(i);

    const pipeGrad = ctx.createLinearGradient(p.x, 0, p.x + pipeWidth, 0);
    pipeGrad.addColorStop(0, '#16a34a');
    pipeGrad.addColorStop(0.5, '#4ade80');
    pipeGrad.addColorStop(1, '#15803d');

    ctx.fillStyle = pipeGrad;
    ctx.fillRect(p.x, 0, pipeWidth, p.topHeight);
    ctx.fillRect(p.x - 4, p.topHeight - 22, pipeWidth + 8, 22);

    const bottomHeight = canvas.height - 70 - p.bottomY;
    ctx.fillRect(p.x, p.bottomY, pipeWidth, bottomHeight);
    ctx.fillRect(p.x - 4, p.bottomY, pipeWidth + 8, 22);

    ctx.strokeStyle = '#14532d';
    ctx.lineWidth = 2;
    ctx.strokeRect(p.x, 0, pipeWidth, p.topHeight);
    ctx.strokeRect(p.x - 4, p.topHeight - 22, pipeWidth + 8, 22);
    ctx.strokeRect(p.x, p.bottomY, pipeWidth, bottomHeight);
    ctx.strokeRect(p.x - 4, p.bottomY, pipeWidth + 8, 22);
  }
}

function drawGround() {
  const groundY = canvas.height - 70;
  ctx.fillStyle = '#d97706';
  ctx.fillRect(0, groundY, canvas.width, 70);

  ctx.fillStyle = '#22c55e';
  ctx.fillRect(0, groundY, canvas.width, 16);

  ctx.fillStyle = '#15803d';
  for (let x = -groundOffset; x < canvas.width; x += 30) {
    ctx.beginPath();
    ctx.moveTo(x, groundY);
    ctx.lineTo(x + 15, groundY);
    ctx.lineTo(x + 5, groundY + 16);
    ctx.lineTo(x - 10, groundY + 16);
    ctx.closePath();
    ctx.fill();
  }
}

function drawBird() {
  ctx.save();
  ctx.translate(bird.x, bird.y);
  ctx.rotate(bird.rotation);

  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(0, 0, bird.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#713f12';
  ctx.stroke();

  const wingOffset = Math.sin(frameCount * 0.35) * 4;
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.ellipse(-4, 2 + wingOffset, 8, 5, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(6, -5, 5.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(8, -5, 2.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#f97316';
  ctx.beginPath();
  ctx.moveTo(13, -1);
  ctx.lineTo(23, 3);
  ctx.lineTo(13, 7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function draw() {
  drawBackground();
  drawPipes();
  drawGround();
  drawBird();
}

function loop() {
  if (!isRunning) return;
  update();
  if (isRunning) {
    draw();
    animationId = requestAnimationFrame(loop);
  }
}

startBtn.addEventListener('click', startGame);

canvas.addEventListener('mousedown', function() {
  if (isRunning) flap();
});

canvas.addEventListener('touchstart', function(e) {
  e.preventDefault();
  if (isRunning) flap();
}, { passive: false });

window.addEventListener('keydown', function(e) {
  if (e.code === 'Space' || e.code === 'ArrowUp') {
    e.preventDefault();
    if (!isRunning && !overlay.classList.contains('hidden')) {
      startGame();
    } else {
      flap();
    }
  }
});

draw();
