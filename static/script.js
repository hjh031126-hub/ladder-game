const COLORS = ["#e74c3c", "#3498db", "#2ecc71", "#f39c12", "#9b59b6", "#1abc9c", "#e67e22", "#34495e", "#ff6b81", "#16a085"];

const countInput = document.getElementById("count");
const buildBtn = document.getElementById("build-btn");
const startBtn = document.getElementById("start-btn");
const resetBtn = document.getElementById("reset-btn");
const namesBox = document.getElementById("names-box");
const resultsBox = document.getElementById("results-box");
const messageEl = document.getElementById("message");
const canvas = document.getElementById("ladder");
const ctx = canvas.getContext("2d");
const modal = document.getElementById("modal");
const resultList = document.getElementById("result-list");
const closeBtn = document.getElementById("close-btn");
const confettiCanvas = document.getElementById("confetti");

let ladderData = null;   // 서버에서 받은 사다리 데이터
let animating = false;
let audioCtx = null;

// ---------- 입력칸 생성 ----------
function buildInputs() {
  const n = parseInt(countInput.value, 10);
  const min = parseInt(countInput.min, 10);
  const max = parseInt(countInput.max, 10);
  if (isNaN(n) || n < min || n > max) {
    alert(`참여자 인원수는 ${min}~${max}명이어야 합니다.`);
    return;
  }

  namesBox.innerHTML = "";
  resultsBox.innerHTML = "";
  for (let i = 0; i < n; i++) {
    const nameInput = document.createElement("input");
    nameInput.type = "text";
    nameInput.placeholder = `참여자 ${i + 1} 이름`;
    nameInput.className = "name-input";
    namesBox.appendChild(nameInput);

    const resInput = document.createElement("input");
    resInput.type = "text";
    resInput.placeholder = `결과 ${i + 1} (예: 당첨, 꽝)`;
    resInput.className = "result-input";
    resultsBox.appendChild(resInput);
  }
  ladderData = null;
  startBtn.disabled = true;
  resetBtn.disabled = false;
  messageEl.textContent = "이름과 결과를 입력한 뒤 '사다리 만들기'를 누르세요.";
  clearCanvas();
}

// ---------- 사다리 생성 요청 ----------
async function buildLadder() {
  const names = [...document.querySelectorAll(".name-input")].map(e => e.value);
  const results = [...document.querySelectorAll(".result-input")].map(e => e.value);
  if (names.length === 0) {
    alert("먼저 인원수를 입력하고 '입력 완료'를 눌러주세요.");
    return;
  }

  try {
    const res = await fetch("/api/ladder", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ names, results }),
    });
    const data = await res.json();
    if (!res.ok) {
      alert(data.error || "오류가 발생했습니다.");
      return;
    }
    ladderData = data;
    drawLadder();
    startBtn.disabled = false;
    messageEl.textContent = "사다리가 준비되었습니다. '시작'을 누르세요!";
  } catch (err) {
    alert("서버와 통신할 수 없습니다. app.py가 실행 중인지 확인하세요.");
  }
}

// ---------- 그리기 ----------
const MARGIN_X = 60;
const TOP_Y = 60;
const BOTTOM_Y = 460;

function xOf(i, n) {
  const gap = (canvas.width - MARGIN_X * 2) / (n - 1);
  return MARGIN_X + i * gap;
}

function yOfRow(h, rows) {
  return TOP_Y + (h + 1) * ((BOTTOM_Y - TOP_Y) / (rows + 1));
}

function clearCanvas() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
}

