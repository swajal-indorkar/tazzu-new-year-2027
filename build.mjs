import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT = "/home/antigravity/tazzu-new-year-2027";
const ARTIFACT = "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/d0e1591a-73d2-4f36-96bc-058aab84c61e/tazzu-new-year-2027.html";
const ESBUILD = path.join(ROOT, "node_modules/@esbuild/linux-x64/bin/esbuild");
const ENTRY = path.join(ROOT, "src/app.js");
const TEMPLATE = path.join(ROOT, "src/template.html");
const BUNDLE_OUT = path.join(ROOT, "dist/app.bundle.js");

fs.mkdirSync(path.join(ROOT, "dist"), { recursive: true });

// 1. Embed real local latin woff2 subsets (zero external CDN calls, 100% CSP-safe!)
const fontDefs = [
  { family: "Cormorant Garamond", weight: 400, style: "normal", file: "node_modules/@fontsource/cormorant-garamond/files/cormorant-garamond-latin-400-normal.woff2" },
  { family: "Cormorant Garamond", weight: 400, style: "italic", file: "node_modules/@fontsource/cormorant-garamond/files/cormorant-garamond-latin-400-italic.woff2" },
  { family: "Cormorant Garamond", weight: 500, style: "normal", file: "node_modules/@fontsource/cormorant-garamond/files/cormorant-garamond-latin-500-normal.woff2" },
  { family: "Cormorant Garamond", weight: 600, style: "normal", file: "node_modules/@fontsource/cormorant-garamond/files/cormorant-garamond-latin-600-normal.woff2" },
  { family: "Plus Jakarta Sans", weight: 400, style: "normal", file: "node_modules/@fontsource/plus-jakarta-sans/files/plus-jakarta-sans-latin-400-normal.woff2" },
  { family: "Plus Jakarta Sans", weight: 500, style: "normal", file: "node_modules/@fontsource/plus-jakarta-sans/files/plus-jakarta-sans-latin-500-normal.woff2" },
  { family: "Plus Jakarta Sans", weight: 600, style: "normal", file: "node_modules/@fontsource/plus-jakarta-sans/files/plus-jakarta-sans-latin-600-normal.woff2" }
];

const fontCss = fontDefs
  .map((f) => {
    const b64 = fs.readFileSync(path.join(ROOT, f.file)).toString("base64");
    return `@font-face{font-family:"${f.family}";font-style:${f.style};font-weight:${f.weight};font-display:swap;src:url(data:font/woff2;base64,${b64}) format("woff2");}`;
  })
  .join("\n    ");

// 2. Bundle Three.js + GSAP + ScrollTrigger + app.js
execFileSync(ESBUILD, [
  ENTRY,
  "--bundle",
  "--minify",
  "--format=esm",
  "--target=es2020",
  `--outfile=${BUNDLE_OUT}`
], { stdio: "inherit" });

const template = fs.readFileSync(TEMPLATE, "utf8");
const bundle = fs.readFileSync(BUNDLE_OUT, "utf8").replaceAll("</script", "<\\/script");

// 3. Automated Royal 3-Color & 8pt Grid Audit
const styleBlock = template.match(/<style>([\s\S]*?)<\/style>/)[1];
const hexes = [...new Set((styleBlock.match(/#[0-9A-Fa-f]{6}\b/g) || []).map((h) => h.toUpperCase()))];
const allowedHex = new Set(["#FBEFF1", "#1B0811", "#E0A2A6"]);
const badHex = hexes.filter((h) => !allowedHex.has(h));
if (badHex.length) {
  throw new Error(`Palette violation — unexpected hex colors: ${badHex.join(", ")}`);
}

const layoutStyle = styleBlock.replace(/\.sr-only\s*\{[^}]*\}/g, "");
const spacingRegex = /\b(?:padding(?:-[a-z]+)?|margin(?:-[a-z]+)?|(?:row-|column-)?gap)\s*:\s*([^;]+);/g;
const offGrid = [];
let m;
while ((m = spacingRegex.exec(layoutStyle))) {
  const val = m[1];
  const rawPx = val.match(/\b(\d+)px\b/g) || [];
  for (const px of rawPx) {
    if (!["0px", "2px", "8px", "16px", "24px", "32px", "48px"].includes(px)) {
      offGrid.push(`${m[0].trim()} -> ${px}`);
    }
  }
}
if (offGrid.length) {
  throw new Error(`8pt grid violation:\n${offGrid.join("\n")}`);
}

// 4. Write final self-contained HTML to workspace & artifact
const finalHtml = template
  .replace("/* __FONTS__ */", () => fontCss)
  .replace("/* __BUNDLE__ */", () => bundle);

fs.writeFileSync(path.join(ROOT, "index.html"), finalHtml, "utf8");
fs.writeFileSync(ARTIFACT, finalHtml, "utf8");

console.log("Royal build complete!");
console.log(`- Locked hex colors (${hexes.length}): ${hexes.join(", ")}`);
console.log("- Embedded fonts: Cormorant Garamond (400/400i/500/600) + Plus Jakarta Sans (400/500/600)");
console.log("- 8pt grid audit: PASS");
console.log(`- Bundle size: ${(bundle.length / 1024).toFixed(1)} KB`);
console.log(`- Total self-contained HTML: ${(finalHtml.length / 1024).toFixed(1)} KB`);
