// Hydration Hustle - Simple browser game prototype
// - Catch clean drops (+10, +progress)
// - Avoid polluted drops (-5, -progress)
// - 30s timer
// - Milestones & rewards

const playfield = document.getElementById("playfield");
const jerry = document.getElementById("jerry");

const scoreEl = document.getElementById("score");
const timeEl = document.getElementById("time");
const streakEl = document.getElementById("streak");

const progressText = document.getElementById("progressText");
const barFill = document.getElementById("barFill");
const impactMsg = document.getElementById("impactMsg");

const startBtn = document.getElementById("startBtn");
const resetBtn = document.getElementById("resetBtn");
const pauseBtn = document.getElementById("pauseBtn");
const playAgainBtn = document.getElementById("playAgainBtn");

const splash = document.getElementById("splash");
const how = document.getElementById("how");
const howBtn = document.getElementById("howBtn");

const toast = document.getElementById("toast");

const milestoneModal = document.getElementById("milestoneModal");
const milestoneTitle = document.getElementById("milestoneTitle");
const milestoneText = document.getElementById("milestoneText");
const milestoneBtn = document.getElementById("milestoneBtn");

const endModal = document.getElementById("endModal");
const endTitle = document.getElementById("endTitle");
const finalScoreEl = document.getElementById("finalScore");
const finalProgressEl = document.getElementById("finalProgress");
const finalRewardEl = document.getElementById("finalReward");

const reward25 = document.getElementById("reward25");
const reward50 = document.getElementById("reward50");
const reward75 = document.getElementById("reward75");
const reward100 = document.getElementById("reward100");

// -----------------------
// Game configuration
// -----------------------
const GAME_SECONDS = 30;

// Spawn behavior
const SPAWN_MS = 650;              // how often to spawn drops
const DROP_SPEED_MIN = 140;        // px/sec
const DROP_SPEED_MAX = 280;        // px/sec

// Difficulty / mix
const POLLUTED_CHANCE = 0.25;      // 25% of spawns are polluted

// Scoring
const CLEAN_POINTS = 10;
const POLLUTED_POINTS = -5;

// Progress (0-100)
const CLEAN_PROGRESS = 3;          // each clean drop adds 3%
const POLLUTED_PROGRESS = -2;      // each polluted drop subtracts 2%

// Jerry movement
const JERRY_SPEED = 520;           // px/sec keyboard movement

// Milestones
const MILESTONES = [25, 50, 75, 100];

// Rewards mapping
const rewardLabels = {
  0: "Locked",
  25: "Sticker pack",
  50: "5% café discount",
  75: "Free drink add-on",
  100: "10% dining discount"
};

// -----------------------
// State
// -----------------------
let running = false;
let paused = false;

let score = 0;
let timeLeft = GAME_SECONDS;
let progress = 0;
let streak = 0;

let drops = []; // { el, x, y, speed, type }
let lastFrameTs = null;

let spawnTimer = null;
let countdownTimer = null;

let keys = { left: false, right: false };

// Jerry position (left in px relative to playfield)
let jerryX = 0;

// Milestone tracking
let reached = new Set();

// Touch/drag
let dragging = false;
let dragOffsetX = 0;

// -----------------------
// Helpers
// -----------------------
function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

function rand(min, max) {
  return Math.random() * (max - min) + min;
}

function setToast(msg, type) {
  toast.className = "toast show " + (type || "");
  toast.textContent = msg;
  window.clearTimeout(setToast._t);
  setToast._t = window.setTimeout(() => {
    toast.className = "toast";
  }, 900);
}

function playfieldRect() {
  return playfield.getBoundingClientRect();
}

function jerryRect() {
  return jerry.getBoundingClientRect();
}

function setJerryX(px) {
  const pf = playfieldRect();
  const maxX = pf.width - jerry.offsetWidth;
  jerryX = clamp(px, 0, maxX);
  jerry.style.left = `${jerryX}px`;
  jerry.style.transform = `translateX(0)`; // we position directly now
}

