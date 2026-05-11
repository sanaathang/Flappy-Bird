const CANVAS_WIDTH = 400;
const CANVAS_HEIGHT = 600;
const GROUND_HEIGHT = 90;

const GRAVITY = 1700;
const FLAP_VELOCITY = -460;
const PIPE_WIDTH = 64;
const PIPE_GAP = 155;
const PIPE_SPEED = 175;
const PIPE_SPAWN_INTERVAL = 1.32;
const MAX_DT = 0.033;
const BIRD_X = 110;

const STORAGE_KEY = "flappy.bestScore";

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const scoreEl = document.getElementById("score");
const bestScoreEl = document.getElementById("bestScore");
const finalScoreEl = document.getElementById("finalScore");
const finalBestScoreEl = document.getElementById("finalBestScore");

const startOverlay = document.getElementById("startOverlay");
const gameOverOverlay = document.getElementById("gameOverOverlay");
const startButton = document.getElementById("startButton");
const restartButton = document.getElementById("restartButton");

const gameState = {
  phase: "idle",
  bird: {
    x: BIRD_X,
    y: CANVAS_HEIGHT / 2 - 14,
    width: 34,
    height: 24,
    velocityY: 0,
  },
  pipes: [],
  score: 0,
  bestScore: readBestScore(),
  spawnTimer: 0,
  lastFrameTime: 0,
};

