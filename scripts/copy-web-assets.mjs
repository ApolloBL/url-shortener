import { copyFile, mkdir } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const srcDir = join(root, "web");
const outDir = join(root, "dist", "web");

const ASSETS = ["index.html", "styles.css"];

await mkdir(outDir, { recursive: true });
await Promise.all(ASSETS.map((file) => copyFile(join(srcDir, file), join(outDir, file))));

console.log(`[build:web] copied ${ASSETS.join(", ")} → dist/web`);
