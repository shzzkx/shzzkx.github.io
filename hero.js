// Uses el() from script.js
(() => {
  const svg = document.getElementById("puzzle");
  const hero = svg.closest(".hero");
  const CELL = 100;   // one puzzle piece
  const SEED = 12;    // change for a different mix of knobs
  const SNAP = 35;    // how close (in puzzle units) a drop must be to snap
  const AUTO_FLIP_MS = 7000; // photo auto-advance delay in milliseconds (1000 = 1 second)

  const phone = window.matchMedia("(max-width: 860px)").matches;
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const time = (ms) => (calm ? 0 : ms);

  // To add a photo, put its path in src, e.g. { src: "images/paint.jpg", caption: "my first canvas" }
  const photos = () => [1, 2, 3].map((n) => ({ src: "", caption: `caption ${n}` }));

  // sides = [top, right, bottom, left]; 1 = knob, -1 = hole
  // start = distance from the slot, in pieces. x: + is right, - is left. y: + is below, - is above
  // angle = starting tilt in degrees. + is clockwise, - is counter-clockwise
  const PIECES = [
    /* key/name: PIECE_NAME, at: [Y_POS, X_POS], sides: [TOP_KNOB, RIGHT_KNOB, BOTTOM_KNOB, LEFT_KNOB] (1 for knob, -1 for hole) */
    /* Change label: {y: OFFSET} to adjust text in moveable pieces; same for x */
    { key: "hobbies", name: "Hobbies", at: [2, 1], sides: [1, 1, -1, -1], color: "var(--s)",
      start: { x: -0.95, y: -0.15 },  // Hobbies position: change x (left/right) and y (up/down)
      angle: -22,                    // Hobbies tilt
      label: { x: 12, y: -20, gap: 16, lines: 12, size: 18, hintSize: 10, hint: ["drag me into", "place!"],
        titleX: -12,                // extra shift for the title only
        placed: { x: 1, y: 0 }
      },  // title offset once the piece is in its slot
      /*For copy, smaller top = higher, smaller left = more to the left */
      copy: {
        top: "50%", left: "50%", width: "46%",              // moves/resizes title and body together
        title: { x: 0, y: -29, size: "clamp(1.4rem, 2.8vw, 2.4rem)" },
        body:  { x: 15, y: -29, size: "clamp(0.8rem, 1.2vw, 1rem)", width: "95%" },
      },
      note: "some of my hobbies", text: "Outside of engineering, I enjoy reading novels, especially modern classics. I also bike and play soccer in the summer.", 
    photos: [
      { src: "images/header/reading.jpg", caption: "local library" },
      { src: "images/header/biking.jpg", caption: "biking route" },
      { src: "images/header/soccer-field.jpg", caption: "afternoon match" },
    ], },
    { key: "art", name: "Art", at: [3, 4], sides: [1, -1, -1, 1], color: "var(--e)",
      start: { x: -0.8, y: -0.7 },   // Art position: change x (left/right) and y (up/down)
      angle: 16,                     // Art tilt
      label: { x: -12, y: -15, gap: 16, lines: 12, size: 18, hintSize: 10, hint: ["drag me into", "place!"],
        titleX: 0,
        placed: { x: 2, y: 10 }
      },
      copy: {
        top: "50%", left: "50%", width: "46%",              // moves/resizes title and body together
        title: { x: 0, y: -25, size: "clamp(1.4rem, 2.8vw, 2.4rem)" },
        body:  { x: 0, y: -25, size: "clamp(0.8rem, 1.2vw, 1rem)", width: "100%" },
      },
      note: "some art I've made", text: "I like making pipe cleaner flowers, drawing, and building structures from popsicle sticks.", 
      photos: [
        { src: "images/header/flowers.jpg", caption: "flower collection" },
        { src: "images/header/drawings.jpg", caption: "drawings" },
        { src: "images/header/ferris-wheel.jpg", caption: "ferris wheel" },
      ], },
    { key: "mentoring", name: "Mentoring", at: [4, 2], sides: [1, 1, -1, 1], color: "var(--m)",
      start: { x: -0.9, y: 0.25 },  // Mentoring position: change x (left/right) and y (up/down)
      angle: -11,                    // Mentoring tilt
      label: { x: 0, y: -16, gap: 16, lines: 12, size: 17, hintSize: 10, hint: ["drag me into", "place!"],
        titleX: 0,
        placed: { x: 0, y: 10 }
      },
      copy: {
        top: "50%", left: "50%", width: "46%",              // moves/resizes title and body together
        title: { x: 0, y: -38, size: "clamp(1.4rem, 2.8vw, 2.4rem)" },
        body:  { x: 0, y: -35, size: "clamp(0.8rem, 1.2vw, 1rem)", width: "100%" },
      },
      note: "team robot photos", text: "I've mentored FIRST LEGO League robotics teams for the last two years. It's very fun to help students start on the same journey I'm now on myself.", 
      photos: [
        { src: "images/header/robot.jpg", caption: "my team's robot" },
        { src: "images/header/robotic-claw.jpg", caption: "my team's robotic claw project" },
      ], },
  ];

  // ---------- Jigsaw shapes ----------
  let state = SEED;
  const random = () => (state = (state * 16807) % 2147483647) / 2147483647;

  const forced = new Map();
  PIECES.forEach(({ at: [r, c], sides: [t, rt, b, l] }) => {
    forced.set(`h,${r},${c}`, t);
    forced.set(`h,${r + 1},${c}`, -b);
    forced.set(`v,${r},${c + 1}`, rt);
    forced.set(`v,${r},${c}`, -l);
  });

  const KNOB = [
    [0, 0], [0.12, 0], [0.25, 0], [0.37, 0], [0.44, 0], [0.44, 0.05], [0.41, 0.11],
    [0.36, 0.18], [0.39, 0.26], [0.5, 0.26], [0.61, 0.26], [0.64, 0.18], [0.59, 0.11],
    [0.56, 0.05], [0.56, 0], [0.63, 0], [0.75, 0], [0.88, 0], [1, 0],
  ];

  const edges = new Map();
  const edge = (type, r, c) => {
    const id = `${type},${r},${c}`;
    if (!edges.has(id)) {
      const sign = forced.get(id) ?? (random() > 0.5 ? 1 : -1);
      edges.set(id, KNOB.map(([u, v]) => type === "h"
        ? [(c + u) * CELL, (r - v * sign) * CELL]
        : [(c + v * sign) * CELL, (r + u) * CELL]));
    }
    return edges.get(id);
  };

  const cellPath = (r, c) => {
    const loop = [edge("h", r, c), edge("v", r, c + 1),
      [...edge("h", r + 1, c)].reverse(), [...edge("v", r, c)].reverse()];
    let d = `M${loop[0][0]}`;
    loop.forEach((p) => {
      for (let i = 1; i < p.length; i += 3) d += ` C${p[i]} ${p[i + 1]} ${p[i + 2]}`;
    });
    return d + " Z";
  };

  // ---------- Background ----------
  const defs = el("defs", {});
  const gradient = el("linearGradient", {
    id: "fade-gradient", gradientUnits: "userSpaceOnUse",
    x1: -200, y1: 0, x2: 220, y2: 0, // x1: where fade starts, x2: where fade ends, change to adjust gradient
  });
  gradient.append(el("stop", { offset: 0, "stop-color": "black" }), el("stop", { offset: 1, "stop-color": "white" }));
  const area = { x: -900, y: -300, width: 2100, height: 1400 };
  const mask = el("mask", { id: "fade", maskUnits: "userSpaceOnUse", ...area });
  mask.appendChild(el("rect", { ...area, fill: "url(#fade-gradient)" }));
  defs.append(gradient, mask);

  const board = el("g", { mask: "url(#fade)", "aria-hidden": "true" });
  for (let r = -2; r <= 8; r++) {
    for (let c = -8; c <= 8; c++) {
      if (PIECES.some((p) => p.at[0] === r && p.at[1] === c)) continue;
      board.appendChild(el("path", { class: "board-cell", d: cellPath(r, c) }));
    }
  }
  svg.append(defs, board);

  // ---------- Page elements ----------
  const make = (tag, cls, parent, text) => {
    const node = document.createElement(tag);
    node.className = cls;
    if (text) node.textContent = text;
    if (tag === "button") node.type = "button";
    parent.appendChild(node);
    return node;
  };

  const text = hero.querySelector(".hero-text");
  const resume = text.querySelector(".resume-btn");
  const buttons = make("div", "hero-buttons", text);
  buttons.appendChild(resume);
  const openBtn = make("button", "resume-btn open-puzzle", buttons, "Open the puzzle");

  const wrap = make("div", "hero-board", hero);
  wrap.appendChild(svg);
  const puzzleBack = make("button", "hero-small puzzle-back", wrap, "← Back");
  const reset = make("button", "hero-small puzzle-reset", wrap, "Reset puzzle");
  if (phone) {
    // Frame the view around all slots and loose pieces, so they're always centred
    const PAD = 85; // space around the outer pieces: smaller = bigger puzzle
    const spots = PIECES.flatMap(({ at: [r, c], start }) => {
      const x = (c + 0.5) * CELL;
      const y = (r + 0.5) * CELL;
      return [[x, y], [x + start.x * CELL, y + start.y * CELL]];
    });
    const xs = spots.map((s) => s[0]);
    const ys = spots.map((s) => s[1]);
    const left = Math.min(...xs) - PAD;
    const top = Math.min(...ys) - PAD;
    svg.setAttribute("viewBox",
      `${left} ${top} ${Math.max(...xs) + PAD - left} ${Math.max(...ys) + PAD - top}`);
  }
  if (!phone) {
    const [row, col] = PIECES[0].at; // Hobbies' slot anchors the view
    // Raise 580 to shift the puzzle right, or 82 to shift it down
    svg.setAttribute("viewBox", `${col * CELL - 580} ${row * CELL - 82} 1118 448`);
  }

  // ---------- Memory (lasts until the tab closes) ----------
  let saved = [];
  try { saved = JSON.parse(sessionStorage.getItem("puzzle")) || []; } catch (e) {}
  const save = () => {
    try {
      sessionStorage.setItem("puzzle", JSON.stringify(PIECES.filter((p) => p.placed).map((p) => p.key)));
    } catch (e) {}
  };

  // ---------- Loose pieces ----------
  const draw = (p) =>
    p.group.setAttribute("transform", `translate(${p.x} ${p.y}) rotate(${p.tilt} ${p.cx} ${p.cy})`);

  // The piece straightens as it gets closer to its slot
  const move = (p, x, y) => {
    p.x = x;
    p.y = y;
    p.tilt = p.angle * Math.min(1, Math.hypot(x, y) / p.far);
    draw(p);
  };

  const setPlaced = (p, on) => {
    p.placed = on;
    p.group.classList.toggle("placed", on);
    p.group.setAttribute("aria-label", on ? `Open ${p.name}` : `${p.name} puzzle piece`);
    const { x, y } = p.label.placed;
    p.title.setAttribute("transform", on ? `translate(${x} ${y})` : "");
    move(p, on ? 0 : p.start.x * CELL, on ? 0 : p.start.y * CELL);
    save();
  };

  // Glide into the slot, then open the topic
  const place = (p) => {
    const { x, y } = p;
    const length = time(500);
    const began = performance.now();
    p.busy = true;
    const step = (now) => {
      const t = length ? Math.max(0, Math.min(1, (now - began) / length)) : 1;
      const left = (1 - t) ** 3;
      move(p, x * left, y * left);
      if (t < 1) return requestAnimationFrame(step);
      p.busy = false;
      setPlaced(p, true);
      setTimeout(() => openTopic(p), time(250));
    };
    requestAnimationFrame(step);
  };

  const toSvg = (x, y) => new DOMPoint(x, y).matrixTransform(svg.getScreenCTM().inverse());

  PIECES.forEach((p) => {
    const [r, c] = p.at;
    p.d = cellPath(r, c);
    p.cx = (c + 0.5) * CELL;
    p.cy = (r + 0.5) * CELL;
    p.far = Math.hypot(p.start.x, p.start.y) * CELL;
    p.fill = p.color;

    const gap = el("path", { class: "gap", d: p.d, "aria-hidden": "true" });
    gap.style.stroke = p.color;
    svg.appendChild(gap);
    p.gap = gap;
  });

  PIECES.forEach((p) => {
    p.group = el("g", { class: "loose", role: "button" });
    p.inner = el("g", {});
    const shape = el("path", { d: p.d });
    shape.style.fill = p.fill;
    // Text position comes from each piece's "label" settings in PIECES
    const { x, y, gap, lines, size, hintSize, hint, titleX } = p.label;
    const line = (words, dx, dy, cls, fontSize) => {
      const t = el("text", { x: p.cx + x + dx, y: p.cy + dy, class: cls });
      t.textContent = words;
      t.style.fontSize = `${fontSize}px`;
      return t;
    };
    p.title = line(p.name, titleX, y, "loose-name", size);
    p.inner.append(
      shape,
      p.title,
      ...hint.map((words, i) => line(words, 0, y + gap + i * lines, "loose-hint", hintSize))
    );
    p.group.appendChild(p.inner);
    svg.appendChild(p.group);
    p.shape = shape;
    setPlaced(p, saved.includes(p.key));

    let grab = null;
    p.group.addEventListener("touchstart", (e) => e.preventDefault(), { passive: false });
    p.group.addEventListener("pointerdown", (e) => {
      if (p.busy || e.button) return;
      e.preventDefault();
      svg.appendChild(p.group); // draw on top
      p.group.setPointerCapture(e.pointerId);
      const at = toSvg(e.clientX, e.clientY);
      grab = { dx: at.x - p.x, dy: at.y - p.y, sx: e.clientX, sy: e.clientY, moved: false };
    });
    p.group.addEventListener("pointermove", (e) => {
      if (!grab || p.placed) return;
      if (Math.hypot(e.clientX - grab.sx, e.clientY - grab.sy) > 6) grab.moved = true;
      if (!grab.moved) return;
      p.gap.classList.add("show");
      // Keep the piece inside the hero
      const box = hero.getBoundingClientRect();
      const min = toSvg(box.left + 40, box.top + 40);
      const max = toSvg(box.right - 40, box.bottom - 40);
      const at = toSvg(e.clientX, e.clientY);
      const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
      move(p,
        clamp(at.x - grab.dx, min.x - p.cx, max.x - p.cx),
        clamp(at.y - grab.dy, min.y - p.cy, max.y - p.cy));
    });
    p.group.addEventListener("pointerup", () => {
      if (!grab) return;
      const { moved } = grab;
      grab = null;
      p.gap.classList.remove("show");
      if (p.placed) return openTopic(p);
      if (!moved || Math.hypot(p.x, p.y) < SNAP) place(p);
    });
    p.group.addEventListener("pointercancel", () => {
      grab = null;
      p.gap.classList.remove("show");
    });
  });

  reset.addEventListener("click", () => PIECES.forEach((p) => !p.busy && setPlaced(p, false)));

  // Wiggle Hobbies once, when the puzzle is first seen
  /*let wiggled = false;
  const wiggle = () => {
    if (wiggled || PIECES[0].placed) return;
    wiggled = true;
    PIECES[0].inner.classList.add("wiggle");
  };*/

  // ---------- Expanded view ----------
  const topic = make("div", "topic", hero);
  topic.hidden = true;
  const bg = make("div", "topic-bg", topic);
  const big = make("div", "topic-piece", topic);
  const media = make("div", "topic-media", topic);
  const back = make("button", "hero-small topic-back", topic, "Back");
  let current = null;
  let timer = null;

  const POSES = ["translate(0, 0) rotate(-2deg)", "translate(34px, -22px) rotate(7deg)", "translate(-32px, -14px) rotate(-9deg)"];

  const buildStack = (p) => {
    media.innerHTML = `<p class="topic-note"></p>
      <svg class="topic-arrows" viewBox="0 0 320 36" aria-hidden="true">
        <path d="M70 8Q30 8 30 32M23 24L30 33L36 25M250 8Q290 8 290 32M284 25L290 33L297 24"/></svg>`;
    media.querySelector(".topic-note").textContent = p.note;
    const stack = make("div", "stack", media);
    let cards = p.photos.map((photo) => {
      const card = make("figure", "photo", stack);
      if (photo.src) {
        const img = make("img", "photo-img", card);
        img.src = photo.src;
        img.alt = photo.caption;
      } else {
        make("div", "photo-img", card, "photo").style.background = p.fill;
      }
      make("figcaption", "", card, photo.caption);
      return card;
    });
    cards.forEach((card, i) => (card.pose = POSES[i % POSES.length]));
    const arrange = () => cards.forEach((card, i) => {
      card.style.zIndex = cards.length - i;
      card.style.transform = card.pose;
    });
    let flipping = false;
    const restart = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        const hovering = window.matchMedia("(hover: hover)").matches && cards[0].matches(":hover");
        if (!hovering) flip(); // a hovered photo waits for a click
      }, AUTO_FLIP_MS);
    };
    const flip = () => {
      if (flipping) return;
      flipping = true;
      clearTimeout(timer);
      const front = cards[0];
      cards = [...cards.slice(1), front];
      front.animate(
        [{ transform: front.pose }, { transform: "translate(105%, 0) rotate(12deg)" }, { transform: front.pose }],
        { duration: time(600), easing: "ease-in-out" });
      setTimeout(() => {
        arrange();
        flipping = false;
        restart();
      }, time(300));
    };
    cards.forEach((card) => {
      card.addEventListener("click", flip);
      card.addEventListener("pointerleave", restart);
    });
    arrange();
    restart();
  };

  // Where the big piece has to start so it lines up with the small one
  const fromSlot = (p) => {
    const a = p.shape.getBoundingClientRect();
    return () => {
      const b = big.querySelector("path").getBoundingClientRect();
      const box = big.getBoundingClientRect();
      const x = b.left + b.width / 2;
      const y = b.top + b.height / 2;
      big.style.transformOrigin = `${x - box.left}px ${y - box.top}px`;
      return `translate(${a.left + a.width / 2 - x}px, ${a.top + a.height / 2 - y}px) scale(${a.width / b.width})`;
    };
  };

  // ---------- Text wraps around the piece's holes ----------
  const HOLE_DEPTH = 13;  // how far a hole's centre sits inside the piece edge
  const HOLE_R = 15;      // hole radius, in piece units (a piece is 100 wide)
  const HOLE_GAP = 5;     // breathing room between text and hole: raise it to push text further away

  const wrapCopy = (p) => {
    const body = big.querySelector(".topic-copy p");
    if (!body) return;
    body.querySelectorAll(".wrap-float").forEach((f) => f.remove());
    body.style.paddingTop = "0px";
    body.style.fontSize = p.copy.body.size;

    // Work out each hole's centre on screen
    const art = big.querySelector("svg").getBoundingClientRect();
    const k = art.width / 156;                       // screen pixels per piece unit
    const left = art.left + 28 * k;
    const top = art.top + 28 * k;
    const R = (HOLE_R + HOLE_GAP) * k;
    const D = HOLE_DEPTH * k;
    const centres = {
      top: [left + 50 * k, top + D],
      right: [left + 100 * k - D, top + 50 * k],
      bottom: [left + 50 * k, top + 100 * k - D],
      left: [left + D, top + 50 * k],
    };
    const has = (i) => p.sides[i] === -1;            // sides = [top, right, bottom, left]

    // A hole at the top pushes the text down
    if (has(0)) {
      const gap = centres.top[1] + R - body.getBoundingClientRect().top;
      if (gap > 0) body.style.paddingTop = `${gap}px`;
    }

    // Holes at the sides: the text flows around a circle
    const b = body.getBoundingClientRect();
    const textTop = b.top + parseFloat(body.style.paddingTop);
    [[3, "left"], [1, "right"]].forEach(([i, dir]) => {
      if (!has(i)) return;
      const [X, Y] = centres[dir];
      if (Y + R < textTop || Y - R > b.bottom + 60) return;
      const edge = dir === "left" ? X + R - b.left : b.right - (X - R);
      const w = Math.min(b.width, edge);
      if (w <= 0) return;
      const y0 = Math.max(0, Y - R - textTop);
      const h = Y + R - textTop - y0;
      const cx = X - (dir === "left" ? b.left : b.right - w);
      const float = document.createElement("span");
      float.className = "wrap-float";
      float.style.cssText = `display:block;float:${dir};width:${w}px;height:${h}px;margin-top:${y0}px;` +
        `shape-outside:circle(${R}px at ${cx}px ${Y - textTop - y0}px) border-box;`;
      body.prepend(float);
    });

  };
  window.addEventListener("resize", () => current && wrapCopy(current));
  if (document.fonts) document.fonts.ready.then(() => current && wrapCopy(current));

  const showTopic = (p) => {
    const measure = fromSlot(p);
    current = p;
    big.innerHTML = `<svg viewBox="${p.cx - 78} ${p.cy - 78} 156 156" aria-hidden="true"><path d="${p.d}"/></svg>
      <div class="topic-copy"><h2></h2><p></p></div>`;
    big.querySelector("path").style.fill = p.fill;
    big.querySelector("h2").textContent = p.name;
    big.querySelector("p").textContent = p.text;
    const box = big.querySelector(".topic-copy");
    const title = big.querySelector("h2");
    const body = big.querySelector("p");
    const { copy } = p;
    box.style.top = copy.top;
    box.style.left = copy.left;
    box.style.width = copy.width;
    title.style.fontSize = copy.title.size;
    title.style.transform = `translate(${copy.title.x}px, ${copy.title.y}px)`;
    body.style.fontSize = copy.body.size;
    body.style.width = copy.body.width;
    body.style.marginInline = "auto";
    body.style.transform = `translate(${copy.body.x}px, ${copy.body.y}px)`;
    buildStack(p);
    topic.hidden = false;
    hero.classList.add("viewing");
    wrapCopy(p);
    big.animate([{ transform: measure() }, { transform: "none" }], { duration: time(600), easing: "cubic-bezier(.3,.9,.3,1)" });
    [bg, media, back].forEach((n) => n.animate([{ opacity: 0 }, { opacity: 1 }], { duration: time(500) }));
    back.focus({ preventScroll: true });
  };

  const hideTopic = () => {
    const p = current;
    current = null;
    clearTimeout(timer);
    hero.classList.remove("viewing");
    const end = fromSlot(p)();
    const options = { duration: time(450), easing: "ease-in-out", fill: "forwards" };
    const anims = [big.animate([{ transform: "none" }, { transform: end }], options),
      ...[bg, media, back].map((n) => n.animate([{ opacity: 1 }, { opacity: 0 }], options))];
    anims[0].onfinish = () => {
      if (!current) topic.hidden = true;
      anims.forEach((a) => a.cancel());
    };
  };

  // ---------- Screens, back button and Escape ----------
  const setScreen = (open) => {
    if (!phone) return;
    hero.classList.toggle("puzzle-open", open);
    text.inert = open;
    wrap.inert = !open;
    if (open) setTimeout(wiggle, time(500));
  };

  const read = () => history.state?.hero || {};

  function openTopic(p) {
    if (current) return;
    history.pushState({ hero: { ...read(), topic: p.key } }, "");
    showTopic(p);
  }

  openBtn.addEventListener("click", () => {
    history.pushState({ hero: { puzzle: true } }, "");
    setScreen(true);
  });
  puzzleBack.addEventListener("click", () => history.back());
  back.addEventListener("click", () => history.back());
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && (current || read().puzzle)) history.back();
  });
  window.addEventListener("popstate", () => {
    const now = read();
    if (current && now.topic !== current.key) hideTopic();
    if (!current && now.topic) showTopic(PIECES.find((p) => p.key === now.topic));
    setScreen(Boolean(now.puzzle));
  });

  if (history.state?.hero) history.replaceState(null, "");
  setScreen(false);
  if (!phone) setTimeout(wiggle, 900);
})();
