// The page as a thing: a sheet of paper (light) or a CRT monitor (dark), seen from where
// the mouse is.
//
// The HTML stays in charge. It is turned transparent and tilted with CSS by the same
// perspective, so links, selection, typing and screen readers work as usual, and WebGL
// only paints what is underneath. Where this cannot run, the page keeps its flat look.
import { TEXELS, createRenderer, invert, readText, styleOf } from "./renderer.js";

const html = document.documentElement;
const { body } = document;
const button = document.getElementById("scene");
const textarea = document.querySelector("textarea");

const DEGREE = Math.PI / 180;
const TURN = 11 * DEGREE; // with the mouse at the left or right side
const TILT = 7 * DEGREE; // at the top or bottom
const PULL = 3; // of the spring: it takes about 3 seconds to arrive
const HOVER = matchMedia("(hover: hover)").matches;
// The view that does not move: from the front on a touch screen, and from the left with reduced motion.
const FIXED = { x: HOVER ? -1 : 0, y: 0 };
const DISTANCE = 1.5; // from the eye to the page, in widths of the page, or heights of a tall window
const STILL = matchMedia("(prefers-reduced-motion: reduce)");
const PLAIN = ["(prefers-contrast: more)", "(forced-colors: active)"].map((query) => matchMedia(query));

const canvas = document.createElement("canvas");
canvas.className = "scene-canvas";
canvas.setAttribute("aria-hidden", "true");
const renderer = createRenderer(canvas);

let ready = false;
let running = false;
let frame = 0;
let layoutChanged = true;
let inkChanged = true;
let viewChanged = true;
let runs = [];
let marks = []; // selected text
let caret = null; // the text cursor of the text area
let caretShown = true;
let blinking = 0;
let selectionChanged = false;
let dot = 2;
let screenHeight = 0; // with the bars of a mobile browser hidden, so it does not change on scroll
let sheet = { left: 0, width: 0, height: 0 };
let parts = []; // of the page, each tilted by itself
let stripe = 0;
let band = { top: 0, width: 32, height: 32 };

/* Reading the page */

const ruler = document.createElement("div");
ruler.className = "ruler";

// A copy of the text area as plain text, since its lines cannot be measured.
const mirror = document.createElement("div");
mirror.className = "mirror";
mirror.setAttribute("aria-hidden", "true");
textarea?.after(mirror);

function updateMirror() {
  if (!textarea) return;
  const { wordBreak, overflowWrap } = getComputedStyle(textarea);
  mirror.className = `mirror ${textarea.className}`;
  Object.assign(mirror.style, {
    wordBreak,
    overflowWrap,
    left: `${textarea.offsetLeft}px`,
    top: `${textarea.offsetTop}px`,
    width: `${textarea.offsetWidth}px`,
    height: `${textarea.offsetHeight}px`,
  });
  // The space at the end gives the text cursor a place there, also on an empty line.
  const copy = `${textarea.value} `;
  if (mirror.textContent !== copy) mirror.textContent = copy;
  mirror.scrollTop = textarea.scrollTop;
}

// The part of the text area that shows, with room for the text cursor before the first letter.
function mirrorClip() {
  const { left, right, top, bottom } = mirror.getBoundingClientRect();
  return { left: left - dot, right: right + dot, top, bottom };
}

const range = document.createRange();
const isPainted = (node) => node.data.trim() && !node.parentElement.closest(".skip, script, textarea, svg");

