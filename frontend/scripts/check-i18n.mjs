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
    }
  }
}
await inspect(root);
console.log(`PASS ${keys.length} keys in four languages, interpolation placeholders and source references`);
