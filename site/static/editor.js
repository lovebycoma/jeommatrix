// The type tester: styles the text area as a whole.
const editor = document.querySelector(".editor");
const text = editor.querySelector("textarea");
const toggles = [...editor.querySelectorAll("[data-toggle]")];

const SAMPLE = text.value;
const DEFAULTS = { bold: false, italic: false, ligatures: true, zero: false };

function setToggle(button, on) {
  button.setAttribute("aria-pressed", on);
  text.classList.toggle(button.dataset.toggle, on);
}

// For browsers without `field-sizing: content`.
function fitHeight() {
  if (CSS.supports("field-sizing", "content")) return;
  text.style.height = "auto";
  text.style.height = `${text.scrollHeight}px`;
}

function reset() {
  text.value = SAMPLE;
  for (const button of toggles) setToggle(button, DEFAULTS[button.dataset.toggle]);
  fitHeight();
}

for (const button of toggles) {
  button.addEventListener("click", () => {
    setToggle(button, button.getAttribute("aria-pressed") !== "true");
    fitHeight();
  });
}

editor.querySelector("[data-reset]").addEventListener("click", reset);
text.addEventListener("input", fitHeight);
addEventListener("resize", fitHeight);
document.fonts.ready.then(fitHeight);
reset();
