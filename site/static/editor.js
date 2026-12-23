// The type tester: styles the text area as a whole.
const editor = document.querySelector(".editor");
const text = editor.querySelector("textarea");
const toggles = [...editor.querySelectorAll("[data-toggle]")];

const DEFAULTS = { bold: false, italic: false, ligatures: true, zero: false };

function setToggle(button, on) {
  button.setAttribute("aria-pressed", on);
  text.classList.toggle(button.dataset.toggle, on);
}

function reset() {
  text.value = text.defaultValue; // the sample, which changes with the language
  for (const button of toggles) setToggle(button, DEFAULTS[button.dataset.toggle]);
  text.scrollTop = 0;
}

for (const button of toggles) {
  button.addEventListener("click", () => setToggle(button, button.getAttribute("aria-pressed") !== "true"));
}

editor.querySelector("[data-reset]").addEventListener("click", reset);
reset();
