import React, { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAdminProducts } from "../hooks/useAdminProducts.js";
import { adminProductService } from "../services/adminProductService.js";
import { validateProduct, generateSlug } from "../services/validateProduct.js";
import ValidationReport from "../components/ValidationReport.jsx";
import { TextInput, Select, RichTextarea, TagInput } from "../components/forms/TextInput.jsx";
import { NutritionEditor, ProcessingFlowEditor, MicrobiologyEditor, AdulterationEditor, ImageUploader, ReferenceEditor } from "../components/forms/FieldEditors.jsx";

const STEPS = ["Basic Info", "Classification", "Nutrition & Quality", "Science", "Compliance & Media", "Review"];
const NOVA_OPTIONS = [{ value: 1, label: "1 — Unprocessed / Minimally Processed" }, { value: 2, label: "2 — Processed Culinary Ingredient" }, { value: 3, label: "3 — Processed Food" }, { value: 4, label: "4 — Ultra-Processed Food" }];
const CATEGORY_LIST = ["Bakery Products","Beverages","Cereals & Millets","Confectionery","Dehydrated Foods","Edible Oils","Eggs","Fermented Foods","Fish & Seafood","Fruits","Herbs","Infant & Clinical Nutrition","Leafy Vegetables","Meat & Poultry","Milk & Dairy","Mushrooms","Nuts & Seeds","Oilseeds","Packaged Foods","Pulses & Legumes","Ready-to-Cook Foods","Ready-to-Eat Foods","Roots & Tubers","Snack Foods","Spices & Condiments","Ultra-Processed Foods","Vegetables"];

const EMPTY = { id:"", slug:"", name:"", scientificName:"", nova:"", icon:"", origin:"", overview:"", image:"", images:[], category:"", subcategory:"", tags:[], keywords:[], labValues:{}, qualityParameters:[], processingFlow:[], microbiology:{}, adulteration:[], storage:"", shelfLife:"", fssai:{ reference:"", note:"" }, references:[], schemaVersion:1, source:"admin" };

