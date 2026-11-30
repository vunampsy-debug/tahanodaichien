const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");

const root = path.resolve(__dirname, "..");
const output = path.join(root, "dist");
const readSource = filename => fs.readFileSync(path.join(root, "src", filename), "utf8");
const staticSource = path.join(root, "public");
const media = path.join(output, "media");
fs.mkdirSync(media, { recursive: true });
fs.cpSync(staticSource, output, { recursive: true });

function asset(pattern) {
  const name = fs.readdirSync(path.join(staticSource, "media")).find(file => pattern.test(file));
  if (!name) throw new Error("Thiếu tài nguyên " + pattern);
  return "./media/" + name;
}

function versionedFile(name, contents, extension) {
  const digest = createHash("sha256").update(contents).digest("hex").slice(0, 12);
  const filename = [name, digest, extension].join(".");
  fs.writeFileSync(path.join(media, filename), contents);
  return "./media/" + filename;
}

const icon = asset(/^brand-icon\.[a-f0-9]+\.png$/);
const banner = asset(/^brand-banner\.[a-f0-9]+\.webp$/);
const font = asset(/^minecraft-f2d\.[a-f0-9]+\.woff$/).replace("./media/", "./");
const css = versionedFile("theme", readSource("style.css").replace("/* FONT */", font), "css");
const scripts = [["assets", "assets.js"], ["fight", "engine.js"], ["app", "app.js"]]
  .map(([name, source]) => versionedFile(name, readSource(source), "js"))
  .map(src => `<script defer src="${src}"></script>`).join("\n");

const html = readSource("template.html")
  .replaceAll("/* BRAND ICON */", icon)
  .replaceAll("/* BRAND BANNER */", banner)
  .replace("<style>/* CSS */</style>", `<link rel="stylesheet" href="${css}">`)
  .replace(/<script>\/\* ASSETS \*\/[\s\S]*?<\/script>/, () => scripts);
if (/\/\* (?:BRAND|CSS|ASSETS)/.test(html)) throw new Error("Thiếu tài nguyên HTML");
fs.writeFileSync(path.join(output, "index.html"), html);
console.log("Đã dựng dist/ cho Vercel.");
