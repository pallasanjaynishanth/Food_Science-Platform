/**
 * importExport.js
 * -----------------------------------------------------------------------
 * Browser-side import and export helpers for JSON, CSV, and XLSX.
 * All functions are pure/async, no React, no side effects beyond
 * triggering browser file download.
 *
 * XLSX uses the `xlsx` (SheetJS) library (npm install xlsx).
 * CSV is native (no library needed).
 * -----------------------------------------------------------------------
 */

// ── EXPORT ────────────────────────────────────────────────────────────────

/** Trigger browser download of any Blob */
function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a   = document.createElement("a");
  a.href  = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/** Flatten one product for tabular export (CSV / XLSX) */
function flattenProduct(p) {
  return {
    id:                p.id || p.slug,
    slug:              p.slug,
    name:              p.name,
    scientificName:    p.scientificName || "",
    nova:              p.nova,
    icon:              p.icon || "",
    category:          p.category || "",
    subcategory:       p.subcategory || "",
    origin:            p.origin || "",
    overview:          (p.overview || "").replace(/\n/g, " "),
    image:             p.image || "",
    storage:           p.storage || "",
    shelfLife:         p.shelfLife || "",
    fssaiReference:    p.fssai?.reference || "",
    fssaiNote:         p.fssai?.note || "",
    keywords:          (p.keywords || []).join(", "),
    tags:              (p.tags || []).join(", "),
    source:            p.source || "",
  };
}

export function exportJSON(products, filename = "products.json") {
  const blob = new Blob([JSON.stringify(products, null, 2)], { type: "application/json" });
  downloadBlob(blob, filename);
}

export function exportCSV(products, filename = "products.csv") {
  if (!products.length) return;
  const rows = products.map(flattenProduct);
  const headers = Object.keys(rows[0]);
  const escape  = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const csv = [
    headers.join(","),
    ...rows.map(r => headers.map(h => escape(r[h])).join(",")),
  ].join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  downloadBlob(blob, filename);
}

export async function exportXLSX(products, filename = "products.xlsx") {
  const { utils, writeFile } = await import("xlsx");
  const rows = products.map(flattenProduct);
  const ws   = utils.json_to_sheet(rows);
  const wb   = utils.book_new();
  utils.book_append_sheet(wb, ws, "Products");
  writeFile(wb, filename);
}

// ── IMPORT ────────────────────────────────────────────────────────────────

/** Parse raw JSON text into an array of product-shaped objects */
export function parseJSONImport(text) {
  const parsed = JSON.parse(text); // throws on bad JSON — caller should catch
  if (Array.isArray(parsed)) return parsed;
  if (parsed && typeof parsed === "object") {
    // Support { products: [...] } wrapper or { slug: { ...product } } map
    if (Array.isArray(parsed.products)) return parsed.products;
    return Object.entries(parsed).map(([slug, v]) => ({ slug, ...v }));
  }
  throw new Error("JSON must be an array of products or an object keyed by slug");
}

/** Parse CSV text into an array of product-shaped objects */
export function parseCSVImport(text) {
  const lines = text.split(/\r?\n/).filter(Boolean);
  if (lines.length < 2) throw new Error("CSV must have a header row and at least one data row");
  const headers = lines[0].split(",").map(h => h.trim().replace(/^"|"$/g, ""));
  return lines.slice(1).map(line => {
    const values = [];
    let current = "";
    let inQuote  = false;
    for (const ch of line) {
      if (ch === '"') { inQuote = !inQuote; continue; }
      if (ch === "," && !inQuote) { values.push(current); current = ""; continue; }
      current += ch;
    }
    values.push(current);
    const obj = {};
    headers.forEach((h, i) => { obj[h] = values[i]?.trim() ?? ""; });
    // Coerce types
    if (obj.nova)     obj.nova     = Number(obj.nova);
    if (obj.keywords) obj.keywords = obj.keywords ? obj.keywords.split(",").map(s => s.trim()).filter(Boolean) : [];
    if (obj.tags)     obj.tags     = obj.tags     ? obj.tags.split(",").map(s => s.trim()).filter(Boolean) : [];
    return obj;
  });
}

/** Parse an XLSX file (ArrayBuffer) into an array of product-shaped objects */
export async function parseXLSXImport(arrayBuffer) {
  const { read, utils } = await import("xlsx");
  const wb = read(arrayBuffer, { type: "array" });
  const ws = wb.Sheets[wb.SheetNames[0]];
  const rows = utils.sheet_to_json(ws, { defval: "" });
  return rows.map(r => ({
    ...r,
    nova:     r.nova     ? Number(r.nova)                                          : undefined,
    keywords: r.keywords ? String(r.keywords).split(",").map(s => s.trim()).filter(Boolean) : [],
    tags:     r.tags     ? String(r.tags).split(",").map(s => s.trim()).filter(Boolean)     : [],
  }));
}

/** Read a File object and dispatch to the right parser */
export async function parseImportFile(file) {
  const ext = file.name.split(".").pop().toLowerCase();
  if (ext === "json") {
    const text = await file.text();
    return parseJSONImport(text);
  }
  if (ext === "csv") {
    const text = await file.text();
    return parseCSVImport(text);
  }
  if (ext === "xlsx" || ext === "xls") {
    const buf = await file.arrayBuffer();
    return parseXLSXImport(buf);
  }
  throw new Error(`Unsupported file type: .${ext}. Use .json, .csv, or .xlsx`);
}
