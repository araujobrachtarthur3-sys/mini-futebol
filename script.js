
const cv = document.getElementById("cv");
const ctx = cv.getContext("2d");

const W = 900;
const H = 440;
const ground = 380;

let mode = 1;
let controlMode = "arrows";
let players = [];
let score = [0, 0];
let ball = {};
let time = 60;
let playing = false;
let paused = false;
let finished = false;
let timerInterval = null;
let animation = null;

const keys = {};

const input = {
  1: { left: false, right: false, jump: false, kick: false },
  2: { left: false, right: false, jump: false, kick: false }
};

// Entradas separadas para teclado e toque
const touchInput = {
  1: { left: false, right: false, jump: false, kick: false },
  2: { left: false, right: false, jump: false, kick: false }
};

const goal = { height: 105, width: 20 };

function makePlayer(x, y, team, name, human, id) {
  return {
    x, y,
    vx: 0,
    vy: 0,
    r: 25,
    team,
    name,
    human,
    id,
    direction: team === 0 ? 1 : -1,
    grounded: false,
    jumpReady: true,
    kickCooldown: 0,
    color: team === 0 ? "#168cff" : "#ff424e"
  };
}

function resetBall() {
  ball = {
    x: W / 2,
    y: 170,
    vx: 0,
    vy: 0,
    r: 16
  };
}

function resetPlayers() {
  // Modo 1: um jogador contra duas IAs
  if (mode === 1) {
    players = [
      makePlayer(190, ground - 25, 0, "P1", true, 1),
      makePlayer(710, ground - 25, 1, "IA", false, 0),
      makePlayer(820, ground - 25, 1, "IA", false, 0)
    ];
  }

  // Modo 2: dois jogadores em times opostos
  if (mode === 2) {
    players = [
      makePlayer(190, ground - 25, 0, "P1", true, 1),
      makePlayer(710, ground - 25, 1, "P2", true, 2)
    ];
  }

  // Modo 3: dois jogadores juntos contra duas IAs
  if (mode === 3) {
    players = [
      makePlayer(160, ground - 25, 0, "P1", true, 1),
      makePlayer(290, ground - 25, 0, "P2", true, 2),
      makePlayer(710, ground - 25, 1, "IA", false, 0),
      makePlayer(820, ground - 25, 1, "IA", false, 0)
    ];
  }
}

function startGame(selectedMode) {
  mode = selectedMode;

  score = [0, 0];
  time = 60;
  paused = false;
  finished = false;
  playing = true;

  resetInputs();
  resetPlayers();
  resetBall();

  document.getElementById("menu").classList.add("hidden");
  document.getElementById("game").classList.remove("hidden");
  document.getElementById("pauseMenu").classList.add("hidden");
  document.getElementById("endMenu").classList.add("hidden");
  document.getElementById("message").classList.add("hidden");

  document.getElementById("controls2").classList.toggle(
    "hidden",
    mode === 1
  );

  updateScore();
  updateTimer();

  clearInterval(timerInterval);

  timerInterval = setInterval(() => {
    if (!playing || paused || finished) return;

    time--;
    updateTimer();

    if (time <= 0) endGame();
  }, 1000);

  cancelAnimationFrame(animation);
  draw();
  loop();
}

function setControl(type) {
  controlMode = type;

  document.querySelectorAll(".move").forEach(el => {
    el.classList.toggle("hidden", type === "joy");
  });

  document.getElementById("joy1").classList.toggle(
    "hidden",
    type !== "joy"
  );

  document.getElementById("joy2").classList.toggle(
    "hidden",
    type !== "joy"
  );
}

function updateScore() {
  document.getElementById("scoreBlue").textContent = score[0];
  document.getElementById("scoreRed").textContent = score[1];
}

function updateTimer() {
  const m = Math.floor(time / 60);
  const s = time % 60;

  document.getElementById("timer").textContent =
    String(m).padStart(2, "0") + ":" +
    String(s).padStart(2, "0");
}

