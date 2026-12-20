const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");
const { runInNewContext } = require("node:vm");

const root = path.resolve(__dirname, "..");
const output = path.join(root, "dist");
const readSource = filename => fs.readFileSync(path.join(root, "src", filename), "utf8").replace(/\r\n/g, "\n");
const assetSource = readSource("assets.js");
const staticSource = path.join(root, "public");
const media = path.join(output, "media");

const minimumBodyFrames = 181;
const fighters = runInNewContext(assetSource + "\nASSETS.fighters;", {}, {timeout: 1000});
for (const [id, fighter] of Object.entries(fighters)) {
  const used = new Set();
  for (const name of new Set(["idle", fighter.forms?.idle ?? "idle"])) {
    const idle = fighter.clips[name];
    if (!idle?.loop || new Set(idle.frames).size < 2 || idle.milliseconds !== idle.durations.reduce((a,b)=>a+b,0)) {
      throw new Error(`${id}/${name} thiếu vòng thở hoặc sai thời lượng.`);
    }
  }
  for (const [name, clip] of Object.entries(fighter.clips)) {
    for (const frame of clip.frames) {
      const bounds = fighter.body.cells[frame]?.slice(0, 4);
      if (!Number.isInteger(frame) || bounds?.length !== 4 || !bounds.every(Number.isInteger)
          || bounds[0] < 0 || bounds[1] < 0 || bounds[2] <= 0 || bounds[3] <= 0) {
        throw new Error(`${id}/${name} tham chiếu khung cơ thể không hợp lệ: ${frame}`);
      }
      used.add(bounds.join(","));
    }
  }
  if (used.size < minimumBodyFrames) {
    throw new Error(`${id} dùng ${used.size} khung cơ thể, cần ít nhất ${minimumBodyFrames} khung riêng trong hoạt ảnh.`);
  }
}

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
const healthPickup = asset(/^health-pickup-jade\.[a-f0-9]+\.webp$/);
const font = asset(/^minecraft-f2d\.[a-f0-9]+\.woff$/).replace("./media/", "./");
const css = versionedFile("theme", readSource("style.css").replace("/* FONT */", font), "css");
const scripts = [["assets", "assets.js"], ["fight", "engine.js"], ["tower", "tower.js"], ["gamepad", "gamepad.js"], ["app", "app.js"], ["mobile", "mobile.js"]]
  .map(([name, source]) => versionedFile(name, source === "assets.js" ? assetSource : readSource(source), "js"))
  .map(src => `<script defer src="${src}"></script>`).join("\n");

const html = readSource("template.html")
  .replaceAll("/* BRAND ICON */", icon)
  .replaceAll("/* BRAND BANNER */", banner)
  .replaceAll("/* HEALTH PICKUP */", healthPickup)
  .replace("<style>/* CSS */</style>", `<link rel="stylesheet" href="${css}">`)
  .replace(/<script>\/\* ASSETS \*\/[\s\S]*?<\/script>/, () => scripts);
if (/\/\* (?:BRAND|HEALTH PICKUP|CSS|ASSETS)/.test(html)) throw new Error("Thiếu tài nguyên HTML");
const version = createHash("sha256").update(html).digest("hex").slice(0, 16);
fs.writeFileSync(path.join(output, "version.json"), JSON.stringify({version}));
fs.writeFileSync(path.join(output, "index.html"), html.replace("__BUILD__",version));
console.log("Đã dựng dist/ cho Vercel.");
