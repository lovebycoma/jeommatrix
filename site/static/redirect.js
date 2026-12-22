// Send the reader to the first of their languages that the site has.
const LANGUAGES = [...document.querySelectorAll('link[rel="alternate"]')]
  .map((link) => link.hreflang)
  .filter((code) => code !== "x-default");

const wanted = navigator.languages.map((tag) => tag.split("-")[0]);
const language = wanted.find((code) => LANGUAGES.includes(code)) ?? "en";

location.replace(`/${language}/${location.hash}`);
