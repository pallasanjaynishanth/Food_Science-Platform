import { useState, useCallback } from "react";
import { parseImportFile } from "../services/importExport.js";
import { validateBatch } from "../services/validateProduct.js";
import { adminProductService } from "../services/adminProductService.js";

/**
 * useImport
 * Handles the full import pipeline:
 *   1. File chosen  → parse()
 *   2. Parse done   → validate() (batch)
 *   3. User reviews → commit() (saves valid rows)
 */
export function useImport(onComplete) {
  const [stage,   setStage]   = useState("idle");   // idle | parsing | preview | importing | done
  const [parsed,  setParsed]  = useState([]);
  const [valid,   setValid]   = useState([]);
  const [invalid, setInvalid] = useState([]);
  const [progress,setProgress]= useState(0);
  const [error,   setError]   = useState(null);

  const parse = useCallback(async (file, existingSlugs = []) => {
    setStage("parsing");
    setError(null);
    try {
      const rows = await parseImportFile(file);
      const { valid: v, invalid: inv } = validateBatch(rows, existingSlugs);
      setParsed(rows);
      setValid(v);
      setInvalid(inv);
      setStage("preview");
    } catch (e) {
      setError(e.message);
      setStage("idle");
    }
  }, []);

  const commit = useCallback(async () => {
    setStage("importing");
    setProgress(0);
    let saved = 0;
    for (const product of valid) {
      try {
        await adminProductService.saveProduct(product);
        saved++;
        setProgress(Math.round((saved / valid.length) * 100));
      } catch (e) {
        console.warn("Import skip:", product.slug, e.message);
      }
    }
    setStage("done");
    onComplete?.(saved);
  }, [valid, onComplete]);

  const reset = useCallback(() => {
    setStage("idle");
    setParsed([]);
    setValid([]);
    setInvalid([]);
    setProgress(0);
    setError(null);
  }, []);

  return { stage, parsed, valid, invalid, progress, error, parse, commit, reset };
}
