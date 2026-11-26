import { zhCN } from "./zh-CN.mjs";

export const languages = { en: "English", "zh-CN": "简体中文" };
export const sourceLanguages = { ...languages, und: "Unspecified" };
export const markets = { uk: "United Kingdom", us: "United States", cn: "Mainland China" };

export function translate(language, message, values = {}) {
  const text = language === "zh-CN" && Object.hasOwn(zhCN, message) ? zhCN[message] : message;
  return text.replace(/\{([a-zA-Z]+)\}/g, (token, key) => Object.hasOwn(values, key) ? values[key] : token);
}
