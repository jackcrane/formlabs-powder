import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const materials = {};

const process = async () => {
  const filesDir = path.resolve(__dirname, "../files");
  const entries = await fs.readdir(filesDir);

  const fpsFiles = entries.filter((name) => name.endsWith(".fps"));

  for (const file of fpsFiles) {
    const fullPath = path.join(filesDir, file);
    const raw = await fs.readFile(fullPath, "utf8");
    const obj = JSON.parse(raw);
    delete obj.underlying_material;
    materials[obj.metadata.name] = obj;
  }
};

await process();

await fs.writeFile("./materials.json", JSON.stringify(materials, null, 2));