function resetInputs() {
  for (const id of [1, 2]) {
    for (const action of ["left", "right", "jump", "kick"]) {
      input[id][action] = false;
      touchInput[id][action] = false;
    }
  }

  Object.keys(keys).forEach(k => {
    keys[k] = false;
  });

  document.querySelectorAll(".joy-knob").forEach(knob => {
    knob.style.left = "50%";
    knob.style.top = "50%";
  });
}

function togglePause() {
  if (finished || !playing) return;

  paused = !paused;

  document.getElementById("pauseMenu").classList.toggle(
    "hidden",
    !paused
  );

  resetInputs();

  if (!paused) {
    cancelAnimationFrame(animation);
    loop();
  }
}

function goMenu() {
  playing = false;
  paused = false;
  finished = false;

  clearInterval(timerInterval);
  cancelAnimationFrame(animation);
  resetInputs();

  document.getElementById("game").classList.add("hidden");
  document.getElementById("menu").classList.remove("hidden");
}

function rematch() {
  startGame(mode);
}

function endGame() {
  if (finished) return;

  finished = true;
  playing = false;

  clearInterval(timerInterval);
  resetInputs();

  let title = "EMPATE!";

  if (score[0] > score[1]) {
    title = "TIME AZUL VENCEU!";
  }

  if (score[1] > score[0]) {
    title = "TIME VERMELHO VENCEU!";
  }

  document.getElementById("endTitle").textContent = title;
  document.getElementById("endMenu").classList.remove("hidden");
}

function goalScored(team) {
  if (finished) return;

  score[team]++;
  updateScore();

  if (score[team] >= 5) {
    endGame();
    return;
  }

  resetBall();
  resetPlayers();

  const message = document.getElementById("message");
  message.textContent = "GOL!";
  message.classList.remove("hidden");

  setTimeout(() => {
    message.classList.add("hidden");
  }, 900);
}

// TECLADO
window.addEventListener("keydown", e => {
  const allowed = [
    "ArrowLeft",
    "ArrowRight",
    "ArrowUp",
    "Space",
    "KeyA",
    "KeyD",
    "KeyW",
    "KeyF"
  ];

  if (allowed.includes(e.code)) {
    e.preventDefault();
  }

  keys[e.code] = true;
});

window.addEventListener("keyup", e => {
  keys[e.code] = false;
});

function readKeyboard() {
  // Teclado OU toque: um não apaga o outro
  input[1].left = !!keys.ArrowLeft || touchInput[1].left;
  input[1].right = !!keys.ArrowRight || touchInput[1].right;
  input[1].jump = !!keys.ArrowUp || touchInput[1].jump;
  input[1].kick = !!keys.Space || touchInput[1].kick;

  input[2].left = !!keys.KeyA || touchInput[2].left;
  input[2].right = !!keys.KeyD || touchInput[2].right;
  input[2].jump = !!keys.KeyW || touchInput[2].jump;
  input[2].kick = !!keys.KeyF || touchInput[2].kick;
}

// BOTÕES DE ANDAR
document.querySelectorAll(".move").forEach(button => {
  const id = Number(button.dataset.player);
  const action = button.dataset.action;

  button.addEventListener("pointerdown", e => {
    e.preventDefault();

    if (!playing || paused || finished) return;

    button.setPointerCapture(e.pointerId);
    touchInput[id][action] = true;
  });

  ["pointerup", "pointercancel", "lostpointercapture"].forEach(ev => {
    button.addEventListener(ev, () => {
      touchInput[id][action] = false;
    });
  });
});

// BOTÕES DE PULAR E CHUTAR
document.querySelectorAll(".jump, .kick").forEach(button => {
  const id = Number(button.dataset.player);
  const action = button.classList.contains("jump") ? "jump" : "kick";

  button.addEventListener("pointerdown", e => {
    e.preventDefault();

    if (!playing || paused || finished) return;

    button.setPointerCapture(e.pointerId);
    touchInput[id][action] = true;
  });

  ["pointerup", "pointercancel", "lostpointercapture"].forEach(ev => {
    button.addEventListener(ev, () => {
      touchInput[id][action] = false;
    });
  });
});

