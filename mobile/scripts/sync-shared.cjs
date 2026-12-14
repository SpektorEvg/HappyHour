const fs = require("node:fs");
const path = require("node:path");

const projectRoot = path.resolve(__dirname, "..", "..");
const sharedFiles = [
  ["src", "data", "bars.ts"],
  ["src", "data", "cities.ts"],
  ["src", "i18n", "translations.ts"],
  ["src", "lib", "collaboration.ts"],
  ["src", "lib", "proximity.ts"],
];

for (const parts of sharedFiles) {
  const source = path.join(projectRoot, ...parts);
  const destination = path.join(__dirname, "..", ...parts);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.copyFileSync(source, destination);
}
