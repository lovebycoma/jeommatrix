// Light and dark themes. Light is the default; the choice is remembered.
const root = document.documentElement;
const COLORS = { light: "#f4f4f2", dark: "#07080b" };

function setTheme(theme) {
  root.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", COLORS[theme]);
  document.getElementById("theme")?.setAttribute("aria-checked", theme === "dark");
}

// Storage throws when the browser blocks it.
function saved(name) {
  try {
    return localStorage.getItem(name);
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
setTheme(saved("theme") === "dark" ? "dark" : "light");

// If the 3D view is likely to start, wait for it with an empty wall or screen. Otherwise the
// flat page would flash first. scene.js ends the wait, and so does the time limit.
if (
  "scene" in root.dataset &&
  !["off", "slow"].includes(saved("scene")) &&
  "WebGL2RenderingContext" in window &&
  !matchMedia("(prefers-contrast: more), (forced-colors: active)").matches
) {
  root.classList.add("scene-loading");
  setTimeout(() => root.classList.remove("scene-loading"), 2500);
}

document.addEventListener("DOMContentLoaded", () => {
  setTheme(root.dataset.theme); // again, now that the switch exists
  document.getElementById("theme")?.addEventListener("click", () => {
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    setTheme(next);
    saveTheme(next);
  });
});