// ANALÓGICOS
[1, 2].forEach(id => {
  const joy = document.getElementById("joy" + id);
  const knob = joy.querySelector(".joy-knob");

  let active = false;

  function moveJoy(e) {
    if (!active || !playing || paused || finished) return;

    const rect = joy.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    let dx = e.clientX - cx;
    let dy = e.clientY - cy;

    const max = rect.width * 0.32;
    const distance = Math.hypot(dx, dy);

    if (distance > max) {
      dx = dx / distance * max;
      dy = dy / distance * max;
    }

    knob.style.left = `calc(50% + ${dx}px)`;
    knob.style.top = `calc(50% + ${dy}px)`;

    touchInput[id].left = dx < -10;
    touchInput[id].right = dx > 10;
    touchInput[id].jump = dy < -25;
  }

  joy.addEventListener("pointerdown", e => {
    e.preventDefault();

    if (!playing || paused || finished) return;

    active = true;
    joy.setPointerCapture(e.pointerId);
    moveJoy(e);
  });

  joy.addEventListener("pointermove", moveJoy);

  function stopJoy() {
    active = false;

    touchInput[id].left = false;
    touchInput[id].right = false;
    touchInput[id].jump = false;

    knob.style.left = "50%";
    knob.style.top = "50%";
  }

  joy.addEventListener("pointerup", stopJoy);
  joy.addEventListener("pointercancel", stopJoy);
  joy.addEventListener("lostpointercapture", stopJoy);
});

// MOVIMENTO DOS JOGADORES
function movePlayer(p) {
  const controls = input[p.id];

  if (p.human && controls) {
    p.vx = 0;

    if (controls.left) {
      p.vx = -5;
      p.direction = -1;
    }

    if (controls.right) {
      p.vx = 5;
      p.direction = 1;
    }

    if (controls.jump && p.grounded && p.jumpReady) {
      p.vy = -12;
      p.grounded = false;
    }

    p.jumpReady = !controls.jump;

    if (controls.kick && p.kickCooldown <= 0) {
      kick(p);
    }
  } else {
    // INTELIGÊNCIA ARTIFICIAL
    const target = p.team === 0
      ? ball.x - 35
      : ball.x + 35;

    const difference = target - p.x;

    p.vx = Math.abs(difference) > 15
      ? Math.sign(difference) * 3.4
      : 0;

    if (p.vx !== 0) {
      p.direction = Math.sign(p.vx);
    }

    if (ball.y < p.y - 25 && p.grounded) {
      p.vy = -11;
      p.grounded = false;
    }

    if (
      Math.hypot(ball.x - p.x, ball.y - p.y) < 65 &&
      p.kickCooldown <= 0
    ) {
      kick(p);
    }
  }

  p.x += p.vx;

  p.vy += 0.55;
  p.y += p.vy;

  if (p.y + p.r >= ground) {
    p.y = ground - p.r;
    p.vy = 0;
    p.grounded = true;
  } else {
    p.grounded = false;
  }

  p.x = Math.max(25, Math.min(W - 25, p.x));

  if (p.kickCooldown > 0) {
    p.kickCooldown--;
  }
}

// CHUTE
function kick(p) {
  const distance = Math.hypot(
    ball.x - p.x,
    ball.y - p.y
  );

  if (distance < 72) {
    const direction = p.team === 0 ? 1 : -1;

    ball.vx = direction * 10;
    ball.vy = -5;

    p.kickCooldown = 25;
  }
}

