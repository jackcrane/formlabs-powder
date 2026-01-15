import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";

/* ==================== setup ==================== */

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const materials = {};
const ignoredKeys = [];

const CATEGORY_ROOT = "public_fields.categories";

/* ==================== flatten ==================== */

/**
 * Flatten rules:
 * - Objects recurse
 * - ONLY `public_fields.categories` is structurally traversed
 *   (expects FPS-style [{ key, values }])
 * - ALL arrays are atomic values (JSON.stringify compare)
 */
const flatten = (value, prefix = "", out = {}) => {
  if (value === null || typeof value !== "object") {
    out[prefix] = value;
    return out;
  }

  if (Array.isArray(value)) {
    // Structural traversal ONLY for categories root
    if (
      prefix === CATEGORY_ROOT &&
      value.every(
        (v) => v && typeof v === "object" && "key" in v && "values" in v
      )
    ) {
      for (const item of value) {
        const base = `${prefix}.${item.key}`;
        flatten(item.values, base, out);
      }
      return out;
    }

    // All other arrays → atomic
    out[prefix] = value;
    return out;
  }

  for (const [k, v] of Object.entries(value)) {
    const p = prefix ? `${prefix}.${k}` : k;
    flatten(v, p, out);
  }

  return out;
};

/* ==================== delete ==================== */

const deletePath = (obj, path) => {
  const parts = path.split(".");
  let cur = obj;

  for (let i = 0; i < parts.length - 1; i++) {
    if (!cur || !(parts[i] in cur)) return;
    cur = cur[parts[i]];
  }

  delete cur[parts.at(-1)];
};

/* ==================== load materials ==================== */

const loadMaterials = async () => {
  const filesDir = path.resolve(__dirname, "../files");
  const entries = await fs.readdir(filesDir);
  const fpsFiles = entries.filter((n) => n.endsWith(".fps"));

  for (const file of fpsFiles) {
    const raw = await fs.readFile(path.join(filesDir, file), "utf8");
    const obj = JSON.parse(raw);
    delete obj.underlying_material;
    materials[obj.metadata.name] = obj;
  }
};

await loadMaterials();

/* ==================== analyze ==================== */

const valueMap = new Map();

for (const mat of Object.values(materials)) {
  const flat = flatten(mat);

  for (const [key, value] of Object.entries(flat)) {
    if (!valueMap.has(key)) valueMap.set(key, new Set());
    valueMap.get(key).add(JSON.stringify(value));
  }
}

/* ==================== prune invariants ==================== */

for (const [key, values] of valueMap.entries()) {
  // identical across all materials → remove
  if (values.size === 1) {
    ignoredKeys.push(key);
    for (const mat of Object.values(materials)) {
      deletePath(mat, key);
    }
  }
}

/* ==================== output ==================== */

ignoredKeys.sort();

console.log("Ignored invariant keys:");
for (const k of ignoredKeys) {
  console.log("  -", k);
}

await fs.writeFile("./materials.json", JSON.stringify(materials, null, 2));
