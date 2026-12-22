// Light and dark themes. Light is the default; the choice is remembered.
const root = document.documentElement;
const COLORS = { light: "#f4f4f2", dark: "#07080b" };

function setTheme(theme) {
  root.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", COLORS[theme]);
  document.getElementById("theme")?.setAttribute("aria-checked", theme === "dark");
}

// Storage throws when the browser blocks it.
function savedTheme() {
  try {
    return localStorage.getItem("theme");
  } catch {
    return null;
  }
}

function saveTheme(theme) {
  try {
    localStorage.setItem("theme", theme);
  } catch {}
}

root.classList.add("js");
setTheme(savedTheme() === "dark" ? "dark" : "light");

document.addEventListener("DOMContentLoaded", () => {
  setTheme(root.dataset.theme); // again, now that the switch exists
  document.getElementById("theme")?.addEventListener("click", () => {
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    setTheme(next);
    saveTheme(next);
  });
});