// FÍSICA DA BOLA
function updateBall() {
  ball.x += ball.vx;
  ball.y += ball.vy;

  ball.vy += 0.42;
  ball.vx *= 0.992;

  // Chão
  if (ball.y + ball.r >= ground) {
    ball.y = ground - ball.r;
    ball.vy *= -0.72;

    if (Math.abs(ball.vy) < 1) {
      ball.vy = 0;
    }
  }

  // Teto
  if (ball.y - ball.r <= 0) {
    ball.y = ball.r;
    ball.vy *= -0.7;
  }

  // Parede esquerda e gol
  if (ball.x - ball.r < 0) {
    if (ball.y > ground - goal.height) {
      goalScored(1);
      return;
    }

    ball.x = ball.r;
    ball.vx *= -0.7;
  }

  // Parede direita e gol
  if (ball.x + ball.r > W) {
    if (ball.y > ground - goal.height) {
      goalScored(0);
      return;
    }

    ball.x = W - ball.r;
    ball.vx *= -0.7;
  }

  // Colisão com jogadores
  players.forEach(p => {
    const dx = ball.x - p.x;
    const dy = ball.y - p.y;
    const distance = Math.hypot(dx, dy);
    const minimum = ball.r + p.r;

    if (distance < minimum && distance > 0) {
      const nx = dx / distance;
      const ny = dy / distance;

      const overlap = minimum - distance;

      ball.x += nx * overlap;
      ball.y += ny * overlap;

      ball.vx += nx * 3.5 + p.vx * 0.5;
      ball.vy += ny * 3.5;
    }
  });

  ball.vx = Math.max(-13, Math.min(13, ball.vx));
  ball.vy = Math.max(-14, Math.min(14, ball.vy));
}

// CAMPO
function drawField() {
  ctx.clearRect(0, 0, W, H);

  ctx.fillStyle = "#8edaff";
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = "#43b94f";
  ctx.fillRect(0, ground, W, H - ground);

  for (let i = 0; i < W; i += 90) {
    ctx.fillStyle = i % 180 === 0 ? "#3eae49" : "#49c453";
    ctx.fillRect(i, ground, 90, H - ground);
  }

  ctx.strokeStyle = "white";
  ctx.lineWidth = 3;

  // Linha central
  ctx.beginPath();
  ctx.moveTo(W / 2, ground);
  ctx.lineTo(W / 2, H);
  ctx.stroke();

  // Círculo central
  ctx.beginPath();
  ctx.arc(W / 2, ground + 28, 48, 0, Math.PI * 2);
  ctx.stroke();

  // Áreas
  ctx.strokeRect(0, ground - 100, 100, 100);
  ctx.strokeRect(W - 100, ground - 100, 100, 100);

  // Gols
  ctx.fillStyle = "#e8f2ff";
  ctx.fillRect(0, ground - goal.height, goal.width, goal.height);
  ctx.fillRect(W - goal.width, ground - goal.height, goal.width, goal.height);

  ctx.strokeStyle = "#fff";
  ctx.lineWidth = 4;

  ctx.strokeRect(0, ground - goal.height, goal.width, goal.height);
  ctx.strokeRect(W - goal.width, ground - goal.height, goal.width, goal.height);
}

// JOGADORES
function drawPlayer(p) {
  ctx.save();

  // Sombra
  ctx.fillStyle = "#0003";
  ctx.beginPath();
  ctx.ellipse(p.x, ground - 3, 25, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // Corpo
  ctx.fillStyle = p.color;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 3;
  ctx.stroke();

  // Olhos
  ctx.fillStyle = "white";
  ctx.beginPath();
  ctx.arc(p.x + p.direction * 9, p.y - 5, 7, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#111";
  ctx.beginPath();
  ctx.arc(p.x + p.direction * 11, p.y - 5, 3, 0, Math.PI * 2);
  ctx.fill();

  // Nome
  ctx.fillStyle = "white";
  ctx.font = "bold 12px Arial";
  ctx.textAlign = "center";
  ctx.fillText(p.name, p.x, p.y - 35);

  ctx.restore();
}

// BOLA
function drawBall() {
  ctx.save();

  ctx.shadowColor = "#0006";
  ctx.shadowBlur = 8;

  ctx.fillStyle = "white";
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#202020";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = "#222";
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

// DESENHO GERAL
function draw() {
  drawField();

  players.forEach(drawPlayer);

  drawBall();
}

// LOOP PRINCIPAL
function loop() {
  if (!playing || paused || finished) return;

  readKeyboard();

  players.forEach(movePlayer);

  updateBall();

  draw();

  if (playing && !paused && !finished) {
    animation = requestAnimationFrame(loop);
  }
}

// LIMPAR CONTROLES AO SAIR DA PÁGINA
window.addEventListener("blur", resetInputs);

// INICIALIZAÇÃO
setControl("arrows");
drawField();
