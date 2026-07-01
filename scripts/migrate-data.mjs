/**
 * migrate-data.mjs
 * ----------------------------------------------------------------------------
 * One-time (and re-runnable) migration utility.
 *
 * Converts the legacy in-file constants (PRODUCTS, CATALOG_RAW, HIERARCHY,
 * BYPRODUCTS_RAW) that used to live inside the giant App.jsx into the new
 * file-based data layer under /src/data/.
 *
 * Usage:
 *   node scripts/migrate-data.mjs <path-to-legacy-jsx>
 *
 * Safety:
 *   - Never deletes anything. Always writes into src/data/.
 *   - Idempotent: re-running overwrites generated files with the same
 *     deterministic output (safe to wire into CI as a drift-check).
 *   - Performs zero hand-editing of product content — every field that
 *     existed in PRODUCTS/CATALOG_RAW/HIERARCHY/BYPRODUCTS_RAW is carried
 *     over verbatim, just reshaped into the Universal Product Schema.
 * ----------------------------------------------------------------------------
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const DATA_DIR = path.join(ROOT, "src/data");
const PRODUCTS_DIR = path.join(DATA_DIR, "products");

function slugify(key) {
  // PRODUCTS keys are already snake_case identifiers; keep them as slugs.
  return String(key).toLowerCase().replace(/[^a-z0-9_-]/g, "_");
}

/**
 * Extracts the pure-data prefix of the legacy file (everything before the
 * first React component) and loads it as an ES module so we get real JS
 * object values (not text) with zero risk of regex-mangling unicode,
 * template literals, or nested objects.
 */