function readBestScore() {
  const raw = window.localStorage.getItem(STORAGE_KEY);
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

function writeBestScore(score) {
  window.localStorage.setItem(STORAGE_KEY, String(score));
}

function setPhase(phase) {
  gameState.phase = phase;
  startOverlay.classList.toggle("hidden", phase !== "idle");
  gameOverOverlay.classList.toggle("hidden", phase !== "gameOver");
}

function resetGame() {
  gameState.bird.y = CANVAS_HEIGHT / 2 - gameState.bird.height / 2;
  gameState.bird.velocityY = 0;
  gameState.pipes = [];
  gameState.spawnTimer = 0;
  gameState.score = 0;
  setDisplayedScore(0);
  bestScoreEl.textContent = String(gameState.bestScore);
}

function setDisplayedScore(score) {
  scoreEl.textContent = String(score);
}

function createPipe() {
  const minGapY = 90;
  const maxGapY = CANVAS_HEIGHT - GROUND_HEIGHT - PIPE_GAP - 90;
  const gapY = minGapY + Math.random() * (maxGapY - minGapY);

  gameState.pipes.push({
    x: CANVAS_WIDTH,
    width: PIPE_WIDTH,
    gapY,
    gapHeight: PIPE_GAP,
    passed: false,
  });
}

function flap() {
  gameState.bird.velocityY = FLAP_VELOCITY;
}

function startGame() {
  resetGame();
  setPhase("running");
  flap();
}

function triggerGameOver() {
  if (gameState.phase !== "running") return;

  setPhase("gameOver");
  finalScoreEl.textContent = String(gameState.score);

  if (gameState.score > gameState.bestScore) {
    gameState.bestScore = gameState.score;
    writeBestScore(gameState.bestScore);
  }

  bestScoreEl.textContent = String(gameState.bestScore);
  finalBestScoreEl.textContent = String(gameState.bestScore);
}

function handleActionInput() {
  if (gameState.phase === "idle") {
    startGame();
    return;
  }

  if (gameState.phase === "running") {
    flap();
    return;
  }

  if (gameState.phase === "gameOver") {
    startGame();
  }
}

function updateBird(dt) {
  gameState.bird.velocityY += GRAVITY * dt;
  gameState.bird.y += gameState.bird.velocityY * dt;

  if (gameState.bird.y < 0) {
    gameState.bird.y = 0;
    gameState.bird.velocityY = 0;
  }

  const birdBottom = gameState.bird.y + gameState.bird.height;
  const groundTop = CANVAS_HEIGHT - GROUND_HEIGHT;
  if (birdBottom >= groundTop) {
    gameState.bird.y = groundTop - gameState.bird.height;
    triggerGameOver();
  }
}

function updatePipes(dt) {
  gameState.spawnTimer += dt;
  if (gameState.spawnTimer >= PIPE_SPAWN_INTERVAL) {
    gameState.spawnTimer = 0;
    createPipe();
  }

  for (const pipe of gameState.pipes) {
    pipe.x -= PIPE_SPEED * dt;

    const birdPassedPipe = gameState.bird.x > pipe.x + pipe.width;
    if (!pipe.passed && birdPassedPipe) {
      pipe.passed = true;
      gameState.score += 1;
      setDisplayedScore(gameState.score);
    }
  }

  gameState.pipes = gameState.pipes.filter((pipe) => pipe.x + pipe.width > 0);
}

function intersectsRect(a, b) {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

function checkCollisions() {
  const hitboxInset = 3;
  const birdBox = {
    x: gameState.bird.x + hitboxInset,
    y: gameState.bird.y + hitboxInset,
    width: gameState.bird.width - hitboxInset * 2,
    height: gameState.bird.height - hitboxInset * 2,
  };

  const groundTop = CANVAS_HEIGHT - GROUND_HEIGHT;

  for (const pipe of gameState.pipes) {
    const topPipe = {
      x: pipe.x,
      y: 0,
      width: pipe.width,
      height: pipe.gapY,
    };
    const bottomPipe = {
      x: pipe.x,
      y: pipe.gapY + pipe.gapHeight,
      width: pipe.width,
      height: groundTop - (pipe.gapY + pipe.gapHeight),
    };

    if (intersectsRect(birdBox, topPipe) || intersectsRect(birdBox, bottomPipe)) {
      triggerGameOver();
      return;
    }
  }
}

function update(dt) {
  if (gameState.phase !== "running") return;
  updateBird(dt);
  updatePipes(dt);
  checkCollisions();
}

function drawBackground() {
  const gradient = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  gradient.addColorStop(0, "#75d2ff");
  gradient.addColorStop(1, "#dff7ff");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
}

function drawPipes() {
  const groundTop = CANVAS_HEIGHT - GROUND_HEIGHT;
  ctx.fillStyle = "#31a54a";

  for (const pipe of gameState.pipes) {
    const capHeight = 12;
    const capOverflow = 4;

    const topHeight = pipe.gapY;
    const bottomY = pipe.gapY + pipe.gapHeight;
    const bottomHeight = groundTop - bottomY;

    ctx.fillRect(pipe.x, 0, pipe.width, topHeight);
    ctx.fillRect(
      pipe.x - capOverflow,
      topHeight - capHeight,
      pipe.width + capOverflow * 2,
      capHeight
    );

    ctx.fillRect(pipe.x, bottomY, pipe.width, bottomHeight);
    ctx.fillRect(
      pipe.x - capOverflow,
      bottomY,
      pipe.width + capOverflow * 2,
      capHeight
    );
  }
}

function drawBird() {
  const bird = gameState.bird;
  const centerX = bird.x + bird.width / 2;
  const centerY = bird.y + bird.height / 2;
  const angle = Math.max(-0.45, Math.min(0.75, bird.velocityY / 600));

  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.rotate(angle);
  ctx.fillStyle = "#ffd53a";
  ctx.fillRect(-bird.width / 2, -bird.height / 2, bird.width, bird.height);
  ctx.fillStyle = "#f97316";
  ctx.fillRect(bird.width / 6, -2, bird.width / 2, 6);
  ctx.restore();
}

function drawGround() {
  const groundY = CANVAS_HEIGHT - GROUND_HEIGHT;
  ctx.fillStyle = "#e8bf65";
  ctx.fillRect(0, groundY, CANVAS_WIDTH, GROUND_HEIGHT);

  ctx.fillStyle = "#d9ac54";
  for (let i = 0; i < CANVAS_WIDTH; i += 22) {
    ctx.fillRect(i, groundY + 8, 12, 4);
  }
}

function render() {
  drawBackground();
  drawPipes();
  drawBird();
  drawGround();
}

function loop(timestamp) {
  if (!gameState.lastFrameTime) {
    gameState.lastFrameTime = timestamp;
  }

  const deltaMs = timestamp - gameState.lastFrameTime;
  gameState.lastFrameTime = timestamp;
  const dt = Math.min(deltaMs / 1000, MAX_DT);

  update(dt);
  render();
  window.requestAnimationFrame(loop);
}

function onKeyDown(event) {
  if (event.code !== "Space" && event.code !== "ArrowUp") {
    return;
  }
  event.preventDefault();
  handleActionInput();
}

function onPointerDown(event) {
  event.preventDefault();
  handleActionInput();
}

window.addEventListener("keydown", onKeyDown);
canvas.addEventListener("pointerdown", onPointerDown);
startButton.addEventListener("click", startGame);
restartButton.addEventListener("click", startGame);

window.addEventListener("blur", () => {
  if (gameState.phase === "running") {
    setPhase("idle");
    resetGame();
  }
});

function init() {
  bestScoreEl.textContent = String(gameState.bestScore);
  finalBestScoreEl.textContent = String(gameState.bestScore);
  setDisplayedScore(0);
  setPhase("idle");
  resetGame();
  window.requestAnimationFrame(loop);
}

init();
