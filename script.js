const PRIZES = [
  { label: "1 000 000 so'm", short: "1 000 000", icon: "💵", color: "#e63946", type: "prize" },
  { label: "iPhone 16 Pro", short: "iPhone 16", icon: "📱", color: "#3a86ff", type: "prize" },
  { label: "500 000 so'm", short: "500 000", icon: "💰", color: "#ff9f1c", type: "prize" },
  { label: "AirPods Pro", short: "AirPods", icon: "🎧", color: "#8338ec", type: "prize" },
  { label: "Televizor 4K", short: "Televizor", icon: "📺", color: "#06d6a0", type: "prize" },
  { label: "200 000 so'm", short: "200 000", icon: "💸", color: "#ff006e", type: "prize" },
  { label: "Noutbuk", short: "Noutbuk", icon: "💻", color: "#118ab2", type: "prize" },
  { label: "Yana 1 urinish", short: "+1 Urinish", icon: "🔄", color: "#fb5607", type: "bonus" }
];

const CONTACT_PHONE = "930062409";
const BOT_USERNAME = "omadshowuzbot";
const INITIAL_SPINS = 3;

const tg = window.Telegram && window.Telegram.WebApp ? window.Telegram.WebApp : null;
if (tg) {
  tg.ready();
  tg.expand();
}

const wheelCanvas = document.getElementById("wheelCanvas");
const ctx = wheelCanvas.getContext("2d");
const confettiCanvas = document.getElementById("confettiCanvas");
const confettiCtx = confettiCanvas.getContext("2d");

const spinBtn = document.getElementById("spinBtn");
const centerSpinBtn = document.getElementById("centerSpinBtn");
const pointerEl = document.getElementById("pointer");
const spinsCountEl = document.getElementById("spinsCount");
const hintTextEl = document.getElementById("hintText");
const prizesListEl = document.getElementById("prizesList");
const wonListEl = document.getElementById("wonList");
const soundToggleBtn = document.getElementById("soundToggle");
const copyPhoneBtn = document.getElementById("copyPhoneBtn");

const resultModal = document.getElementById("resultModal");
const closeModalBtn = document.getElementById("closeModalBtn");
const modalEmoji = document.getElementById("modalEmoji");
const modalTag = document.getElementById("modalTag");
const modalTitle = document.getElementById("modalTitle");
const modalPrizeName = document.getElementById("modalPrizeName");
const modalDesc = document.getElementById("modalDesc");
const modalContactBox = document.getElementById("modalContactBox");
const sendToBotBtn = document.getElementById("sendToBotBtn");
const modalCopyBtn = document.getElementById("modalCopyBtn");
const playAgainBtn = document.getElementById("playAgainBtn");

let currentAngle = 0; // radians, 0 = 3 o'clock
let isSpinning = false;
let spinsLeft = INITIAL_SPINS;
let wonPrizes = [];
let lastWonPrize = null;
let soundEnabled = true;
let audioCtx = null;
let bulbPhase = 0;

const sliceAngle = (Math.PI * 2) / PRIZES.length;

function getAudioContext() {
  if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioContextClass();
  }
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume();
  }
  return audioCtx;
}

function playTickSound() {
  if (!soundEnabled) return;
  const ac = getAudioContext();
  if (!ac) return;

  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(780, ac.currentTime);
  osc.frequency.exponentialRampToValueAtTime(220, ac.currentTime + 0.035);

  gain.gain.setValueAtTime(0.14, ac.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.04);

  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + 0.045);
}

function playWinSound() {
  if (!soundEnabled) return;
  const ac = getAudioContext();
  if (!ac) return;

  const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
  notes.forEach((freq, idx) => {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    const start = ac.currentTime + idx * 0.09;
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, start);

    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(0.18, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.35);

    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(start);
    osc.stop(start + 0.36);
  });
}