function resetJerryCenter() {
  const pf = playfieldRect();
  const center = (pf.width - jerry.offsetWidth) / 2;
  setJerryX(center);
}

// -----------------------
// UI Rendering
// -----------------------
function renderUI() {
  scoreEl.textContent = String(score);
  timeEl.textContent = String(timeLeft);
  streakEl.textContent = String(streak);

  progressText.textContent = `${progress}%`;
  barFill.style.width = `${progress}%`;

  // Impact message (simple)
  if (!running) {
    impactMsg.textContent = "Collect clean drops to start delivering clean water.";
  } else if (progress < 25) {
    impactMsg.textContent = "Every drop counts. Build momentum.";
  } else if (progress < 50) {
    impactMsg.textContent = "Nice — awareness grows with action.";
  } else if (progress < 75) {
    impactMsg.textContent = "You’re making real progress. Keep it clean!";
  } else if (progress < 100) {
    impactMsg.textContent = "So close — finish the village delivery!";
  } else {
    impactMsg.textContent = "Village fully hydrated! Huge impact!";
  }

  // Rewards UI
  updateRewardUI();
}

function updateRewardUI() {
  const unlock = (el, yes) => {
    if (!el) return;
    if (yes) {
      el.classList.add("unlocked");
      el.querySelector(".reward-lock").textContent = "Unlocked";
    } else {
      el.classList.remove("unlocked");
      el.querySelector(".reward-lock").textContent = "Locked";
    }
  };

  unlock(reward25, progress >= 25);
  unlock(reward50, progress >= 50);
  unlock(reward75, progress >= 75);
  unlock(reward100, progress >= 100);
}

// -----------------------
// Drops
// -----------------------
function spawnDrop() {
  if (!running || paused) return;

  const pf = playfieldRect();
  const type = (Math.random() < POLLUTED_CHANCE) ? "polluted" : "clean";

  const el = document.createElement("div");
  el.className = `drop ${type}`;
  el.textContent = type === "clean" ? "+" : "!";
  playfield.appendChild(el);

  const x = rand(10, pf.width - 38); // keep inside
  const y = -40;
  const speed = rand(DROP_SPEED_MIN, DROP_SPEED_MAX);

  el.style.left = `${x}px`;
  el.style.top = `${y}px`;

  drops.push({ el, x, y, speed, type });
}

function removeDrop(i) {
  const d = drops[i];
  if (d?.el?.parentNode) d.el.parentNode.removeChild(d.el);
  drops.splice(i, 1);
}

function intersects(a, b) {
  return !(
    a.right < b.left ||
    a.left > b.right ||
    a.bottom < b.top ||
    a.top > b.bottom
  );
}

// -----------------------
// Scoring / progress
// -----------------------
function applyCleanCatch() {
  score += CLEAN_POINTS;
  progress = clamp(progress + CLEAN_PROGRESS, 0, 100);
  streak += 1;

  setToast(`+${CLEAN_POINTS} Clean catch!`, "good");
  playfield.classList.remove("shake");
  playfield.classList.add("flash");
  setTimeout(() => playfield.classList.remove("flash"), 250);

  checkMilestones();
  renderUI();
}

function applyPollutedCatch() {
  score = Math.max(0, score + POLLUTED_POINTS);
  progress = clamp(progress + POLLUTED_PROGRESS, 0, 100);
  streak = 0;

  setToast(`${POLLUTED_POINTS} Polluted!`, "bad");
  playfield.classList.remove("flash");
  playfield.classList.add("shake");
  setTimeout(() => playfield.classList.remove("shake"), 250);

  renderUI();
}

function checkMilestones() {
  for (const m of MILESTONES) {
    if (progress >= m && !reached.has(m)) {
      reached.add(m);
      openMilestone(m);
      break; // show one at a time
    }
  }
}

