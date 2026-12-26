// A 32x32 LED panel visitors can paint on, after the python_led_ui project.
// The page works without it: the panel stays hidden if this script doesn't run.
(() => {
  const root = document.querySelector(".led");
  const canvas = root?.querySelector("canvas");
  const ctx = canvas?.getContext("2d");
  if (!ctx) return;

  const N = 32;
  const OFF = "#1d2321";
  const AMBER = "#ffb52e";
  const GREEN = "#3ddc97";
  const LETTERS = {
    H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
    E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
    L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
    O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  };
  // Height of the monitoring trace in each column, as a row number.
  const TRACE = [23, 23, 23, 23, 23, 22, 21, 22, 23, 23, 24, 18, 14, 20, 28, 25,
                 23, 23, 23, 22, 21, 21, 22, 23, 23, 23, 23, 23, 23, 23, 23, 23];

  let cells = [];
  let colour = AMBER;
  let cursor = null; // keyboard position
  let timer = 0;

  const set = (x, y, c) => {
    if (x >= 0 && y >= 0 && x < N && y < N) cells[y * N + x] = c;
  };

  function draw() {
    const size = canvas.width / N;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (let i = 0; i < N * N; i++) {
      ctx.fillStyle = cells[i] || OFF;
      ctx.beginPath();
      ctx.arc((i % N + 0.5) * size, (Math.floor(i / N) + 0.5) * size, size * 0.38, 0, 7);
      ctx.fill();
    }
    if (cursor) {
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = size * 0.15;
      ctx.strokeRect(cursor.x * size, cursor.y * size, size, size);
    }
  }

  function traceColumn(x) {
    const from = TRACE[Math.max(0, x - 1)];
    const to = TRACE[x];
    const step = Math.sign(to - from);
    for (let y = to; y !== from; y -= step) set(x, y, GREEN);
    set(x, to, GREEN);
  }

  function reset() {
    clearInterval(timer);
    cells = new Array(N * N).fill(null);
    [..."HELLO"].forEach((letter, i) =>
      LETTERS[letter].forEach((row, y) =>
        [...row].forEach((bit, x) => bit === "1" && set(1 + i * 6 + x, 3 + y, AMBER))));
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      for (let x = 0; x < N; x++) traceColumn(x);
    } else {
      let x = 0;
      timer = setInterval(() => {
        traceColumn(x++);
        draw();
        if (x === N) clearInterval(timer);
      }, 45);
    }
    draw();
  }

  function resize() {
    canvas.width = canvas.height = Math.round(canvas.clientWidth * (window.devicePixelRatio || 1));
    draw();
  }

  // Painting. Vertical swipes still scroll the page on a phone, and a swipe
  // that turns into a scroll is undone.
  let stroke = null;
  const cellAt = (e) => {
    const box = canvas.getBoundingClientRect();
    return {
      x: Math.floor((e.clientX - box.left) / box.width * N),
      y: Math.floor((e.clientY - box.top) / box.height * N),
    };
  };
  const paintLine = (a, b) => {
    const steps = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y), 1);
    for (let i = 0; i <= steps; i++) {
      set(Math.round(a.x + (b.x - a.x) * i / steps), Math.round(a.y + (b.y - a.y) * i / steps), colour);
    }
    draw();
  };
  canvas.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    cursor = null;
    stroke = { last: cellAt(e), before: cells.slice() };
    canvas.setPointerCapture(e.pointerId);
    paintLine(stroke.last, stroke.last);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!stroke) return;
    const next = cellAt(e);
    paintLine(stroke.last, next);
    stroke.last = next;
  });
  canvas.addEventListener("pointerup", () => { stroke = null; });
  canvas.addEventListener("pointercancel", () => {
    if (!stroke) return;
    cells = stroke.before;
    stroke = null;
    draw();
  });

  canvas.addEventListener("keydown", (e) => {
    const move = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!move && e.key !== " " && e.key !== "Enter") return;
    e.preventDefault();
    cursor ??= { x: 16, y: 16 };
    if (move) {
      cursor.x = Math.min(N - 1, Math.max(0, cursor.x + move[0]));
      cursor.y = Math.min(N - 1, Math.max(0, cursor.y + move[1]));
    } else {
      set(cursor.x, cursor.y, colour);
    }
    draw();
  });
  canvas.addEventListener("blur", () => { cursor = null; draw(); });

  const swatches = [...root.querySelectorAll(".swatch")];
  swatches.forEach((button) => button.addEventListener("click", () => {
    colour = button.dataset.colour || null;
    swatches.forEach((s) => s.setAttribute("aria-pressed", String(s === button)));
  }));
  root.querySelector(".reset").addEventListener("click", reset);

  root.hidden = false;
  reset();
  resize();
  new ResizeObserver(resize).observe(canvas);
})();