function renderPrizesSidebar() {
  prizesListEl.innerHTML = "";
  PRIZES.forEach((prize) => {
    const li = document.createElement("li");
    const dot = document.createElement("span");
    dot.className = "prize-dot";
    dot.style.backgroundColor = prize.color;
    const text = document.createElement("span");
    text.textContent = `${prize.icon} ${prize.label}`;
    li.appendChild(dot);
    li.appendChild(text);
    prizesListEl.appendChild(li);
  });
}

function renderWonList() {
  wonListEl.innerHTML = "";
  if (wonPrizes.length === 0) {
    const empty = document.createElement("li");
    empty.className = "empty-won";
    empty.textContent = "Hali sovg'a yutilmadi. Barabanni aylantiring!";
    wonListEl.appendChild(empty);
    return;
  }

  wonPrizes.forEach((prize, index) => {
    const li = document.createElement("li");
    const left = document.createElement("span");
    left.textContent = `${prize.icon} ${prize.label}`;
    const right = document.createElement("small");
    right.style.color = "#ffd13b";
    right.textContent = `#${index + 1}`;
    li.appendChild(left);
    li.appendChild(right);
    wonListEl.appendChild(li);
  });
}

function drawWheel() {
  const size = wheelCanvas.width;
  const cx = size / 2;
  const cy = size / 2;
  const outerRadius = size / 2 - 12;

  ctx.clearRect(0, 0, size, size);

  // Draw slices
  PRIZES.forEach((prize, i) => {
    const startAngle = currentAngle + i * sliceAngle;
    const endAngle = startAngle + sliceAngle;

    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, outerRadius - 12, startAngle, endAngle);
    ctx.closePath();
    ctx.fillStyle = prize.color;
    ctx.fill();

    // Slice border
    ctx.lineWidth = 3;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
    ctx.stroke();

    // Text & icon inside slice
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(startAngle + sliceAngle / 2);
    ctx.textAlign = "right";
    ctx.fillStyle = "#ffffff";
    ctx.shadowColor = "rgba(0, 0, 0, 0.55)";
    ctx.shadowBlur = 4;

    ctx.font = "bold 24px Montserrat, sans-serif";
    ctx.fillText(prize.icon, outerRadius - 28, 8);

    ctx.font = "800 17px Montserrat, sans-serif";
    ctx.fillText(prize.short, outerRadius - 64, 6);
    ctx.restore();
  });

  // Outer rim with twinkling bulbs
  ctx.beginPath();
  ctx.arc(cx, cy, outerRadius - 6, 0, Math.PI * 2);
  ctx.lineWidth = 14;
  ctx.strokeStyle = "#331466";
  ctx.stroke();

  const bulbCount = 24;
  for (let b = 0; b < bulbCount; b++) {
    const angle = (b / bulbCount) * Math.PI * 2;
    const bx = cx + Math.cos(angle) * (outerRadius - 6);
    const by = cy + Math.sin(angle) * (outerRadius - 6);
    const isLit = (b + bulbPhase) % 2 === 0;

    ctx.beginPath();
    ctx.arc(bx, by, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = isLit ? "#fff6a9" : "#8b6508";
    ctx.fill();
  }
}

function getSelectedIndex(angle) {
  // Top pointer is at -PI/2 (270 deg)
  const pointerAngle = -Math.PI / 2;
  let relative = (pointerAngle - angle) % (Math.PI * 2);
  if (relative < 0) relative += Math.PI * 2;
  return Math.floor(relative / sliceAngle) % PRIZES.length;
}

function updateUIState() {
  spinsCountEl.textContent = spinsLeft;
  const disabled = isSpinning || spinsLeft <= 0;
  spinBtn.disabled = disabled;
  centerSpinBtn.disabled = disabled;

  if (spinsLeft <= 0 && !isSpinning) {
    spinBtn.querySelector(".spin-btn-text").textContent = "URINISHLAR TUGADI — QAYTA BOSHLASH";
    spinBtn.disabled = false;
    hintTextEl.textContent = "Sovg'ani olish uchun 93 006 24 09 raqamiga qo'ng'iroq qiling!";
  } else {
    spinBtn.querySelector(".spin-btn-text").textContent = isSpinning
      ? "AYLANMOQDA..."
      : "BARABANNI AYLANTIRISH";
    if (!isSpinning) {
      const firstName = tg?.initDataUnsafe?.user?.first_name;
      hintTextEl.textContent = firstName
        ? `${firstName}, barabanni aylantiring va sovg'alardan birini yutib oling!`
        : "Barabanni aylantiring va qimmatbaho sovg'alardan birini yutib oling!";
    }
  }
}

