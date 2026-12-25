/* Collects the published game into a folder: the files the game needs, and sw.js with the list of them (see src/sw.js).

     node tools/dist.mjs [folder]      dist when no folder is given */
import { createHash } from "node:crypto";
import { cp, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { join, relative, resolve, sep } from "node:path";

const root = resolve(import.meta.dirname, ".."),
  out = resolve(process.argv[2] || join(root, "dist")),
  hash = (data) => createHash("sha256").update(data).digest("hex").slice(0, 16); // the same as sha() in src/sw.js

await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
for (const name of ["index.html", "manifest.webmanifest", "art", "src", "styles", "vendor"])
  await cp(join(root, name), join(out, name), { recursive: true });
const worker = await readFile(join(out, "src/sw.js"), "utf8");
await rm(join(out, "src/sw.js"));

const files = {};
for (const f of (await readdir(out, { recursive: true, withFileTypes: true })).filter((f) => f.isFile())) {
  const path = relative(out, join(f.parentPath, f.name)).split(sep).join("/");
  if (!/(^|\/)\.|\.(md|txt)$/.test(path)) files[path] = hash(await readFile(join(out, path)));
}
const sorted = Object.fromEntries(Object.entries(files).sort(([a], [b]) => (a < b ? -1 : 1))),
  version = hash(JSON.stringify(sorted)).slice(0, 7);

const swap = (text, from, to) => {
  if (text.split(from).length !== 2) throw new Error(`expected "${from}" once`);
  return text.replace(from, () => to);
};
const page = swap(await readFile(join(out, "index.html"), "utf8"), '<html lang="en">', `<html lang="en" data-version="${version}">`);
await writeFile(join(out, "index.html"), page);
sorted["index.html"] = hash(page);
await writeFile(join(out, "sw.js"), swap(worker, "const FILES = {};", `const FILES = ${JSON.stringify(sorted)};`));
console.log(`version ${version}: ${Object.keys(sorted).length} files in ${out}`);
