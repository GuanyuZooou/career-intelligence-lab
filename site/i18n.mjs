import { languages, translate } from "./locale.mjs";

const key = "career-lab-ui-language";
const url = new URL(location.href);
const supported = locale => Object.hasOwn(languages, locale);
let stored;
try { stored = localStorage.getItem(key); } catch {}
const requested = url.searchParams.get("lang");
export let language = [requested, stored].find(supported) ??
  (navigator.language?.toLowerCase().startsWith("zh") ? "zh-CN" : "en");
export const t = (message, values) => translate(language, message, values);

const textNodes = [...document.querySelectorAll("[data-i18n]")].map(node => [node, node.textContent.trim()]);
const accessibleNames = [...document.querySelectorAll("[data-i18n-aria]")].map(node => [node, node.getAttribute("aria-label")]);
const pageTitle = document.title;
const meta = document.querySelector('meta[name="description"]');
const description = meta?.content;
const switcher = document.querySelector("#ui-language");

function apply() {
  document.documentElement.lang = language;
  document.title = t(pageTitle);
  if (meta) meta.content = t(description);
  for (const [node, message] of textNodes) node.textContent = t(message);
  for (const [node, message] of accessibleNames) node.setAttribute("aria-label", t(message));
  if (switcher) switcher.value = language;
}

function remember() {
  try { localStorage.setItem(key, language); } catch {}
}

switcher?.addEventListener("change", () => {
  if (!supported(switcher.value)) return;
  language = switcher.value;
  remember();
  const current = new URL(location.href);
  current.searchParams.set("lang", language);
  history.replaceState(history.state, "", current);
  apply();
  document.dispatchEvent(new Event("career-language-change"));
});
if (supported(requested)) remember();
apply();
