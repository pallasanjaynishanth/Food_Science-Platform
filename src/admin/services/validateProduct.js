/**
 * validateProduct.js
 * -----------------------------------------------------------------------
 * Pure validation logic. Returns { valid, errors, warnings } where:
 *   errors   → block saving (required fields, duplicate slug, bad format)
 *   warnings → shown but don't block (missing image, no overview, etc.)
 *
 * Used by the wizard, the bulk importer, and the future AI queue reviewer.
 * -----------------------------------------------------------------------
 */

const SLUG_RE = /^[a-z0-9][a-z0-9_-]*[a-z0-9]$|^[a-z0-9]$/;

export function validateProduct(product, { existingSlugs = [], originalSlug = null } = {}) {
  const errors   = [];
  const warnings = [];

  const req = (field, label) => {
    if (!product[field]?.toString().trim())
      errors.push({ field, message: `${label} is required` });
  };

  // ── Required ──────────────────────────────────────────────────────
  req("name",     "Product name");
  req("slug",     "Slug");
  req("nova",     "NOVA group");
  req("category", "Category");

  // Slug format
  if (product.slug && !SLUG_RE.test(product.slug)) {
    errors.push({
      field: "slug",
      message: "Slug must be lowercase, alphanumeric, underscores or hyphens",
    });
  }

  // Duplicate slug (exclude current product's own slug when editing)
  const otherSlugs = existingSlugs.filter(s => s !== originalSlug);
  if (product.slug && otherSlugs.includes(product.slug)) {
    errors.push({ field: "slug", message: `Slug "${product.slug}" already exists` });
  }

  // NOVA range
  const nova = Number(product.nova);
  if (product.nova !== undefined && product.nova !== "" && (nova < 1 || nova > 4 || !Number.isInteger(nova))) {
    errors.push({ field: "nova", message: "NOVA must be 1, 2, 3, or 4" });
  }

  // ── Warnings ──────────────────────────────────────────────────────
  if (!product.scientificName?.trim())
    warnings.push({ field: "scientificName", message: "Scientific name is recommended" });

  const hasImage = product.image?.trim() || product.images?.length;
  if (!hasImage)
    warnings.push({ field: "image", message: "No product image provided" });

  if (!product.overview?.trim())
    warnings.push({ field: "overview", message: "Overview description is missing" });

  const hasNutrition = product.labValues && Object.keys(product.labValues).length > 0;
  if (!hasNutrition)
    warnings.push({ field: "labValues", message: "Nutrition / lab values not provided" });

  if (!product.fssai?.reference?.trim())
    warnings.push({ field: "fssai", message: "FSSAI reference not provided" });

  if (!product.processingFlow?.length)
    warnings.push({ field: "processingFlow", message: "Processing flow steps not added" });

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    score: Math.round(
      (1 -
        errors.length * 0.25 -
        warnings.length * 0.05) *
      100
    ),
  };
}

/**
 * Validate a batch of raw import rows.
 * Returns { valid: Product[], invalid: { row, errors }[] }
 */
export function validateBatch(rows, existingSlugs = []) {
  const valid   = [];
  const invalid = [];
  const seenSlugs = [...existingSlugs];

  rows.forEach((row, i) => {
    const result = validateProduct(row, { existingSlugs: seenSlugs, originalSlug: null });
    if (result.valid) {
      valid.push(row);
      if (row.slug) seenSlugs.push(row.slug);
    } else {
      invalid.push({ row: i + 1, data: row, errors: result.errors, warnings: result.warnings });
    }
  });

  return { valid, invalid };
}

/** Auto-generate a URL-safe slug from a product name */
export function generateSlug(name = "") {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s_-]/g, "")
    .replace(/\s+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_|_$/g, "");
}