function openMilestone(m) {
  paused = true;
  milestoneTitle.textContent = m === 100 ? "Village Hydrated!" : `Milestone: ${m}%`;
  milestoneText.textContent =
    m === 25 ? "You’ve started making an impact. Keep collecting clean drops!"
    : m === 50 ? "Halfway there — awareness builds one drop at a time."
    : m === 75 ? "Amazing — you’re close to completing the delivery!"
    : "100% completed! You delivered clean water to the village.";

  milestoneModal.classList.remove("hidden");
  pauseBtn.textContent = "Resume";
  renderUI();
}

function closeMilestone() {
  milestoneModal.classList.add("hidden");
  paused = false;
  pauseBtn.textContent = "Pause";
  lastFrameTs = null; // avoid big dt jump
}

// -----------------------
// Game loop
// -----------------------
function gameLoop(ts) {
  if (!running) return;
  requestAnimationFrame(gameLoop);

  if (paused) return;

  if (lastFrameTs === null) lastFrameTs = ts;
  const dt = (ts - lastFrameTs) / 1000; // seconds
  lastFrameTs = ts;

  // Move jerry with keyboard
  const pf = playfieldRect();
  const maxX = pf.width - jerry.offsetWidth;
  let dx = 0;
  if (keys.left) dx -= JERRY_SPEED * dt;
  if (keys.right) dx += JERRY_SPEED * dt;
  if (dx !== 0) setJerryX(jerryX + dx);

  // Update drops
  const jRect = jerryRect();

  for (let i = drops.length - 1; i >= 0; i--) {
    const d = drops[i];
    d.y += d.speed * dt;
    d.el.style.top = `${d.y}px`;

    // Off bottom
    if (d.y > playfield.clientHeight + 60) {
      removeDrop(i);
      continue;
    }

    // Collision check (convert drop rect)
    const dRect = d.el.getBoundingClientRect();
    if (intersects(dRect, jRect)) {
      if (d.type === "clean") applyCleanCatch();
      else applyPollutedCatch();
      removeDrop(i);
    }
  }
}

// -----------------------
// Timers
// -----------------------
function startTimers() {
  spawnTimer = window.setInterval(spawnDrop, SPAWN_MS);

  countdownTimer = window.setInterval(() => {
    if (!running) return;
    if (paused) return;

    timeLeft -= 1;
    if (timeLeft <= 0) {
      timeLeft = 0;
      renderUI();
      endGame();
      return;
    }
    renderUI();
  }, 1000);
}

function stopTimers() {
  if (spawnTimer) window.clearInterval(spawnTimer);
  if (countdownTimer) window.clearInterval(countdownTimer);
  spawnTimer = null;
  countdownTimer = null;
}

// -----------------------
// Game lifecycle
// -----------------------
function clearDrops() {
  for (const d of drops) {
    if (d.el?.parentNode) d.el.parentNode.removeChild(d.el);
  }
  drops = [];
}

function startGame() {
  running = true;
  paused = false;

  splash.style.display = "none";
  how.hidden = true;
  endModal.classList.add("hidden");

  score = 0;
  timeLeft = GAME_SECONDS;
  progress = 0;
  streak = 0;
  reached = new Set();

  clearDrops();
  resetJerryCenter();

  pauseBtn.textContent = "Pause";

  renderUI();

  stopTimers();
  startTimers();

  lastFrameTs = null;
  requestAnimationFrame(gameLoop);

  setToast("Go! Catch the clean drops.", "good");
}

