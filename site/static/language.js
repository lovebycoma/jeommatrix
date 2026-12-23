// Changes the language without loading a page: the texts of the other page are put into this
// one, and a view transition fades between them. The links are ordinary links, so without
// this script, or when something fails, the browser just opens the other page.
const html = document.documentElement;
const parser = new DOMParser();
const pages = new Map(); // address: promise of a document whose fonts are ready
const STILL = matchMedia("(prefers-reduced-motion: reduce)");
let latest = 0;

const findLink = (target) => target.closest?.(".bar a[hreflang]");

/* Getting the other page */

// Its letters may be in font files that this page has not needed yet.
function loadFonts(page) {
  const load = (style, selector) => {
    const text = [...page.querySelectorAll(selector)].map((element) => element.textContent).join("");
    return document.fonts.load(`${style} 1em "JeomMatrix Code"`, text);
  };
  return Promise.allSettled([
    load("400", "body"),
    load("700", "h1, h2, h3, strong, th, .bold"),
    load("italic 400", "em, .italic"),
    load("italic 700", ".bold.italic"),
  ]);
}

async function fetchPage(address) {
  const response = await fetch(address);
  if (!response.ok) throw new Error(response.statusText);
  const page = parser.parseFromString(await response.text(), "text/html");
  if (!page.querySelector("main .editor")) throw new Error("Not a page of this site");
  // A slow font must not hold up the texts.
  await Promise.race([loadFonts(page), new Promise((done) => setTimeout(done, 1500))]);
  return page;
}

function getPage(address) {
  if (!pages.has(address)) {
    const page = fetchPage(address);
    page.catch(() => pages.delete(address));
    pages.set(address, page);
  }
  return pages.get(address);
}

/* Putting it in */

function copyAttributes(from, to, names) {
  for (const name of names) {
    if (from?.hasAttribute(name)) to.setAttribute(name, from.getAttribute(name));
  }
}

function replaceHead(page) {
  const texts = 'title, meta[name="description"], meta[property], link[rel="canonical"], script[type="application/ld+json"]';
  for (const element of document.head.querySelectorAll(texts)) element.remove();
  document.head.append(...[...page.head.querySelectorAll(texts)].map((element) => document.importNode(element, true)));
}

// The type tester keeps its elements, since scripts use them, and what the reader typed.
function updateEditor(from, to) {
  to.querySelector("h2").textContent = from.querySelector("h2").textContent;
  const labels = ["aria-label", "title"];
  copyAttributes(from.querySelector(".tools"), to.querySelector(".tools"), labels);
  const buttons = from.querySelectorAll(".tools button");
  to.querySelectorAll(".tools button").forEach((button, i) => copyAttributes(buttons[i], button, labels));

  const [sample, text] = [from, to].map((editor) => editor.querySelector("textarea"));
  copyAttributes(sample, text, labels);
  const untouched = text.value === text.defaultValue;
  text.defaultValue = sample.defaultValue;
  if (untouched) text.value = sample.defaultValue;
  text.dispatchEvent(new Event("input", { bubbles: true }));
}

function replaceTexts(page) {
  const focused = findLink(document.activeElement)?.hreflang;

  html.lang = page.documentElement.lang;
  replaceHead(page);
  for (const selector of [".skip", ".bar nav", "body > footer"]) {
    document.querySelector(selector).replaceWith(document.importNode(page.querySelector(selector), true));
  }
  for (const id of ["scene", "theme"]) {
    copyAttributes(page.getElementById(id), document.getElementById(id), ["aria-label", "title"]);
  }

  const editor = document.querySelector("main .editor");
  const main = editor.parentElement;
  updateEditor(page.querySelector("main .editor"), editor);
  for (const child of [...main.childNodes]) if (child !== editor) child.remove();
  let before = true;
  for (const child of page.querySelector("main").childNodes) {
    if (child.matches?.(".editor")) before = false;
    else if (before) editor.before(document.importNode(child, true));
    else main.append(document.importNode(child, true));
  }

  if (focused) document.querySelector(`.bar a[hreflang="${focused}"]`)?.focus({ preventScroll: true });
}

// The texts differ in length, so the heading being read stays where it is on the screen.
function keepPlace(change) {
  const headings = () => [...document.querySelectorAll("main :is(h1, h2, h3)")];
  const topOf = (element) => element.offsetTop; // without the tilt of the 3D view
  const old = headings();
  const at = scrollY + innerHeight / 3;
  const index = scrollY < 1 ? -1 : old.findLastIndex((heading) => topOf(heading) <= at);
  const distance = index < 0 ? 0 : scrollY - topOf(old[index]);
  change();
  const heading = headings()[index];
  if (heading) scrollTo({ top: topOf(heading) + distance, behavior: "instant" });
}

async function changeTo(address, remember) {
  const turn = ++latest;
  let page;
  try {
    page = await getPage(address);
  } catch {
    if (turn === latest) location.assign(address);
    return;
  }
  if (turn !== latest || page.documentElement.lang === html.lang) return;

  const change = () => {
    if (remember) history.replaceState(null, "", address);
    keepPlace(() => replaceTexts(page));
    // The 3D view has to paint now, or it would show the old texts at the new place for a moment.
    dispatchEvent(new Event("textschange"));
  };
  // The 3D view prints the new texts over the old ones, so nothing has to fade there.
  if (!document.startViewTransition || STILL.matches || html.classList.contains("in-scene")) change();
  else document.startViewTransition(change).ready.catch(() => {}); // skipped in a hidden tab
}

document.addEventListener("click", (event) => {
  const link = findLink(event.target);
  if (!link || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  if (link.origin !== location.origin) return;
  event.preventDefault();
  changeTo(link.href, true);
});

// Get the page as soon as the reader is about to click.
for (const type of ["pointerover", "pointerdown", "focusin"]) {
  document.addEventListener(type, ({ target }) => {
    const link = findLink(target);
    if (link && link.origin === location.origin && link.hreflang !== html.lang) getPage(link.href).catch(() => {});
  });
}

// Older entries of the history can be in the other language.
addEventListener("popstate", () => {
  const link = [...document.querySelectorAll(".bar a[hreflang]")].find(({ pathname }) => pathname === location.pathname);
  if (link && link.hreflang !== html.lang) changeTo(link.href, false);
});