function resetGame() {
  spinsLeft = INITIAL_SPINS;
  wonPrizes = [];
  renderWonList();
  updateUIState();
}

function spinWheel() {
  if (isSpinning) return;
  if (spinsLeft <= 0) {
    resetGame();
    return;
  }

  getAudioContext();
  isSpinning = true;
  spinsLeft -= 1;
  updateUIState();

  const extraSpins = 5 + Math.floor(Math.random() * 4); // 5 to 8 full rotations
  const randomOffset = Math.random() * Math.PI * 2;
  const startAngle = currentAngle;
  const targetAngle = startAngle + extraSpins * Math.PI * 2 + randomOffset;
  const duration = 4800; // ms
  const startTime = performance.now();

  let lastSliceIndex = getSelectedIndex(startAngle);

  function easeOutQuart(t) {
    return 1 - Math.pow(1 - t, 4);
  }

  function animate(now) {
    const elapsed = now - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const eased = easeOutQuart(progress);

    currentAngle = startAngle + (targetAngle - startAngle) * eased;
    drawWheel();

    const currentSlice = getSelectedIndex(currentAngle);
    if (currentSlice !== lastSliceIndex) {
      lastSliceIndex = currentSlice;
      playTickSound();
      pointerEl.classList.add("tick");
      setTimeout(() => pointerEl.classList.remove("tick"), 65);
    }

    if (progress < 1) {
      requestAnimationFrame(animate);
    } else {
      currentAngle = currentAngle % (Math.PI * 2);
      isSpinning = false;
      const winningPrize = PRIZES[getSelectedIndex(currentAngle)];
      handleSpinResult(winningPrize);
    }
  }

  requestAnimationFrame(animate);
}

function handleSpinResult(prize) {
  if (prize.type === "bonus") {
    spinsLeft += 1;
    playWinSound();
    showModal({
      emoji: prize.icon,
      tag: "BONUS!",
      title: "Qo'shimcha urinish!",
      prizeText: "+1 Bepul Aylantirish",
      desc: "Omadingiz bor ekan! Sizga yana 1 ta bepul aylantirish berildi.",
      showContact: false
    });
  } else {
    lastWonPrize = prize;
    wonPrizes.push(prize);
    renderWonList();
    savePrizeToServer(prize);
    playWinSound();
    launchConfetti();
    showModal({
      emoji: prize.icon,
      tag: "TABRIKLAYMIZ!",
      title: "Siz sovg'a yutdingiz!",
      prizeText: `${prize.icon} ${prize.label}`,
      desc: "Sovg'angizni olish uchun quyidagi telefon raqamiga murojaat qiling:",
      showContact: true
    });
  }

  updateUIState();
}

function showModal({ emoji, tag, title, prizeText, desc, showContact }) {
  modalEmoji.textContent = emoji;
  modalTag.textContent = tag;
  modalTitle.textContent = title;
  modalPrizeName.textContent = prizeText;
  modalDesc.textContent = desc;
  modalContactBox.style.display = showContact ? "flex" : "none";
  playAgainBtn.textContent = spinsLeft > 0 ? "Yana aylantirish" : "Qaytadan o'ynash";
  resultModal.hidden = false;
}

function hideModal() {
  resultModal.hidden = true;
}

function buildPrizePayload(prizeObj) {
  return {
    action: "prize_won",
    prize: prizeObj.label,
    all_prizes: wonPrizes.map((p) => p.label),
    phone: CONTACT_PHONE,
    user: tg?.initDataUnsafe?.user
      ? {
          id: tg.initDataUnsafe.user.id,
          first_name: tg.initDataUnsafe.user.first_name,
          username: tg.initDataUnsafe.user.username || null
        }
      : null,
    timestamp: new Date().toISOString()
  };
}

