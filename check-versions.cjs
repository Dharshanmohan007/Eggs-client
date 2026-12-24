
const fs = require("fs");
const path = require("path");
const semver = require("semver");

let invalidCount = 0;

function scan(dir) {
  for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, item.name);

    if (item.isDirectory()) {
      scan(fullPath);
      continue;
    }

    if (item.name === "package.json") {
      try {
        const pkg = JSON.parse(fs.readFileSync(fullPath, "utf8"));

        if (
          pkg.version !== undefined &&
          !semver.valid(pkg.version)
        ) {
          console.log("INVALID:", fullPath, JSON.stringify(pkg.version));
          invalidCount++;
        }
      } catch (error) {
        console.log("READ ERROR:", fullPath, error.message);
      }
    }
  }
}

scan("node_modules");

console.log("Invalid versions:", invalidCount);