function drawBase(progressPaths = []) {
  const { names, results, rungs, rows } = ladderData;
  const n = names.length;
  clearCanvas();
  ctx.lineCap = "round";

  // 상단 이름, 하단 결과
  ctx.font = "bold 16px 'Malgun Gothic', sans-serif";
  ctx.textAlign = "center";
  for (let i = 0; i < n; i++) {
    const x = xOf(i, n);
    ctx.fillStyle = COLORS[i % COLORS.length];
    ctx.fillText(names[i], x, TOP_Y - 25);
    ctx.fillStyle = "#333";
    ctx.fillText(results[i], x, BOTTOM_Y + 35);
  }

  // 세로줄
  ctx.strokeStyle = "#555";
  ctx.lineWidth = 3;
  for (let i = 0; i < n; i++) {
    const x = xOf(i, n);
    ctx.beginPath();
    ctx.moveTo(x, TOP_Y);
    ctx.lineTo(x, BOTTOM_Y);
    ctx.stroke();
  }

  // 가로줄
  ctx.strokeStyle = "#555";
  for (let h = 0; h < rows; h++) {
    for (let i = 0; i < n - 1; i++) {
      if (rungs[h][i]) {
        ctx.beginPath();
        ctx.moveTo(xOf(i, n), yOfRow(h, rows));
        ctx.lineTo(xOf(i + 1, n), yOfRow(h, rows));
        ctx.stroke();
      }
    }
  }

  // 진행 중인 경로 표시
  for (const { color, points } of progressPaths) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 6;
    ctx.beginPath();
    points.forEach(([x, y], idx) => {
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
  }

  // 시작점 원
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = COLORS[i % COLORS.length];
    ctx.beginPath();
    ctx.arc(xOf(i, n), TOP_Y - 8, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawLadder() {
  drawBase([]);
}

// 참여자 start 의 경로 점 목록을 만든다 (세로선 이동 + 가로선 이동)
function buildSteps(start) {
  const { rows, paths } = ladderData;
  const n = ladderData.names.length;
  const pos = paths[start];
  const steps = [[xOf(start, n), TOP_Y]];
  for (let h = 0; h < rows; h++) {
    const y = yOfRow(h, rows);
    const before = pos[h];
    const after = pos[h + 1];
    steps.push([xOf(before, n), y]);
    if (after !== before) steps.push([xOf(after, n), y]);
  }
  steps.push([xOf(pos[rows], n), BOTTOM_Y]);
  return steps;
}

// ---------- 애니메이션 (모든 참여자 동시 진행) ----------
function animateAll(speed = 0.12) {
  return new Promise(resolve => {
    const n = ladderData.names.length;
    const tracks = [];
    for (let i = 0; i < n; i++) {
      tracks.push({ color: COLORS[i % COLORS.length], steps: buildSteps(i), seg: 0, t: 0 });
    }

    function frame() {
      let allDone = true;
      const progress = tracks.map(tr => {
        const last = tr.steps.length - 1;
        if (tr.seg < last) {
          allDone = false;
          tr.t += speed;
          if (tr.t >= 1) { tr.t = 0; tr.seg++; }
        }
        const drawn = tr.steps.slice(0, tr.seg + 1);
        if (tr.seg < last) {
          const [x1, y1] = tr.steps[tr.seg];
          const [x2, y2] = tr.steps[tr.seg + 1];
          drawn.push([x1 + (x2 - x1) * tr.t, y1 + (y2 - y1) * tr.t]);
        }
        return { color: tr.color, points: drawn };
      });
      drawBase(progress);
      if (allDone) resolve();
      else requestAnimationFrame(frame);
    }
    frame();
  });
}

// ---------- 사운드 (Web Audio API) ----------
function getAudio() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  return audioCtx;
}

function playTone(freq, start, duration, type = "triangle", volume = 0.25) {
  const ac = getAudio();
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(volume, ac.currentTime + start);
  gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + start + duration);
  osc.connect(gain).connect(ac.destination);
  osc.start(ac.currentTime + start);
  osc.stop(ac.currentTime + start + duration);
}

function playFanfare() {
  // 팡파레 느낌의 멜로디
  const notes = [523, 659, 784, 1047, 784, 1047, 1319];
  const times = [0, 0.15, 0.3, 0.45, 0.75, 0.9, 1.1];
  notes.forEach((f, i) => playTone(f, times[i], 0.35, "square", 0.18));
  // 드럼 느낌 (노이즈 대신 짧은 저음)
  [0, 0.45, 0.9].forEach(t => playTone(120, t, 0.2, "sine", 0.4));
}

// ---------- 폭죽/컨페티 ----------
function launchConfetti(duration = 4000) {
  confettiCanvas.classList.remove("hidden");
  confettiCanvas.width = window.innerWidth;
  confettiCanvas.height = window.innerHeight;
  const c = confettiCanvas.getContext("2d");
  const pieces = Array.from({ length: 180 }, () => ({
    x: Math.random() * confettiCanvas.width,
    y: -Math.random() * confettiCanvas.height,
    vx: (Math.random() - 0.5) * 4,
    vy: 2 + Math.random() * 4,
    size: 6 + Math.random() * 8,
    color: COLORS[Math.floor(Math.random() * COLORS.length)],
    rot: Math.random() * Math.PI,
  }));
  const endAt = performance.now() + duration;

  function step(now) {
    c.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
    pieces.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.rot += 0.1;
      c.save();
      c.translate(p.x, p.y);
      c.rotate(p.rot);
      c.fillStyle = p.color;
      c.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.5);
      c.restore();
      if (p.y > confettiCanvas.height) {
        p.y = -10;
        p.x = Math.random() * confettiCanvas.width;
      }
    });
    if (now < endAt) {
      requestAnimationFrame(step);
    } else {
      c.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
      confettiCanvas.classList.add("hidden");
    }
  }
  requestAnimationFrame(step);
}

// ---------- 최종 결과 팝업 ----------
function showFinalPopup(pairs) {
  resultList.innerHTML = "";
  pairs.forEach(({ name, result }) => {
    const li = document.createElement("li");
    li.innerHTML = `<span class="name">${escapeHtml(name)}</span> → ${escapeHtml(result)}`;
    resultList.appendChild(li);
  });
  modal.classList.remove("hidden");
  playFanfare();
  launchConfetti();
}

function escapeHtml(s) {
  return s.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

// ---------- 시작 ----------
async function startGame() {
  if (!ladderData || animating) return;
  getAudio().resume();
  animating = true;
  startBtn.disabled = true;
  buildBtn.disabled = true;
  messageEl.textContent = "사다리를 타는 중...";

  await animateAll();

  const pairs = ladderData.names.map((name, i) => ({
    name,
    result: ladderData.results[ladderData.ends[i]],
  }));

  drawBase([]);
  messageEl.textContent = "결과가 결정되었습니다!";
  showFinalPopup(pairs);
  animating = false;
  buildBtn.disabled = false;
  resetBtn.disabled = false;
}

// ---------- 이벤트 ----------
countInput.addEventListener("change", buildInputs);
buildBtn.addEventListener("click", buildLadder);
buildInputs();
startBtn.addEventListener("click", startGame);
resetBtn.addEventListener("click", () => {
  ladderData = null;
  namesBox.innerHTML = "";
  resultsBox.innerHTML = "";
  startBtn.disabled = true;
  messageEl.textContent = "";
  clearCanvas();
});
closeBtn.addEventListener("click", () => {
  modal.classList.add("hidden");
  confettiCanvas.classList.add("hidden");
});