function savePrizeToServer(prizeObj) {
  fetch("save.php", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(buildPrizePayload(prizeObj))
  }).catch(() => {});
}

function sendPrizeToBot() {
  if (!lastWonPrize) return;

  const payload = buildPrizePayload(lastWonPrize);

  if (tg && typeof tg.sendData === "function" && tg.initData) {
    try {
      tg.sendData(JSON.stringify(payload));
      return;
    } catch (err) {
      // Fallback if opened via inline/menu button instead of keyboard web_app button
    }
  }

  const botUrl = `https://t.me/${BOT_USERNAME}`;
  if (tg && typeof tg.openTelegramLink === "function") {
    tg.openTelegramLink(botUrl);
  } else {
    window.open(botUrl, "_blank", "noopener");
  }
}

function copyPhone(buttonEl, defaultLabel) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(CONTACT_PHONE).then(() => {
      buttonEl.textContent = "Nusxalandi ✓";
      setTimeout(() => {
        buttonEl.textContent = defaultLabel;
      }, 2000);
    });
  }
}

// Confetti effect
let confettiParticles = [];
let confettiRunning = false;

function resizeConfetti() {
  confettiCanvas.width = window.innerWidth;
  confettiCanvas.height = window.innerHeight;
}

function launchConfetti() {
  resizeConfetti();
  const colors = ["#ffd13b", "#ff2e88", "#00e5ff", "#06d6a0", "#ffffff"];
  confettiParticles = Array.from({ length: 110 }, () => ({
    x: Math.random() * confettiCanvas.width,
    y: -20 - Math.random() * 140,
    w: 7 + Math.random() * 7,
    h: 5 + Math.random() * 6,
    vx: (Math.random() - 0.5) * 5,
    vy: 3 + Math.random() * 5,
    rot: Math.random() * Math.PI * 2,
    vRot: (Math.random() - 0.5) * 0.2,
    color: colors[Math.floor(Math.random() * colors.length)]
  }));

  if (!confettiRunning) {
    confettiRunning = true;
    requestAnimationFrame(stepConfetti);
  }
}

function stepConfetti() {
  confettiCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
  confettiParticles.forEach((p) => {
    p.x += p.vx;
    p.y += p.vy;
    p.rot += p.vRot;
    p.vy += 0.06;

    confettiCtx.save();
    confettiCtx.translate(p.x, p.y);
    confettiCtx.rotate(p.rot);
    confettiCtx.fillStyle = p.color;
    confettiCtx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
    confettiCtx.restore();
  });

  confettiParticles = confettiParticles.filter((p) => p.y < confettiCanvas.height + 30);
  if (confettiParticles.length > 0) {
    requestAnimationFrame(stepConfetti);
  } else {
    confettiRunning = false;
  }
}

// Event listeners
spinBtn.addEventListener("click", spinWheel);
centerSpinBtn.addEventListener("click", spinWheel);

soundToggleBtn.addEventListener("click", () => {
  soundEnabled = !soundEnabled;
  soundToggleBtn.textContent = soundEnabled ? "🔊" : "🔇";
});

copyPhoneBtn.addEventListener("click", () => copyPhone(copyPhoneBtn, "Nusxalash"));
sendToBotBtn.addEventListener("click", sendPrizeToBot);
modalCopyBtn.addEventListener("click", () =>
  copyPhone(modalCopyBtn, "Raqamni nusxalash (930062409)")
);

closeModalBtn.addEventListener("click", hideModal);
playAgainBtn.addEventListener("click", () => {
  hideModal();
  if (spinsLeft <= 0) {
    resetGame();
  }
});

resultModal.addEventListener("click", (e) => {
  if (e.target === resultModal) hideModal();
});

window.addEventListener("resize", resizeConfetti);

// Bulb twinkle loop
setInterval(() => {
  bulbPhase = (bulbPhase + 1) % 2;
  if (!isSpinning) drawWheel();
}, 550);

// Init
renderPrizesSidebar();
renderWonList();
updateUIState();
drawWheel();
resizeConfetti();