function StepBar({ current, total }) {
  return (
    <div style={{ display: "flex", gap: 0, marginBottom: 28 }}>
      {STEPS.map((label, i) => {
        const done   = i < current;
        const active = i === current;
        return (
          <div key={i} style={{ flex: 1, position: "relative" }}>
            <div style={{ height: 4, background: done || active ? "#0891b2" : "var(--border)", transition: "background .2s" }} />
            <div style={{ fontSize: 10, marginTop: 5, fontWeight: active ? 700 : 400, color: active ? "#0891b2" : done ? "#16a34a" : "var(--text-secondary)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {done ? "✓ " : `${i + 1}. `}{label}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Section({ title, children }) {
  return (
    <div style={{ marginBottom: 24 }}>
      {title && <div style={{ fontSize: 13, fontWeight: 800, color: "var(--text-primary)", marginBottom: 14, paddingBottom: 8, borderBottom: "1px solid var(--border)" }}>{title}</div>}
      {children}
    </div>
  );
}

function Grid({ children }) {
  return <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 16px" }}>{children}</div>;
}

export default function ProductWizard() {
  const { slug }     = useParams();
  const navigate     = useNavigate();
  const { products, save } = useAdminProducts();
  const isEdit       = !!slug;
  const [step,       setStep]    = useState(0);
  const [product,    setProduct] = useState(EMPTY);
  const [loading,    setLoading] = useState(isEdit);
  const [saving,     setSaving]  = useState(false);
  const [result,     setResult]  = useState(null);  // { ok, errors, warnings }
  const [touchedSlug,setTouchedSlug] = useState(false);

  // Load existing product when editing
  useEffect(() => {
    if (!isEdit) return;
    (async () => {
      const p = await adminProductService.getProduct(slug);
      if (p) setProduct({ ...EMPTY, ...p, _originalSlug: p.slug });
      setLoading(false);
    })();
  }, [isEdit, slug]);

  const set = useCallback((field, value) => {
    setProduct(prev => {
      const next = { ...prev, [field]: value };
      // Auto-generate slug from name (unless user manually edited it)
      if (field === "name" && !touchedSlug) {
        next.slug = generateSlug(value);
        next.id   = next.slug;
      }
      if (field === "slug") { next.id = value; setTouchedSlug(true); }
      return next;
    });
  }, [touchedSlug]);

  const setNested = useCallback((parent, field, value) => {
    setProduct(prev => ({ ...prev, [parent]: { ...(prev[parent] || {}), [field]: value } }));
  }, []);

  // Per-step validation (blocking errors only)
  const stepErrors = useCallback((s) => {
    const allSlugs = products.map(p => p.slug);
    const v = validateProduct(product, { existingSlugs: allSlugs, originalSlug: product._originalSlug });
    if (s === 0) return v.errors.filter(e => ["name","slug","nova"].includes(e.field));
    if (s === 1) return v.errors.filter(e => ["category"].includes(e.field));
    return [];
  }, [product, products]);

  const next = () => {
    const errs = stepErrors(step);
    if (errs.length) { setResult({ ok: false, errors: errs, warnings: [] }); return; }
    setResult(null);
    setStep(s => Math.min(s + 1, STEPS.length - 1));
    window.scrollTo(0, 0);
  };
  const back = () => { setResult(null); setStep(s => Math.max(s - 1, 0)); window.scrollTo(0, 0); };

  const handleSave = async () => {
    setSaving(true);
    const res = await save(product);
    setResult(res);
    setSaving(false);
    if (res.ok) {
      setTimeout(() => navigate("/admin/products"), 800);
    }
  };

  if (loading) return <div style={{ padding: 40, textAlign: "center" }}>Loading product…</div>;

  return (
    <div style={{ maxWidth: 760, margin: "0 auto" }}>
      <div style={{ marginBottom: 20 }}>
        <button onClick={() => navigate("/admin/products")} style={{ background: "none", border: "none", color: "var(--text-secondary)", cursor: "pointer", fontSize: 13 }}>← Products</button>
        <h1 style={{ fontWeight: 800, fontSize: 20, marginTop: 6 }}>{isEdit ? `Edit: ${product.name || slug}` : "Add New Product"}</h1>
      </div>

      <StepBar current={step} total={STEPS.length} />

      {result && <ValidationReport errors={result.errors} warnings={result.warnings} score={result.score} />}
      {result?.ok && <div style={{ background: "#dcfce7", color: "#15803d", padding: "10px 16px", borderRadius: 8, marginBottom: 16, fontSize: 13, fontWeight: 700 }}>✓ Product saved successfully! Redirecting…</div>}

      {/* ── Step 0: Basic Info ── */}
      {step === 0 && (
        <Section title="Basic Information">
          <TextInput label="Product Name" value={product.name} onChange={v => set("name", v)} required placeholder="e.g. Organic Brown Rice" />
          <Grid>
            <TextInput label="Slug (URL key)" value={product.slug} onChange={v => set("slug", v)} required placeholder="organic_brown_rice" monospace hint="Auto-generated from name. Must be unique." />
            <TextInput label="Icon (emoji)" value={product.icon} onChange={v => set("icon", v)} placeholder="🌾" />
          </Grid>
          <Select label="NOVA Group" value={product.nova} onChange={v => set("nova", Number(v))} options={NOVA_OPTIONS} placeholder="Select NOVA…" required />
          <Grid>
            <TextInput label="Scientific Name" value={product.scientificName} onChange={v => set("scientificName", v)} placeholder="Oryza sativa" />
            <TextInput label="Origin / Region" value={product.origin} onChange={v => set("origin", v)} placeholder="South Asia" />
          </Grid>
          <RichTextarea label="Overview / Description" value={product.overview} onChange={v => set("overview", v)} rows={5} placeholder="Describe the product, its significance, and uses…" />
        </Section>
      )}

      {/* ── Step 1: Classification ── */}
      {step === 1 && (
        <Section title="Classification">
          <Grid>
            <Select label="Category" value={product.category} onChange={v => set("category", v)} options={CATEGORY_LIST} placeholder="Select category…" required />
            <TextInput label="Subcategory" value={product.subcategory} onChange={v => set("subcategory", v)} placeholder="e.g. whole_grain" />
          </Grid>
          <TagInput label="Tags" value={product.tags} onChange={v => set("tags", v)} hint="Press Enter or comma to add tags" />
          <TagInput label="Keywords (for search)" value={product.keywords} onChange={v => set("keywords", v)} hint="Additional search terms" />
        </Section>
      )}

      {/* ── Step 2: Nutrition & Quality ── */}
      {step === 2 && (
        <>
          <Section title="Nutrition / Lab Values">
            <NutritionEditor value={product.labValues} onChange={v => set("labValues", v)} />
          </Section>
          <Section title="Quality Parameters">
            <div style={{ fontSize: 12, color: "var(--text-secondary)", marginBottom: 8 }}>Add measurable quality parameters (moisture, protein, fat, etc.)</div>
            {(product.qualityParameters || []).map((p, i) => (
              <div key={i} style={{ display: "flex", gap: 8, marginBottom: 6 }}>
                <input placeholder="Parameter name" value={p.name || ""} onChange={e => { const a = [...product.qualityParameters]; a[i] = { ...a[i], name: e.target.value }; set("qualityParameters", a); }} style={{ flex: 2, padding: "6px 9px", borderRadius: 7, border: "1px solid var(--border)", background: "var(--card-bg)", color: "var(--text-primary)", fontSize: 12, outline: "none" }} />
                <input placeholder="Min" value={p.min || ""} onChange={e => { const a = [...product.qualityParameters]; a[i] = { ...a[i], min: e.target.value }; set("qualityParameters", a); }} style={{ flex: 1, padding: "6px 9px", borderRadius: 7, border: "1px solid var(--border)", background: "var(--card-bg)", color: "var(--text-primary)", fontSize: 12, outline: "none" }} />
                <input placeholder="Max" value={p.max || ""} onChange={e => { const a = [...product.qualityParameters]; a[i] = { ...a[i], max: e.target.value }; set("qualityParameters", a); }} style={{ flex: 1, padding: "6px 9px", borderRadius: 7, border: "1px solid var(--border)", background: "var(--card-bg)", color: "var(--text-primary)", fontSize: 12, outline: "none" }} />
                <input placeholder="Unit" value={p.unit || ""} onChange={e => { const a = [...product.qualityParameters]; a[i] = { ...a[i], unit: e.target.value }; set("qualityParameters", a); }} style={{ flex: 1, padding: "6px 9px", borderRadius: 7, border: "1px solid var(--border)", background: "var(--card-bg)", color: "var(--text-primary)", fontSize: 12, outline: "none" }} />
                <button onClick={() => set("qualityParameters", product.qualityParameters.filter((_, idx) => idx !== i))} style={{ padding: "4px 10px", background: "#fee2e2", color: "#dc2626", border: "none", borderRadius: 7, cursor: "pointer" }}>×</button>
              </div>
            ))}
            <button onClick={() => set("qualityParameters", [...(product.qualityParameters || []), { name: "", min: "", max: "", unit: "" }])} style={{ padding: "5px 12px", border: "1px dashed var(--border)", background: "transparent", color: "#0891b2", borderRadius: 7, cursor: "pointer", fontSize: 12, marginTop: 4 }}>+ Add parameter</button>
          </Section>
        </>
      )}

      {/* ── Step 3: Science ── */}
      {step === 3 && (
        <>
          <Section><ProcessingFlowEditor value={product.processingFlow} onChange={v => set("processingFlow", v)} /></Section>
          <Section><MicrobiologyEditor value={product.microbiology} onChange={v => set("microbiology", v)} /></Section>
          <Section><AdulterationEditor value={product.adulteration} onChange={v => set("adulteration", v)} /></Section>
          <Section title="Storage & Shelf Life">
            <Grid>
              <TextInput label="Storage Conditions" value={product.storage} onChange={v => set("storage", v)} placeholder="e.g. Cool, dry place below 25°C" />
              <TextInput label="Shelf Life" value={product.shelfLife} onChange={v => set("shelfLife", v)} placeholder="e.g. 12 months" />
            </Grid>
          </Section>
        </>
      )}

      {/* ── Step 4: Compliance & Media ── */}
      {step === 4 && (
        <>
          <Section title="FSSAI">
            <Grid>
              <TextInput label="FSSAI Reference" value={product.fssai?.reference} onChange={v => setNested("fssai", "reference", v)} placeholder="Schedule / Regulation no." />
              <TextInput label="FSSAI Note" value={product.fssai?.note} onChange={v => setNested("fssai", "note", v)} placeholder="Any specific standard note" />
            </Grid>
          </Section>
          <Section><ReferenceEditor value={product.references} onChange={v => set("references", v)} /></Section>
          <Section>
            <ImageUploader value={product.image} onChange={v => set("image", v)} extraImages={product.images} onExtraChange={v => set("images", v)} />
          </Section>
        </>
      )}

      {/* ── Step 5: Review ── */}
      {step === 5 && (
        <Section title="Review">
          <div style={{ background: "var(--bg-secondary)", borderRadius: 12, padding: 16, marginBottom: 16 }}>
            <pre style={{ fontSize: 11, color: "var(--text-secondary)", overflowX: "auto", maxHeight: 400, whiteSpace: "pre-wrap", wordBreak: "break-all" }}>
              {JSON.stringify({ ...product, _originalSlug: undefined }, null, 2)}
            </pre>
          </div>
          <ValidationReport
            {...validateProduct(product, { existingSlugs: products.map(p => p.slug), originalSlug: product._originalSlug })}
          />
        </Section>
      )}

      {/* Navigation */}
      <div style={{ display: "flex", gap: 10, marginTop: 28, paddingTop: 20, borderTop: "1px solid var(--border)" }}>
        {step > 0 && <button onClick={back} style={outBtn}>← Back</button>}
        <div style={{ flex: 1 }} />
        {step < STEPS.length - 1 && <button onClick={next} style={primaryBtn}>Next →</button>}
        {step === STEPS.length - 1 && (
          <button onClick={handleSave} disabled={saving} style={{ ...primaryBtn, background: saving ? "#64748b" : "#16a34a" }}>
            {saving ? "Saving…" : isEdit ? "✓ Save Changes" : "✓ Create Product"}
          </button>
        )}
      </div>
    </div>
  );
}

const primaryBtn = { padding: "10px 22px", background: "#0891b2", color: "#fff", border: "none", borderRadius: 9, cursor: "pointer", fontSize: 14, fontWeight: 700 };
const outBtn     = { padding: "10px 18px", background: "transparent", color: "var(--text-secondary)", border: "1px solid var(--border)", borderRadius: 9, cursor: "pointer", fontSize: 14 };