function endGame() {
  running = false;
  paused = false;

  stopTimers();

  // clean up drops after a beat
  window.setTimeout(() => clearDrops(), 100);

  // Determine reward tier
  const tier =
    progress >= 100 ? 100 :
    progress >= 75 ? 75 :
    progress >= 50 ? 50 :
    progress >= 25 ? 25 : 0;

  finalScoreEl.textContent = String(score);
  finalProgressEl.textContent = `${progress}%`;
  finalRewardEl.textContent = rewardLabels[tier];

  if (progress >= 100) {
    endTitle.textContent = "Village fully hydrated!";
  } else if (progress >= 75) {
    endTitle.textContent = "Amazing impact!";
  } else if (progress >= 50) {
    endTitle.textContent = "Nice work!";
  } else {
    endTitle.textContent = "Time’s up — try again!";
  }

  endModal.classList.remove("hidden");
  splash.style.display = "none";
  renderUI();
}

function resetGame() {
  running = false;
  paused = false;
  stopTimers();
  clearDrops();
  reached = new Set();

  score = 0;
  timeLeft = GAME_SECONDS;
  progress = 0;
  streak = 0;

  splash.style.display = "block";
  endModal.classList.add("hidden");
  milestoneModal.classList.add("hidden");
  how.hidden = true;

  // reset jerry to center after layout exists
  window.setTimeout(resetJerryCenter, 0);

  pauseBtn.textContent = "Pause";
  renderUI();
}

// -----------------------
// Controls
// -----------------------
function onKeyDown(e) {
  if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a") keys.left = true;
  if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") keys.right = true;

  if (e.key.toLowerCase() === "p") togglePause();
}

function onKeyUp(e) {
  if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a") keys.left = false;
  if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") keys.right = false;
}

function togglePause() {
  if (!running) return;
  paused = !paused;
  pauseBtn.textContent = paused ? "Resume" : "Pause";
  if (!paused) lastFrameTs = null;
  setToast(paused ? "Paused" : "Resumed", "");
}

// Touch / drag on jerry (and playfield)
function getPointerX(ev) {
  if (ev.touches && ev.touches[0]) return ev.touches[0].clientX;
  return ev.clientX;
}

function onPointerDown(ev) {
  // Allow drag even when clicking playfield; if you click on the can, use offset
  dragging = true;
  const px = getPointerX(ev);
  const jRect = jerryRect();
  dragOffsetX = px - jRect.left;
  ev.preventDefault?.();
}

function onPointerMove(ev) {
  if (!dragging) return;
  const pf = playfieldRect();
  const px = getPointerX(ev);

  // position jerry so pointer remains at same relative offset
  const newX = (px - pf.left) - dragOffsetX;
  setJerryX(newX);
  ev.preventDefault?.();
}

function onPointerUp() {
  dragging = false;
}

// -----------------------
// Events
// -----------------------
startBtn.addEventListener("click", startGame);
resetBtn.addEventListener("click", resetGame);
pauseBtn.addEventListener("click", () => {
  if (!running) return;
  togglePause();
});
playAgainBtn.addEventListener("click", startGame);

milestoneBtn.addEventListener("click", closeMilestone);

howBtn.addEventListener("click", () => {
  how.hidden = !how.hidden;
});

window.addEventListener("keydown", onKeyDown);
window.addEventListener("keyup", onKeyUp);

// Drag support
playfield.addEventListener("mousedown", onPointerDown);
window.addEventListener("mousemove", onPointerMove);
window.addEventListener("mouseup", onPointerUp);

playfield.addEventListener("touchstart", onPointerDown, { passive: false });
window.addEventListener("touchmove", onPointerMove, { passive: false });
window.addEventListener("touchend", onPointerUp);

// Keep jerry centered on resize
window.addEventListener("resize", () => {
  if (!running) resetJerryCenter();
  else {
    // clamp to new width
    const pf = playfieldRect();
    const maxX = pf.width - jerry.offsetWidth;
    setJerryX(clamp(jerryX, 0, maxX));
  }
});

// -----------------------
// Init
// -----------------------
function init() {
  // We switch from translateX(-50%) to direct left positioning.
  // Set initial left so it doesn't flash.
  jerry.style.left = "0px";
  jerry.style.transform = "translateX(0)";

  resetGame();
}

init();