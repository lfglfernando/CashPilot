import { parseSync } from "@babel/core";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";

const root = new URL("../src/", import.meta.url);
const dictionaries = {};
function flatten(object, prefix = "") {
  return Object.fromEntries(Object.entries(object).flatMap(([key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    return typeof value === "string" ? [[path, value]] : Object.entries(flatten(value, path));
  }));
}
for (const language of ["en", "es", "fr", "pt"]) {
  dictionaries[language] = flatten(JSON.parse(await readFile(new URL(`i18n/locales/${language}.json`, root), "utf8")));
}
const keys = Object.keys(dictionaries.en).sort();
const placeholders = (text) => [...text.matchAll(/{{\s*([^}]+)\s*}}/g)].map((match) => match[1].trim()).sort();
for (const [language, dictionary] of Object.entries(dictionaries)) {
  assert.deepEqual(Object.keys(dictionary).sort(), keys, `${language}: missing or unexpected keys`);
  for (const key of keys) {
    assert(dictionary[key].trim(), `${language}.${key} is empty`);
    assert.deepEqual(placeholders(dictionary[key]), placeholders(dictionaries.en[key]), `${language}.${key}: interpolation mismatch`);
  }
}
async function inspect(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const file = new URL(entry.name + (entry.isDirectory() ? "/" : ""), directory);
    if (entry.isDirectory()) await inspect(file);
    else if (/\.tsx?$/.test(entry.name)) {
      const source = await readFile(file, "utf8");
      const used = [
        ...[...source.matchAll(/\b(?:t|translate)\("([\w.]+)"/g)].map((match) => match[1]),
        ...[...source.matchAll(/"((?:errors|notices)\.[\w.]+)"/g)].map((match) => match[1]),
      ];
      for (const key of used) assert(key in dictionaries.en, `${file.pathname}: missing ${key}`);
      if (entry.name.endsWith(".tsx")) {
        const ast = parseSync(source, { filename: file.pathname, configFile: false, babelrc: false, parserOpts: { plugins: ["typescript", "jsx"] } });
        function visit(node) {
          if (!node || typeof node !== "object") return;
          if (node.type === "JSXText") {
            const text = node.value.trim();
            assert(!/[A-Za-zÀ-ÿ]/.test(text) || text === "CashPilot", `${file.pathname}: untranslated JSX text: ${text}`);
          }
          if (node.type === "JSXAttribute" && ["placeholder", "title", "alt", "aria-label", "headerText", "buttonText"].includes(node.name.name) && node.value?.type === "StringLiteral") {
            assert(!/[A-Za-zÀ-ÿ]/.test(node.value.value) || node.value.value === "CashPilot", `${file.pathname}: untranslated ${node.name.name}: ${node.value.value}`);
          }
          for (const value of Object.values(node)) {
            if (Array.isArray(value)) value.forEach(visit);
            else if (value && typeof value === "object") visit(value);
          }
        }
        visit(ast.program);
      }

    }
  }
}
await inspect(root);
console.log(`PASS ${keys.length} keys in four languages, interpolation placeholders and source references`);
