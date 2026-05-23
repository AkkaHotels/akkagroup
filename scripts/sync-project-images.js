const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const projectsDir = path.join(root, "assets/images/projects");
const jsonPath = path.join(root, "data/projects.json");
const exts = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif", ".JPG", ".JPEG", ".PNG", ".WEBP", ".GIF"]);

function imageScore(filename) {
  const base = path.basename(filename, path.extname(filename)).toLowerCase();
  if (/cover/i.test(filename)) return 0;
  if (/(?:^|[-_])0?1(?:\.|$)|(?:^|[-_])01(?:\.|$)/.test(base)) return 1;
  if (/^\d+$/.test(base)) return 9;
  return 5;
}

function sortImages(files) {
  return [...files].sort((a, b) => {
    const diff = imageScore(a) - imageScore(b);
    if (diff !== 0) return diff;
    return a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });
  });
}

const data = JSON.parse(fs.readFileSync(jsonPath, "utf8"));
let updated = 0;

for (const project of data.projects) {
  const dir = path.join(projectsDir, project.slug);
  if (!fs.existsSync(dir)) continue;

  const files = sortImages(
    fs.readdirSync(dir).filter((f) => exts.has(path.extname(f)))
  );

  if (!files.length) continue;

  project.cover = files[0];
  project.gallery = files;
  updated++;
  console.log(`${project.slug}: ${files.length} — ${files[0]}`);
}

fs.writeFileSync(jsonPath, JSON.stringify(data, null, 2) + "\n");
fs.writeFileSync(
  path.join(root, "js/projects-data.js"),
  "window.AKKA_PROJECTS=" + JSON.stringify(data, null, 2) + ";\n"
);

console.log(`\nGüncellenen proje: ${updated} / ${data.projects.length}`);
