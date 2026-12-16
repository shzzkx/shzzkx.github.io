// Uses el() and piecePath() from script.js
(() => {
  const svg = document.getElementById("puzzle");
  const CELL = 100;

  // Empty spaces in the jigsaw, as [row, column]
  const GAPS = [[1, 2], [2, 4], [3, 2]];

  // Tabs and sockets for one cell, matched to its neighbours
  const flip = (r, c) => ((r + c) % 2 ? 1 : -1);
  const sides = (r, c) => [flip(r, c), -flip(r, c), flip(r, c), -flip(r, c)];

  // Fade the background from invisible (left) to solid (right)
  const defs = el("defs", {});
  const gradient = el("linearGradient", {
    id: "fade-gradient", gradientUnits: "userSpaceOnUse", x1: 0, y1: 0, x2: 260, y2: 0,
  });
  gradient.append(
    el("stop", { offset: 0, "stop-color": "black" }),
    el("stop", { offset: 1, "stop-color": "white" })
  );
  const area = { x: -100, y: -300, width: 1200, height: 1100 };
  const mask = el("mask", { id: "fade", maskUnits: "userSpaceOnUse", ...area });
  mask.appendChild(el("rect", { ...area, fill: "url(#fade-gradient)" }));
  defs.append(gradient, mask);

  const board = el("g", { mask: "url(#fade)", "aria-hidden": "true" });

  // Draw extra rows and columns so the puzzle runs off the edges
  for (let r = -2; r <= 6; r++) {
    for (let c = 0; c <= 8; c++) {
      if (GAPS.some(([gr, gc]) => gr === r && gc === c)) continue;
      board.appendChild(el("path", {
        class: "board-cell",
        d: piecePath(c * CELL, r * CELL, CELL, CELL, ...sides(r, c)),
      }));
    }
  }

  svg.append(defs, board);
})();