function readPage() {
  updateMirror();
  html.classList.add("measuring"); // without the tilt
  const origin = body.getBoundingClientRect();
  const rem = parseFloat(getComputedStyle(html).fontSize);
  dot = (rem * 204) / 2048;
  sheet = { left: origin.left, width: origin.width, height: origin.height };
  parts = [...body.children]
    .filter((element) => element.matches("header, main, footer"))
    .map((element) => {
      const box = element.getBoundingClientRect();
      return { element, left: box.left, top: box.top + scrollY };
    });
  runs = [];
  screenHeight = Math.max(ruler.offsetHeight, innerHeight);
  stripe = findStripe();

  const add = (run) => {
    const toDots = (value, start) => (value - start) / dot;
    runs.push({
      ...run,
      // The layout is on the grid of the dots, except for rounding by the browser.
      x: Math.round(toDots(run.left, origin.left)),
      y: Math.round(toDots(run.top, origin.top) + 9), // a letter is 9 dots above the baseline
      clip: run.clip && {
        x: toDots(run.clip.left, origin.left),
        y: toDots(run.clip.top, origin.top),
        width: (run.clip.right - run.clip.left) / dot,
        height: (run.clip.bottom - run.clip.top) / dot,
      },
    });
  };

  const walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!isPainted(node)) continue;
    const clip = mirror.contains(node) ? mirrorClip() : null;
    readText(node, clip ? (run) => add({ ...run, clip }) : add);
  }

  // Markers of lists and lines under links are not in the text.
  for (const item of body.querySelectorAll(".prose li")) {
    const box = item.getBoundingClientRect();
    const siblings = [...item.parentElement.children];
    const marker = item.parentElement.matches("ol") ? `${siblings.indexOf(item) + 1}. ` : "- ";
    add({
      ...styleOf(item),
      text: marker,
      left: box.left - marker.length * 6 * dot,
      top: box.top + 2 * dot,
    });
  }
  for (const element of body.querySelectorAll("a:not(.skip), button")) {
    const line = getComputedStyle(element, "::after");
    if (line.content === "none" || line.content === "normal") continue;
    const box = element.getBoundingClientRect();
    if (box.width === 0) continue;
    const left = box.left + parseFloat(line.left);
    const right = box.right - parseFloat(line.right);
    const top = box.bottom - parseFloat(line.bottom) - 12 * dot;
    add({
      ...styleOf(element),
      italic: false,
      text: "─".repeat(Math.ceil((right - left) / dot / 6)),
      left,
      top,
      clip: { left, right, top, bottom: top + 12 * dot },
    });
  }
  html.classList.remove("measuring");
}

// The text cursor is a column of dots in the gap before a letter.
function readCaret(origin) {
  const at = textarea.selectionStart;
  const text = mirror.firstChild;
  if (at !== textarea.selectionEnd || !text || at >= text.length) return null;
  range.setStart(text, at);
  range.setEnd(text, at + 1);
  const box = [...range.getClientRects()].at(-1); // the first can be the end of the line before
  const clip = mirrorClip();
  if (!box || box.top < clip.top - dot || box.bottom > clip.bottom + dot) return null; // scrolled away
  return { x: Math.round((box.left - origin.left) / dot) - 1, y: Math.round((box.top - origin.top) / dot) };
}

