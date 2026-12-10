// Snake: eat food to grow, don't hit the walls or yourself.

const GRID_SIZE = 20;      // cells per side
const CELL_SIZE = 20;      // pixels per cell
const TICK_MS = 110;       // time between moves
const BEST_KEY = "snake-best-score";

const DIRECTIONS = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

const KEY_TO_DIRECTION = {
  ArrowUp: "up", w: "up", W: "up",
  ArrowDown: "down", s: "down", S: "down",
  ArrowLeft: "left", a: "left", A: "left",
  ArrowRight: "right", d: "right", D: "right",
};

function createInitialState() {
  const mid = Math.floor(GRID_SIZE / 2);
  const snake = [
    { x: mid, y: mid },
    { x: mid - 1, y: mid },
    { x: mid - 2, y: mid },
  ];
  return {
    snake,
    direction: DIRECTIONS.right,
    nextDirection: DIRECTIONS.right,
    food: placeFood(snake),
    score: 0,
    paused: false,
    gameOver: false,
  };
}

function placeFood(snake) {
  const free = [];
  for (let x = 0; x < GRID_SIZE; x++) {
    for (let y = 0; y < GRID_SIZE; y++) {
      if (!snake.some((part) => part.x === x && part.y === y)) {
        free.push({ x, y });
      }
    }
  }
  return free.length ? free[Math.floor(Math.random() * free.length)] : null;
}

function isOpposite(a, b) {
  return a.x === -b.x && a.y === -b.y;
}

function changeDirection(state, name) {
  const wanted = DIRECTIONS[name];
  if (wanted && !isOpposite(wanted, state.direction)) {
    state.nextDirection = wanted;
  }
}

function hitsWall(cell) {
  return cell.x < 0 || cell.y < 0 || cell.x >= GRID_SIZE || cell.y >= GRID_SIZE;
}

function hitsSelf(cell, snake) {
  // The tail moves away this tick, so it doesn't count.
  return snake.slice(0, -1).some((part) => part.x === cell.x && part.y === cell.y);
}

function step(state) {
  if (state.paused || state.gameOver) return state;

  state.direction = state.nextDirection;
  const head = state.snake[0];
  const newHead = { x: head.x + state.direction.x, y: head.y + state.direction.y };

  const eating = state.food && newHead.x === state.food.x && newHead.y === state.food.y;
  if (hitsWall(newHead) || (!eating && hitsSelf(newHead, state.snake))) {
    state.gameOver = true;
    return state;
  }

  state.snake.unshift(newHead);
  if (eating) {
    state.score += 1;
    state.food = placeFood(state.snake);
    if (!state.food) state.gameOver = true; // board full: you win
  } else {
    state.snake.pop();
  }
  return state;
}

function drawCell(ctx, cell, color, inset) {
  ctx.fillStyle = color;
  ctx.fillRect(
    cell.x * CELL_SIZE + inset,
    cell.y * CELL_SIZE + inset,
    CELL_SIZE - inset * 2,
    CELL_SIZE - inset * 2
  );
}

function drawMessage(ctx, title, subtitle) {
  const size = GRID_SIZE * CELL_SIZE;
  ctx.fillStyle = "rgba(0, 0, 0, 0.6)";
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = "#e8eaed";
  ctx.textAlign = "center";
  ctx.font = "bold 28px system-ui, sans-serif";
  ctx.fillText(title, size / 2, size / 2 - 8);
  ctx.font = "16px system-ui, sans-serif";
  ctx.fillText(subtitle, size / 2, size / 2 + 22);
}

function render(ctx, state) {
  ctx.clearRect(0, 0, GRID_SIZE * CELL_SIZE, GRID_SIZE * CELL_SIZE);
  if (state.food) drawCell(ctx, state.food, "#ff5c5c", 3);
  state.snake.forEach((part, i) => drawCell(ctx, part, i === 0 ? "#7ee787" : "#3fb950", 1));

  if (state.gameOver) {
    const won = !state.food;
    drawMessage(ctx, won ? "You win!" : "Game over", "Press Enter to play again");
  } else if (state.paused) {
    drawMessage(ctx, "Paused", "Press Space to continue");
  }
}

function loadBest() {
  return Number(localStorage.getItem(BEST_KEY)) || 0;
}

function saveBest(score) {
  localStorage.setItem(BEST_KEY, String(score));
}

function startGame() {
  const canvas = document.getElementById("board");
  const ctx = canvas.getContext("2d");
  const scoreEl = document.getElementById("score");
  const bestEl = document.getElementById("best");

  let state = createInitialState();
  let best = loadBest();
  bestEl.textContent = best;

  document.addEventListener("keydown", (event) => {
    const name = KEY_TO_DIRECTION[event.key];
    if (name) {
      event.preventDefault();
      changeDirection(state, name);
    } else if (event.key === " ") {
      event.preventDefault();
      if (!state.gameOver) state.paused = !state.paused;
    } else if (event.key === "Enter" && state.gameOver) {
      state = createInitialState();
    }
    render(ctx, state);
  });

  setInterval(() => {
    step(state);
    scoreEl.textContent = state.score;
    if (state.score > best) {
      best = state.score;
      bestEl.textContent = best;
      saveBest(best);
    }
    render(ctx, state);
  }, TICK_MS);

  render(ctx, state);
}

startGame();