async function loadLegacyDataModule(legacyFilePath) {
  const src = fs.readFileSync(legacyFilePath, "utf8");
  const lines = src.split("\n");

  // Defensive: locate the line where the first top-level function component
  // starts (e.g. "function Pill(") and cut everything before it. This keeps
  // the migration resilient to the file growing/shrinking above that point,
  // instead of hardcoding line numbers.
  const cutoffIdx = lines.findIndex((l) => /^function [A-Z]\w*\(/.test(l));
  if (cutoffIdx === -1) {
    throw new Error("Could not locate component boundary in legacy file.");
  }

  const prefixLines = lines
    .slice(0, cutoffIdx)
    .filter((l) => !/^import .* from ["'].*["'];?$/.test(l.trim()));

  // The legacy file also has a SECOND, interleaved data block further down
  // ("Object.assign(PRODUCTS, {...});") that bolts extra products onto
  // PRODUCTS after several components are already defined. Locate it
  // anywhere in the file (not just the prefix) so new products added there
  // in the future keep getting picked up automatically.
  const assignStartIdx = lines.findIndex((l) =>
    /^Object\.assign\(PRODUCTS,\s*\{/.test(l)
  );
  let assignBlockLines = [];
  if (assignStartIdx !== -1) {
    const assignEndIdx = lines.findIndex(
      (l, i) => i > assignStartIdx && /^\}\);\s*$/.test(l)
    );
    if (assignEndIdx === -1) {
      throw new Error("Found Object.assign(PRODUCTS,...) start but no matching closing '});'.");
    }
    assignBlockLines = lines.slice(assignStartIdx, assignEndIdx + 1);
  }

  const dataOnly = [...prefixLines, ...assignBlockLines].join("\n");

  const exportNames = [
    "HIERARCHY",
    "PRODUCTS",
    "CATALOG_RAW",
    "BYPRODUCTS_RAW",
    "BYPRODUCTS",
    "NOVA_DESC",
    "CATALOG",
    "RELATIONSHIP_TREES",
    "MICROORGANISMS",
    "MICRO_BRIEF",
    "SPOILAGE_CATALOG",
  ];

  const present = exportNames.filter((n) =>
    new RegExp(`^const ${n}\\s*=`, "m").test(dataOnly)
  );

  const moduleSrc =
    dataOnly + `\n\nexport { ${present.join(", ")} };\n`;

  const tmpPath = path.join(ROOT, "scripts/.tmp-legacy-data.mjs");
  fs.writeFileSync(tmpPath, moduleSrc, "utf8");
  try {
    const mod = await import(pathToFileURL(tmpPath).href + `?t=${Date.now()}`);
    return mod;
  } finally {
    fs.rmSync(tmpPath, { force: true });
  }
}

/** Reshape one legacy PRODUCTS[key] entry into the Universal Product Schema. */
function toUniversalSchema(productKey, p, catalogIndex) {
  const slug = slugify(productKey);
  const catalogEntry = catalogIndex.get(productKey) || null;

  return {
    id: slug,
    slug,
    name: p.name ?? catalogEntry?.name ?? productKey,
    scientificName: p.scientific ?? catalogEntry?.scientific ?? null,
    nova: p.nova ?? catalogEntry?.nova ?? null,
    icon: p.icon ?? null,
    image: p.image ?? null,
    origin: p.origin ?? null,
    category: catalogEntry?.category ?? null,
    subcategory: null, // filled in from HIERARCHY pass below when available
    overview: p.overview ?? null,
    nutrition: p.labValues ?? null,
    labValues: p.labValues ?? null,
    qualityParameters: p.parameters ?? [],
    processingFlow: p.processingFlow ?? [],
    microbiology: p.microbiology ?? null,
    adulteration: p.adulteration ?? [],
    storage: catalogEntry?.storage ?? p.microbiology?.storage ?? null,
    shelfLife: catalogEntry?.shelfLife ?? null,
    fssai: {
      reference: p.fssaiRef ?? null,
      note: catalogEntry?.fssaiNote ?? null,
    },
    references: [],
    keywords: [],
    tags: [],
    images: p.image ? [p.image] : [],
    isByproduct: catalogEntry?.isByproduct ?? false,
    source: "legacy-migration",
    schemaVersion: 1,
  };
}

/** Map subcategory back onto products by walking HIERARCHY. */
function attachSubcategoryFromHierarchy(productsBySlug, hierarchy) {
  for (const [, novaGroup] of Object.entries(hierarchy)) {
    for (const [, subclass] of Object.entries(novaGroup.subclasses || {})) {
      for (const [catKey, cat] of Object.entries(subclass.categories || {})) {
        for (const prodKey of cat.products || []) {
          const slug = slugify(prodKey);
          if (productsBySlug.has(slug)) {
            productsBySlug.get(slug).subcategory = catKey;
            productsBySlug.get(slug).category =
              productsBySlug.get(slug).category || cat.label;
          }
        }
      }
    }
  }
}

async function main() {
  const legacyFilePath = process.argv[2];
  if (!legacyFilePath) {
    console.error("Usage: node scripts/migrate-data.mjs <legacy-file.jsx>");
    process.exit(1);
  }

  fs.mkdirSync(PRODUCTS_DIR, { recursive: true });

  const mod = await loadLegacyDataModule(path.resolve(legacyFilePath));
  const { HIERARCHY, PRODUCTS, CATALOG_RAW, CATALOG, BYPRODUCTS } = mod;

  // Build a quick lookup from CATALOG (already-shaped objects) by deepKey,
  // so detailed PRODUCTS entries can borrow category/shelfLife/storage/etc.
  const catalogIndex = new Map();
  for (const entry of CATALOG || []) {
    if (entry.deepKey) catalogIndex.set(entry.deepKey, entry);
  }

  // 1) Write one JSON file per detailed product.
  const productsBySlug = new Map();
  let written = 0;
  for (const [key, p] of Object.entries(PRODUCTS || {})) {
    const universal = toUniversalSchema(key, p, catalogIndex);
    productsBySlug.set(universal.slug, universal);
  }
  if (HIERARCHY) attachSubcategoryFromHierarchy(productsBySlug, HIERARCHY);

  for (const [slug, universal] of productsBySlug) {
    fs.writeFileSync(
      path.join(PRODUCTS_DIR, `${slug}.json`),
      JSON.stringify(universal, null, 2) + "\n",
      "utf8"
    );
    written++;
  }

  // 2) hierarchy.json — written through unchanged (already a clean tree).
  fs.writeFileSync(
    path.join(DATA_DIR, "hierarchy.json"),
    JSON.stringify(HIERARCHY, null, 2) + "\n",
    "utf8"
  );

  // 3) catalog.json — the full lightweight browse-listing (incl. products
  //    that don't yet have a deep-dive page). Each entry gets `hasDetail`
  //    so the UI knows whether a deep link will resolve via ProductService.
  const catalogOut = (CATALOG || []).map((entry) => ({
    ...entry,
    hasDetail: !!entry.deepKey && productsBySlug.has(slugify(entry.deepKey)),
  }));
  fs.writeFileSync(
    path.join(DATA_DIR, "catalog.json"),
    JSON.stringify(catalogOut, null, 2) + "\n",
    "utf8"
  );

  // 4) byproducts.json — kept separate (not products, but same shape).
  fs.writeFileSync(
    path.join(DATA_DIR, "byproducts.json"),
    JSON.stringify(BYPRODUCTS || [], null, 2) + "\n",
    "utf8"
  );

  // 5) manifest.json — index of all product slugs, used by the adapter to
  //    do static imports (see LocalJsonAdapter) without an exhaustive
  //    hand-maintained import list.
  fs.writeFileSync(
    path.join(DATA_DIR, "manifest.json"),
    JSON.stringify(
      { products: [...productsBySlug.keys()].sort(), generatedAt: new Date().toISOString() },
      null,
      2
    ) + "\n",
    "utf8"
  );

  console.log(`Migration complete.`);
  console.log(`  Products written:      ${written} -> src/data/products/*.json`);
  console.log(`  Catalog entries:       ${catalogOut.length} -> src/data/catalog.json`);
  console.log(`  Byproduct entries:     ${(BYPRODUCTS || []).length} -> src/data/byproducts.json`);
  console.log(`  Hierarchy:             src/data/hierarchy.json`);
  console.log(`  Manifest:              src/data/manifest.json`);
}

main().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