function blink() {
  clearInterval(blinking);
  caretShown = true;
  if (!caret || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  blinking = setInterval(() => {
    caretShown = !caretShown && document.hasFocus();
    inkChanged = true;
    request();
  }, 530);
}

// The selected text, as boxes of whole lines, in dots.
function readSelection() {
  marks = [];
  caret = null;
  const mark = (node, start, end, clip) => {
    if (start >= end) return;
    range.setStart(node, start);
    range.setEnd(node, end);
    for (const box of range.getClientRects()) {
      const x = Math.round((box.left - origin.left) / dot);
      const right = Math.round((box.right - origin.left) / dot);
      let top = Math.round((box.top - origin.top) / dot) - 2;
      let bottom = top + 16;
      if (clip) {
        top = Math.max(top, Math.round((clip.top - origin.top) / dot));
        bottom = Math.min(bottom, Math.round((clip.bottom - origin.top) / dot));
      }
      if (right > x && bottom > top) marks.push([x, top, right - x, bottom - top]);
    }
  };

  html.classList.add("measuring");
  const origin = body.getBoundingClientRect();
  if (textarea && document.activeElement === textarea) {
    // The browser does not tell where the text of a text area is, but the mirror does.
    if (mirror.firstChild) mark(mirror.firstChild, textarea.selectionStart, textarea.selectionEnd, mirrorClip());
    caret = readCaret(origin);
  } else {
    const selection = getSelection();
    const selected = selection.rangeCount && !selection.isCollapsed ? selection.getRangeAt(0) : null;
    const walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
    for (let node = selected && walker.nextNode(); node; node = walker.nextNode()) {
      if (!selected.intersectsNode(node) || !isPainted(node) || mirror.contains(node)) continue;
      if (node.parentElement.closest(".edges, button")) continue;
      mark(
        node,
        node === selected.startContainer ? selected.startOffset : 0,
        node === selected.endContainer ? selected.endOffset : node.length,
      );
    }
  }
  html.classList.remove("measuring");
  blink();
}

/* Printing the text near the screen into the mask */

function printBand() {
  const rows = innerHeight / dot;
  band = {
    top: Math.floor(scrollY / dot - rows * 0.7),
    width: renderer.fit(sheet.width / dot),
    height: renderer.fit(rows * 2.4),
  };
  renderer.print(band, { runs, marks, caret: caretShown ? caret : null });
}

/* Printing dot by dot, when the page opens and when its language changes */

const ROWS = 64; // as in the shader
const FIRST = 6; // seconds for the whole window
const AGAIN = 4.5;
let head = null; // of the printer
let printNext = STILL.matches ? null : { seconds: FIRST, before: null };
let drawnScroll = 0;

const widthOf = (text) => [...text].reduce((width, letter) => width + (letter >= "\u1100" && !/[─-╿]/.test(letter) ? 12 : 6), 0);

// Plan the way of the head over the rows in the window. Like a real one it prints from
// left to right and from top to bottom, only as far as there is something to print, and skips
// empty rows.
function startHead({ seconds, before }) {
  const firstRow = Math.floor(scrollY / dot / 16) - 2;
  const last = Math.min(firstRow + ROWS - 1, Math.ceil((scrollY + innerHeight) / dot / 16) + 2);
  const shift = before ? Math.round((scrollY - before.scroll) / dot) : null;
  const ends = new Map();
  const add = (runs, down) => {
    for (const { x, y, text, clip } of runs) {
      let [left, right] = [x, x + widthOf(text)];
      if (clip) [left, right] = [Math.max(left, Math.floor(clip.x)), Math.min(right, Math.ceil(clip.x + clip.width))];
      for (let row = Math.floor((y + down - 9) / 16); row <= Math.floor((y + down + 2) / 16); row++) {
        if (row < firstRow || row > last || right <= left) continue;
        const end = ends.get(row) ?? [left, right];
        ends.set(row, [Math.min(end[0], left), Math.max(end[1], right)]);
      }
    }
  };
  add(runs, 0);
  if (before) add(before.runs, shift);

  // A row starts when the one above it is done.
  const starts = new Map();
  let start = 0;
  let way = 0;
  for (const row of [...ends.keys()].sort((a, b) => a - b)) {
    const width = ends.get(row)[1] - ends.get(row)[0];
    starts.set(row, start);
    way = start + width * 24; // with the light around the last dots
    start += width * 16;
  }
  const pace = way / seconds;
  const rows = new Float32Array(ROWS * 6).fill(-1e6); // the rest is there already
  for (const [row, start] of starts) {
    const [left, right] = ends.get(row);
    const place = [start / pace, left, right - left];
    // An empty row beside it waits with it, or it would show the light of letters to come.
    const from = ends.has(row - 1) ? 0 : -1;
    const to = ends.has(row + 1) ? 2 : 3;
    for (let half = from; half < to; half++) {
      const i = (row - firstRow) * 2 + half;
      if (i >= 0 && i < ROWS * 2) rows.set(place, i * 3);
    }
  }
  head = way ? { clock: 0, seconds, pace, firstRow, rows, shift, last: 0 } : null;
}

// True while there is more to print.
function moveHead(time) {
  if (!head) return false;
  head.clock += head.last ? Math.min(50, time - head.last) / 1000 : 0;
  head.last = time;
  if (head.clock > head.seconds) head = null;
  return true;
}

// Whoever wants to use the page does not have to wait.
function finishHead() {
  if (!head) return;
  head = null;
  updateView();
}

/* The angle */

// Where the eye is, from -1 to 1: at the left or right side, and at the top or bottom.
let angle = HOVER && !STILL.matches ? { x: 0, y: 0 } : FIXED;
let goal = angle;
let speed = { x: 0, y: 0 };
let lastTime = 0;

function follow(x, y) {
  goal = STILL.matches ? FIXED : { x, y };
  request();
}

// Turn like something heavy on a soft spring: it starts and stops slowly, and never swings
// past. True while it is on its way.
function turn(time) {
  const [x, y] = [goal.x - angle.x, goal.y - angle.y];
  if (Math.hypot(x, y) < 0.001 && Math.hypot(speed.x, speed.y) < 0.004) {
    const moved = angle !== goal;
    angle = goal;
    speed = { x: 0, y: 0 };
    lastTime = 0;
    return moved;
  }
  const seconds = Math.min(50, lastTime ? time - lastTime : 16) / 1000;
  lastTime = time;
  speed = {
    x: speed.x + (x * PULL - speed.x * 2) * PULL * seconds,
    y: speed.y + (y * PULL - speed.y * 2) * PULL * seconds,
  };
  angle = { x: angle.x + speed.x * seconds, y: angle.y + speed.y * seconds };
  return true;
}

// The tilt around the middle of the window, for CSS and for the shaders.
function place({ x, y }, height = innerHeight) {
  const width = html.clientWidth;
  const distance = DISTANCE * Math.max(sheet.width, height);
  const zoom = Math.min(1, (width * 0.93) / sheet.width); // some wall beside the paper on a narrow window
  // The near side looks larger, so move the page back to the middle.
  const turned = -x * TURN;
  const side = (sheet.width / 2) * zoom;
  const seen = (at) => (at * Math.cos(turned) * distance) / (distance + at * Math.sin(turned));
  const shift = -(seen(side) + seen(-side)) / 2;
  const transform =
    `translateX(${shift}px) perspective(${distance}px) ` +
    `rotateX(${y * TILT}rad) rotateY(${turned}rad) scale(${zoom})`;
  const plane = new DOMMatrix()
    .translate(width / 2, height / 2)
    .multiply(new DOMMatrix(transform))
    .translate(-sheet.width / 2, -height / 2);
  return { transform, plane };
}

// The lower paint of the wall starts just below the first screen, from any angle.
function findStripe() {
  const width = html.clientWidth;
  const corners = [];
  for (const angle of goal === FIXED ? [FIXED] : [-1, 1].flatMap((x) => [-1, 0, 1].map((y) => ({ x, y })))) {
    const back = invert(place(angle, screenHeight).plane);
    for (const x of [0, width]) {
      const [y, w] = [1, 2].map((row) => back[row] * x + back[row + 3] * screenHeight + back[row + 6]);
      corners.push(y / w);
    }
  }
  return Math.max(...corners) + dot * 2;
}

/* Drawing */

// Browsers do not tell about an on-screen keyboard, but the window gets much shorter while
// the text area has the focus. Some shorten the page, others only the visible part of it.
let tallest = { width: 0, height: 0 };

function hasKeyboard() {
  const visible = Math.min(innerHeight, visualViewport ? visualViewport.height * visualViewport.scale : innerHeight);
  if (tallest.width !== innerWidth) tallest = { width: innerWidth, height: 0 };
  tallest.height = Math.max(tallest.height, visible, innerHeight);
  return document.activeElement === textarea && tallest.height - visible > 120;
}

function draw() {
  const width = html.clientWidth;
  const height = innerHeight;
  const { theme } = html.dataset;
  const { transform, plane } = place(angle);
  for (const { element, left, top } of parts) {
    element.style.transformOrigin = `${width / 2 - left}px ${scrollY + height / 2 - top}px`;
    element.style.transform = transform;
  }

  const near = (distance) => Math.min(1, Math.max(0, 1 - distance / (dot * 48)));
  const size = Math.min(1.4, Math.max(0.5, Math.min(width, height) / 900));
  drawnScroll = scrollY;
  renderer.draw({
    theme,
    head,
    width,
    height,
    ratio: Math.min(devicePixelRatio, theme === "light" ? 2 : 3), // the CRT is finer
    plane,
    sheet,
    pitch: dot,
    scroll: scrollY,
    top: dot * 16,
    stripe,
    blur: size,
    split: size,
    grain: theme === "light" ? 1 : 0,
    menu: near(scrollY),
    footer: near(html.scrollHeight - height - scrollY),
    keyboard: hasKeyboard() ? 1 : 0,
  });
}

/* Too slow */

// Below 22 frames a second. Not 30: that is what a phone that saves power shows at best.
const SLOW = 45; // milliseconds
let times = []; // between the frames, while something moves
let lastFrame = 0;

// True when the 3D view is too much for this device. A reader who turned it on keeps it.
function isSlow(time, moving) {
  const passed = lastFrame ? time - lastFrame : 0;
  lastFrame = moving ? time : 0;
  if (!passed || choice() === "on") return false;
  times.push(passed);
  // One long frame can be the start, but two in a row are a processor that paints everything.
  if (times.length > 1 && times.slice(-2).every((value) => value > 250)) return true;
  if (times.length < 6 || times.reduce((sum, value) => sum + value) < 1200) return false;
  const middle = times.sort((a, b) => a - b)[times.length >> 1]; // one long frame does not matter
  times = [];
  return middle > SLOW;
}

function onFrame(time) {
  frame = 0;
  if (!running) return;
  const turning = time !== undefined && turn(time);
  const printing = time !== undefined && moveHead(time);
  if (turning || printing) viewChanged = true;

  if (layoutChanged) {
    readPage();
    inkChanged = true;
  }
  if (selectionChanged || layoutChanged) {
    readSelection();
    inkChanged = true;
  }
  if (printNext) startHead(printNext);
  printNext = null;
  const rows = innerHeight / dot;
  const top = scrollY / dot;
  const outside = top - rows * 0.3 < band.top || top + rows * 1.3 > band.top + band.height / TEXELS;
  if (inkChanged || outside) {
    printBand();
    viewChanged = true;
  }
  if (viewChanged) {
    draw();
    html.classList.remove("scene-loading");
  }
  layoutChanged = selectionChanged = inkChanged = viewChanged = false;
  const moving = turning || Boolean(head);
  if (time !== undefined && isSlow(time, moving)) {
    choose("slow");
    update();
  } else if (moving) request();
}

function request() {
  if (running && !frame) frame = requestAnimationFrame(onFrame);
}

function updateView() {
  viewChanged = true;
  request();
}

function updateLayout() {
  layoutChanged = true;
  request();
}

/* On and off */

// "on" or "off" when the reader chose, "slow" when this device did, or nothing yet.
let chosen = null;

function choice() {
  try {
    return localStorage.getItem("scene");
  } catch {
    return chosen;
  }
}

function choose(value) {
  chosen = value;
  try {
    localStorage.setItem("scene", value);
  } catch {}
}

let possible = true;

function update() {
  const allowed = possible && !PLAIN.some((query) => query.matches);
  const start = allowed && !["off", "slow"].includes(choice());
  if (start && !running) {
    ready ||= renderer.setUp();
    if (!ready) {
      possible = false;
      return update();
    }
    running = true;
    html.append(canvas, ruler);
    html.classList.add("in-scene");
    updateLayout();
  } else if (!start && running) {
    running = false;
    clearInterval(blinking);
    cancelAnimationFrame(frame);
    frame = 0;
    head = null;
    canvas.remove();
    ruler.remove();
    for (const { element } of parts) element.style.transform = element.style.transformOrigin = "";
    html.classList.remove("in-scene");
  }
  if (!running) html.classList.remove("scene-loading");
  button.hidden = !allowed;
  button.setAttribute("aria-pressed", running);
}

button.addEventListener("click", () => {
  choose(running ? "off" : "on");
  update();
});

canvas.addEventListener("webglcontextlost", (event) => {
  event.preventDefault();
  possible = false;
  update();
});
canvas.addEventListener("webglcontextrestored", () => {
  possible = ready = renderer.setUp();
  update();
});

for (const query of PLAIN) query.addEventListener("change", update);
addEventListener("scroll", updateView, { passive: true });
addEventListener("pointermove", (event) => {
  if (event.pointerType === "mouse") follow((event.clientX / innerWidth) * 2 - 1, (event.clientY / innerHeight) * 2 - 1);
}, { passive: true });
html.addEventListener("mouseleave", () => goal !== FIXED && follow(0, 0));
STILL.addEventListener("change", () => {
  follow(0, 0);
  updateLayout();
});
addEventListener("resize", () => {
  finishHead();
  updateLayout();
});
for (const type of ["pointerdown", "keydown", "wheel", "touchmove"]) addEventListener(type, finishHead, { passive: true });
addEventListener("textschange", () => {
  if (running && !STILL.matches) {
    renderer.keep();
    printNext = { seconds: AGAIN, before: { runs, scroll: drawnScroll } };
  }
  layoutChanged = true;
  onFrame(); // at once, see language.js
});
visualViewport?.addEventListener("resize", updateView);
document.addEventListener("visibilitychange", () => {
  times = []; // a hidden tab has no frames
  lastFrame = 0;
});
document.addEventListener("selectionchange", () => {
  selectionChanged = true;
  request();
});
textarea?.addEventListener("scroll", updateLayout, { passive: true });
new ResizeObserver(updateLayout).observe(body);
for (const type of ["input", "click", "focusin", "focusout"]) body.addEventListener(type, updateLayout);
for (const type of ["pointerover", "pointerout"]) {
  body.addEventListener(type, ({ target }) => target.closest("a, button") && updateLayout()); // hover styles
}
document.fonts.addEventListener("loadingdone", updateLayout);
new MutationObserver(updateLayout).observe(html, { attributeFilter: ["data-theme"] });

document.fonts.ready.then(update);
