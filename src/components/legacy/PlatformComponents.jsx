import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useProductData } from "../../context/ProductDataContext.jsx";
import { useDebouncedValue } from "../../hooks/useDebouncedValue.js";
import { useProgressiveList } from "../../hooks/useProgressiveList.js";

// ─── DESIGN TOKENS ────────────────────────────────────────────────────────────
const T = {
  green: { 900:"#052e16", 800:"#14532d", 700:"#15803d", 600:"#16a34a", 400:"#4ade80", 100:"#dcfce7", 50:"#f0fdf4" },
  amber: { 700:"#b45309", 600:"#d97706", 100:"#fef3c7" },
  red:   { 700:"#b91c1c", 600:"#dc2626", 100:"#fee2e2", 50:"#fff1f2" },
  blue:  { 700:"#1d4ed8", 600:"#2563eb", 100:"#dbeafe" },
  purple:{ 700:"#6d28d9", 600:"#7c3aed", 100:"#ede9fe" },
  gray:  { 900:"#111827", 800:"#1f2937", 700:"#374151", 600:"#4b5563", 400:"#9ca3af", 200:"#e5e7eb", 100:"#f3f4f6", 50:"#f9fafb" },
};

// ─── PRODUCT DATA ──────────────────────────────────────────────────────────
// HIERARCHY, PRODUCTS, CATALOG_RAW, and BYPRODUCTS used to be hardcoded here.
// They now live in /src/data/*.json and are loaded through ProductService.
// See /src/context/ProductDataContext.jsx — every component below reads
// PRODUCTS / CATALOG / HIERARCHY from useProductData() instead of a module
// constant. See Milestone 2/3 notes for the migration + adapter pattern.
// ─── PRODUCT RELATIONSHIP TREES (Raw → Intermediate → By-product → Processed → Value-added) ─
// Built only for the 10 deep-dive PRODUCTS entries, per agreed scope.
// Node `key` either points to a PRODUCTS deep-dive id, a CATALOG/BYPRODUCTS id, or is a
// free-standing label (no link) when no matching entry exists yet.
// Node `type`: raw | intermediate | byproduct | processed | valueadded
const RELATIONSHIP_TREES = {
  wheat_whole: {
    root:{label:"Wheat (Whole Grain)", key:"wheat_whole", type:"raw"},
    branches:[
      { label:"Intermediate Products", type:"intermediate", nodes:[
        {label:"Cleaned & Tempered Wheat", key:null, type:"intermediate"},
        {label:"Atta (Whole Wheat Flour)", key:"wheat_whole", type:"intermediate"},
        {label:"Maida (Refined Flour)", key:null, type:"intermediate"},
        {label:"Semolina (Suji/Rava)", key:"semolina_suji_rava", type:"intermediate"},
      ]},
      { label:"By-products", type:"byproduct", nodes:[
        {label:"Wheat Bran", key:"wheat_bran", type:"byproduct"},
        {label:"Wheat Germ", key:"wheat_germ", type:"byproduct"},
      ]},
      { label:"Processed Products", type:"processed", nodes:[
        {label:"Bread (White/Whole Wheat)", key:"white_bread_sliced", type:"processed"},
        {label:"Biscuits", key:"biscuits_glucose_marie", type:"processed"},
        {label:"Pasta / Macaroni", key:"pasta_dried", type:"processed"},
        {label:"Vermicelli", key:"vermicelli_plain", type:"processed"},
      ]},
      { label:"Value-added Products", type:"valueadded", nodes:[
        {label:"Fortified Atta (+Fe, Folic Acid, B12)", key:null, type:"valueadded"},
        {label:"Instant Noodles", key:"instant_noodles", type:"valueadded"},
        {label:"Breakfast Cereal", key:"breakfast_cereal_sugar_coated", type:"valueadded"},
      ]},
    ]
  },
  mango: {
    root:{label:"Mango (Fresh Fruit)", key:"mango", type:"raw"},
    branches:[
      { label:"Intermediate Products", type:"intermediate", nodes:[
        {label:"Ripened Mango Pulp", key:null, type:"intermediate"},
        {label:"Mango Puree (Aseptic)", key:null, type:"intermediate"},
      ]},
      { label:"By-products", type:"byproduct", nodes:[
        {label:"Mango Peel", key:"citrus_peel_dried", type:"byproduct"},
        {label:"Mango Kernel/Seed", key:null, type:"byproduct"},
        {label:"Fruit Pomace", key:"fruit_pomace", type:"byproduct"},
      ]},
      { label:"Processed Products", type:"processed", nodes:[
        {label:"Mango Pickle (Achaar)", key:"mango_pickle_achaar", type:"processed"},
        {label:"Dried Mango Slices", key:null, type:"processed"},
        {label:"Mango Pulp (Canned/Tinned)", key:null, type:"processed"},
      ]},
      { label:"Value-added Products", type:"valueadded", nodes:[
        {label:"Mango Juice / Drink", key:"fruit_drink_sweetened_10_fruit", type:"valueadded"},
        {label:"Mango Jam", key:null, type:"valueadded"},
        {label:"Mango Ice Cream", key:"ice_cream", type:"valueadded"},
        {label:"Mango Leather (Aam Papad)", key:null, type:"valueadded"},
      ]},
    ]
  },
  mustard_oil: {
    root:{label:"Mustard Seed", key:null, type:"raw"},
    branches:[
      { label:"Intermediate Products", type:"intermediate", nodes:[
        {label:"Crude Mustard Oil (Cold-pressed)", key:"mustard_oil", type:"intermediate"},
        {label:"Miscella (Solvent-extracted)", key:null, type:"intermediate"},
      ]},
      { label:"By-products", type:"byproduct", nodes:[
        {label:"Mustard Oil Cake", key:"oil_cake", type:"byproduct"},
        {label:"Lecithin (Gum Fraction)", key:"lecithin", type:"byproduct"},
      ]},
      { label:"Processed Products", type:"processed", nodes:[
        {label:"Refined Mustard Oil (RBD)", key:"mustard_oil", type:"processed"},
      ]},
      { label:"Value-added Products", type:"valueadded", nodes:[
        {label:"Mustard Oil-based Pickle Base", key:"mango_pickle_achaar", type:"valueadded"},
        {label:"Cattle Feed (from Oil Cake)", key:"oil_cake", type:"valueadded"},
      ]},
    ]
  },
  curd: {
    root:{label:"Raw Milk", key:"fresh_milk_cow", type:"raw"},
    branches:[
      { label:"Intermediate Products", type:"intermediate", nodes:[
        {label:"Pasteurized Milk", key:"toned_milk_pasteurized", type:"intermediate"},
        {label:"Standardized Milk", key:null, type:"intermediate"},
      ]},
      { label:"By-products", type:"byproduct", nodes:[
        {label:"Whey", key:"whey", type:"byproduct"},
        {label:"Skim Milk (from standardization)", key:"skim_milk", type:"byproduct"},
      ]},
      { label:"Processed Products", type:"processed", nodes:[
        {label:"Curd / Dahi", key:"curd", type:"processed"},
        {label:"Buttermilk (Chaas)", key:"butter_milk_chaas", type:"processed"},
        {label:"Shrikhand", key:null, type:"processed"},
      ]},
      { label:"Value-added Products", type:"valueadded", nodes:[
        {label:"Flavoured/Sweetened Yogurt", key:"flavored_yogurt_sweetened", type:"valueadded"},
        {label:"Probiotic Drinks", key:null, type:"valueadded"},
      ]},
    ]
  },
  instant_noodles: {
    root:{label:"Wheat Flour (Refined)", key:null, type:"raw"},
    branches:[
      { label:"Intermediate Products", type:"intermediate", nodes:[
        {label:"Alkaline Noodle Dough", key:null, type:"intermediate"},
        {label:"Steamed Noodle Sheet", key:null, type:"intermediate"},
      ]},
      { label:"By-products", type:"byproduct", nodes:[
        {label:"Frying Oil Sludge", key:null, type:"byproduct"},
      ]},
      { label:"Processed Products", type:"processed", nodes:[
        {label:"Fried Noodle Block", key:"instant_noodles", type:"processed"},
      ]},
      { label:"Value-added Products", type:"valueadded", nodes:[
        {label:"Instant Noodles (with Seasoning Sachet)", key:"instant_noodles", type:"valueadded"},
        {label:"Cup Noodles (RTE format)", key:null, type:"valueadded"},
      ]},
    ]
  },
  potato: {
    root:{label:"Potato (Fresh Tuber)", key:"potato", type:"raw"},
    branches:[
      { label:"Intermediate Products", type:"intermediate", nodes:[
        {label:"Cured & Graded Potato", key:null, type:"intermediate"},
        {label:"Potato Slices (Blanched)", key:null, type:"intermediate"},
      ]},
      { label:"By-products", type:"byproduct", nodes:[
        {label:"Potato Peel", key:"vegetable_trimmings", type:"byproduct"},
        {label:"Potato Starch Wastewater", key:null, type:"byproduct"},
      ]},
      { label:"Processed Products", type:"processed", nodes:[
        {label:"Potato Chips (Flavored)", key:"potato_chips", type:"processed"},
        {label:"Frozen French Fries", key:null, type:"processed"},
        {label:"Potato Starch", key:null, type:"processed"},
      ]},
      { label:"Value-added Products", type:"valueadded", nodes:[
        {label:"Potato Flakes (Instant Mash)", key:null, type:"valueadded"},
        {label:"Aloo Tikki (RTC/Frozen)", key:null, type:"valueadded"},
      ]},
    ]
  },
  ghee: {
    root:{label:"Raw Milk / Cream", key:"fresh_milk_cow", type:"raw"},
    branches:[
      { label:"Intermediate Products", type:"intermediate", nodes:[
        {label:"Cream (35–40% fat)", key:null, type:"intermediate"},
        {label:"Butter", key:"butter", type:"intermediate"},
      ]},
      { label:"By-products", type:"byproduct", nodes:[
        {label:"Buttermilk (from churning)", key:"butter_milk_chaas", type:"byproduct"},
        {label:"Ghee Residue (Brown Milk Solids)", key:null, type:"byproduct"},
      ]},
      { label:"Processed Products", type:"processed", nodes:[
        {label:"Ghee (Clarified Butter Fat)", key:"ghee", type:"processed"},
      ]},
      { label:"Value-added Products", type:"valueadded", nodes:[
        {label:"Flavoured Ghee (Herb/Spice-infused)", key:null, type:"valueadded"},
        {label:"Ghee-based Sweets (Barfi/Laddu)", key:"traditional_indian_sweet_barfi", type:"valueadded"},
      ]},
    ]
  },
  banana: {
    root:{label:"Banana (Fresh Fruit)", key:"banana", type:"raw"},
    branches:[
      { label:"Intermediate Products", type:"intermediate", nodes:[
        {label:"Green (Unripe) Dehanded Banana", key:null, type:"intermediate"},
        {label:"Ripened Banana", key:"banana", type:"intermediate"},
      ]},
      { label:"By-products", type:"byproduct", nodes:[
        {label:"Banana Peel", key:null, type:"byproduct"},
        {label:"Banana Pseudostem Fibre", key:null, type:"byproduct"},
      ]},
      { label:"Processed Products", type:"processed", nodes:[
        {label:"Banana Chips (Fried)", key:null, type:"processed"},
        {label:"Dried Banana / Banana Powder", key:null, type:"processed"},
      ]},
      { label:"Value-added Products", type:"valueadded", nodes:[
        {label:"Banana Puree (Baby Food Input)", key:null, type:"valueadded"},
        {label:"Banana-based Energy Bar", key:null, type:"valueadded"},
      ]},
    ]
  },
  potato_chips: {
    root:{label:"Potato (Chipping Variety)", key:"potato", type:"raw"},
    branches:[
      { label:"Intermediate Products", type:"intermediate", nodes:[
        {label:"Washed, Peeled, Sliced Potato", key:null, type:"intermediate"},
        {label:"Blanched Potato Slices", key:null, type:"intermediate"},
      ]},
      { label:"By-products", type:"byproduct", nodes:[
        {label:"Potato Peel Waste", key:"vegetable_trimmings", type:"byproduct"},
        {label:"Used Frying Oil", key:null, type:"byproduct"},
      ]},
      { label:"Processed Products", type:"processed", nodes:[
        {label:"Fried Potato Chip (Plain/Salted)", key:null, type:"processed"},
      ]},
      { label:"Value-added Products", type:"valueadded", nodes:[
        {label:"Flavoured Potato Chips", key:"potato_chips", type:"valueadded"},
        {label:"Baked/Low-fat Potato Chips", key:null, type:"valueadded"},
      ]},
    ]
  },
  canned_tomato: {
    root:{label:"Tomato (Fresh)", key:"tomato", type:"raw"},
    branches:[
      { label:"Intermediate Products", type:"intermediate", nodes:[
        {label:"Washed & Blanched Tomato", key:null, type:"intermediate"},
        {label:"Tomato Pulp/Crush", key:null, type:"intermediate"},
      ]},
      { label:"By-products", type:"byproduct", nodes:[
        {label:"Tomato Peel & Seed Pomace", key:"fruit_pomace", type:"byproduct"},
      ]},
      { label:"Processed Products", type:"processed", nodes:[
        {label:"Canned Tomatoes (Whole/Crushed)", key:"canned_tomato", type:"processed"},
        {label:"Tomato Puree", key:null, type:"processed"},
        {label:"Tomato Paste", key:null, type:"processed"},
        {label:"Sun-dried Tomato", key:null, type:"processed"},
        {label:"Tomato Powder", key:null, type:"processed"},
      ]},
      { label:"Value-added Products", type:"valueadded", nodes:[
        {label:"Tomato Sauce", key:null, type:"valueadded"},
        {label:"Tomato Ketchup", key:"tomato_ketchup", type:"valueadded"},
        {label:"Tomato Juice", key:null, type:"valueadded"},
        {label:"Tomato Soup (Canned)", key:"tomato_soup_canned", type:"valueadded"},
      ]},
    ]
  },
};


const MICROORGANISMS = [
  {
    id:"salmonella", name:"Salmonella spp.", group:"pathogen", color:T.red[600],
    scientific:"Salmonella enterica (multiple serovars)", icon:"⚠️",
    morphology:"Gram-negative, non-spore-forming rod (1–5 μm × 0.7–1.5 μm). Motile (peritrichous flagella). Facultative anaerobe.",
    classification:"Phylum: Proteobacteria | Class: Gammaproteobacteria | Order: Enterobacterales | Family: Enterobacteriaceae",
    foods:["Poultry & eggs (transovarian transmission)","Raw meat (cross-contamination)","Dairy products","Fresh produce (sprouts, leafy greens)","Spices (chilli, black pepper)","Peanut butter"],
    growth:{ "Temp Range":"5–47°C", "Optimum Temp":"35–37°C", "pH Range":"3.8–9.5", "Optimum pH":"6.5–7.5", "aw Min":0.94, "NaCl Tolerance":"Up to 8–9%", "Oxygen":"Facultative anaerobe" },
    diseases:[
      { name:"Salmonellosis (Non-typhoidal)", onset:"6–72 hours (typically 12–36h)", symptoms:"Diarrhea, fever (38–39°C), abdominal cramps, vomiting, headache", duration:"4–7 days (self-limiting in healthy individuals)", severity:"Serious in elderly, infants, immunocompromised — bacteremia, reactive arthritis" },
      { name:"Typhoid Fever (S. Typhi)", onset:"7–21 days", symptoms:"Sustained fever, rose spots, splenomegaly, bradycardia, neurological symptoms", duration:"2–4 weeks", severity:"Life-threatening without treatment; mortality 10–30% untreated" },
    ],
    infective_dose:"10²–10⁴ cells (ID₅₀ ~10⁵–10⁸ but may be lower in fatty foods)",
    control:["Heat: destroy at 72°C/15 sec (milk) or 75°C/15 sec (meat)","Refrigeration < 5°C prevents growth","Proper handwashing and personal hygiene","Separate raw from ready-to-eat","HACCP in poultry processing (Salmonella-specific CCPs)","Vaccination (S. Typhi in endemic areas)"],
    detection:["ISO 6579 (Pre-enrichment in BPW → Selective enrichment in RV/SC broth → Plating on XLD/BGA agar → Biochemical + Serological confirmation)","Real-time PCR (invA gene target)","ELISA — rapid screening","Lateral flow immunoassay"],
    fssai:"Absent in 25g (FSSAI FSS (Food Products Standards) Regulations 2011) — mandatory absence for all RTE foods, eggs, poultry, dairy.",
    spoilageAppearance:"Salmonella does not produce visible spoilage — food can appear, smell, and taste normal yet contain infectious levels. This makes it particularly dangerous.",
    image:"https://upload.wikimedia.org/wikipedia/commons/thumb/8/86/Salmonella_typhimurium.jpg/320px-Salmonella_typhimurium.jpg"
  },
  {
    id:"listeria", name:"Listeria monocytogenes", group:"pathogen", color:"#7c3aed",
    scientific:"Listeria monocytogenes (Murray et al. 1926)", icon:"⚠️",
    morphology:"Gram-positive, non-spore-forming, short rod (0.5–2 μm × 0.5 μm). Tumbling motility at 25°C. Beta-hemolytic on blood agar.",
    classification:"Phylum: Firmicutes | Class: Bacilli | Order: Lactobacillales | Family: Listeriaceae",
    foods:["Ready-to-eat deli meats and hot dogs","Soft ripened cheeses (Brie, Camembert, Queso Fresco)","Smoked fish and seafood","Raw milk and unpasteurized dairy","Fresh cut produce (melons, salads)","Ice cream (historical outbreak)"],
    growth:{ "Temp Range":"0–45°C (PSYCHROTROPHIC — grows at refrigerator temps!)", "Optimum Temp":"30–37°C", "pH Range":"4.4–9.6", "Optimum pH":"7.0–7.2", "aw Min":0.90, "NaCl Tolerance":"Up to 10–12%", "Oxygen":"Facultative anaerobe" },
    diseases:[
      { name:"Listeriosis (Invasive)", onset:"3–70 days (average 21 days)", symptoms:"Septicemia, meningitis, encephalitis, stillbirth/premature birth (in pregnant women)", duration:"Weeks to months", severity:"30% case fatality rate; highest mortality of any foodborne pathogen. Priority 1 concern." },
      { name:"Febrile Gastroenteritis (Non-invasive)", onset:"24 hours", symptoms:"Fever, diarrhea, headache, myalgia", duration:"2–3 days", severity:"Mild, self-limiting in healthy individuals" },
    ],
    infective_dose:"< 1000 cells in high-risk populations (pregnant, elderly, immunocompromised)",
    control:["Avoid raw/unpasteurized dairy and soft cheeses during pregnancy","Reheat RTE foods to >74°C before consumption","HACCP environmental monitoring in food plants (niches, drains, equipment joints)","Cold chain below 4°C mandatory — BUT psychrotrophic growth at 4°C still possible over time","Listericidal step (pasteurization, heat treatment) as mandatory CCP","Sanitation with quaternary ammonium compounds, peracetic acid"],
    detection:["ISO 11290-1: Enrichment in Half Fraser broth → Fraser broth → PALCAM/ALOA agar → Confirmation","Real-time PCR (hlyA gene target)","VIDAS Listeria assay (ELFA immunoassay — 48h)","Next-generation sequencing for outbreak traceback"],
    fssai:"Absent in 25g (FSSAI) — strictest standard applicable to all RTE, dairy, and processed foods.",
    spoilageAppearance:"No visible spoilage — RTE food with Listeria appears completely normal. This is the core danger: invisible contamination, long incubation, severe outcome.",
    image:"https://upload.wikimedia.org/wikipedia/commons/thumb/0/0e/Listeria_monocytogenes_PHIL_2287_lores.jpg/320px-Listeria_monocytogenes_PHIL_2287_lores.jpg"
  },
  {
    id:"aspergillus_flavus", name:"Aspergillus flavus", group:"spoilage_pathogen", color:T.amber[600],
    scientific:"Aspergillus flavus Link (1809)", icon:"🍄",
    morphology:"Filamentous fungus. Yellow-green conidial heads (biseriate). Colonies: flat, granular, yellow-green. Produces aflatoxin B1 (most potent naturally occurring hepatocarcinogen).",
    classification:"Phylum: Ascomycota | Class: Eurotiomycetes | Order: Eurotiales | Family: Aspergillaceae",
    foods:["Maize / Corn (field and storage contamination)","Groundnuts / Peanuts (critical crop)","Cottonseed","Tree nuts (almonds, pistachios, pecans)","Rice, wheat, sorghum","Spices (chilli, coriander, turmeric)","Figs and dried fruits"],
    growth:{ "Temp Range":"12–48°C", "Optimum Temp":"25–37°C", "pH Range":"2–11.5", "Optimum pH":"5.0–6.5", "aw Min":0.78, "RH Min":"78% RH for aflatoxin production" },
    diseases:[
      { name:"Aflatoxicosis (Acute)", onset:"Hours to days (high dose)", symptoms:"Fever, jaundice, vomiting, edema, hemorrhage, fulminant hepatic failure", duration:"Days to death", severity:"High-dose acute exposure can be fatal. Kenya 2004 outbreak: 317 cases, 125 deaths." },
      { name:"Aflatoxicosis (Chronic — Hepatocellular Carcinoma)", onset:"Months to years (chronic low-dose)", symptoms:"Hepatocellular carcinoma (IARC Group 1 carcinogen — definite human carcinogen)", duration:"Chronic / Irreversible", severity:"Responsible for up to 550,000 liver cancer deaths annually worldwide; synergistic with Hepatitis B." },
    ],
    infective_dose:"Aflatoxin B1 — no safe level. FSSAI limit: 10 μg/kg (ppb) total aflatoxins; 2 ppb in baby foods.",
    control:["Pre-harvest: resistant varieties, controlled irrigation, biological control (Aflasafe)","Post-harvest: rapid drying (aw < 0.70), proper storage (cool, dry, sealed)","HACCP with incoming raw material testing (ELISA screening)","Sorting — discard visually moldy/damaged kernels","Cold storage for prolonged shelf-life","Irradiation (permitted in some countries)"],
    detection:["ELISA (rapid, quantitative — lateral flow strips for field use)","HPLC with fluorescence detection (confirmatory)","TLC (thin layer chromatography — screening)","Immunoaffinity column cleanup + HPLC (ISO 16050)","UV fluorescence: AFB1 fluoresces blue-violet under UV 365 nm"],
    fssai:"FSSAI Contaminants Regulations 2011: Total Aflatoxins max 10 μg/kg (groundnut, cereal); AFB1 max 5 μg/kg (general); 2 μg/kg (baby foods).",
    spoilageAppearance:"Yellow-green fluffy mold colonies on grains, groundnuts, or spices. Note: aflatoxin can be present WITHOUT visible mold (invisible contamination). Contaminated groundnuts may appear shrivelled, discoloured, cracked.",
    image:"https://upload.wikimedia.org/wikipedia/commons/thumb/c/ca/Aspergillus_flavus_head_cropped.jpg/320px-Aspergillus_flavus_head_cropped.jpg"
  },
  {
    id:"lactobacillus", name:"Lactobacillus spp. (LAB)", group:"beneficial", color:T.green[600],
    scientific:"Lactobacillus spp. (multiple species)", icon:"✅",
    morphology:"Gram-positive, non-spore-forming rods (varying shape). Catalase-negative. Obligately or facultatively anaerobic. Major lactic acid bacteria (LAB) in food fermentation.",
    classification:"Phylum: Firmicutes | Class: Bacilli | Order: Lactobacillales | Family: Lactobacillaceae",
    foods:["Curd / Dahi (L. delbrueckii subsp. bulgaricus)","Cheese (L. helveticus, L. casei)","Sourdough bread (L. sanfranciscensis)","Idli/Dosa batter fermentation","Pickles (L. plantarum)","Fermented beverages (Kefir, Koumiss)","Probiotic supplements and functional foods"],
    growth:{ "Temp Range":"2–53°C (species dependent)", "Optimum Temp":"30–40°C (thermophilic LAB: 40–45°C)", "pH Range":"3.5–8.0", "Optimum pH":"5.5–6.2", "aw":"> 0.90", "Oxygen":"Anaerobic to aerotolerant" },
    diseases:[
      { name:"Generally GRAS (Generally Recognized As Safe)", onset:"N/A", symptoms:"None in healthy individuals. Very rare opportunistic infection in severely immunocompromised patients.", duration:"N/A", severity:"Extremely low risk; among safest food microorganisms." },
    ],
    infective_dose:"N/A (beneficial — no infectious dose concept)",
    control:["Optimization of fermentation conditions (temp, pH, substrate)","Use of defined starter cultures with known probiotic properties","Cold chain to maintain viability of probiotic strains","Accurate CFU count on label (FSSAI probiotic guidelines: ≥10⁶ CFU/g at end of shelf life)"],
    detection:["Selective culture media (MRS agar — DeMan Rogosa Sharpe)","16S rRNA gene sequencing for species identification","PFGE, RAPD for strain-level typing","API 50 CHL biochemical identification system"],
    fssai:"FSSAI Probiotic Guidelines (2023): Probiotic foods must declare species and strain, viable count at MFG, and viable count at end of shelf life (min 10⁶ CFU/g or mL). Health claims require FSSAI pre-approval.",
    spoilageAppearance:"LAB are beneficial producers of lactic acid, lowering pH to inhibit pathogens. Visual: white, smooth, glossy colonies on MRS agar. In food: curd formation, tangy aroma, increased viscosity — signs of successful fermentation, not spoilage.",
    image:"https://upload.wikimedia.org/wikipedia/commons/thumb/e/ea/Lactobacillus_sp_07.png/320px-Lactobacillus_sp_07.png"
  },
  {
    id:"clostridium_botulinum", name:"Clostridium botulinum", group:"pathogen", color:T.red[700],
    scientific:"Clostridium botulinum (van Ermengem 1897)", icon:"☠️",
    morphology:"Gram-positive, spore-forming, anaerobic rod (2–10 μm × 0.5–2 μm). Spores subterminal, oval, heat-resistant (destroy at 121°C). Motile (peritrichous flagella).",
    classification:"Phylum: Firmicutes | Class: Clostridia | Order: Clostridiales | Family: Clostridiaceae",
    foods:["Improperly canned low-acid foods (vegetables, meats, fish)","Vacuum-packed or MAP foods (anaerobic conditions)","Fermented fish (Alaskan Native traditional foods)","Honey (C. botulinum spores — infant botulism risk < 1 year)","Garlic-in-oil preparations","Home-canned low-acid vegetables (beans, corn, beets)"],
    growth:{ "Temp Range":"3.3–50°C (Type A/B); 3.3–45°C (nonproteolytic Type B/E/F)", "Optimum Temp":"35–37°C", "pH Range":"> 4.6 for toxin production", "Optimum pH":"6.0–8.0", "aw Min":0.94, "NaCl Tolerance":"<5% (inhibits growth)", "Oxygen":"Strict anaerobe" },
    diseases:[
      { name:"Foodborne Botulism", onset:"12–72 hours (range 2h–8 days)", symptoms:"Descending flaccid paralysis: diplopia, dysarthria, dysphagia, ptosis → respiratory failure", duration:"Weeks to months; recovery slow (nerve terminal regeneration)", severity:"LIFE-THREATENING. 5–15% case fatality in treated cases; >60% without treatment. 10 spores of protein toxin can be lethal." },
      { name:"Infant Botulism (< 1 year)", onset:"3–30 days post-ingestion of spores", symptoms:"'Floppy baby' syndrome: constipation, weak cry, hypotonia, poor feeding", duration:"Weeks to months", severity:"Serious; ICU management. Honey is primary vehicle." },
    ],
    infective_dose:"Botulinum toxin: 1–2 ng/kg body weight (lethal dose). 1 gram pure toxin could kill >1 million people — most potent biological toxin.",
    control:["Commercial sterilization: 121°C/3 min (F₀≥3) for low-acid canned foods","Never taste-test home-canned foods","Acidification below pH 4.6 prevents toxin production","Refrigeration + nitrites (cured meats) inhibit growth","Never feed honey to infants <1 year","Proper HACCP validation of canning retort processes","Botulism antitoxin (heptavalent) for treatment"],
    detection:["Mouse bioassay (gold standard — highly sensitive, regulatory accepted)","ELISA for toxin detection","Real-time PCR (bont gene targets)","Mass spectrometry (Endopep-MS)"],
    fssai:"FSSAI mandatory HACCP for canning operations. Low-acid canned foods: F₀ ≥ 3 min (12D process for C. botulinum). pH < 4.6 foods considered acidified — no risk. Never commercial-sterilize honey — spores heat-resistant.",
    spoilageAppearance:"Proteolytic strains: swollen cans (gas production), putrid odor, discoloration. Non-proteolytic strains (most dangerous): NO visible changes — food appears, smells, and tastes completely normal yet contains lethal toxin.",
    image:"https://upload.wikimedia.org/wikipedia/commons/thumb/f/f2/Clostridium_botulinum.jpg/320px-Clostridium_botulinum.jpg"
  },
  {
    id:"penicillium", name:"Penicillium spp.", group:"spoilage_pathogen", color:"#0891b2",
    scientific:"Penicillium Link (1809) — >300 species", icon:"🍄",
    morphology:"Filamentous fungus. Blue-green to grey-green conidia borne in brush-like penicilli (branching conidiophores). Common contaminant in cool, humid environments.",
    classification:"Phylum: Ascomycota | Class: Eurotiomycetes | Order: Eurotiales | Family: Aspergillaceae",
    foods:["Bread and bakery products (P. expansum, P. roqueforti)","Citrus fruits (P. digitatum — green mold; P. italicum — blue mold)","Apples and stone fruits (P. expansum → Patulin)","Cheese mold (P. roqueforti in Roquefort; P. camemberti in Camembert)","Corn, wheat, nuts (Ochratoxin A — P. verrucosum)","Jams and canned fruits if seal broken"],
    growth:{ "Temp Range":"0–35°C (psychrotrophic — grows at refrigerator temp!)", "Optimum Temp":"20–25°C", "pH Range":"2.0–9.0", "Optimum pH":"4.0–6.5", "aw Min":0.78, "RH Min":"78% RH" },
    diseases:[
      { name:"Patulin Contamination (from P. expansum)", onset:"N/A — mycotoxin ingestion", symptoms:"Gastrointestinal disturbance, potential carcinogenicity (IARC Group 3 — unclassifiable). Genotoxic in vitro.", duration:"N/A", severity:"FSSAI limit: 50 μg/kg in apple juice (Patulin)" },
      { name:"Ochratoxin A (from P. verrucosum)", onset:"Chronic", symptoms:"Nephrotoxic, immunosuppressive, teratogenic, probable carcinogen (IARC Group 2B)", duration:"Chronic accumulation", severity:"WHO concern — endemic nephropathy associated with OTA exposure in Balkans" },
    ],
    infective_dose:"Mycotoxin-based — no viable cell dose; toxin limits apply.",
    control:["Maintain storage RH below 70%","Rapid cooling of bakery products before packaging","Modified atmosphere packaging (CO₂)","Antifungal agents in bread (calcium propionate — FSSAI permitted)","Discard moldy bread entirely — do not just remove visible mold (toxins diffuse through)","Cold chain for fruits"],
    detection:["Cultural: PDA, Czapek Yeast Extract Agar — characteristic colony morphology","Microscopy: penicillate conidiophores","Patulin: HPLC-UV (ISO 22000 guidance)","Ochratoxin A: HPLC-FLD; ELISA; IAC cleanup"],
    fssai:"FSSAI Contaminants Regulations 2011: Patulin in apple juice max 50 μg/kg. Ochratoxin A: 3 μg/kg in cereals, 10 μg/kg in dried grapes.",
    spoilageAppearance:"Bread: circular blue-green mold patches, white cottony mycelium at edge, musty/earthy odor. Citrus: green (P. digitatum) or blue (P. italicum) powdery mold rings starting at injury site, softening, collapse. Cheese: intentional surface mold (beneficial) vs. contaminating color patterns.",
    image:"https://upload.wikimedia.org/wikipedia/commons/thumb/4/4e/Penicillium_spore.jpg/320px-Penicillium_spore.jpg"
  }
];

// ─── MICRO_BRIEF: SHORTER-DEPTH MICROORGANISM PROFILES ───────────────────────
// Lighter schema (8–10 key fields) for the expanded microorganism set, distinct
// from the full-depth MICROORGANISMS array above (which keeps its richer
// diseases/control/detection structure for the original 6 organisms).
// category: pathogen | spoilage | beneficial | yeast | mold | virus | parasite | starter | indicator
// NOTE ON TAXONOMY: Several lactic acid bacteria genera have undergone formal
// reclassification in recent years (e.g. many former Lactobacillus species were
// split into new genera including Lactiplantibacillus in 2020). Entries below
// use the names as commonly taught/labeled in Indian food science curricula;
// where a name may have an updated accepted genus, this has not been
// independently re-verified against the current literature in this pass.
const MICRO_BRIEF = [
  // ══ FOODBORNE PATHOGENS ══
  { id:"ecoli_o157h7", name:"Escherichia coli O157:H7", category:"pathogen", color:T.red[600], icon:"⚠️",
    classification:"Gram-negative rod | Family: Enterobacteriaceae | Shiga toxin-producing E. coli (STEC)",
    growth:{ "Temp Range":"7–46°C", "Optimum Temp":"35–40°C", "pH Range":"4.4–9.0", "aw Min":0.95 },
    foods:["Undercooked ground beef","Unpasteurized milk/juice","Contaminated leafy greens/sprouts","Petting zoo/farm contact"],
    role:"Major foodborne pathogen producing Shiga toxin; causes hemorrhagic colitis and can progress to Hemolytic Uremic Syndrome (HUS), especially in children. Very low infective dose (<100 cells).",
    detection:"Selective media (Sorbitol MacConkey agar — SMAC), PCR for stx1/stx2 genes, immunomagnetic separation, ELISA.",
    control:"Cook ground beef to 71°C internal; pasteurize milk/juice; avoid cross-contamination; wash produce thoroughly.",
    fssaiNote:"Must be absent in 25g for RTE foods, dairy, and meat products under FSSAI pathogen standards." },
  { id:"staph_aureus", name:"Staphylococcus aureus", category:"pathogen", color:T.red[600], icon:"⚠️",
    classification:"Gram-positive cocci (clusters) | Family: Staphylococcaceae | Coagulase-positive",
    growth:{ "Temp Range":"7–48°C", "Optimum Temp":"35–40°C", "pH Range":"4.0–9.8", "aw Min (toxin)":0.86 },
    foods:["Cream-filled bakery items","Cooked ham/meats handled post-cooking","Egg/potato/pasta salads","Dairy products"],
    role:"Forms heat-stable enterotoxins (survive normal cooking) from human skin/nasal carriage contamination during food handling. Causes rapid-onset vomiting illness.",
    detection:"Baird-Parker agar (selective), coagulase test, reverse passive latex agglutination (RPLA) for enterotoxin, PCR (nuc gene).",
    control:"Good personal hygiene of food handlers; exclude symptomatic staff; rapid cooling after cooking; temperature control <5°C or >60°C.",
    fssaiNote:"Enterotoxin-producing strains must be controlled via GMP/GHP; coagulase-positive staph limits specified for several product categories." },
  { id:"bacillus_cereus", name:"Bacillus cereus", category:"pathogen", color:T.red[600], icon:"⚠️",
    classification:"Gram-positive, spore-forming rod | Family: Bacillaceae | Facultative anaerobe",
    growth:{ "Temp Range":"4–55°C", "Optimum Temp":"30–37°C", "pH Range":"4.9–9.3", "aw Min":0.92 },
    foods:["Cooked rice (fried rice syndrome)","Pasta","Cooked vegetables","Reheated starchy foods held at warm temperature"],
    role:"Produces two distinct toxins: heat-stable emetic toxin (cereulide, in rice) causing vomiting, and heat-labile diarrheal enterotoxin causing diarrhea. Spores survive cooking and germinate during improper holding.",
    detection:"Mannitol Egg Yolk Polymyxin (MYP) agar, PCR for toxin genes (ces, nhe, hbl).",
    control:"Rapid cooling of cooked rice/starchy foods (<5°C within 2h); avoid prolonged warm holding; reheat thoroughly.",
    fssaiNote:"FSSAI specifies B. cereus limits in select ready-to-eat and cereal-based products." },
  { id:"clostridium_perfringens", name:"Clostridium perfringens", category:"pathogen", color:T.red[600], icon:"⚠️",
    classification:"Gram-positive, spore-forming rod | Family: Clostridiaceae | Anaerobe",
    growth:{ "Temp Range":"12–50°C", "Optimum Temp":"43–47°C (rapid growth)", "pH Range":"5.0–8.3", "aw Min":0.93 },
    foods:["Cooked meats/poultry held warm (catering, buffets)","Gravies and stews","Bulk-cooked dishes cooled slowly"],
    role:"Classic 'buffet/catering illness' organism. Spores survive cooking; rapid vegetative growth occurs during slow cooling or prolonged warm holding, followed by enterotoxin production in the gut after ingestion.",
    detection:"Tryptose Sulfite Cycloserine (TSC) agar, enterotoxin ELISA, PCR (cpe gene).",
    control:"Rapid cooling of bulk-cooked foods; hold above 60°C or below 5°C; avoid extended buffet holding at ambient temperature.",
    fssaiNote:"Relevant to FSSAI catering and mass food service hygiene guidelines (large-batch cooking/cooling protocols)." },
  { id:"campylobacter_jejuni", name:"Campylobacter jejuni", category:"pathogen", color:T.red[600], icon:"⚠️",
    classification:"Gram-negative, spiral/curved rod | Family: Campylobacteraceae | Microaerophilic",
    growth:{ "Temp Range":"30–47°C (does not grow below 30°C)", "Optimum Temp":"42–43°C", "pH Range":"4.9–9.0", "aw Min":0.98 },
    foods:["Undercooked poultry","Unpasteurized milk","Contaminated water"],
    role:"Leading global cause of bacterial gastroenteritis; associated with Guillain-Barré Syndrome (post-infectious autoimmune neuropathy) in rare cases. Very low infective dose (~500 cells).",
    detection:"Selective media (Skirrow/CCDA agar) under microaerophilic conditions, PCR, latex agglutination.",
    control:"Cook poultry to 74°C internal; prevent cross-contamination from raw poultry; pasteurize milk.",
    fssaiNote:"Covered under FSSAI poultry processing hygiene and pathogen-control guidance." },
  { id:"vibrio_cholerae", name:"Vibrio cholerae", category:"pathogen", color:T.red[600], icon:"⚠️",
    classification:"Gram-negative, comma-shaped rod | Family: Vibrionaceae | Facultative anaerobe, halophilic",
    growth:{ "Temp Range":"10–43°C", "Optimum Temp":"37°C", "pH Range":"6.0–9.5", "NaCl":"Tolerates 0–3% NaCl" },
    foods:["Contaminated water","Raw/undercooked shellfish","Street food prepared with contaminated water"],
    role:"Produces cholera toxin causing severe watery diarrhea ('rice-water stools') and rapid dehydration; can be fatal without prompt rehydration therapy.",
    detection:"TCBS (Thiosulfate Citrate Bile Salts Sucrose) agar, PCR (ctx gene), serotyping (O1/O139).",
    control:"Safe water supply, proper sewage treatment, thorough cooking of shellfish, oral cholera vaccine in endemic areas.",
    fssaiNote:"Major concern under FSSAI water-quality and street-food safety guidance; notifiable disease under public health law." },
  { id:"vibrio_parahaemolyticus", name:"Vibrio parahaemolyticus", category:"pathogen", color:T.red[600], icon:"⚠️",
    classification:"Gram-negative rod | Family: Vibrionaceae | Halophilic",
    growth:{ "Temp Range":"5–43°C", "Optimum Temp":"37°C", "NaCl":"Requires 1–8% NaCl (halophilic)" },
    foods:["Raw/undercooked shellfish and fish","Seafood cross-contaminated post-cooking"],
    role:"Leading cause of seafood-associated gastroenteritis worldwide; thrives in warm coastal/estuarine waters during summer months.",
    detection:"TCBS agar, PCR (tdh/trh virulence genes), kanagawa phenomenon test.",
    control:"Thoroughly cook seafood; refrigerate promptly after harvest; avoid cross-contamination between raw and cooked seafood.",
    fssaiNote:"Relevant under FSSAI fish and seafood safety standards, especially for export-grade processing." },
  { id:"shigella_spp", name:"Shigella spp.", category:"pathogen", color:T.red[600], icon:"⚠️",
    classification:"Gram-negative rod | Family: Enterobacteriaceae | Non-motile",
    growth:{ "Temp Range":"10–45°C", "Optimum Temp":"37°C", "pH Range":"5.0–8.0" },
    foods:["Contaminated water and raw produce","Foods handled by infected person (fecal-oral transmission)","Salads, raw vegetables"],
    role:"Causes shigellosis (bacillary dysentery) — bloody diarrhea, fever, abdominal cramps. Extremely low infective dose (as few as 10–100 cells) due to acid resistance.",
    detection:"XLD or Hektoen Enteric agar, biochemical confirmation, PCR (ipaH gene).",
    control:"Strict handwashing and food handler hygiene; safe water supply; proper sewage management.",
    fssaiNote:"Addressed under FSSAI food handler hygiene training and sanitation requirements." },
  { id:"yersinia_enterocolitica", name:"Yersinia enterocolitica", category:"pathogen", color:T.red[600], icon:"⚠️",
    classification:"Gram-negative rod | Family: Yersiniaceae | Psychrotrophic",
    growth:{ "Temp Range":"-2–44°C (grows at refrigeration temps)", "Optimum Temp":"28–29°C", "pH Range":"4.6–9.0" },
    foods:["Raw/undercooked pork","Unpasteurized milk","Contaminated water","Tofu (historical outbreak vehicle)"],
    role:"Psychrotrophic pathogen causing yersiniosis — fever, abdominal pain (can mimic appendicitis), diarrhea. Can grow slowly even under refrigeration.",
    detection:"CIN (Cefsulodin-Irgasan-Novobiocin) agar, cold enrichment technique, PCR (ail gene).",
    control:"Cook pork thoroughly; pasteurize milk; avoid cross-contamination from raw pork in food prep areas.",
    fssaiNote:"Relevant to FSSAI meat and dairy pathogen-control standards." },
  { id:"cronobacter_sakazakii", name:"Cronobacter sakazakii", category:"pathogen", color:T.red[600], icon:"⚠️",
    classification:"Gram-negative rod | Family: Enterobacteriaceae | Facultative anaerobe",
    growth:{ "Temp Range":"5.5–45°C", "Optimum Temp":"37–43°C", "aw Min":"Survives low aw extremely well (desiccation-resistant)" },
    foods:["Powdered infant formula (primary vehicle of concern)","Powdered milk products"],
    role:"Of major concern in powdered infant formula — can cause severe neonatal meningitis, sepsis, and necrotizing enterocolitis in infants, particularly premature/low-birth-weight babies. Survives drying processes well.",
    detection:"Selective chromogenic media (DFI agar), PCR, whole genome sequencing for outbreak tracing.",
    control:"Strict hygienic manufacturing of powdered formula; reconstitute formula with water >70°C; minimize holding time after reconstitution; FSSAI/WHO guidance on formula preparation.",
    fssaiNote:"Subject to FSSAI Infant Milk Substitute (IMS) Act provisions and zero-tolerance pathogen standards for infant formula." },
  { id:"aeromonas_hydrophila", name:"Aeromonas hydrophila", category:"pathogen", color:T.red[600], icon:"⚠️",
    classification:"Gram-negative rod | Family: Aeromonadaceae | Psychrotrophic, facultative anaerobe",
    growth:{ "Temp Range":"0–45°C (grows at refrigeration temps)", "Optimum Temp":"28–35°C", "pH Range":"5.5–9.0" },
    foods:["Fresh/untreated water","Raw seafood and freshwater fish","Minimally processed vegetables stored in water"],
    role:"Emerging waterborne/foodborne pathogen causing gastroenteritis; an opportunistic pathogen with greater severity risk in immunocompromised individuals.",
    detection:"Ampicillin Dextrin Agar (ADA), PCR for virulence genes (aerolysin).",
    control:"Use treated water for washing produce; proper refrigeration; thorough cooking of fish/seafood.",
    fssaiNote:"Increasingly monitored under FSSAI fresh produce and water-quality safety guidance." },

  // ══ SPOILAGE BACTERIA ══
  { id:"pseudomonas_fluorescens", name:"Pseudomonas fluorescens", category:"spoilage", color:T.amber[600], icon:"🦠",
    classification:"Gram-negative rod | Family: Pseudomonadaceae | Psychrotrophic, strict aerobe",
    growth:{ "Temp Range":"4–32°C (grows well at refrigeration temps)", "Optimum Temp":"25–30°C", "pH Range":"5.0–8.0" },
    foods:["Refrigerated raw milk","Fresh meat (surface slime)","Fresh fish"],
    role:"Major spoilage organism of chilled foods due to psychrotrophic growth and production of proteolytic/lipolytic enzymes; produces fluorescent pigment and characteristic off-odors even at low temperatures.",
    detection:"Cetrimide agar, King's B medium (fluorescent pigment detection under UV).",
    control:"Strict cold chain management; sanitation of processing surfaces; short refrigerated shelf life targets.",
    fssaiNote:"Relevant as a spoilage/shelf-life indicator organism rather than a direct safety hazard." },
  { id:"brochothrix_thermosphacta", name:"Brochothrix thermosphacta", category:"spoilage", color:T.amber[600], icon:"🦠",
    classification:"Gram-positive rod | Family: Listeriaceae | Facultative anaerobe, psychrotrophic",
    growth:{ "Temp Range":"0–30°C", "Optimum Temp":"20–25°C", "pH Range":"5.0–9.0" },
    foods:["Vacuum-packed and modified-atmosphere-packed fresh meat","Processed meat products"],
    role:"Significant spoilage organism in chilled, vacuum-packed meats; produces off-odors described as dairy/cheesy or sour due to volatile compound formation under low-oxygen conditions.",
    detection:"STAA (Streptomycin Thallous Acetate Actidione) agar (selective for this organism).",
    control:"Strict temperature control, hygienic slaughter/processing practices, optimized MAP gas composition.",
    fssaiNote:"Used as a meat-industry shelf-life/spoilage indicator rather than a pathogen of direct regulatory concern." },
  { id:"leuconostoc_mesenteroides_spoilage", name:"Leuconostoc mesenteroides (spoilage role)", category:"spoilage", color:T.amber[600], icon:"🦠",
    classification:"Gram-positive cocci (pairs/chains) | Family: Lactobacillaceae | Facultative anaerobe",
    growth:{ "Temp Range":"5–37°C", "Optimum Temp":"20–30°C", "pH Range":"4.5–7.0" },
    foods:["Sugar refining streams (slime formation)","Processed meats (ropy slime)","Wine (occasionally beneficial, sometimes spoilage)"],
    role:"Dual role: same species used beneficially in fermentation (sauerkraut, some cheeses), but can also cause ropy/slimy spoilage in sugar processing and certain meat/wine products through dextran production.",
    detection:"MRS agar with dextran/slime observation, microscopy.",
    control:"Process hygiene in sugar refineries; strain-specific use control in fermentation starter selection.",
    fssaiNote:"Context-dependent — beneficial in declared fermented products, but a spoilage concern in sugar/meat processing." },
  { id:"shewanella_putrefaciens", name:"Shewanella putrefaciens", category:"spoilage", color:T.amber[600], icon:"🦠",
    classification:"Gram-negative rod | Family: Shewanellaceae | Psychrotrophic, facultative anaerobe",
    growth:{ "Temp Range":"0–35°C", "Optimum Temp":"20–25°C", "pH Range":"5.4–9.0" },
    foods:["Fresh fish and seafood (cold storage)","Refrigerated marine products"],
    role:"Key spoilage organism of chilled fish/seafood; reduces trimethylamine oxide (TMAO) to trimethylamine (TMA), producing the classic 'fishy' spoilage odor.",
    detection:"Iron agar (H₂S production), TVB-N (Total Volatile Basic Nitrogen) as a spoilage index correlated with this organism's activity.",
    control:"Rapid icing/chilling immediately post-catch; maintain unbroken cold chain; limit storage duration.",
    fssaiNote:"TVB-N limits in FSSAI fish quality standards indirectly reflect spoilage by this and related organisms." },
  { id:"alicyclobacillus_acidoterrestris", name:"Alicyclobacillus acidoterrestris", category:"spoilage", color:T.amber[600], icon:"🦠",
    classification:"Gram-positive, spore-forming rod | Family: Alicyclobacillaceae | Thermoacidophilic",
    growth:{ "Temp Range":"25–60°C", "Optimum Temp":"42–53°C", "pH Range":"2.5–5.8 (acidophilic)" },
    foods:["Pasteurized fruit juices (especially apple, orange)","Acidic beverages in hot-fill or aseptic packaging"],
    role:"Notorious spoilage organism of shelf-stable acidic juices; spores survive standard pasteurization due to thermoacidophilic nature, then germinate and produce guaiacol causing a distinctive 'medicinal/antiseptic' off-flavor without visible gas or swelling.",
    detection:"Selective acidified media (BAT/YSG agar), guaiacol detection by GC, PCR.",
    control:"Use of raw material with low spore counts; enhanced thermal process validation specific to this organism; cold-chain distribution as added precaution.",
    fssaiNote:"Significant concern for FSSAI-regulated juice and beverage industry quality assurance, though not classified as a safety pathogen." },

  // ══ BENEFICIAL BACTERIA ══
  { id:"streptococcus_thermophilus", name:"Streptococcus thermophilus", category:"beneficial", color:T.green[600], icon:"✅",
    classification:"Gram-positive cocci (chains) | Family: Streptococcaceae | Thermophilic LAB",
    growth:{ "Temp Range":"20–50°C", "Optimum Temp":"40–45°C", "pH Range":"5.0–8.0" },
    foods:["Yogurt (paired with L. delbrueckii subsp. bulgaricus)","Some hard cheeses (e.g. Emmental, Gruyère starters)"],
    role:"Classic thermophilic yogurt starter culture; produces lactic acid and contributes to characteristic yogurt texture and flavor in synergy with Lactobacillus delbrueckii subsp. bulgaricus.",
    detection:"M17 agar (selective for thermophilic streptococci).",
    control:"N/A — beneficial GRAS organism used deliberately as starter culture.",
    fssaiNote:"Recognized under FSSAI as a permitted dairy starter culture; subject to declared-culture labelling for fermented milk products." },
  { id:"lactococcus_lactis", name:"Lactococcus lactis", category:"beneficial", color:T.green[600], icon:"✅",
    classification:"Gram-positive cocci | Family: Streptococcaceae | Mesophilic LAB",
    growth:{ "Temp Range":"10–40°C", "Optimum Temp":"30°C", "pH Range":"4.5–9.2" },
    foods:["Cheddar, Gouda, and many other cheeses (mesophilic starter)","Buttermilk (cultured)"],
    role:"Primary mesophilic starter culture for most Western-style hard and semi-hard cheeses; key acid producer in cheese-making, also contributes to flavor development (diacetyl) in cultured buttermilk.",
    detection:"M17 agar, genus/species-specific PCR.",
    control:"N/A — beneficial GRAS organism used deliberately as starter culture.",
    fssaiNote:"Permitted dairy starter culture under FSSAI; nisin (a bacteriocin from certain L. lactis strains) is an FSSAI-approved natural preservative." },
  { id:"leuconostoc_spp_beneficial", name:"Leuconostoc spp. (beneficial role)", category:"beneficial", color:T.green[600], icon:"✅",
    classification:"Gram-positive cocci | Family: Lactobacillaceae | Heterofermentative LAB",
    growth:{ "Temp Range":"5–37°C", "Optimum Temp":"20–30°C", "pH Range":"4.5–7.0" },
    foods:["Sauerkraut and kimchi (early-stage fermentation)","Some cheese aroma development (diacetyl)"],
    role:"Initiates vegetable fermentations (sauerkraut, kimchi) by producing CO₂ that displaces oxygen and creates anaerobic conditions, paving the way for more acid-tolerant LAB to complete fermentation.",
    detection:"MRS agar, gas production observation.",
    control:"N/A — naturally occurring or deliberately inoculated starter in vegetable fermentation.",
    fssaiNote:"Relevant to declared starter cultures in commercial fermented vegetable products under FSSAI." },
  { id:"pediococcus_spp", name:"Pediococcus spp.", category:"beneficial", color:T.green[600], icon:"✅",
    classification:"Gram-positive cocci (tetrads) | Family: Lactobacillaceae | Homofermentative LAB",
    growth:{ "Temp Range":"10–40°C", "Optimum Temp":"25–32°C", "pH Range":"4.2–8.0" },
    foods:["Fermented sausages (salami-type)","Sauerkraut and other vegetable ferments"],
    role:"Important starter culture in dry/semi-dry fermented sausage production — drives rapid pH drop, aiding texture, safety (pathogen suppression), and characteristic tangy flavor.",
    detection:"MRS agar, tetrad morphology under microscopy.",
    control:"N/A — beneficial GRAS organism used as a meat-fermentation starter.",
    fssaiNote:"Permitted starter culture under FSSAI for fermented/cured meat products." },
  { id:"bifidobacterium_spp", name:"Bifidobacterium spp.", category:"beneficial", color:T.green[600], icon:"✅",
    classification:"Gram-positive, branched rod | Family: Bifidobacteriaceae | Strict anaerobe",
    growth:{ "Temp Range":"25–45°C", "Optimum Temp":"37–41°C", "pH Range":"4.5–8.5 (acid-sensitive below 4.5)" },
    foods:["Probiotic yogurt and fermented milk drinks","Infant gut microbiota (naturally dominant)"],
    role:"Widely used probiotic genus; associated with gut health support, and is the dominant genus in breastfed infant gut microbiota. Common in 'probiotic' labeled dairy products.",
    detection:"Selective anaerobic media (e.g. BSM agar), 16S rRNA sequencing for species ID.",
    control:"N/A — beneficial probiotic organism; viability maintained via cold chain in probiotic products.",
    fssaiNote:"Covered under FSSAI Probiotic Food Regulations — requires declared strain and viable CFU count at manufacture and end of shelf life." },
  { id:"propionibacterium_freudenreichii", name:"Propionibacterium freudenreichii", category:"beneficial", color:T.green[600], icon:"✅",
    classification:"Gram-positive rod | Family: Propionibacteriaceae | Anaerobe to facultative anaerobe",
    growth:{ "Temp Range":"15–40°C", "Optimum Temp":"30–37°C", "pH Range":"5.0–8.0" },
    foods:["Swiss-type cheeses (Emmental, Gruyère)"],
    role:"Responsible for the characteristic 'eyes' (gas holes) and nutty/sweet flavor in Swiss cheese through propionic acid fermentation of lactate, releasing CO₂ during cheese ripening.",
    detection:"Sodium Lactate Agar (selective), gas-hole formation observation during ripening.",
    control:"N/A — deliberately added secondary starter culture in Swiss-cheese production.",
    fssaiNote:"Permitted secondary starter culture under FSSAI for specific hard-cheese categories." },
  { id:"oenococcus_oeni", name:"Oenococcus oeni", category:"beneficial", color:T.green[600], icon:"✅",
    classification:"Gram-positive cocci | Family: Lactobacillaceae | Acid-tolerant, microaerophilic",
    growth:{ "Temp Range":"18–25°C (typical winemaking range)", "pH Range":"2.9–4.2 (highly acid-tolerant)" },
    foods:["Wine (malolactic fermentation)"],
    role:"Conducts malolactic fermentation in winemaking, converting harsh malic acid to softer lactic acid — reduces wine acidity and contributes to flavor complexity (notably in red wines).",
    detection:"Selective acidic media, PCR for species confirmation.",
    control:"N/A — deliberately inoculated or naturally occurring secondary wine fermentation organism.",
    fssaiNote:"Relevant to FSSAI wine production standards under the alcoholic beverages regulatory framework." },

  // ══ YEASTS ══
  { id:"saccharomyces_cerevisiae", name:"Saccharomyces cerevisiae", category:"yeast", color:"#0891b2", icon:"🟡",
    classification:"Kingdom: Fungi | Phylum: Ascomycota | Family: Saccharomycetaceae | Facultative anaerobe",
    growth:{ "Temp Range":"10–37°C", "Optimum Temp":"28–32°C", "pH Range":"4.0–6.5", "aw Min":0.90 },
    foods:["Bread (leavening)","Beer and wine (alcoholic fermentation)","Idli/dosa-adjacent fermentations (regionally variable)"],
    role:"The classic 'baker's/brewer's yeast' — ferments sugars to ethanol and CO₂; CO₂ leavens bread dough, while ethanol is the basis of beer and wine production. One of the most studied eukaryotic model organisms.",
    detection:"Plate count on malt extract agar or YPD agar; microscopy (budding cells).",
    control:"N/A — beneficial organism used deliberately; in unwanted contexts (e.g. unintended fermentation of juice), control via pasteurization and cold storage.",
    fssaiNote:"Permitted leavening/fermentation agent under FSSAI for bakery and alcoholic beverage industries." },
  { id:"saccharomyces_boulardii", name:"Saccharomyces boulardii", category:"yeast", color:"#0891b2", icon:"🟡",
    classification:"Kingdom: Fungi | Phylum: Ascomycota | Family: Saccharomycetaceae | (closely related to S. cerevisiae)",
    growth:{ "Temp Range":"membrane-stable up to ~37°C (body temperature)", "pH Range":"Tolerant of gastric acidity" },
    foods:["Probiotic supplements (not a traditional food fermentation organism)"],
    role:"A probiotic yeast strain (distinct from brewing/baking strains) marketed for digestive health support, notably for antibiotic-associated and traveler's diarrhea; tolerates gastric transit well.",
    detection:"Selective yeast media; strain-specific PCR for differentiation from other S. cerevisiae strains.",
    control:"N/A — beneficial probiotic organism.",
    fssaiNote:"Relevant under FSSAI probiotic/nutraceutical regulatory categories rather than standard food categories." },
  { id:"candida_utilis", name:"Candida utilis (Cyberlindnera jadinii)", category:"yeast", color:"#0891b2", icon:"🟡",
    classification:"Kingdom: Fungi | Phylum: Ascomycota | Family: Phaffomycetaceae",
    growth:{ "Temp Range":"20–37°C", "Optimum Temp":"28–30°C", "pH Range":"3.5–7.5" },
    foods:["Single-cell protein (SCP) production","Food flavor/yeast extract manufacturing"],
    role:"Industrially significant yeast grown on various carbon sources (including agro-industrial byproducts) for single-cell protein and flavor-enhancing yeast extract production; not typically used for leavening/fermentation directly.",
    detection:"Selective yeast media; biochemical/molecular identification.",
    control:"N/A — industrial production organism.",
    fssaiNote:"Relevant to FSSAI standards for yeast-derived food ingredients and flavor enhancers." },
  { id:"kluyveromyces_lactis", name:"Kluyveromyces lactis", category:"yeast", color:"#0891b2", icon:"🟡",
    classification:"Kingdom: Fungi | Phylum: Ascomycota | Family: Saccharomycetaceae | Lactose-fermenting",
    growth:{ "Temp Range":"15–35°C", "Optimum Temp":"28–30°C" },
    foods:["Kefir (minor component of mixed culture)","Dairy byproduct (whey) fermentation"],
    role:"One of few yeasts capable of fermenting lactose directly; industrially used for producing lactase enzyme and in whey-based fermentation/bioconversion processes.",
    detection:"Lactose-fermentation selective media.",
    control:"N/A — beneficial/industrial organism.",
    fssaiNote:"Relevant to enzyme (lactase) production standards under FSSAI food enzyme regulations." },
  { id:"debaryomyces_hansenii", name:"Debaryomyces hansenii", category:"yeast", color:"#0891b2", icon:"🟡",
    classification:"Kingdom: Fungi | Phylum: Ascomycota | Family: Debaryomycetaceae | Halotolerant",
    growth:{ "Temp Range":"5–35°C (psychrotolerant)", "NaCl Tolerance":"Up to 24% (highly halotolerant)", "aw Min":0.65 },
    foods:["Cheese rind (surface-ripened cheeses)","Cured/fermented meats (salami surface)","Brined products"],
    role:"Dominant yeast on the surface of many ripened cheeses and dry-cured meats due to extreme salt tolerance; contributes to flavor development and can have a protective effect against undesirable mold growth on rinds.",
    detection:"Selective high-salt media; colony morphology on cheese rind.",
    control:"N/A — generally beneficial in traditional ripened products; monitored for consistency in industrial cheese-ripening rooms.",
    fssaiNote:"Relevant to FSSAI traditional/ripened cheese category standards (where applicable)." },
  { id:"zygosaccharomyces_bailii", name:"Zygosaccharomyces bailii", category:"yeast", color:T.amber[600], icon:"🟡",
    classification:"Kingdom: Fungi | Phylum: Ascomycota | Family: Saccharomycetaceae | Highly stress-tolerant",
    growth:{ "Temp Range":"10–37°C", "pH Range":"Tolerant down to pH 2.0", "aw Min":"Tolerates very low aw / high sugar/salt/preservative concentrations" },
    foods:["Acidic preserved foods: pickles, sauces, fruit concentrates, soft drinks, salad dressings"],
    role:"Notorious spoilage yeast of preserved/acidic foods due to exceptional resistance to common preservatives (sorbate, benzoate) and low pH — a major challenge organism for the beverage and sauce industry.",
    detection:"Selective acidified/high-sugar media; PCR for species-level identification given preservative-resistance concerns.",
    control:"Combination preservation strategies (heat + preservative + pH); strict hygienic design to prevent biofilm formation in processing lines.",
    fssaiNote:"Significant quality-control concern for FSSAI-regulated preserved/acidic beverage and sauce manufacturers." },

  // ══ MOLDS ══
  { id:"penicillium_roqueforti", name:"Penicillium roqueforti", category:"mold", color:"#0891b2", icon:"🍄",
    classification:"Kingdom: Fungi | Phylum: Ascomycota | Family: Aspergillaceae",
    growth:{ "Temp Range":"5–30°C", "Optimum Temp":"20–24°C", "pH Range":"3.0–10.0 (tolerates wide range)" },
    foods:["Blue cheeses (Roquefort, Gorgonzola, Stilton)"],
    role:"Deliberately inoculated into blue cheese curd; grows through internal veining (aided by needle-piercing for air channels) producing characteristic blue-green veins, sharp flavor, and lipolytic/proteolytic ripening enzymes.",
    detection:"Visual veining pattern; selective fungal media if isolation needed.",
    control:"N/A — beneficial GRAS mold used deliberately as a cheese-ripening culture.",
    fssaiNote:"Permitted mold culture under FSSAI for declared blue-cheese category products." },
  { id:"penicillium_camemberti", name:"Penicillium camemberti", category:"mold", color:"#0891b2", icon:"🍄",
    classification:"Kingdom: Fungi | Phylum: Ascomycota | Family: Aspergillaceae",
    growth:{ "Temp Range":"5–30°C", "Optimum Temp":"20–25°C" },
    foods:["Soft-ripened cheeses (Camembert, Brie)"],
    role:"Forms the characteristic white, velvety rind on Camembert/Brie-style cheeses; surface enzymatic activity ripens the cheese from the outside inward, softening texture and developing mushroomy flavor notes.",
    detection:"Visual rind appearance; selective fungal media if isolation needed.",
    control:"N/A — beneficial GRAS mold used deliberately as a cheese-ripening culture.",
    fssaiNote:"Permitted mold culture under FSSAI for declared soft-ripened cheese category products." },
  { id:"aspergillus_niger", name:"Aspergillus niger", category:"mold", color:T.amber[600], icon:"🍄",
    classification:"Kingdom: Fungi | Phylum: Ascomycota | Family: Aspergillaceae",
    growth:{ "Temp Range":"6–47°C", "Optimum Temp":"35–37°C", "pH Range":"1.4–9.8 (very acid-tolerant)", "aw Min":0.77 },
    foods:["Citrus fruits (black mold rot)","Onions, grains (storage spoilage)","Also industrially fermented for citric acid production"],
    role:"Dual significance: a common storage-spoilage mold causing black mold rot on fruits/onions, but also one of the most important industrial fermentation organisms — the primary source organism for commercial citric acid and many food-grade enzymes (e.g. glucoamylase, pectinase).",
    detection:"Czapek Dox agar; characteristic black conidial heads under microscopy.",
    control:"As spoilage organism: control via storage RH/temperature; as industrial organism: controlled fermentation conditions for citric acid/enzyme yield.",
    fssaiNote:"Both a spoilage-monitoring concern (storage produce) and a permitted source organism for FSSAI-approved food additives (citric acid, enzymes)." },
  { id:"aspergillus_parasiticus", name:"Aspergillus parasiticus", category:"mold", color:T.red[600], icon:"🍄",
    classification:"Kingdom: Fungi | Phylum: Ascomycota | Family: Aspergillaceae",
    growth:{ "Temp Range":"10–43°C", "Optimum Temp":"30–32°C", "aw Min":0.82 },
    foods:["Groundnuts/peanuts","Maize/corn","Tree nuts","Cottonseed"],
    role:"Major aflatoxin-producing mold (alongside A. flavus), with typically higher aflatoxin G1/G2 production; same severe hepatocarcinogenic concern (IARC Group 1) as A. flavus aflatoxins.",
    detection:"ELISA, HPLC with fluorescence detection, immunoaffinity column cleanup (ISO 16050).",
    control:"Same as A. flavus: resistant varieties, proper drying (aw <0.70), cool/dry storage, sorting of damaged kernels.",
    fssaiNote:"Covered under the same FSSAI aflatoxin limits as A. flavus: 10 μg/kg total aflatoxins (general), 2 μg/kg (baby foods)." },
  { id:"fusarium_graminearum", name:"Fusarium graminearum", category:"mold", color:T.red[600], icon:"🍄",
    classification:"Kingdom: Fungi | Phylum: Ascomycota | Family: Nectriaceae",
    growth:{ "Temp Range":"4–35°C", "Optimum Temp":"24–26°C", "Conditions":"Favored by high humidity during crop flowering/grain-fill" },
    foods:["Wheat, barley, maize (Fusarium Head Blight / Gibberella ear rot)"],
    role:"Major pre-harvest cereal pathogen producing deoxynivalenol (DON, 'vomitoxin') and zearalenone mycotoxins; causes vomiting, feed refusal, and in zearalenone's case, estrogenic effects in animals/humans at chronic exposure.",
    detection:"ELISA and HPLC for DON/zearalenone; PCR for fungal DNA detection in grain.",
    control:"Resistant cultivars, fungicide application at flowering, crop rotation, proper grain drying and storage.",
    fssaiNote:"FSSAI Contaminants Regulations specify DON limits in wheat and wheat products." },
  { id:"fusarium_verticillioides", name:"Fusarium verticillioides", category:"mold", color:T.red[600], icon:"🍄",
    classification:"Kingdom: Fungi | Phylum: Ascomycota | Family: Nectriaceae",
    growth:{ "Temp Range":"5–37°C", "Optimum Temp":"22–29°C" },
    foods:["Maize/corn (kernel and stalk rot)"],
    role:"Primary producer of fumonisin mycotoxins in maize; associated with esophageal cancer risk in high-maize-consumption populations and neural tube defects in some epidemiological studies; also causes equine leukoencephalomalacia in animals.",
    detection:"ELISA and HPLC for fumonisin B1/B2; PCR-based fungal detection.",
    control:"Resistant maize hybrids, insect control (reduces fungal entry via insect damage), proper post-harvest drying and storage.",
    fssaiNote:"FSSAI Contaminants Regulations specify fumonisin limits in maize and maize-based products." },
  { id:"rhizopus_oligosporus", name:"Rhizopus oligosporus", category:"mold", color:T.green[600], icon:"🍄",
    classification:"Kingdom: Fungi | Phylum: Mucoromycota | Family: Rhizopodaceae",
    growth:{ "Temp Range":"15–42°C", "Optimum Temp":"30–37°C" },
    foods:["Tempeh (fermented soybean cake)"],
    role:"The essential fermenting organism for tempeh production; mycelium binds cooked soybeans into a cohesive cake while enzymatic activity improves protein digestibility and reduces antinutritional factors (phytic acid, oligosaccharides).",
    detection:"Visual mycelial mat formation; selective fungal media if isolation needed.",
    control:"N/A — beneficial GRAS mold used deliberately in tempeh fermentation.",
    fssaiNote:"Permitted fermentation culture under FSSAI for tempeh and related soy-fermented products." },
  { id:"rhizopus_stolonifer", name:"Rhizopus stolonifer", category:"mold", color:T.amber[600], icon:"🍄",
    classification:"Kingdom: Fungi | Phylum: Mucoromycota | Family: Rhizopodaceae",
    growth:{ "Temp Range":"5–35°C", "Optimum Temp":"25–30°C", "aw Min":0.93 },
    foods:["Soft fruits (strawberries, peaches) — 'black bread mold' on bread","Bread (rapid fuzzy growth)"],
    role:"Common, fast-growing spoilage mold ('black bread mold') causing rapid soft rot in fruits and fuzzy grey-black growth on bread; spreads quickly via airborne spores in warm, humid conditions.",
    detection:"Visual fuzzy mycelial growth with black sporangia; PDA culture for confirmation.",
    control:"Refrigeration, reduced humidity in storage, prompt use/disposal of damaged fruit, preservatives in bread (calcium propionate).",
    fssaiNote:"Visible mold growth renders product unfit for sale under FSS Act 2006 Section 3(1)(zz)." },
  { id:"mucor_spp", name:"Mucor spp.", category:"mold", color:T.amber[600], icon:"🍄",
    classification:"Kingdom: Fungi | Phylum: Mucoromycota | Family: Mucoraceae",
    growth:{ "Temp Range":"5–35°C", "Optimum Temp":"20–25°C" },
    foods:["Fermented soybean/tofu products (some beneficial regional fermentations)","Bread, fruits (spoilage)"],
    role:"Context-dependent genus: certain species are used in traditional Asian fermentations (e.g. sufu/fermented tofu), while others are common rapid-growth spoilage molds on bread, fruit, and root vegetables.",
    detection:"Visual coarse, cotton-like mycelial growth; microscopy of sporangia.",
    control:"As spoilage organism: refrigeration, reduced storage humidity; as fermentation organism: controlled inoculation and incubation conditions.",
    fssaiNote:"Relevant both as a spoilage indicator and, for specific declared traditional fermented products, as a permitted fermentation organism." },
  { id:"alternaria_alternata", name:"Alternaria alternata", category:"mold", color:T.amber[600], icon:"🍄",
    classification:"Kingdom: Fungi | Phylum: Ascomycota | Family: Pleosporaceae",
    growth:{ "Temp Range":"0–35°C (some growth even near freezing)", "Optimum Temp":"25–28°C" },
    foods:["Tomatoes (black mold rot)","Apples, citrus, stone fruits","Wheat and other grains"],
    role:"Causes black/dark mold rot in many fruits and vegetables, both pre- and post-harvest; produces Alternaria toxins (alternariol and related compounds) of emerging regulatory interest for chronic low-dose health effects.",
    detection:"Visual dark, velvety lesion appearance; ELISA/HPLC for Alternaria toxins where regulated.",
    control:"Field disease management, proper post-harvest handling, cold storage, sorting of damaged produce.",
    fssaiNote:"Alternaria toxins are an emerging area of food-contaminant monitoring globally; not yet as extensively codified under FSSAI as aflatoxins." },
  { id:"botrytis_cinerea", name:"Botrytis cinerea", category:"mold", color:T.amber[600], icon:"🍄",
    classification:"Kingdom: Fungi | Phylum: Ascomycota | Family: Sclerotiniaceae",
    growth:{ "Temp Range":"0–30°C", "Optimum Temp":"18–23°C", "Conditions":"Favored by high humidity/wet conditions" },
    foods:["Grapes ('grey mold' / also deliberately as 'noble rot' for dessert wines)","Strawberries, other soft fruits"],
    role:"Famously dual-purpose: typically a destructive grey-mold spoilage organism on soft fruits and grapes, but under specific controlled humid conditions on late-harvest grapes, it produces the prized 'noble rot' used to concentrate sugars for dessert wines (e.g. Sauternes, Tokaji).",
    detection:"Visual grey, fuzzy mold growth; spore trapping in vineyards for predictive disease management.",
    control:"Vineyard canopy management (airflow), fungicide application, careful humidity control in storage; for noble rot, deliberate management of specific late-season humidity cycles.",
    fssaiNote:"Relevant to FSSAI fresh produce spoilage standards and, separately, to specialty wine category standards." },
  { id:"geotrichum_candidum", name:"Geotrichum candidum", category:"mold", color:T.green[600], icon:"🍄",
    classification:"Kingdom: Fungi | Phylum: Ascomycota | Family: Dipodascaceae (yeast-like mold)",
    growth:{ "Temp Range":"5–38°C", "Optimum Temp":"25–30°C" },
    foods:["Soft and semi-soft cheeses (geotrichum rind, e.g. some goat cheeses)","Also occasionally a spoilage organism on fruits/vegetables ('sour rot')"],
    role:"Dual role: deliberately used as a surface culture on certain cheeses (contributing to rind formation and flavor), but the same organism causes 'sour rot' spoilage in citrus and other produce when present unintentionally.",
    detection:"Visual yeast-like flat colony growth; selective fungal media.",
    control:"As cheese culture: controlled deliberate inoculation; as spoilage organism: sanitation and cold storage of produce.",
    fssaiNote:"Permitted surface culture for specific declared cheese types under FSSAI; otherwise treated as a spoilage indicator." },

  // ══ VIRUSES ══
  { id:"norovirus", name:"Norovirus", category:"virus", color:T.red[700], icon:"🦠",
    classification:"Family: Caliciviridae | Non-enveloped, single-stranded RNA virus",
    growth:{ "Note":"Viruses do not grow/replicate in food — food is a passive transmission vehicle" },
    foods:["Raw/undercooked shellfish (bioaccumulation in filter feeders)","Fresh produce contaminated by infected handlers","RTE foods touched by infected food handlers"],
    role:"The single leading cause of foodborne illness outbreaks worldwide; extremely low infective dose (as few as 10–100 viral particles) and high environmental persistence make it especially difficult to control via routine sanitation.",
    detection:"RT-PCR (reverse transcription PCR) — the standard method since norovirus cannot be cultured in standard cell lines.",
    control:"Strict food handler hygiene (handwashing is critical — alcohol gels are less effective against norovirus); exclude symptomatic staff; proper shellfish sourcing from approved waters; thorough cooking of shellfish.",
    fssaiNote:"Addressed under FSSAI food handler health/hygiene protocols and shellfish harvesting-water quality standards." },
  { id:"hepatitis_a_virus", name:"Hepatitis A Virus (HAV)", category:"virus", color:T.red[700], icon:"🦠",
    classification:"Family: Picornaviridae | Non-enveloped, single-stranded RNA virus",
    growth:{ "Note":"Does not replicate in food; food/water act as transmission vehicles" },
    foods:["Raw/undercooked shellfish from contaminated waters","Fresh produce irrigated with contaminated water","Foods handled by infected person"],
    role:"Causes hepatitis A — fever, jaundice, liver inflammation; long incubation period (15–50 days) makes source tracing difficult; particularly associated with shellfish and fecally-contaminated water/produce.",
    detection:"RT-PCR; serological testing (IgM antibodies) in clinical diagnosis.",
    control:"Vaccination (effective HAV vaccine available); safe water and sanitation; food handler hygiene; proper shellfish sourcing.",
    fssaiNote:"Relevant under FSSAI shellfish-harvesting water quality and food handler health-screening guidance." },
  { id:"rotavirus", name:"Rotavirus", category:"virus", color:T.red[700], icon:"🦠",
    classification:"Family: Reoviridae | Double-stranded RNA virus",
    growth:{ "Note":"Does not replicate in food; transmitted via fecal-oral route through contaminated food/water" },
    foods:["Contaminated water","Foods handled by infected individuals (often children in care settings)"],
    role:"Leading cause of severe diarrheal disease in young children globally; highly stable in the environment and resistant to many common disinfectants, contributing to easy spread in childcare settings.",
    detection:"ELISA (antigen detection), RT-PCR.",
    control:"Rotavirus vaccination (highly effective, part of many national immunization schedules); strict hygiene in childcare/food settings.",
    fssaiNote:"Primarily a public-health/vaccination matter; relevant to FSSAI only via general water-safety and food-handler hygiene standards." },
  { id:"hepatitis_e_virus", name:"Hepatitis E Virus (HEV)", category:"virus", color:T.red[700], icon:"🦠",
    classification:"Family: Hepeviridae | Non-enveloped, single-stranded RNA virus",
    growth:{ "Note":"Does not replicate in food; food/water act as transmission vehicles" },
    foods:["Undercooked pork and pork products (zoonotic genotypes)","Contaminated water (especially relevant in regions with poor sanitation)","Shellfish from contaminated waters"],
    role:"Causes hepatitis E — generally self-limiting, but can be severe in pregnant women (high mortality risk) and immunocompromised individuals; has both a major waterborne route (in endemic regions) and a zoonotic foodborne route via undercooked pork.",
    detection:"RT-PCR; serological testing (IgM/IgG antibodies).",
    control:"Safe water supply and sanitation infrastructure; thorough cooking of pork products; care with food/water hygiene during pregnancy in endemic areas.",
    fssaiNote:"Relevant to FSSAI water-quality standards and meat (pork) processing hygiene guidance." },

  // ══ PARASITES ══
  { id:"giardia_lamblia", name:"Giardia lamblia (G. duodenalis)", category:"parasite", color:T.purple[600], icon:"🔬",
    classification:"Kingdom: Protista | Phylum: Metamonada | Flagellated protozoan",
    growth:{ "Note":"Obligate parasite — does not multiply in food; forms environmentally resistant cysts" },
    foods:["Contaminated water (most common route)","Fresh produce washed/irrigated with contaminated water"],
    role:"Causes giardiasis — prolonged diarrhea, bloating, malabsorption; cysts are highly resistant to standard chlorination levels, making filtration an essential additional water treatment step.",
    detection:"Microscopy (cyst identification in stool), ELISA antigen testing, PCR.",
    control:"Water filtration in addition to chlorination; thorough washing of produce with safe water; food handler hygiene.",
    fssaiNote:"Addressed under FSSAI water-quality and fresh-produce washing-water standards." },
  { id:"cryptosporidium_parvum", name:"Cryptosporidium parvum", category:"parasite", color:T.purple[600], icon:"🔬",
    classification:"Kingdom: Protista | Phylum: Apicomplexa | Obligate intracellular parasite",
    growth:{ "Note":"Obligate parasite — does not multiply outside a host; forms highly resistant oocysts" },
    foods:["Contaminated water (notably resistant to chlorination)","Unpasteurized milk/juice","Fresh produce"],
    role:"Causes cryptosporidiosis — watery diarrhea, particularly severe and potentially life-threatening in immunocompromised individuals (e.g. AIDS patients); oocysts are notably resistant to standard water chlorination.",
    detection:"Modified acid-fast staining (microscopy), ELISA, PCR.",
    control:"Water filtration (chlorination alone is insufficient); pasteurization of milk/juice; produce washing with safe water.",
    fssaiNote:"Relevant to FSSAI dairy pasteurization standards and water-quality guidance." },
  { id:"toxoplasma_gondii", name:"Toxoplasma gondii", category:"parasite", color:T.purple[600], icon:"🔬",
    classification:"Kingdom: Protista | Phylum: Apicomplexa | Obligate intracellular parasite",
    growth:{ "Note":"Obligate parasite with a complex life cycle involving cats as definitive hosts" },
    foods:["Undercooked meat (especially pork, lamb)","Unwashed produce contaminated with cat feces","Unpasteurized goat milk"],
    role:"Causes toxoplasmosis — generally mild/asymptomatic in healthy adults, but can cause severe congenital effects if a pregnant woman is newly infected (risk to fetus), and severe disease in immunocompromised individuals.",
    detection:"Serological testing (IgG/IgM antibodies); PCR; bioassay (less common).",
    control:"Cook meat to safe internal temperatures; avoid unwashed produce; pregnant women advised to avoid handling cat litter and undercooked meat.",
    fssaiNote:"Addressed under FSSAI meat-processing temperature standards and general food-safety advisories for at-risk groups." },
  { id:"taenia_solium", name:"Taenia solium", category:"parasite", color:T.purple[600], icon:"🔬",
    classification:"Kingdom: Animalia | Phylum: Platyhelminthes (tapeworm) | Cestode",
    growth:{ "Note":"Complex life cycle requiring pig (intermediate host) and human (definitive host)" },
    foods:["Undercooked pork containing larval cysts (cysticerci)"],
    role:"Causes taeniasis (adult tapeworm infection from eating undercooked pork) and the more serious cysticercosis/neurocysticercosis if eggs are ingested (e.g. via fecal contamination) — neurocysticercosis is a major cause of acquired epilepsy in endemic regions.",
    detection:"Stool microscopy for eggs/proglottids; serology; imaging (CT/MRI) for neurocysticercosis diagnosis.",
    control:"Cook pork thoroughly (internal temp destroys cysticerci); proper sanitation to prevent egg-contaminated food/water; meat inspection programs.",
    fssaiNote:"Addressed under FSSAI meat (pork) inspection and processing temperature standards." },
  { id:"trichinella_spiralis", name:"Trichinella spiralis", category:"parasite", color:T.purple[600], icon:"🔬",
    classification:"Kingdom: Animalia | Phylum: Nematoda (roundworm)",
    growth:{ "Note":"Larvae encyst in muscle tissue of infected animals; require ingestion of infected meat to continue life cycle" },
    foods:["Undercooked pork and wild game meat (especially wild boar, bear in other regions)"],
    role:"Causes trichinellosis — muscle pain, fever, periorbital edema; historically a major concern in pork consumption before modern hygienic pig-farming practices significantly reduced prevalence in commercial pork.",
    detection:"Muscle biopsy with digestion technique (historical gold standard), serology (ELISA), PCR.",
    control:"Cook pork/game meat to safe internal temperature (≥71°C); freezing at sufficiently low temperatures for extended periods also inactivates larvae; commercial pig-farming biosecurity.",
    fssaiNote:"Addressed under FSSAI meat-processing cooking-temperature and import-inspection standards for pork and game meat." },
  { id:"anisakis_simplex", name:"Anisakis simplex", category:"parasite", color:T.purple[600], icon:"🔬",
    classification:"Kingdom: Animalia | Phylum: Nematoda (roundworm)",
    growth:{ "Note":"Larvae present in marine fish/squid muscle and viscera; require ingestion of raw/undercooked seafood to infect humans" },
    foods:["Raw or undercooked marine fish and squid (sushi, sashimi, ceviche, lightly cured herring)"],
    role:"Causes anisakiasis — acute abdominal pain from larval penetration of the gut wall, and can also trigger significant allergic reactions in sensitized individuals, even from dead larvae/larval antigens.",
    detection:"Endoscopic visualization and removal; histopathology; serology for allergic sensitization.",
    control:"Freezing fish at -20°C for at least 7 days (or equivalent time-temperature combinations) before raw consumption, as required for sushi-grade fish in many food safety frameworks; thorough visual inspection (candling) during processing.",
    fssaiNote:"Relevant to FSSAI standards for raw/ready-to-eat fish products, particularly as sushi/sashimi consumption grows in India." },

  // ══ INDUSTRIAL STARTER CULTURES (distinct entries not already covered above) ══
  { id:"lactiplantibacillus_plantarum", name:"Lactiplantibacillus plantarum (formerly Lactobacillus plantarum)", category:"starter", color:T.green[600], icon:"✅",
    classification:"Gram-positive rod | Family: Lactobacillaceae | Facultatively heterofermentative LAB | Note: reclassified from genus Lactobacillus in 2020 taxonomic revision",
    growth:{ "Temp Range":"15–45°C", "Optimum Temp":"30–35°C", "pH Range":"3.5–8.0" },
    foods:["Sauerkraut, kimchi, and other vegetable fermentations","Sourdough bread","Some fermented sausages"],
    role:"One of the most versatile and widely used LAB species in food fermentation — drives vegetable fermentations, contributes to sourdough acidification/flavor, and is also studied extensively as a probiotic candidate.",
    detection:"MRS agar; species-level PCR or MALDI-TOF for confirmation.",
    control:"N/A — beneficial GRAS organism used deliberately as a starter or naturally dominant in spontaneous fermentations.",
    fssaiNote:"Permitted starter/probiotic culture under FSSAI; declared-strain labelling required if marketed with a probiotic health claim." },
  { id:"lactococcus_lactis_starter", name:"Lactococcus lactis (industrial starter role)", category:"starter", color:T.green[600], icon:"✅",
    classification:"See Lactococcus lactis beneficial-bacteria entry above — listed separately here to reflect its role as a defined industrial starter-culture product",
    growth:{ "Temp Range":"10–40°C", "Optimum Temp":"30°C" },
    foods:["Commercially supplied freeze-dried/frozen starter cultures for cheese and cultured-dairy manufacturing"],
    role:"Supplied industrially as standardized, defined-strain starter cultures (often blended with other LAB) to give cheese/dairy manufacturers consistent, reproducible fermentation performance batch to batch.",
    detection:"Culture supplier QC via plate counts and strain-typing; in-plant verification via pH/acidity development curves.",
    control:"N/A — manufactured starter-culture product.",
    fssaiNote:"Industrial starter cultures fall under FSSAI food-ingredient and processing-aid provisions." },
  { id:"bifidobacterium_animalis", name:"Bifidobacterium animalis subsp. lactis", category:"starter", color:T.green[600], icon:"✅",
    classification:"Gram-positive, branched rod | Family: Bifidobacteriaceae | Strict anaerobe (notably more oxygen-tolerant than other Bifidobacterium species)",
    growth:{ "Temp Range":"25–45°C", "Optimum Temp":"37–41°C" },
    foods:["Probiotic yogurt and fermented milk products (most common commercial probiotic Bifidobacterium)"],
    role:"The most commercially used Bifidobacterium subspecies in probiotic dairy products due to relatively better technological robustness (oxygen/acid tolerance) compared to other Bifidobacterium species, while retaining probiotic gut-health associations.",
    detection:"Selective anaerobic media; subspecies-level PCR/genomic confirmation.",
    control:"N/A — beneficial probiotic organism; cold chain maintains viability in commercial products.",
    fssaiNote:"Covered under FSSAI Probiotic Food Regulations with declared strain and CFU requirements." },

  // ══ FOOD SAFETY INDICATOR ORGANISMS ══
  { id:"total_coliforms", name:"Total Coliforms (Indicator Group)", category:"indicator", color:T.blue[600], icon:"📊",
    classification:"Indicator group (not a single species) | Family: Enterobacteriaceae (lactose-fermenting, Gram-negative rods)",
    growth:{ "Temp Range":"Variable by member species; standard test incubation at 35–37°C" },
    foods:["Used as a general hygiene indicator across water, dairy, and processed food testing"],
    role:"A broad indicator group (not itself necessarily pathogenic) used to assess general processing hygiene and water quality; presence suggests potential contamination pathways even if the specific coliforms detected are not harmful themselves.",
    detection:"Most Probable Number (MPN) method, membrane filtration, chromogenic selective media (e.g. VRBA).",
    control:"Improved sanitation, water treatment, GMP/GHP in processing — total coliforms reduction is a proxy for overall hygiene improvement.",
    fssaiNote:"Total coliform limits specified across multiple FSSAI product standards as a baseline hygiene/process-control indicator." },
  { id:"fecal_coliforms", name:"Fecal Coliforms (Indicator Group)", category:"indicator", color:T.blue[600], icon:"📊",
    classification:"Indicator group (subset of total coliforms able to grow/ferment lactose at 44–45°C, indicating likely fecal origin)",
    growth:{ "Temp Range":"Test specifically performed at 44–45°C to select for fecal-origin organisms" },
    foods:["Water quality testing; dairy and food product hygiene testing"],
    role:"A more specific indicator than total coliforms — their presence more strongly suggests fecal contamination (human or animal), and by extension, the potential presence of enteric pathogens.",
    detection:"MPN method at elevated (44–45°C) incubation temperature, membrane filtration.",
    control:"Sanitation improvements, proper sewage treatment, water source protection.",
    fssaiNote:"FSSAI specifies fecal coliform absence/limits for drinking water and various processed food categories." },
  { id:"enterobacteriaceae_indicator", name:"Enterobacteriaceae (Indicator Family)", category:"indicator", color:T.blue[600], icon:"📊",
    classification:"Indicator family (broader than coliforms) | Gram-negative rods, facultative anaerobes",
    growth:{ "Temp Range":"Variable by member species; standard test incubation at 35–37°C" },
    foods:["Used broadly in food and environmental hygiene monitoring across nearly all food categories"],
    role:"An even broader indicator family than coliforms, frequently used in modern food safety management systems (HACCP verification) as a sensitive marker of post-process contamination or inadequate sanitation.",
    detection:"VRBGA (Violet Red Bile Glucose Agar) selective media, automated enzymatic/chromogenic test kits.",
    control:"Process hygiene control points, equipment sanitation validation, environmental monitoring programs.",
    fssaiNote:"Increasingly referenced in FSSAI food safety management system (HACCP) verification guidance as a process-hygiene indicator." },
  { id:"enterococcus_faecalis", name:"Enterococcus faecalis", category:"indicator", color:T.blue[600], icon:"📊",
    classification:"Gram-positive cocci (pairs/chains) | Family: Enterococcaceae | Facultative anaerobe, notably hardy",
    growth:{ "Temp Range":"10–45°C", "pH Range":"4.8–9.6", "NaCl Tolerance":"Up to 6.5%" },
    foods:["Used as a hygiene/fecal indicator in water and some food testing; also naturally present in some fermented sausages"],
    role:"A hardy indicator organism, notably more resistant to heat, salt, and drying than typical coliforms — used where coliforms may underestimate contamination risk (e.g. dried/processed foods); also occasionally a component of traditional fermented meat microbiota.",
    detection:"Selective bile-esculin agar, enterococcosel broth, PCR confirmation.",
    control:"Improved sanitation and process hygiene; relevant for validating sanitation efficacy given its hardiness.",
    fssaiNote:"Used in some FSSAI hygiene-verification protocols, particularly for dried/processed food where coliforms alone may be insufficiently sensitive." },
  { id:"aerobic_plate_count_flora", name:"Aerobic Plate Count (APC) Flora", category:"indicator", color:T.blue[600], icon:"📊",
    classification:"Indicator measure (total aerobic mesophilic bacterial population, not a single organism)",
    growth:{ "Test Condition":"Standard plate count incubation at 30–37°C for 48–72 hours (aerobic)" },
    foods:["Universal hygiene/quality indicator applied across virtually all food categories"],
    role:"The most fundamental and widely used microbiological quality indicator — reflects overall microbial load from raw materials, processing hygiene, and storage conditions; high APC suggests reduced shelf life and potential quality/safety concerns, though it doesn't identify specific pathogens.",
    detection:"Standard Plate Count (SPC) method on nutrient/plate count agar; automated spiral platers in industrial labs.",
    control:"Improvements across the entire chain — raw material sourcing, processing hygiene, temperature control, sanitation.",
    fssaiNote:"SPC/APC limits specified across nearly all FSSAI product standards as a baseline overall-quality indicator." },
  { id:"yeast_mold_count_organisms", name:"Yeast & Mold Count (Indicator Measure)", category:"indicator", color:T.blue[600], icon:"📊",
    classification:"Indicator measure (total yeast and mold population, not a single organism)",
    growth:{ "Test Condition":"Standard incubation on selective media (e.g. PDA, DRBC) at 25°C for 3–5 days" },
    foods:["Particularly relevant for acidic, low-moisture, and high-sugar foods (fruit products, bakery, dried foods) where bacteria are less competitive but fungi thrive"],
    role:"A key quality indicator for product categories where fungal spoilage (rather than bacterial) is the primary shelf-life-limiting factor — high counts predict reduced shelf life and potential mycotoxin risk even before visible mold appears.",
    detection:"Potato Dextrose Agar (PDA) or Dichloran Rose Bengal Chloramphenicol (DRBC) agar plate counts.",
    control:"Storage humidity/temperature control, preservative use (where permitted), packaging barrier properties, sanitation of processing lines.",
    fssaiNote:"Yeast and mold count limits specified in FSSAI standards for numerous categories including juices, bakery, dried fruits, and spices." },
];


const SPOILAGE_CATALOG = [
  { food:"Bread", microorganism:"Penicillium spp.", icon:"🍞",
    freshImage:"https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400&auto=format&fit=crop",
    earlyImage:"https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400&auto=format&fit=crop",
    advancedImage:"https://images.unsplash.com/photo-1611735341450-74d61e660ad2?w=400&auto=format&fit=crop",
    freshDesc:"Freshly baked — golden crust, soft white crumb, pleasant yeasty aroma",
    earlyDesc:"Early spoilage (Day 4–5): Tiny blue-green spore colonies appear, especially near cut surfaces or in creases. Slight musty odor. White cottony mycelium may appear.",
    advancedDesc:"Advanced spoilage: Extensive blue-green mold colonization, white mycelia over surface, strong musty/earthy odor. Interior may show hyphae penetration. DO NOT consume — discard entire loaf.",
    signs:["Blue-green or white cottony mold patches","Musty, earthy, or mothball-like odor","Discoloration of crust or crumb","Softening from moisture loss by hyphae"],
    consumerWarning:"NEVER remove visible mold and eat the rest — Penicillium toxins (patulin) diffuse invisibly through bread. Discard the entire loaf.",
    shelfLife:"Ambient: 3–5 days. Refrigerated: 7–14 days. Frozen: 3 months.",
    storage:"Cool, dry, ventilated bread box. MAP with CO₂ for commercial. Calcium propionate (preservative) extends shelf life.",
    fssai:"Visible mold = unfit for human consumption (FSS Act 2006 Section 3(1)(zz))" },
  { food:"Fresh Milk", microorganism:"Pseudomonas spp. / Coliforms", icon:"🥛",
    freshImage:"https://images.unsplash.com/photo-1550583724-b2692b85b150?w=400&auto=format&fit=crop",
    earlyImage:"https://images.unsplash.com/photo-1564564321837-a57b7070ac4f?w=400&auto=format&fit=crop",
    advancedImage:"https://images.unsplash.com/photo-1598965402089-897ce52e8355?w=400&auto=format&fit=crop",
    freshDesc:"Fresh pasteurized milk: pure white, homogeneous, sweet-creamy aroma, neutral pH 6.6–6.8",
    earlyDesc:"Early spoilage: Slight souring (pH drops toward 6.0), weak off-odor. Psychrotrophic Pseudomonas produce proteolytic and lipolytic enzymes even at 4°C — milk may appear normal.",
    advancedDesc:"Advanced spoilage: Curdling (protein coagulation at pH 4.6), whey separation, strong sour/putrid odor, slimy or ropy texture (from polysaccharide capsules). Yellow discoloration possible (P. fluorescens pigment).",
    signs:["Sour or bitter taste","Curdle formation when heated or acidified","Off-white or yellowish color","Ropy, slimy, or thin watery texture","Putrid odor"],
    consumerWarning:"Boil-and-taste test before consumption. Never consume milk that curdles on boiling. FSSAI prohibits sale of adulterated or spoiled milk.",
    shelfLife:"Pasteurized (HTST): 14–21 days at 4°C. UHT: 6 months ambient. Sterilized: 12 months.",
    storage:"4°C refrigerated immediately. Never leave at room temperature >2 hours. Keep sealed to prevent off-odor absorption.",
    fssai:"FSSAI mandates MBRT test (Methylene Blue Reduction Test) — good milk >5.5 hours" },
  { food:"Mangoes", microorganism:"Colletotrichum gloeosporioides (Anthracnose)", icon:"🥭",
    freshImage:"https://images.unsplash.com/photo-1553279768-865429fa0078?w=400&auto=format&fit=crop",
    earlyImage:"https://images.unsplash.com/photo-1610832958506-aa56368176cf?w=400&auto=format&fit=crop",
    advancedImage:"https://images.unsplash.com/photo-1630722940597-2bcfee7e0d2c?w=400&auto=format&fit=crop",
    freshDesc:"Mature mango: smooth, blemish-free skin, characteristic variety color (yellow/red/green), firm-to-touch, fruity aroma",
    earlyDesc:"Early spoilage: Small, irregular dark brown-black lesions (anthracnose), usually starting at stem end or scratches. Lesion remains firm. Quiescent infection from field activates on ripening.",
    advancedDesc:"Advanced spoilage: Lesions expand and coalesce, deep sunken black areas, soft and watery rot beneath skin, fermenting off-odor. Skin breaks, exposing grey-brown pulp. Mold sporulation on advanced lesions.",
    signs:["Dark brown-black lesions on skin","Sunken soft areas (soft rot)","Fermented/alcoholic odor","Discolored, watery pulp beneath lesions","Mold sporulation"],
    consumerWarning:"Small anthracnose lesions may be cut away if pulp beneath is unaffected. Large or deep lesions — discard entire fruit. Never consume fermenting mango (ethanol/acetaldehyde formation).",
    shelfLife:"Mature green at 12°C: 3–4 weeks. Ripe at 12°C: 7–14 days. Room temp: 3–5 days after ripening.",
    storage:"12–15°C, 85–90% RH. Ethylene-free cold storage. Fungicide hot water treatment (52°C/5 min) prevents anthracnose in export.",
    fssai:"Mango Agmark grades prohibit fungi-infected fruit. Export: APEDA phytosanitary certificate requires anthracnose-free inspection." },
  { food:"Groundnuts / Peanuts", microorganism:"Aspergillus flavus (Aflatoxin)", icon:"🥜",
    freshImage:"https://images.unsplash.com/photo-1604719312566-8912e9227c6a?w=400&auto=format&fit=crop",
    earlyImage:"https://images.unsplash.com/photo-1582515073490-39981397c445?w=400&auto=format&fit=crop",
    advancedImage:"https://images.unsplash.com/photo-1612528443702-f6741f70a049?w=400&auto=format&fit=crop",
    freshDesc:"Good quality groundnuts: uniform tan-reddish skin, cream/white cotyledon, nutty aroma, crisp texture, no shrivelling",
    earlyDesc:"Early contamination: Shrivelled, cracked, or split kernels with yellow-green powdery conidia in creases. Slight moldy odor. DANGER: aflatoxin may already be present at this stage without obvious mold.",
    advancedDesc:"Advanced: Dense yellow-green mold colonies (A. flavus/parasiticus), discolored (olive, brown, grey) kernels, rancid/musty odor. Kernels may be soft, shrivelled, or have internal cavity. Aflatoxin levels may be >1000 ppb.",
    signs:["Yellow-green powdery mold","Shrivelled, cracked, or dark kernels","Musty, rancid, or earthy odor","Discolored seed coat","Internal mold growth visible on split kernel"],
    consumerWarning:"DISCARD all visibly moldy groundnuts. Do not sort and consume seemingly good kernels from a moldy batch — aflatoxin may be present invisibly throughout. Aflatoxin is heat-stable — cooking does NOT destroy it.",
    shelfLife:"Dry shelled groundnuts at <10% MC: 12 months. Hermetic sealed: 24 months. High-humidity storage: <3 months before significant aflatoxin risk.",
    storage:"Cool, dry (<10% moisture), <25°C, low RH (<70%), dark. Hermetic storage with N₂ or CO₂ for long-term. Regular monitoring by ELISA testing.",
    fssai:"FSSAI Contaminants Regulations 2011: Total aflatoxins max 10 μg/kg in groundnuts. AFB1 max 5 μg/kg. Baby foods: 2 μg/kg. Non-compliant lots must be destroyed or diverted to non-food use." }
];

// ─── HELPERS ──────────────────────────────────────────────────────────────────
// Pill/Card/SpecBadge are rendered hundreds of times per page (once per
// catalog/product card). They're pure — same props always render the same
// markup — so React.memo lets React skip re-rendering ones whose props
// didn't change (e.g. while a sibling card's hover state updates), with
// zero visual difference.
const Pill=React.memo(function Pill({color,bg,children,small}){
  return <span style={{background:bg,color,border:`1px solid ${color}30`,padding:small?"1px 8px":"3px 12px",borderRadius:99,fontSize:small?11:12,fontWeight:600,whiteSpace:"nowrap",display:"inline-block"}}>{children}</span>;
});
const Card=React.memo(function Card({children,style,onClick}){
  return(
    <div onClick={onClick} style={{background:"var(--card-bg)",border:"1px solid var(--border)",borderRadius:14,padding:"1.2rem 1.4rem",cursor:onClick?"pointer":"default",transition:"box-shadow .15s",boxShadow:"0 1px 4px rgba(0,0,0,.06)",...style}}>
      {children}
    </div>
  );
});
function Section({title,children,icon,defaultOpen=true,accent}){
  const [open,setOpen]=useState(defaultOpen);
  return(
    <div style={{marginBottom:22}}>
      <button onClick={()=>setOpen(o=>!o)} style={{width:"100%",display:"flex",alignItems:"center",gap:10,background:"none",border:"none",cursor:"pointer",padding:"10px 0",borderBottom:`2px solid ${accent||"var(--border)"}`,color:"var(--text-primary)"}}>
        {icon&&<span style={{fontSize:20}}>{icon}</span>}
        <span style={{fontWeight:800,fontSize:15,flex:1,textAlign:"left"}}>{title}</span>
        <span style={{fontSize:13,color:"var(--text-secondary)"}}>{open?"▲":"▼"}</span>
      </button>
      {open&&<div style={{paddingTop:12}}>{children}</div>}
    </div>
  );
}
function Breadcrumb({crumbs,onNav}){
  return(
    <nav style={{display:"flex",flexWrap:"wrap",gap:4,alignItems:"center",marginBottom:18,fontSize:13,color:"var(--text-secondary)"}}>
      {crumbs.map((c,i)=>(
        <span key={i} style={{display:"flex",alignItems:"center",gap:4}}>
          {i>0&&<span>›</span>}
          {c.action
            ? <button onClick={c.action} style={{background:"none",border:"none",cursor:"pointer",color:i===crumbs.length-1?"var(--text-primary)":T.green[600],fontWeight:i===crumbs.length-1?700:500,fontSize:13,padding:0}}>{c.label}</button>
            : <span style={{color:"var(--text-primary)",fontWeight:700}}>{c.label}</span>}
        </span>
      ))}
    </nav>
  );
}
const SpecBadge=React.memo(function SpecBadge({label,value,color}){
  return(
    <div style={{background:"var(--bg-secondary)",borderRadius:8,padding:"8px 12px",borderLeft:`3px solid ${color||T.green[600]}`}}>
      <div style={{fontSize:10,fontWeight:700,color:"var(--text-secondary)",textTransform:"uppercase",letterSpacing:0.5,marginBottom:2}}>{label}</div>
      <div style={{fontSize:13,fontWeight:600,color:"var(--text-primary)"}}>{value}</div>
    </div>
  );
});

// ─── PROCESSING FLOWSHEET COMPONENT ──────────────────────────────────────────
function ProcessingFlowSheet({product}){
  const [activeStep,setActiveStep]=useState(null);
  const steps=product.processingFlow||[];
  const colors=["#16a34a","#15803d","#166534","#14532d","#0d4023","#052e16","#2d6a4f"];
  return(
    <div>
      <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:0,marginBottom:24}}>
        {steps.map((step,i)=>(
          <div key={i} style={{display:"flex",flexDirection:"column",alignItems:"center",width:"100%",maxWidth:480}}>
            <button onClick={()=>setActiveStep(activeStep===i?null:i)}
              style={{width:"100%",background:activeStep===i?colors[i%colors.length]:"var(--card-bg)",color:activeStep===i?"#fff":"var(--text-primary)",border:`2px solid ${colors[i%colors.length]}`,borderRadius:10,padding:"12px 18px",cursor:"pointer",display:"flex",alignItems:"center",gap:12,fontWeight:600,fontSize:14,transition:"all .2s"}}>
              <span style={{fontSize:20}}>{step.icon}</span>
              <span style={{flex:1,textAlign:"left"}}>{i+1}. {step.step}</span>
              <span style={{fontSize:11,opacity:.7}}>{activeStep===i?"▲":"▼"}</span>
            </button>
            {activeStep===i&&(
              <div style={{width:"95%",background:"var(--bg-secondary)",border:`1px solid ${colors[i%colors.length]}40`,borderRadius:"0 0 10px 10px",padding:"16px",marginTop:-2}}>
                <p style={{fontSize:13,lineHeight:1.7,marginBottom:12,color:"var(--text-primary)"}}>{step.description}</p>
                <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(160px,1fr))",gap:8,marginBottom:12}}>
                  {Object.entries(step.specs||{}).map(([k,v])=>(
                    <SpecBadge key={k} label={k} value={v} color={colors[i%colors.length]}/>
                  ))}
                </div>
                {step.defects&&(
                  <div style={{background:"#fee2e2",borderRadius:8,padding:"8px 12px",marginBottom:8}}>
                    <div style={{fontSize:11,fontWeight:700,color:T.red[700],textTransform:"uppercase",marginBottom:4}}>⚠ Common Defects & Causes</div>
                    <div style={{fontSize:13,color:T.red[700],lineHeight:1.5}}>{step.defects}</div>
                  </div>
                )}
                {step.fssaiImpact&&(
                  <div style={{background:"#dbeafe",borderRadius:8,padding:"8px 12px"}}>
                    <div style={{fontSize:11,fontWeight:700,color:T.blue[700],textTransform:"uppercase",marginBottom:4}}>🏛 FSSAI / Food Safety Impact</div>
                    <div style={{fontSize:13,color:T.blue[700],lineHeight:1.5}}>{step.fssaiImpact}</div>
                  </div>
                )}
              </div>
            )}
            {i<steps.length-1&&(
              <div style={{width:2,height:24,background:`${colors[i%colors.length]}60`,margin:"0 auto"}}/>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── PRODUCT RELATIONSHIP TREE (Raw → Intermediate → By-product → Processed → Value-added) ──
function RelationshipTreeNode({node,onSelect,typeColor}){
  const {PRODUCTS,CATALOG}=useProductData();
  const linked = !!node.key;
  const color = typeColor[node.type]||T.gray[600];
  return(
    <button
      onClick={()=>linked&&onSelect(node)}
      disabled={!linked}
      title={linked?"View details":"No detailed profile yet"}
      style={{
        textAlign:"left",width:"100%",padding:"8px 12px",borderRadius:8,
        border:`1px solid ${linked?color:"var(--border)"}`,
        background:linked?`${color}12`:"var(--bg-secondary)",
        color:linked?color:"var(--text-secondary)",
        cursor:linked?"pointer":"default",
        fontSize:12.5,fontWeight:linked?700:500,
        display:"flex",alignItems:"center",gap:6,
        opacity:linked?1:.75,
      }}>
      <span style={{flex:1,lineHeight:1.4}}>{node.label}</span>
      {linked&&<span style={{fontSize:10,opacity:.7}}>→</span>}
    </button>
  );
}

function RelationshipTree({productKey,setPage}){
  const tree=RELATIONSHIP_TREES[productKey];
  if(!tree) return null;
  const typeColor={raw:T.green[600],intermediate:T.blue[600],byproduct:T.amber[600],processed:"#ea580c",valueadded:T.purple[600]};
  const typeLabel={raw:"🌱 Raw Material",intermediate:"⚙️ Intermediate Products",byproduct:"♻️ By-products",processed:"🏭 Processed Products",valueadded:"✨ Value-added Products"};

  const resolveTarget=(node)=>{
    // Try deep-dive product first, then catalog/byproduct entry
    if(PRODUCTS[node.key]) return {kind:"product",id:node.key};
    if(CATALOG.find(c=>c.id===node.key)) return {kind:"catalog",id:node.key};
    return null;
  };

  const handleSelect=(node)=>{
    const target=resolveTarget(node);
    if(!target)return;
    if(target.kind==="product") setPage("product_"+target.id);
    else setPage("catalogItem_"+target.id);
  };

  return(
    <div>
      <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:14}}>
        {/* Root node */}
        <div style={{padding:"10px 20px",borderRadius:10,background:`linear-gradient(135deg,${typeColor.raw},${typeColor.raw}cc)`,color:"#fff",fontWeight:800,fontSize:14,boxShadow:`0 4px 14px ${typeColor.raw}40`}}>
          🌱 {tree.root.label}
        </div>
        <div style={{width:2,height:18,background:`${typeColor.raw}50`}}/>

        {/* Branches */}
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(200px,1fr))",gap:14,width:"100%"}}>
          {tree.branches.map((branch,bi)=>(
            <div key={bi} style={{background:"var(--card-bg)",border:`1px solid ${typeColor[branch.type]}30`,borderRadius:12,padding:"10px 10px 12px",display:"flex",flexDirection:"column",gap:6}}>
              <div style={{fontSize:11,fontWeight:800,color:typeColor[branch.type],textTransform:"uppercase",letterSpacing:.4,marginBottom:4,paddingBottom:6,borderBottom:`1px solid ${typeColor[branch.type]}25`}}>
                {typeLabel[branch.type]}
              </div>
              {branch.nodes.map((node,ni)=>(
                <RelationshipTreeNode key={ni} node={node} onSelect={handleSelect} typeColor={typeColor}/>
              ))}
            </div>
          ))}
        </div>
      </div>
      <div style={{marginTop:14,fontSize:11.5,color:"var(--text-secondary)",display:"flex",gap:14,flexWrap:"wrap",justifyContent:"center"}}>
        <span>🔗 Colored, clickable nodes link to a product or by-product profile</span>
        <span>⚪ Greyed nodes have no detailed entry yet</span>
      </div>
    </div>
  );
}

// ─── MICROORGANISM PROFILE ────────────────────────────────────────────────────
function MicroOrgProfile({org,onBack}){
  const groupColor={pathogen:T.red[600],spoilage_pathogen:T.amber[600],beneficial:T.green[600]};
  const groupLabel={pathogen:"Pathogenic",spoilage_pathogen:"Spoilage & Toxigenic",beneficial:"Beneficial"};
  const gc=groupColor[org.group]||T.gray[600];
  return(
    <div>
      <button onClick={onBack} style={{background:"none",border:"none",color:"var(--text-secondary)",cursor:"pointer",marginBottom:14,fontSize:14}}>← Back to Microbiology</button>
      <div style={{background:`linear-gradient(135deg,${gc}ee,${gc}aa)`,borderRadius:16,padding:"1.8rem",color:"#fff",marginBottom:22}}>
        <div style={{display:"flex",gap:16,alignItems:"flex-start",flexWrap:"wrap"}}>
          <div style={{fontSize:52}}>{org.icon}</div>
          <div style={{flex:1}}>
            <Pill color="#fff" bg="rgba(255,255,255,.25)" small>{groupLabel[org.group]}</Pill>
            <h1 style={{fontWeight:800,fontSize:"clamp(1.1rem,2.5vw,1.7rem)",margin:"8px 0 4px",color:"#fff"}}>{org.name}</h1>
            <p style={{fontSize:13,opacity:.85,fontStyle:"italic"}}>{org.scientific}</p>
          </div>
        </div>
      </div>
      <Section title="Classification & Morphology" icon="🔬" accent={gc}>
        <Card>
          <div style={{marginBottom:12}}>
            <div style={{fontSize:11,fontWeight:700,color:"var(--text-secondary)",textTransform:"uppercase",marginBottom:4}}>Scientific Classification</div>
            <div style={{fontSize:13,lineHeight:1.7,color:"var(--text-secondary)"}}>{org.classification}</div>
          </div>
          <div>
            <div style={{fontSize:11,fontWeight:700,color:"var(--text-secondary)",textTransform:"uppercase",marginBottom:4}}>Morphology</div>
            <div style={{fontSize:13,lineHeight:1.7}}>{org.morphology}</div>
          </div>
        </Card>
      </Section>
      <Section title="Growth Requirements" icon="📊" accent={gc}>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(160px,1fr))",gap:8}}>
          {Object.entries(org.growth).map(([k,v])=>(<SpecBadge key={k} label={k} value={v} color={gc}/>))}
        </div>
      </Section>
      <Section title="Foods Affected" icon="🍽️" accent={gc}>
        <div style={{display:"flex",flexWrap:"wrap",gap:8}}>
          {org.foods.map(f=><Pill key={f} color={gc} bg={`${gc}15`}>{f}</Pill>)}
        </div>
      </Section>
      {org.diseases.length>0&&org.diseases[0].name!=="Generally GRAS (Generally Recognized As Safe)"&&(
        <Section title="Diseases Caused" icon="🏥" accent={gc}>
          <div style={{display:"grid",gap:12}}>
            {org.diseases.map((d,i)=>(
              <Card key={i} style={{borderLeft:`3px solid ${gc}`}}>
                <div style={{fontWeight:800,fontSize:14,color:gc,marginBottom:8}}>{d.name}</div>
                <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(160px,1fr))",gap:8}}>
                  {[["Onset",d.onset],["Symptoms",d.symptoms],["Duration",d.duration],["Severity",d.severity]].map(([l,v])=>(
                    <div key={l}><div style={{fontSize:10,fontWeight:700,color:"var(--text-secondary)",textTransform:"uppercase",marginBottom:3}}>{l}</div><div style={{fontSize:13,lineHeight:1.5}}>{v}</div></div>
                  ))}
                </div>
              </Card>
            ))}
            {org.infective_dose&&<div style={{background:`${gc}15`,borderRadius:8,padding:"10px 14px",fontSize:13}}><strong>Infective Dose:</strong> {org.infective_dose}</div>}
          </div>
        </Section>
      )}
      <Section title="Control Measures" icon="🛡️" accent={gc}>
        <div style={{display:"grid",gap:8}}>
          {org.control.map((c,i)=><div key={i} style={{display:"flex",gap:8,padding:"8px 12px",background:"var(--bg-secondary)",borderRadius:8,fontSize:13,lineHeight:1.5}}><span style={{color:gc,flexShrink:0}}>✓</span>{c}</div>)}
        </div>
      </Section>
      <Section title="Detection Methods" icon="🔭" accent={gc}>
        <div style={{display:"grid",gap:8}}>
          {org.detection.map((d,i)=><div key={i} style={{display:"flex",gap:8,padding:"8px 12px",background:"var(--bg-secondary)",borderRadius:8,fontSize:13,lineHeight:1.5}}><span style={{color:T.blue[600],flexShrink:0}}>🧪</span>{d}</div>)}
        </div>
      </Section>
      <Section title="Visual Spoilage Signs" icon="👁️" accent={gc}>
        <Card style={{borderLeft:`3px solid ${gc}`}}>
          <p style={{fontSize:13,lineHeight:1.7}}>{org.spoilageAppearance}</p>
        </Card>
      </Section>
      <Section title="FSSAI Regulatory Reference" icon="🏛️" accent={gc}>
        <Card style={{background:`${gc}10`,borderLeft:`3px solid ${gc}`}}>
          <p style={{fontSize:13,lineHeight:1.7}}>{org.fssai}</p>
        </Card>
      </Section>
    </div>
  );
}

// ─── MICRO_BRIEF PROFILE (shorter-depth detail view) ─────────────────────────
function MicroBriefProfile({org,onBack}){
  const groupColor={pathogen:T.red[600],spoilage:T.amber[600],beneficial:T.green[600],yeast:"#0891b2",mold:"#0891b2",virus:T.red[700],parasite:T.purple[600],starter:T.green[600],indicator:T.blue[600]};
  const groupLabel={pathogen:"Pathogen",spoilage:"Spoilage Organism",beneficial:"Beneficial Organism",yeast:"Yeast",mold:"Mold",virus:"Virus",parasite:"Parasite",starter:"Industrial Starter Culture",indicator:"Food Safety Indicator"};
  const gc=groupColor[org.category]||T.gray[600];
  return(
    <div>
      <button onClick={onBack} style={{background:"none",border:"none",color:"var(--text-secondary)",cursor:"pointer",marginBottom:14,fontSize:14}}>← Back to Microbiology</button>
      <div style={{background:`linear-gradient(135deg,${gc}ee,${gc}aa)`,borderRadius:16,padding:"1.8rem",color:"#fff",marginBottom:22}}>
        <div style={{display:"flex",gap:16,alignItems:"flex-start",flexWrap:"wrap"}}>
          <div style={{fontSize:48}}>{org.icon}</div>
          <div style={{flex:1}}>
            <Pill color="#fff" bg="rgba(255,255,255,.25)" small>{groupLabel[org.category]}</Pill>
            <h1 style={{fontWeight:800,fontSize:"clamp(1.05rem,2.4vw,1.5rem)",margin:"8px 0 0",color:"#fff",lineHeight:1.3}}>{org.name}</h1>
          </div>
        </div>
      </div>
      <div style={{background:"#fef9c3",border:"1px solid #fde047",borderRadius:10,padding:"10px 14px",marginBottom:18,fontSize:12,color:"#854d0e"}}>
        📋 Concise reference profile. For full disease-onset tables, detailed control measures, and lab-method breakdowns at the depth of the core 6 organisms, see the main Microbiology profiles above.
      </div>
      <Section title="Classification" icon="🔬" accent={gc}>
        <Card><p style={{fontSize:13,lineHeight:1.7}}>{org.classification}</p></Card>
      </Section>
      <Section title="Growth Conditions" icon="📊" accent={gc}>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(160px,1fr))",gap:8}}>
          {Object.entries(org.growth).map(([k,v])=>(<SpecBadge key={k} label={k} value={v} color={gc}/>))}
        </div>
      </Section>
      <Section title="Food Sources" icon="🍽️" accent={gc}>
        <div style={{display:"flex",flexWrap:"wrap",gap:8}}>
          {org.foods.map(f=><Pill key={f} color={gc} bg={`${gc}15`}>{f}</Pill>)}
        </div>
      </Section>
      <Section title="Role & Significance" icon="📖" accent={gc}>
        <Card style={{borderLeft:`3px solid ${gc}`}}><p style={{fontSize:13,lineHeight:1.7}}>{org.role}</p></Card>
      </Section>
      <Section title="Detection Methods" icon="🔭" accent={gc}>
        <Card style={{borderLeft:`3px solid ${T.blue[600]}`}}><p style={{fontSize:13,lineHeight:1.7}}>🧪 {org.detection}</p></Card>
      </Section>
      <Section title="Prevention & Control" icon="🛡️" accent={gc}>
        <Card style={{borderLeft:`3px solid ${gc}`}}><p style={{fontSize:13,lineHeight:1.7}}>{org.control}</p></Card>
      </Section>
      <Section title="FSSAI / Regulatory Note" icon="🏛️" accent={T.blue[700]}>
        <Card style={{background:`${T.blue[700]}10`,borderLeft:`3px solid ${T.blue[700]}`}}><p style={{fontSize:13,lineHeight:1.7}}>{org.fssaiNote}</p></Card>
      </Section>
    </div>
  );
}

// ─── MICROBIOLOGY HUB ─────────────────────────────────────────────────────────
function MicrobiologyHub({setPage}){
  const [selectedOrg,setSelectedOrg]=useState(null);
  const [selectedBrief,setSelectedBrief]=useState(null);
  const [filter,setFilter]=useState("all");
  const [briefFilter,setBriefFilter]=useState("all");
  if(selectedBrief) return <MicroBriefProfile org={selectedBrief} onBack={()=>setSelectedBrief(null)}/>;
  if(selectedOrg) return <MicroOrgProfile org={selectedOrg} onBack={()=>setSelectedOrg(null)}/>;
  const filtered=MICROORGANISMS.filter(o=>filter==="all"||o.group===filter);
  const groupColor={pathogen:T.red[600],spoilage_pathogen:T.amber[600],beneficial:T.green[600]};
  const groupLabel={pathogen:"Pathogen",spoilage_pathogen:"Spoilage & Toxigenic",beneficial:"Beneficial"};

  const briefGroupColor={pathogen:T.red[600],spoilage:T.amber[600],beneficial:T.green[600],yeast:"#0891b2",mold:"#0891b2",virus:T.red[700],parasite:T.purple[600],starter:T.green[600],indicator:T.blue[600]};
  const briefGroupLabel={pathogen:"Pathogen",spoilage:"Spoilage",beneficial:"Beneficial",yeast:"Yeast",mold:"Mold",virus:"Virus",parasite:"Parasite",starter:"Starter Culture",indicator:"Safety Indicator"};
  const briefFiltered=MICRO_BRIEF.filter(o=>briefFilter==="all"||o.category===briefFilter);

  return(
    <div>
      <button onClick={()=>setPage("home")} style={{background:"none",border:"none",color:"var(--text-secondary)",cursor:"pointer",marginBottom:14,fontSize:14}}>← Back to Home</button>
      <div style={{background:"linear-gradient(135deg,#7c0000,#991b1b,#dc2626)",borderRadius:16,padding:"1.8rem",color:"#fff",marginBottom:22}}>
        <h1 style={{fontWeight:800,fontSize:"clamp(1.2rem,3vw,2rem)",marginBottom:8,color:"#fff"}}>🦠 Food Microbiology Center</h1>
        <p style={{opacity:.85,lineHeight:1.6,maxWidth:560}}>Comprehensive profiles of pathogens, spoilage organisms, and beneficial microorganisms in the food system. Includes growth conditions, diseases, detection methods, and visual spoilage identification.</p>
      </div>
      <div style={{display:"flex",gap:8,flexWrap:"wrap",marginBottom:18}}>
        {[["all","All Organisms","#374151"],["pathogen","Pathogens",T.red[600]],["spoilage_pathogen","Spoilage & Toxigenic",T.amber[600]],["beneficial","Beneficial",T.green[600]]].map(([val,label,col])=>(
          <button key={val} onClick={()=>setFilter(val)} style={{padding:"6px 14px",borderRadius:99,border:`1px solid ${filter===val?col:"var(--border)"}`,background:filter===val?col:"transparent",color:filter===val?"#fff":"var(--text-primary)",cursor:"pointer",fontSize:13,fontWeight:500}}>{label}</button>
        ))}
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(280px,1fr))",gap:14,marginBottom:32}}>
        {filtered.map(org=>{
          const gc=groupColor[org.group]||T.gray[600];
          return(
            <Card key={org.id} onClick={()=>setSelectedOrg(org)} style={{cursor:"pointer",borderTop:`3px solid ${gc}`}}>
              <div style={{display:"flex",gap:12,alignItems:"flex-start",marginBottom:10}}>
                <div style={{fontSize:28}}>{org.icon}</div>
                <div style={{flex:1}}>
                  <Pill color={gc} bg={`${gc}15`} small>{groupLabel[org.group]}</Pill>
                  <div style={{fontWeight:700,fontSize:14,marginTop:4}}>{org.name}</div>
                  <div style={{fontSize:11,color:"var(--text-secondary)",fontStyle:"italic"}}>{org.scientific}</div>
                </div>
              </div>
              <div style={{display:"flex",flexWrap:"wrap",gap:4,marginBottom:8}}>
                {org.foods.slice(0,3).map(f=><Pill key={f} color={T.gray[600]} bg="var(--bg-secondary)" small>{f}</Pill>)}
              </div>
              <div style={{fontSize:12,color:"var(--text-secondary)"}}>🌡 Optimum: {org.growth["Optimum Temp"]} | aw min: {org.growth["aw Min"]}</div>
            </Card>
          );
        })}
      </div>

      <h2 style={{fontWeight:800,fontSize:20,marginBottom:6}}>🔬 Expanded Microorganism Library</h2>
      <p style={{color:"var(--text-secondary)",marginBottom:14,fontSize:14}}>{MICRO_BRIEF.length} additional organisms across foodborne pathogens, spoilage bacteria, beneficial/starter cultures, yeasts, molds, viruses, parasites, and safety indicator organisms — shown as concise reference profiles.</p>
      <div style={{display:"flex",gap:6,flexWrap:"wrap",marginBottom:18}}>
        {[["all","All"],["pathogen","Pathogens"],["spoilage","Spoilage"],["beneficial","Beneficial"],["starter","Starters"],["yeast","Yeasts"],["mold","Molds"],["virus","Viruses"],["parasite","Parasites"],["indicator","Indicators"]].map(([val,label])=>(
          <button key={val} onClick={()=>setBriefFilter(val)} style={{padding:"5px 12px",borderRadius:99,border:`1px solid ${briefFilter===val?(briefGroupColor[val]||"#374151"):"var(--border)"}`,background:briefFilter===val?(briefGroupColor[val]||"#374151"):"transparent",color:briefFilter===val?"#fff":"var(--text-primary)",cursor:"pointer",fontSize:12}}>{label}</button>
        ))}
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(260px,1fr))",gap:12,marginBottom:32}}>
        {briefFiltered.map(org=>{
          const gc=briefGroupColor[org.category]||T.gray[600];
          return(
            <Card key={org.id} onClick={()=>setSelectedBrief(org)} style={{cursor:"pointer",borderTop:`3px solid ${gc}`}}>
              <div style={{display:"flex",gap:10,alignItems:"flex-start",marginBottom:8}}>
                <div style={{fontSize:24}}>{org.icon}</div>
                <div style={{flex:1}}>
                  <Pill color={gc} bg={`${gc}15`} small>{briefGroupLabel[org.category]}</Pill>
                  <div style={{fontWeight:700,fontSize:13,marginTop:4,lineHeight:1.3}}>{org.name}</div>
                </div>
              </div>
              <div style={{fontSize:12,color:"var(--text-secondary)",lineHeight:1.5,display:"-webkit-box",WebkitLineClamp:2,WebkitBoxOrient:"vertical",overflow:"hidden"}}>{org.role}</div>
            </Card>
          );
        })}
      </div>

      <h2 style={{fontWeight:800,fontSize:20,marginBottom:16}}>👁️ Visual Spoilage Identification</h2>
      <p style={{color:"var(--text-secondary)",marginBottom:16,fontSize:14}}>Compare fresh, early spoilage, and advanced spoilage stages for key food commodities</p>
      <div style={{display:"grid",gap:20}}>
        {SPOILAGE_CATALOG.map((item,i)=>(
          <Card key={i} style={{overflow:"hidden",padding:0}}>
            <div style={{padding:"14px 16px",borderBottom:"1px solid var(--border)",display:"flex",gap:10,alignItems:"center"}}>
              <span style={{fontSize:24}}>{item.icon}</span>
              <div>
                <div style={{fontWeight:700,fontSize:15}}>{item.food}</div>
                <div style={{fontSize:12,color:"var(--text-secondary)"}}>Primary organism: <span style={{fontStyle:"italic"}}>{item.microorganism}</span></div>
              </div>
            </div>
            <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(160px,1fr))"}}>
              {[["FRESH",item.freshImage,item.freshDesc,"#16a34a","#dcfce7"],
                ["EARLY SPOILAGE",item.earlyImage,item.earlyDesc,"#d97706","#fef3c7"],
                ["ADVANCED SPOILAGE",item.advancedImage,item.advancedDesc,"#dc2626","#fee2e2"]].map(([label,img,desc,col,bg])=>(
                <div key={label} style={{borderRight:"1px solid var(--border)"}}>
                  <div style={{background:bg,padding:"4px 10px",fontSize:10,fontWeight:700,color:col,textAlign:"center",textTransform:"uppercase",letterSpacing:1}}>{label}</div>
                  <img src={img} alt={label} style={{width:"100%",height:130,objectFit:"cover"}} onError={e=>{e.target.style.background=bg;e.target.style.height="60px";}} loading="lazy" decoding="async"/>
                  <div style={{padding:"8px 10px",fontSize:12,lineHeight:1.5,color:"var(--text-secondary)"}}>{desc}</div>
                </div>
              ))}
            </div>
            <div style={{padding:"10px 16px",display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(200px,1fr))",gap:8,borderTop:"1px solid var(--border)"}}>
              <div>
                <div style={{fontSize:10,fontWeight:700,color:"var(--text-secondary)",textTransform:"uppercase",marginBottom:4}}>⚠ Consumer Warning</div>
                <div style={{fontSize:12,color:T.red[600],lineHeight:1.5}}>{item.consumerWarning}</div>
              </div>
              <div>
                <div style={{fontSize:10,fontWeight:700,color:"var(--text-secondary)",textTransform:"uppercase",marginBottom:4}}>📦 Storage</div>
                <div style={{fontSize:12,lineHeight:1.5}}>{item.storage}</div>
              </div>
              <div>
                <div style={{fontSize:10,fontWeight:700,color:"var(--text-secondary)",textTransform:"uppercase",marginBottom:4}}>⏱ Shelf Life</div>
                <div style={{fontSize:12,lineHeight:1.5}}>{item.shelfLife}</div>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

// ─── HIERARCHICAL FOOD BROWSER ────────────────────────────────────────────────
function HierarchicalBrowser({setPage,setSelectedProduct}){
  const {HIERARCHY,PRODUCTS}=useProductData();
  const [level,setLevel]=useState("nova"); // nova | subclass | category | products
  const [selectedNova,setSelectedNova]=useState(null);
  const [selectedSub,setSelectedSub]=useState(null);
  const [selectedCat,setSelectedCat]=useState(null);
  const novaColors={nova1:T.green[600],nova2:T.amber[600],nova3:"#ea580c",nova4:T.red[600]};

  const getBreadcrumbs=()=>{
    const crumbs=[{label:"Home",action:()=>setPage("home")},{label:"Food Library",action:()=>{setLevel("nova");setSelectedNova(null);setSelectedSub(null);setSelectedCat(null);}}];
    if(selectedNova) crumbs.push({label:HIERARCHY[selectedNova].badge||selectedNova,action:()=>{setLevel("subclass");setSelectedSub(null);setSelectedCat(null);}});
    if(selectedSub) crumbs.push({label:HIERARCHY[selectedNova].subclasses[selectedSub].label,action:()=>{setLevel("category");setSelectedCat(null);}});
    if(selectedCat) crumbs.push({label:HIERARCHY[selectedNova].subclasses[selectedSub].categories[selectedCat].label});
    return crumbs;
  };

  if(level==="nova") return(
    <div>
      <Breadcrumb crumbs={getBreadcrumbs()} onNav={()=>{}}/>
      <h1 style={{fontWeight:800,fontSize:24,marginBottom:6}}>🌾 Food Library</h1>
      <p style={{color:"var(--text-secondary)",marginBottom:20}}>Hierarchically organised by NOVA Classification → Sub-class → Category → Product</p>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(260px,1fr))",gap:16}}>
        {Object.entries(HIERARCHY).map(([novaKey,nova])=>(
          <div key={novaKey} onClick={()=>{setSelectedNova(novaKey);setLevel("subclass");}}
            style={{cursor:"pointer",background:"var(--card-bg)",border:`2px solid ${nova.color}40`,borderRadius:16,overflow:"hidden",transition:"transform .15s,box-shadow .15s"}}
            onMouseEnter={e=>{e.currentTarget.style.transform="translateY(-3px)";e.currentTarget.style.boxShadow=`0 8px 24px ${nova.color}30`;}}
            onMouseLeave={e=>{e.currentTarget.style.transform="";e.currentTarget.style.boxShadow="none";}}>
            <div style={{background:`linear-gradient(135deg,${nova.color},${nova.color}bb)`,padding:"1.4rem",color:"#fff"}}>
              <Pill color="#fff" bg="rgba(255,255,255,.25)" small>{nova.badge}</Pill>
              <div style={{fontWeight:800,fontSize:15,marginTop:8,lineHeight:1.3}}>{nova.label}</div>
            </div>
            <div style={{padding:"12px 16px"}}>
              <div style={{display:"flex",flexWrap:"wrap",gap:6,marginBottom:10}}>
                {Object.values(nova.subclasses).map(s=><Pill key={s.label} color={nova.color} bg={`${nova.color}10`} small>{s.icon} {s.label}</Pill>)}
              </div>
              <div style={{fontSize:12,color:"var(--text-secondary)"}}>{Object.values(nova.subclasses).reduce((a,s)=>a+Object.values(s.categories).reduce((b,c)=>b+c.products.length,0),0)} products →</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  if(level==="subclass"){
    const nova=HIERARCHY[selectedNova];
    return(
      <div>
        <Breadcrumb crumbs={getBreadcrumbs()}/>
        <div style={{background:`linear-gradient(135deg,${nova.color},${nova.color}aa)`,borderRadius:14,padding:"1.4rem",color:"#fff",marginBottom:20}}>
          <Pill color="#fff" bg="rgba(255,255,255,.25)" small>{nova.badge}</Pill>
          <h2 style={{fontWeight:800,fontSize:18,marginTop:6,color:"#fff"}}>{nova.label}</h2>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(220px,1fr))",gap:12}}>
          {Object.entries(nova.subclasses).map(([subKey,sub])=>(
            <Card key={subKey} onClick={()=>{setSelectedSub(subKey);setLevel("category");}} style={{cursor:"pointer",borderLeft:`3px solid ${nova.color}`}}>
              <div style={{fontSize:28,marginBottom:8}}>{sub.icon}</div>
              <div style={{fontWeight:700,fontSize:14,marginBottom:6}}>{sub.label}</div>
              <div style={{display:"flex",flexWrap:"wrap",gap:4}}>
                {Object.values(sub.categories).map(c=><Pill key={c.label} color={nova.color} bg={`${nova.color}10`} small>{c.label}</Pill>)}
              </div>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if(level==="category"){
    const nova=HIERARCHY[selectedNova];
    const sub=nova.subclasses[selectedSub];
    return(
      <div>
        <Breadcrumb crumbs={getBreadcrumbs()}/>
        <div style={{display:"flex",gap:10,alignItems:"center",marginBottom:20}}>
          <span style={{fontSize:32}}>{sub.icon}</span>
          <h2 style={{fontWeight:800,fontSize:20}}>{sub.label}</h2>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(220px,1fr))",gap:12}}>
          {Object.entries(sub.categories).map(([catKey,cat])=>(
            <Card key={catKey} onClick={()=>{setSelectedCat(catKey);setLevel("products");}} style={{cursor:"pointer",borderTop:`2px solid ${nova.color}`}}>
              <div style={{fontWeight:700,fontSize:14,marginBottom:8}}>{cat.label}</div>
              <div style={{display:"flex",flexWrap:"wrap",gap:4}}>
                {cat.products.map(p=>{
                  const prod=PRODUCTS[p];
                  return prod?<Pill key={p} color={nova.color} bg={`${nova.color}10`} small>{prod.icon} {prod.name.split("(")[0].trim()}</Pill>
                    :<Pill key={p} color={T.gray[600]} bg="var(--bg-secondary)" small>{p}</Pill>;
                })}
              </div>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if(level==="products"){
    const nova=HIERARCHY[selectedNova];
    const sub=nova.subclasses[selectedSub];
    const cat=sub.categories[selectedCat];
    return(
      <div>
        <Breadcrumb crumbs={getBreadcrumbs()}/>
        <h2 style={{fontWeight:800,fontSize:20,marginBottom:16}}>{cat.label}</h2>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(240px,1fr))",gap:14}}>
          {cat.products.map(p=>{
            const prod=PRODUCTS[p];
            if(!prod) return(
              <Card key={p} style={{opacity:.6}}>
                <div style={{fontWeight:700,fontSize:14,marginBottom:4}}>📋 {p.replace(/_/g," ")}</div>
                <div style={{fontSize:12,color:"var(--text-secondary)"}}>Full profile coming soon</div>
              </Card>
            );
            return(
              <Card key={p} onClick={()=>{setSelectedProduct(p);setPage("product");}} style={{cursor:"pointer",overflow:"hidden",padding:0}}>
                <img src={prod.image} alt={prod.name} style={{width:"100%",height:140,objectFit:"cover"}} onError={e=>{e.target.style.background=`${nova.color}20`;e.target.style.height="60px";}} loading="lazy" decoding="async"/>
                <div style={{padding:"10px 14px"}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",gap:6,marginBottom:4}}>
                    <div style={{fontWeight:700,fontSize:13,lineHeight:1.3}}>{prod.icon} {prod.name.split("(")[0].trim()}</div>
                    <Pill color={nova.color} bg={`${nova.color}15`} small>{nova.badge}</Pill>
                  </div>
                  <div style={{fontSize:11,color:"var(--text-secondary)",fontStyle:"italic"}}>{prod.scientific}</div>
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    );
  }
  return null;
}

// ─── PRODUCT DETAIL PAGE ──────────────────────────────────────────────────────
function ProductDetailPage({productKey,setPage}){
  const {PRODUCTS}=useProductData();
  const prod=PRODUCTS[productKey];
  if(!prod) return <div style={{padding:40,textAlign:"center"}}><div style={{fontSize:40}}>🔍</div><p>Product not found.</p><button onClick={()=>setPage("foods")} style={{marginTop:12,padding:"8px 20px",background:T.green[600],color:"#fff",border:"none",borderRadius:8,cursor:"pointer"}}>← Back to Food Library</button></div>;
  const novaColor={1:T.green[600],2:T.amber[600],3:"#ea580c",4:T.red[600]}[prod.nova]||T.gray[600];
  const novaBadge={1:"NOVA 1",2:"NOVA 2",3:"NOVA 3",4:"NOVA 4"}[prod.nova]||"NOVA";
  const labColors={moisture:"#3b82f6",protein:T.green[600],fat:"#f59e0b",ash:T.gray[600],fibre:"#8b5cf6",carbs:"#ec4899"};
  const labLabels={moisture:"Moisture",protein:"Protein",fat:"Fat",ash:"Ash",fibre:"Fibre",carbs:"Carbs"};
  return(
    <div>
      <button onClick={()=>setPage("foods")} style={{background:"none",border:"none",color:"var(--text-secondary)",cursor:"pointer",marginBottom:14,fontSize:14}}>← Back to Food Library</button>
      <div style={{borderRadius:16,overflow:"hidden",marginBottom:20,position:"relative"}}>
        <img src={prod.image} alt={prod.name} style={{width:"100%",height:240,objectFit:"cover"}} onError={e=>{e.target.style.background=T.gray[100];}}/>
        <div style={{position:"absolute",bottom:0,left:0,right:0,background:"linear-gradient(transparent,rgba(0,0,0,.88))",padding:"3rem 1.5rem 1.5rem"}}>
          <div style={{display:"flex",gap:8,marginBottom:8,flexWrap:"wrap"}}>
            <Pill color="#fff" bg={`${novaColor}cc`}>{novaBadge}</Pill>
            <Pill color="#fff" bg="rgba(255,255,255,.2)">{prod.origin}</Pill>
          </div>
          <h1 style={{color:"#fff",fontWeight:800,fontSize:"clamp(1.1rem,3vw,1.8rem)",marginBottom:4}}>{prod.icon} {prod.name}</h1>
          <p style={{color:"rgba(255,255,255,.75)",fontStyle:"italic",fontSize:13}}>{prod.scientific}</p>
        </div>
      </div>
      <Section title="Overview" icon="📖" accent={novaColor}>
        <Card><p style={{lineHeight:1.8,fontSize:14}}>{prod.overview}</p></Card>
      </Section>
      <Section title="Proximate Composition (per 100g)" icon="📊" accent={novaColor}>
        <Card>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(100px,1fr))",gap:10}}>
            {Object.entries(prod.labValues).map(([key,val])=>(
              <div key={key} style={{textAlign:"center",padding:"10px 8px",background:"var(--bg-secondary)",borderRadius:10}}>
                <div style={{fontSize:20,fontWeight:800,color:labColors[key]||T.gray[700]}}>{val}%</div>
                <div style={{fontSize:11,color:"var(--text-secondary)",marginTop:4}}>{labLabels[key]||key}</div>
                <div style={{marginTop:6,height:5,background:"var(--border)",borderRadius:99,overflow:"hidden"}}><div style={{width:`${Math.min(100,val/100*100)||Math.min(100,val*6)}%`,height:"100%",background:labColors[key]||T.gray[700],borderRadius:99}}/></div>
              </div>
            ))}
          </div>
        </Card>
      </Section>
      {prod.processingFlow&&prod.processingFlow.length>0&&(
        <Section title="Interactive Processing Flow Sheet" icon="⚙️" accent={novaColor}>
          <div style={{background:"var(--bg-secondary)",borderRadius:10,padding:"12px",marginBottom:12}}>
            <p style={{fontSize:13,color:"var(--text-secondary)",textAlign:"center"}}>Click each step to see detailed specifications, operating parameters, defects, and FSSAI impact</p>
          </div>
          <ProcessingFlowSheet product={prod}/>
        </Section>
      )}
      {RELATIONSHIP_TREES[productKey]&&(
        <Section title="Product Relationship Tree (Raw → Processed → By-products)" icon="🌳" accent={novaColor}>
          <div style={{background:"var(--bg-secondary)",borderRadius:10,padding:"12px",marginBottom:12}}>
            <p style={{fontSize:13,color:"var(--text-secondary)",textAlign:"center"}}>Explore how this raw material flows into intermediate, by-product, processed, and value-added products. Click any linked node.</p>
          </div>
          <RelationshipTree productKey={productKey} setPage={setPage}/>
        </Section>
      )}
      {prod.parameters&&(
        <Section title="Quality Parameters & FSSAI Standards" icon="🔬" accent={novaColor}>
          <div style={{display:"grid",gap:12}}>
            {prod.parameters.map(p=>(
              <Card key={p.name} style={{borderLeft:`3px solid ${novaColor}`}}>
                <div style={{display:"flex",justifyContent:"space-between",flexWrap:"wrap",gap:8,marginBottom:10}}>
                  <h4 style={{fontWeight:800,fontSize:14}}>{p.name}</h4>
                  <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                    <Pill color={T.blue[700]} bg={T.blue[100]} small>FSSAI: {p.fssai}</Pill>
                    <span style={{fontSize:11,color:"var(--text-secondary)",padding:"2px 8px",background:"var(--bg-secondary)",borderRadius:6}}>Unit: {p.unit}</span>
                  </div>
                </div>
                <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))",gap:10}}>
                  {[["Principle / Importance",p.principle],["Test Method",p.method],["Typical Range",p.typical]].map(([l,v])=>(
                    <div key={l}><div style={{fontSize:10,fontWeight:700,color:"var(--text-secondary)",textTransform:"uppercase",letterSpacing:0.5,marginBottom:3}}>{l}</div><div style={{fontSize:13,lineHeight:1.6}}>{v}</div></div>
                  ))}
                </div>
              </Card>
            ))}
          </div>
        </Section>
      )}
      {prod.adulteration&&(
        <Section title="Adulteration & Detection" icon="⚠️" accent={T.red[600]}>
          <div style={{display:"grid",gap:10}}>
            {prod.adulteration.map(a=>(
              <Card key={a.adulterant} style={{borderLeft:`3px solid ${T.red[600]}`}}>
                <div style={{fontWeight:700,color:T.red[600],marginBottom:8}}>Adulterant: {a.adulterant}</div>
                <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(200px,1fr))",gap:10}}>
                  <div><div style={{fontSize:10,fontWeight:700,color:"var(--text-secondary)",textTransform:"uppercase",marginBottom:3}}>Detection</div><div style={{fontSize:13,lineHeight:1.5}}>{a.detection}</div></div>
                  <div><div style={{fontSize:10,fontWeight:700,color:T.red[700],textTransform:"uppercase",marginBottom:3}}>Health Impact</div><div style={{fontSize:13,color:T.red[600],fontWeight:600,lineHeight:1.5}}>{a.health}</div></div>
                </div>
              </Card>
            ))}
          </div>
        </Section>
      )}
      {prod.microbiology&&(
        <Section title="Microbiology, Safety & Storage" icon="🦠" accent={T.red[600]}>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(200px,1fr))",gap:10}}>
            <Card style={{borderLeft:`3px solid ${T.red[600]}`}}><div style={{fontWeight:700,color:T.red[600],marginBottom:6}}>Pathogens of Concern</div>{prod.microbiology.pathogens.map(p=><div key={p} style={{fontSize:12,marginBottom:4}}>⚠ {p}</div>)}</Card>
            <Card style={{borderLeft:"3px solid #9ca3af"}}><div style={{fontWeight:700,color:T.gray[600],marginBottom:6}}>Spoilage Organisms</div>{prod.microbiology.spoilage.map(s=><div key={s} style={{fontSize:12,marginBottom:4}}>• {s}</div>)}</Card>
            <Card style={{borderLeft:`3px solid ${T.green[600]}`}}><div style={{fontWeight:700,color:T.green[600],marginBottom:6}}>Storage Guidelines</div><div style={{fontSize:13,lineHeight:1.6}}>{prod.microbiology.storage}</div></Card>
          </div>
        </Section>
      )}
      <Section title="FSSAI Regulatory Reference" icon="🏛️" accent={T.blue[700]}>
        <Card style={{borderLeft:`3px solid ${T.blue[700]}`,background:T.blue[100]+"30"}}>
          <p style={{fontSize:13,lineHeight:1.8}}>{prod.fssaiRef}</p>
        </Card>
      </Section>
    </div>
  );
}

// ─── FARM-TO-FORK CATALOG BROWSER (150+ products) ─────────────────────────────
const CATALOG_NOVA_COLOR={1:T.green[600],2:T.amber[600],3:"#ea580c",4:T.red[600]};

// Extracted + memoized so toggling filters/search doesn't re-render all 760
// cards — only the ones whose props actually changed (in practice: none,
// since `c` objects are stable references from CATALOG; this guards against
// re-renders cascading from CatalogBrowser's own state changes).
const CatalogCard=React.memo(function CatalogCard({c,onSelect}){
  const color=CATALOG_NOVA_COLOR[c.nova]||T.gray[600];
  return(
    <Card onClick={()=>onSelect(c)} style={{cursor:"pointer",borderLeft:`3px solid ${color}`}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",gap:6,marginBottom:4}}>
        <div style={{fontWeight:700,fontSize:13,lineHeight:1.3}}>{c.name}</div>
        <Pill color={color} bg={`${color}15`} small>NOVA {c.nova}</Pill>
      </div>
      <div style={{fontSize:11,color:"var(--text-secondary)",fontStyle:"italic",marginBottom:6}}>{c.scientific}</div>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <Pill color={T.gray[600]} bg="var(--bg-secondary)" small>{c.category}</Pill>
        {c.deepKey&&<span style={{fontSize:10,color:"#0891b2",fontWeight:700}}>✓ Deep dive</span>}
      </div>
    </Card>
  );
});

function CatalogBrowser({setPage,initialNovaFilter}){
  const {CATALOG}=useProductData();
  const [search,setSearch]=useState("");
  const debouncedSearch=useDebouncedValue(search,250);
  const [categoryFilter,setCategoryFilter]=useState("all");
  const [novaFilter,setNovaFilter]=useState(initialNovaFilter||"all");
  const categories=useMemo(()=>["all",...[...new Set(CATALOG.map(c=>c.category))]],[CATALOG]);
  const filtered=useMemo(()=>CATALOG.filter(c=>{
    if(categoryFilter!=="all"&&c.category!==categoryFilter)return false;
    if(novaFilter!=="all"&&String(c.nova)!==novaFilter)return false;
    if(debouncedSearch.length>=2){
      const q=debouncedSearch.toLowerCase();
      if(!c.name.toLowerCase().includes(q)&&!c.scientific.toLowerCase().includes(q)&&!c.category.toLowerCase().includes(q))return false;
    }
    return true;
  }),[CATALOG,debouncedSearch,categoryFilter,novaFilter]);
  // Progressive reveal: only 60 cards mount initially; more append as the
  // user scrolls near the bottom. Same final grid, bounded DOM at any time
  // (critical once CATALOG grows from 760 to 100,000 entries).
  const {visibleItems,sentinelRef,hasMore}=useProgressiveList(filtered,60);
  const handleSelect=useCallback(c=>{
    c.deepKey?setPage("product_"+c.deepKey):setPage("catalogItem_"+c.id);
  },[setPage]);
  return(
    <div>
      <button onClick={()=>setPage("home")} style={{background:"none",border:"none",color:"var(--text-secondary)",cursor:"pointer",marginBottom:14,fontSize:14}}>← Back to Home</button>
      <div style={{background:"linear-gradient(135deg,#083344,#0e7490,#0891b2)",borderRadius:16,padding:"1.8rem",color:"#fff",marginBottom:22}}>
        <h1 style={{fontWeight:800,fontSize:"clamp(1.2rem,3vw,2rem)",marginBottom:8,color:"#fff"}}>🚜 Farm-to-Fork Product Library</h1>
        <p style={{opacity:.85,lineHeight:1.6,maxWidth:600}}>{CATALOG.length} products spanning the complete food supply chain — cereals, pulses, fruits, vegetables, spices, oils, dairy, meat, seafood, eggs, beverages, fermented foods, bakery, confectionery, and packaged foods. {CATALOG.filter(c=>c.deepKey).length} have full interactive deep-dive profiles (processing flow sheet, microbiology, HACCP).</p>
      </div>
      <div style={{position:"relative",marginBottom:14}}>
        <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search by name, scientific name, or category..." style={{width:"100%",padding:"10px 14px 10px 38px",borderRadius:10,border:"1px solid var(--border)",fontSize:14,background:"var(--card-bg)",color:"var(--text-primary)",boxSizing:"border-box"}}/>
        <span style={{position:"absolute",left:12,top:10,fontSize:16}}>🔍</span>
      </div>
      <div style={{display:"flex",gap:6,flexWrap:"wrap",marginBottom:10}}>
        {categories.map(c=>(
          <button key={c} onClick={()=>setCategoryFilter(c)} style={{padding:"5px 11px",borderRadius:99,border:`1px solid ${categoryFilter===c?"#0891b2":"var(--border)"}`,background:categoryFilter===c?"#0891b2":"transparent",color:categoryFilter===c?"#fff":"var(--text-primary)",cursor:"pointer",fontSize:11,whiteSpace:"nowrap"}}>{c==="all"?"All Categories":c}</button>
        ))}
      </div>
      <div style={{display:"flex",gap:6,flexWrap:"wrap",marginBottom:18}}>
        {[["all","All NOVA"],["1","NOVA 1"],["2","NOVA 2"],["3","NOVA 3"],["4","NOVA 4"]].map(([val,label])=>(
          <button key={val} onClick={()=>setNovaFilter(val)} style={{padding:"4px 10px",borderRadius:99,border:`1px solid ${novaFilter===val?(CATALOG_NOVA_COLOR[val]||T.gray[600]):"var(--border)"}`,background:novaFilter===val?(CATALOG_NOVA_COLOR[val]||T.gray[600]):"transparent",color:novaFilter===val?"#fff":"var(--text-primary)",cursor:"pointer",fontSize:11}}>{label}</button>
        ))}
      </div>
      <div style={{fontSize:13,color:"var(--text-secondary)",marginBottom:12}}>{filtered.length} products found</div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(220px,1fr))",gap:10}}>
        {visibleItems.map(c=>(
          <CatalogCard key={c.id} c={c} onSelect={handleSelect}/>
        ))}
      </div>
      {hasMore&&<div ref={sentinelRef} style={{height:1}}/>}
    </div>
  );
}

function CatalogItemDetail({itemId,setPage}){
  const {CATALOG}=useProductData();
  const item=CATALOG.find(c=>c.id===itemId);
  if(!item) return <div style={{padding:40,textAlign:"center"}}><div style={{fontSize:40}}>🔍</div><p>Product not found.</p><button onClick={()=>setPage("catalog")} style={{marginTop:12,padding:"8px 20px",background:"#0891b2",color:"#fff",border:"none",borderRadius:8,cursor:"pointer"}}>← Back to Farm-to-Fork Library</button></div>;
  const novaColor={1:T.green[600],2:T.amber[600],3:"#ea580c",4:T.red[600]}[item.nova]||T.gray[600];
  return(
    <div>
      <button onClick={()=>setPage("catalog")} style={{background:"none",border:"none",color:"var(--text-secondary)",cursor:"pointer",marginBottom:14,fontSize:14}}>← Back to Farm-to-Fork Library</button>
      <div style={{background:`linear-gradient(135deg,${novaColor},${novaColor}aa)`,borderRadius:16,padding:"1.6rem",color:"#fff",marginBottom:20}}>
        <Pill color="#fff" bg="rgba(255,255,255,.25)" small>{item.novaLabel}</Pill>
        <h1 style={{fontWeight:800,fontSize:"clamp(1.1rem,2.8vw,1.6rem)",marginTop:8,marginBottom:4,color:"#fff"}}>{item.name}</h1>
        <p style={{opacity:.85,fontStyle:"italic",fontSize:13}}>{item.scientific}</p>
      </div>
      <div style={{background:"#fef9c3",border:"1px solid #fde047",borderRadius:10,padding:"10px 14px",marginBottom:18,fontSize:12,color:"#854d0e"}}>
        📋 This is a catalog summary entry. A full interactive Processing Flow Sheet and Microbiology profile have not yet been built for this product — request a deep dive and it can be added next.
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(220px,1fr))",gap:10,marginBottom:18}}>
        <Card><div style={{fontSize:11,fontWeight:700,color:"var(--text-secondary)",textTransform:"uppercase",marginBottom:4}}>Category</div><div style={{fontSize:14,fontWeight:600}}>{item.category}</div></Card>
        <Card><div style={{fontSize:11,fontWeight:700,color:"var(--text-secondary)",textTransform:"uppercase",marginBottom:4}}>Processing Level</div><div style={{fontSize:14,fontWeight:600}}>{item.processingLevel}</div></Card>
        <Card><div style={{fontSize:11,fontWeight:700,color:"var(--text-secondary)",textTransform:"uppercase",marginBottom:4}}>Shelf Life</div><div style={{fontSize:14,fontWeight:600}}>{item.shelfLife}</div></Card>
        <Card><div style={{fontSize:11,fontWeight:700,color:"var(--text-secondary)",textTransform:"uppercase",marginBottom:4}}>Storage Conditions</div><div style={{fontSize:14,fontWeight:600}}>{item.storage}</div></Card>
      </div>
      <Section title="FSSAI Relevance" icon="🏛️" accent={T.blue[700]}>
        <Card style={{borderLeft:`3px solid ${T.blue[700]}`}}><p style={{fontSize:13,lineHeight:1.7}}>{item.fssaiNote}</p></Card>
      </Section>
      <Section title="Food Safety Precautions" icon="⚠️" accent={T.amber[600]}>
        <Card style={{borderLeft:`3px solid ${T.amber[600]}`}}><p style={{fontSize:13,lineHeight:1.7}}>{item.safetyNote}</p></Card>
      </Section>
    </div>
  );
}

const FEATURED_NOVA_COLOR={1:T.green[600],2:T.amber[600],3:"#ea580c",4:T.red[600]};
const FeaturedProductCard=React.memo(function FeaturedProductCard({productKey,prod,onSelect}){
  const novaColor=FEATURED_NOVA_COLOR[prod.nova]||T.gray[600];
  return(
    <Card onClick={()=>onSelect(productKey)} style={{cursor:"pointer",overflow:"hidden",padding:0}}>
      <img src={prod.image} alt={prod.name} style={{width:"100%",height:130,objectFit:"cover"}} onError={e=>{e.target.style.background=T.gray[100];e.target.style.height="60px";}} loading="lazy" decoding="async"/>
      <div style={{padding:"10px 12px"}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",gap:6,marginBottom:4}}>
          <div style={{fontWeight:700,fontSize:13,lineHeight:1.3}}>{prod.icon} {prod.name.split("(")[0].trim()}</div>
          <Pill color={novaColor} bg={`${novaColor}15`} small>NOVA {prod.nova}</Pill>
        </div>
        <div style={{fontSize:11,color:"var(--text-secondary)"}}>Processing flowsheet {prod.processingFlow?"✓":"–"} | {prod.parameters?.length||0} quality params</div>
      </div>
    </Card>
  );
});

// ─── HOME PAGE ────────────────────────────────────────────────────────────────
function HomePage({setPage}){
  const {PRODUCTS,CATALOG,HIERARCHY}=useProductData();
  const [search,setSearch]=useState("");
  const debouncedSearch=useDebouncedValue(search,250);
  const [results,setResults]=useState([]);
  const allItems=useMemo(()=>[
    ...Object.entries(PRODUCTS).map(([k,v])=>({key:k,name:v.name,type:"product",sub:"Product"})),
    ...MICROORGANISMS.map(o=>({key:o.id,name:o.name,type:"micro",sub:o.group})),
    ...MICRO_BRIEF.map(o=>({key:o.id,name:o.name,type:"microbrief",sub:o.category})),
    ...CATALOG.map(c=>({key:c.deepKey||c.id,name:c.name,type:c.deepKey?"product":"catalog",sub:c.category})),
  ],[PRODUCTS,CATALOG]);
  useEffect(()=>{
    if(debouncedSearch.length<2){setResults([]);return;}
    const q=debouncedSearch.toLowerCase();
    setResults(allItems.filter(i=>i.name.toLowerCase().includes(q)||(i.sub||"").toLowerCase().includes(q)).slice(0,8));
  },[debouncedSearch,allItems]);
  const handleSelectProduct=useCallback(key=>setPage("product_"+key),[setPage]);
  return(
    <div>
      <div style={{background:"linear-gradient(135deg,#052e16 0%,#14532d 50%,#16a34a 100%)",borderRadius:20,padding:"3rem 2rem 2.5rem",marginBottom:28,color:"#fff",position:"relative",overflow:"hidden"}}>
        <div style={{position:"absolute",top:-60,right:-60,width:280,height:280,background:"rgba(255,255,255,.04)",borderRadius:"50%"}}/>
        <div style={{position:"absolute",bottom:-80,left:-40,width:320,height:320,background:"rgba(255,255,255,.03)",borderRadius:"50%"}}/>
        <div style={{position:"relative"}}>
          <div style={{display:"flex",gap:8,flexWrap:"wrap",marginBottom:16}}>
            {["🇮🇳 India Focus","FSSAI Aligned","NOVA Classification","Food Microbiology","Processing Technology","Food Safety"].map(t=><Pill key={t} color="#86efac" bg="rgba(134,239,172,.15)" small>{t}</Pill>)}
          </div>
          <h1 style={{fontSize:"clamp(1.4rem,3.5vw,2.4rem)",fontWeight:800,lineHeight:1.2,marginBottom:12,color:"#fff"}}>Advanced Food Science & Technology Platform</h1>
          <p style={{fontSize:15,opacity:.85,maxWidth:580,marginBottom:22,lineHeight:1.6,color:"#fff"}}>Interactive processing flow sheets, hierarchical food library, food microbiology learning center, spoilage identification, FSSAI standards, and quality parameters for food science professionals and students.</p>
          <div style={{position:"relative",maxWidth:520}}>
            <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search food products, microorganisms, lab methods..." style={{width:"100%",padding:"12px 16px 12px 44px",borderRadius:10,border:"none",fontSize:14,background:"rgba(255,255,255,.95)",color:"#111",boxSizing:"border-box"}}/>
            <span style={{position:"absolute",left:14,top:13,fontSize:18}}>🔍</span>
            {results.length>0&&(
              <div style={{position:"absolute",top:"100%",left:0,right:0,background:"#fff",borderRadius:10,border:"1px solid #e5e7eb",boxShadow:"0 8px 20px rgba(0,0,0,.15)",zIndex:100,overflow:"hidden"}}>
                {results.map(r=>(
                  <button key={r.key+r.type} onClick={()=>{setSearch("");setResults([]);if(r.type==="product"){setPage("product_"+r.key);}else if(r.type==="catalog"){setPage("catalogItem_"+r.key);}else if(r.type==="microbrief"){setPage("microbrief_"+r.key);}else{setPage("micro_"+r.key);}}} style={{width:"100%",padding:"10px 16px",display:"flex",justifyContent:"space-between",alignItems:"center",background:"none",border:"none",cursor:"pointer",color:"#111",fontSize:13,textAlign:"left",borderBottom:"1px solid #f3f4f6"}}>
                    <span>{r.name}</span>
                    <span style={{fontSize:11,color:"#6b7280",background:"#f3f4f6",padding:"2px 8px",borderRadius:6}}>{r.sub}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(160px,1fr))",gap:12,marginBottom:28}}>
        {[
          {page:"foods",icon:"🌾",title:"Food Library",desc:"Hierarchical NOVA browser",color:T.green[600]},
          {page:"catalog",icon:"🚜",title:"Farm-to-Fork",desc:"178 products A–Z",color:"#0891b2"},
          {page:"micro",icon:"🦠",title:"Microbiology",desc:"Pathogens, spoilage & beneficial",color:T.red[600]},
          {page:"processing",icon:"⚙️",title:"Processing",desc:"Interactive flow sheets",color:T.blue[600]},
          {page:"spoilage",icon:"👁️",title:"Spoilage ID",desc:"Visual comparison tool",color:T.amber[600]},
          {page:"fssai",icon:"🏛️",title:"FSSAI Hub",desc:"Standards & regulations",color:T.purple[600]},
        ].map(item=>(
          <Card key={item.page} onClick={()=>setPage(item.page)} style={{cursor:"pointer",textAlign:"center",padding:"1.2rem .8rem",borderTop:`3px solid ${item.color}`}}>
            <div style={{fontSize:28,marginBottom:8}}>{item.icon}</div>
            <div style={{fontWeight:700,fontSize:13,color:item.color,marginBottom:4}}>{item.title}</div>
            <div style={{fontSize:11,color:"var(--text-secondary)"}}>{item.desc}</div>
          </Card>
        ))}
      </div>
      <h2 style={{fontWeight:800,fontSize:20,marginBottom:14}}>NOVA Classification Hierarchy</h2>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(240px,1fr))",gap:14,marginBottom:28}}>
        {Object.entries(HIERARCHY).map(([novaKey,nova])=>(
          <div key={novaKey} onClick={()=>setPage("catalog_nova_"+novaKey.replace("nova",""))}
            style={{cursor:"pointer",background:"var(--card-bg)",border:`2px solid ${nova.color}30`,borderRadius:14,overflow:"hidden",transition:"transform .15s"}}>
            <div style={{background:`linear-gradient(135deg,${nova.color},${nova.color}bb)`,padding:"1rem 1.2rem",color:"#fff"}}>
              <Pill color="#fff" bg="rgba(255,255,255,.2)" small>{nova.badge}</Pill>
              <div style={{fontWeight:700,fontSize:13,marginTop:6,lineHeight:1.3}}>{nova.label}</div>
            </div>
            <div style={{padding:"10px 12px"}}>
              {Object.values(nova.subclasses).slice(0,3).map(s=>(
                <div key={s.label} style={{display:"flex",gap:6,alignItems:"center",padding:"3px 0",fontSize:12,color:"var(--text-secondary)"}}>
                  <span>{s.icon}</span><span>{s.label}</span>
                </div>
              ))}
              <div style={{fontSize:11,color:nova.color,marginTop:6,fontWeight:600}}>Browse all NOVA {novaKey.replace("nova","")} products →</div>
            </div>
          </div>
        ))}
      </div>
      <h2 style={{fontWeight:800,fontSize:20,marginBottom:14}}>Featured Products</h2>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(220px,1fr))",gap:12}}>
        {Object.entries(PRODUCTS).map(([key,prod])=>(
          <FeaturedProductCard key={key} productKey={key} prod={prod} onSelect={handleSelectProduct}/>
        ))}
      </div>
    </div>
  );
}

// ─── FSSAI HUB ────────────────────────────────────────────────────────────────
function FSSAIHub({setPage}){
  const regs=[
    {name:"FSS Act 2006",desc:"Apex food safety legislation. Replaced PFA, AGMARK, FPO Acts. Established FSSAI.",icon:"📜",color:T.blue[700]},
    {name:"FSS (Food Products Standards) Regulations 2011",desc:"Product-specific standards for all food categories. Defines composition, quality, purity criteria.",icon:"📋",color:T.green[700]},
    {name:"FSS (Contaminants, Toxins & Residues) Regulations 2011",desc:"MRL for pesticides, aflatoxins, heavy metals, mycotoxins, antibiotic residues.",icon:"☢️",color:T.red[600]},
    {name:"FSS (Labelling & Display) Regulations 2020",desc:"Mandatory nutritional labelling, FOPNL (front-of-pack nutrition label) for high fat/sugar/sodium/TFA foods.",icon:"🏷️",color:T.amber[600]},
    {name:"FSS (Fortification of Foods) Regulations 2018",desc:"Mandatory micronutrient fortification of wheat flour (iron, folic acid, B12), rice, oil, milk, double-fortified salt.",icon:"💊",color:T.purple[600]},
    {name:"FSS (Food Safety Management Systems) Regulations 2018",desc:"Mandatory HACCP/ISO 22000 implementation for specified food businesses.",icon:"🔒",color:"#0891b2"},
  ];
  const keyConceptsFSSAI=[
    {term:"HACCP",def:"Hazard Analysis and Critical Control Points. Systematic preventive approach to food safety. 7 principles: hazard analysis, CCP identification, critical limits, monitoring, corrective action, verification, record-keeping."},
    {term:"F₀ Value",def:"Integrated thermal lethality at 121°C reference temperature (z=10°C). F₀ = 3 min required for 12D destruction of Clostridium botulinum spores in low-acid canned foods. Commercial sterility definition."},
    {term:"Water Activity (aw)",def:"Ratio of water vapor pressure of food to pure water. Scale 0–1. Controls microbial growth: bacteria > 0.91, S. aureus > 0.86, molds > 0.70, xerophilic molds > 0.60. Key preservation parameter."},
    {term:"FOPNL",def:"Front-of-Pack Nutrition Labelling. Mandatory under FSS (Labelling) 2020 if any nutrient exceeds threshold per 100g: Total fat >18g, Saturated fat >4g, Trans fat >0.2g, Total sugar >13.5g, Sodium >600mg."},
    {term:"SNF (Solid Not Fat)",def:"Total Solids minus Fat in milk. Includes lactose, casein, whey proteins, minerals. FSSAI min: 8.5% (cow), 9.0% (buffalo). Reduced SNF = water adulteration or skimming."},
    {term:"GMP/GHP",def:"Good Manufacturing Practice / Good Hygiene Practice. Foundational prerequisites for HACCP. FSSAI mandates GMP/GHP compliance for all food business operators under Schedule 4."},
    {term:"D-value",def:"Decimal Reduction Time. Time at a given temperature to reduce microbial population by 1 log (90% reduction). Critical for thermal process design. D₁₂₁ of C. botulinum spores ≈ 0.25 min."},
    {term:"z-value",def:"Temperature change required for a 10-fold change in D-value. For C. botulinum: z = 10°C. Used to calculate lethal rates at different process temperatures."},
  ];
  return(
    <div>
      <button onClick={()=>setPage("home")} style={{background:"none",border:"none",color:"var(--text-secondary)",cursor:"pointer",marginBottom:14,fontSize:14}}>← Back to Home</button>
      <div style={{background:"linear-gradient(135deg,#1e3a5f,#1d4ed8)",borderRadius:16,padding:"1.8rem",color:"#fff",marginBottom:22}}>
        <h1 style={{fontWeight:800,fontSize:"clamp(1.2rem,3vw,2rem)",marginBottom:8,color:"#fff"}}>🏛️ FSSAI Regulatory Hub</h1>
        <p style={{opacity:.85,lineHeight:1.6,maxWidth:560}}>Food Safety and Standards Authority of India — comprehensive regulatory framework, key concepts, and compliance reference for food professionals and aspirants.</p>
      </div>
      <h2 style={{fontWeight:800,fontSize:18,marginBottom:14}}>Key Regulations</h2>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(280px,1fr))",gap:12,marginBottom:28}}>
        {regs.map(r=>(
          <Card key={r.name} style={{borderLeft:`3px solid ${r.color}`}}>
            <div style={{display:"flex",gap:10,marginBottom:8}}>
              <span style={{fontSize:24}}>{r.icon}</span>
              <div style={{fontWeight:700,fontSize:13,color:r.color,lineHeight:1.4}}>{r.name}</div>
            </div>
            <div style={{fontSize:13,color:"var(--text-secondary)",lineHeight:1.6}}>{r.desc}</div>
          </Card>
        ))}
      </div>
      <h2 style={{fontWeight:800,fontSize:18,marginBottom:14}}>Key Technical Concepts</h2>
      <div style={{display:"grid",gap:10}}>
        {keyConceptsFSSAI.map(c=>(
          <Card key={c.term} style={{borderLeft:`3px solid ${T.blue[700]}`}}>
            <div style={{fontWeight:800,fontSize:14,color:T.blue[700],marginBottom:6}}>{c.term}</div>
            <div style={{fontSize:13,lineHeight:1.7}}>{c.def}</div>
          </Card>
        ))}
      </div>
    </div>
  );
}

// ─── PROCESSING OVERVIEW PAGE ─────────────────────────────────────────────────
function ProcessingOverviewPage({setPage}){
  const {PRODUCTS}=useProductData();
  const productsWithFlows=Object.entries(PRODUCTS).filter(([,p])=>p.processingFlow&&p.processingFlow.length>0);
  const novaColor={1:T.green[600],2:T.amber[600],3:"#ea580c",4:T.red[600]};
  return(
    <div>
      <button onClick={()=>setPage("home")} style={{background:"none",border:"none",color:"var(--text-secondary)",cursor:"pointer",marginBottom:14,fontSize:14}}>← Back to Home</button>
      <div style={{background:"linear-gradient(135deg,#1e3a5f,#1d4ed8,#0891b2)",borderRadius:16,padding:"1.8rem",color:"#fff",marginBottom:22}}>
        <h1 style={{fontWeight:800,fontSize:"clamp(1.2rem,3vw,2rem)",marginBottom:8,color:"#fff"}}>⚙️ Interactive Processing Flow Sheets</h1>
        <p style={{opacity:.85,lineHeight:1.6,maxWidth:560}}>Click through step-by-step manufacturing processes for each food product. Each step contains operating specifications, equipment, defects, corrective actions, and FSSAI impact.</p>
      </div>
      <p style={{color:"var(--text-secondary)",marginBottom:16,fontSize:14}}>Select a product to view its complete processing flow sheet with clickable interactive steps:</p>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(240px,1fr))",gap:12}}>
        {productsWithFlows.map(([key,prod])=>(
          <Card key={key} onClick={()=>setPage("product_"+key)} style={{cursor:"pointer",borderTop:`3px solid ${novaColor[prod.nova]||T.gray[600]}`}}>
            <div style={{fontWeight:700,fontSize:14,marginBottom:6}}>{prod.icon} {prod.name.split("(")[0].trim()}</div>
            <div style={{display:"flex",flexWrap:"wrap",gap:4,marginBottom:8}}>
              {prod.processingFlow.slice(0,4).map(step=>(
                <Pill key={step.step} color={T.gray[600]} bg="var(--bg-secondary)" small>{step.icon} {step.step.split("(")[0].trim()}</Pill>
              ))}
              {prod.processingFlow.length>4&&<Pill color={T.gray[600]} bg="var(--bg-secondary)" small>+{prod.processingFlow.length-4} more</Pill>}
            </div>
            <div style={{fontSize:12,color:novaColor[prod.nova]||T.gray[600],fontWeight:600}}>View flow sheet →</div>
          </Card>
        ))}
      </div>
    </div>
  );
}

// ─── SPOILAGE ID PAGE ─────────────────────────────────────────────────────────
function SpoilageIDPage({setPage}){
  return(
    <div>
      <button onClick={()=>setPage("home")} style={{background:"none",border:"none",color:"var(--text-secondary)",cursor:"pointer",marginBottom:14,fontSize:14}}>← Back to Home</button>
      <div style={{background:"linear-gradient(135deg,#78350f,#b45309,#d97706)",borderRadius:16,padding:"1.8rem",color:"#fff",marginBottom:22}}>
        <h1 style={{fontWeight:800,fontSize:"clamp(1.2rem,3vw,2rem)",marginBottom:8,color:"#fff"}}>👁️ Visual Spoilage Identification</h1>
        <p style={{opacity:.85,lineHeight:1.6,maxWidth:560}}>Side-by-side comparison of fresh, early-stage spoilage, and advanced spoilage for key food commodities. Learn to identify contamination before consuming unsafe food.</p>
      </div>
      <div style={{display:"grid",gap:24}}>
        {SPOILAGE_CATALOG.map((item,i)=>(
          <Card key={i} style={{overflow:"hidden",padding:0}}>
            <div style={{padding:"14px 16px",display:"flex",gap:10,alignItems:"center",borderBottom:"1px solid var(--border)"}}>
              <span style={{fontSize:28}}>{item.icon}</span>
              <div>
                <div style={{fontWeight:800,fontSize:16}}>{item.food}</div>
                <div style={{fontSize:12,color:"var(--text-secondary)"}}>Primary spoilage agent: <em>{item.microorganism}</em></div>
              </div>
            </div>
            <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)"}}>
              {[["FRESH ✓",item.freshImage,item.freshDesc,"#16a34a","#dcfce7"],
                ["EARLY SPOILAGE ⚠",item.earlyImage,item.earlyDesc,"#d97706","#fef3c7"],
                ["ADVANCED SPOILAGE ✗",item.advancedImage,item.advancedDesc,"#dc2626","#fee2e2"]].map(([label,img,desc,col,bg])=>(
                <div key={label} style={{borderRight:"1px solid var(--border)"}}>
                  <div style={{background:bg,padding:"6px 10px",fontSize:10,fontWeight:700,color:col,textAlign:"center",textTransform:"uppercase",letterSpacing:.5}}>{label}</div>
                  <img src={img} alt={label} style={{width:"100%",height:150,objectFit:"cover"}} onError={e=>{e.target.style.background=bg;e.target.style.height="50px";}} loading="lazy" decoding="async"/>
                  <div style={{padding:"10px",fontSize:12,lineHeight:1.5,color:"var(--text-secondary)"}}>{desc}</div>
                </div>
              ))}
            </div>
            <div style={{padding:"12px 16px",borderTop:"1px solid var(--border)"}}>
              <div style={{marginBottom:10}}>
                <div style={{fontSize:11,fontWeight:700,color:"var(--text-secondary)",textTransform:"uppercase",marginBottom:6}}>Visual & Sensory Spoilage Signs</div>
                <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
                  {item.signs.map(s=><Pill key={s} color={T.amber[700]} bg={T.amber[100]} small>{s}</Pill>)}
                </div>
              </div>
              <div style={{background:"#fee2e2",borderRadius:8,padding:"10px 12px",marginBottom:10}}>
                <div style={{fontSize:11,fontWeight:700,color:T.red[700],textTransform:"uppercase",marginBottom:4}}>⚠ Consumer Safety Warning</div>
                <div style={{fontSize:13,color:T.red[700],lineHeight:1.5}}>{item.consumerWarning}</div>
              </div>
              <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))",gap:8}}>
                <SpecBadge label="Storage Recommendation" value={item.storage} color={T.green[600]}/>
                <SpecBadge label="Shelf Life" value={item.shelfLife} color={T.blue[700]}/>
                <SpecBadge label="FSSAI Reference" value={item.fssai} color={T.purple[600]}/>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

// ─── ADDITIONAL PRODUCTS ──────────────────────────────────────────────────────
// This used to be a second, interleaved `Object.assign(PRODUCTS, {...})` block
// (53 more products: banana, rice, onion, tea, paneer, etc.). All 53 are now
// migrated into /src/data/products/*.json (60 products total) and served
// through ProductService — see scripts/migrate-data.mjs and
// src/context/ProductDataContext.jsx.











// ─── QUIZ DATA ────────────────────────────────────────────────────────────────
const QUIZ_DATA=[
  {id:1,topic:"NOVA",difficulty:"Easy",q:"A glass of fresh orange juice squeezed at home with no added sugar belongs to which NOVA group?",options:["NOVA 1","NOVA 2","NOVA 3","NOVA 4"],ans:0,explanation:"Freshly squeezed juice with no additives is NOVA 1 — only mechanical pressing, a minimal process. If sweetened or containing preservatives, it would move to NOVA 3 or 4."},
  {id:2,topic:"NOVA",difficulty:"Easy",q:"Ghee (clarified butter) with no additives is classified as:",options:["NOVA 1","NOVA 2","NOVA 3","NOVA 4"],ans:1,explanation:"Ghee is a NOVA 2 Culinary Ingredient — industrially processed from milk fat by heat clarification, but NO additives are introduced. Used for cooking."},
  {id:3,topic:"NOVA",difficulty:"Medium",q:"What is the KEY distinguishing feature separating NOVA 3 from NOVA 4?",options:["Number of ingredients only","Presence of industrial additives not used in home cooking","Price of the product","Caloric content"],ans:1,explanation:"NOVA 4 is defined by the PRESENCE of industrial additives (emulsifiers, artificial colors, synthetic flavors, preservatives, anti-foaming agents) not used in home cooking. NOVA 3 uses only traditional Group 1/2 ingredients without industrial additives."},
  {id:4,topic:"Lab",difficulty:"Medium",q:"In the Kjeldahl method for protein determination, what is the conversion factor used for milk protein?",options:["5.70","6.25","6.38","5.95"],ans:2,explanation:"Milk protein conversion factor is 6.38 (due to lower nitrogen content in casein). Meat/general: 6.25. Wheat: 5.95. The factor converts %N to %protein."},
  {id:5,topic:"FSSAI",difficulty:"Hard",q:"Under FSSAI FSS (Labelling & Display) Regulations 2020, Front-of-Pack Nutrition Labelling (FOPNL) is triggered when sodium content per 100g exceeds:",options:["400 mg","600 mg","800 mg","1000 mg"],ans:1,explanation:"FOPNL threshold for sodium: >600 mg/100g. Fat: >18g, Saturated fat: >4g, Trans fat: >0.2g, Total sugar: >13.5g. Instant noodles seasoning typically exceeds sodium threshold."},
  {id:6,topic:"Microbiology",difficulty:"Medium",q:"What is the minimum water activity (aw) below which Staphylococcus aureus CANNOT produce enterotoxin?",options:["0.70","0.80","0.86","0.94"],ans:2,explanation:"S. aureus growth minimum: aw 0.83; however, enterotoxin production requires aw > 0.86. Growth can occur at lower aw but no toxin — making 0.86 the critical food safety threshold."},
  {id:7,topic:"NOVA",difficulty:"Hard",q:"Sourdough bread made only from whole wheat flour, water, and salt using natural wild yeast fermentation belongs to:",options:["NOVA 1","NOVA 2","NOVA 3","NOVA 4"],ans:2,explanation:"Sourdough with only flour+water+salt = NOVA 3 (Group 1 flour + Group 2 salt, fermented by wild yeast). If emulsifiers, improvers, or preservatives are added → NOVA 4."},
  {id:8,topic:"Lab",difficulty:"Hard",q:"The Falling Number (FN) test for wheat flour primarily measures:",options:["Gluten strength (extensibility)","Alpha-amylase activity (pre-harvest sprouting damage)","Moisture content","Starch gelatinization temperature"],ans:1,explanation:"Hagberg Falling Number measures alpha-amylase activity indirectly. High alpha-amylase (from pre-harvest sprouting) = low FN (<200 sec = damaged flour). Good milling wheat: FN >300 sec. Low FN flour produces sticky bread crumb."},
  {id:9,topic:"FSSAI",difficulty:"Medium",q:"FSSAI mandates that pasteurized milk must undergo which minimum heat treatment?",options:["63°C for 5 minutes (LTLT)","72°C for 15 seconds (HTST)","80°C for 1 minute","121°C for 15 seconds"],ans:1,explanation:"HTST (High Temperature Short Time): 72°C for 15 seconds is the FSSAI standard for pasteurized milk. LTLT (63°C/30 min) is also acceptable. Both destroy vegetative pathogens including Salmonella, Listeria, and E. coli O157:H7."},
  {id:10,topic:"Microbiology",difficulty:"Hard",q:"Listeria monocytogenes is classified as psychrotrophic because it can grow at:",options:["Below 0°C (freezing temperatures)","0–4°C (normal refrigerator temperatures)","Only above 10°C","Only in acidic conditions (pH < 4.0)"],ans:1,explanation:"Listeria monocytogenes is PSYCHROTROPHIC — it can grow at 0–4°C (typical refrigerator temperature). This makes it uniquely dangerous in RTE refrigerated foods like soft cheese, deli meats, and smoked fish. Growth is slow at 4°C but possible over long storage."},
  {id:11,topic:"Processing",difficulty:"Medium",q:"What is the purpose of the 'F₀ value' in retort canning of low-acid foods?",options:["Measures sugar content in food","Quantifies thermal lethality — minimum F₀=3 min ensures 12D kill of C. botulinum spores","Measures pH of canned product","Indicates fat content of the food"],ans:1,explanation:"F₀ is integrated thermal lethality at 121°C (z=10°C). F₀ ≥ 3 min = '12D process' — reduces C. botulinum spore count by 12 log cycles (10¹² → 1 survivor per unit). Mandatory for all commercially canned low-acid foods."},
  {id:12,topic:"FSSAI",difficulty:"Hard",q:"Which FSSAI test is used to detect Argemone mexicana oil adulteration in mustard oil?",options:["Baudouin test","Nitric acid test (Sanguinarine)","Halphen test","Kreiss test"],ans:1,explanation:"Nitric acid test (Sanguinarine test): Add 1 mL concentrated HNO₃ to 1 mL oil — yellow colour confirms sanguinarine from Argemone mexicana. Causes Epidemic Dropsy. Baudouin test detects sesame oil. Halphen test detects cottonseed oil."},
  {id:13,topic:"Processing",difficulty:"Medium",q:"Acrylamide forms in fried or baked starchy foods at temperatures above:",options:["80°C","100°C","120°C","160°C"],ans:2,explanation:"Acrylamide forms via Maillard reaction between asparagine (amino acid) and reducing sugars at >120°C. FSSAI guidance value: 750 μg/kg in potato chips. IARC Group 2A (probable carcinogen). Key mitigation: blanching to reduce sugars, lower frying temperature."},
  {id:14,topic:"Lab",difficulty:"Medium",q:"The Gerber method determines which component in milk?",options:["Total Solids","SNF (Solid Not Fat)","Fat content","Protein content"],ans:2,explanation:"Gerber method: H₂SO₄ dissolves all milk components except fat; amyl alcohol aids fat separation; centrifuge at 1100 rpm; fat column read directly in butyrometer (%). Rapid, standard industrial fat test for milk."},
  {id:15,topic:"Microbiology",difficulty:"Hard",q:"Aflatoxin B1 is classified by IARC as a Group 1 carcinogen. Which fungus primarily produces it?",options:["Penicillium expansum","Fusarium graminearum","Aspergillus flavus / A. parasiticus","Claviceps purpurea"],ans:2,explanation:"Aspergillus flavus and A. parasiticus produce aflatoxins (B1, B2, G1, G2) on cereals, groundnuts, spices. AFB1 is the most potent naturally occurring hepatocarcinogen. FSSAI limit: 10 μg/kg total aflatoxins. Fusarium → trichothecenes/DON. Penicillium → patulin/ochratoxin."},
  {id:16,topic:"NOVA",difficulty:"Medium",q:"Fortified atta (wheat flour) with added iron, folic acid, and B12 (as per FSSAI Fortification Regs 2018) is classified as:",options:["NOVA 1","NOVA 2","NOVA 3 (nutrients added)","NOVA 4 (fortification = additive)"],ans:2,explanation:"Fortified atta moves to NOVA 3 when micronutrients are added as a public health measure. FSSAI FSS (Fortification) Regulations 2018 mandate iron (28–42 ppm), folic acid (75–125 μg/100g), vitamin B12 in fortified atta. Fortification is a deliberate substance addition."},
  {id:17,topic:"FSSAI",difficulty:"Hard",q:"Under FSSAI, which test confirms that mustard oil has NOT been adulterated with vanaspati (partially hydrogenated vegetable oil)?",options:["Iodine Value test","Baudouin test (negative for sesame in vanaspati)","Acid Value test","Peroxide Value test"],ans:1,explanation:"Baudouin test: Add 0.1% furfural solution + HCl to oil; pink/red colour = sesame oil (mandatory in vanaspati). A negative Baudouin test in suspected mustard oil confirms absence of vanaspati. Vanaspati MUST contain sesame oil as a legal marker under FSSAI regulations."},
  {id:18,topic:"Processing",difficulty:"Medium",q:"What is the primary purpose of blanching vegetables before freezing?",options:["To add salt and preservatives","To inactivate enzymes (peroxidase, lipoxygenase) that cause off-colors and off-flavors","To increase water activity","To sterilize the product completely"],ans:1,explanation:"Blanching (80–100°C, 1–5 min) before freezing inactivates peroxidase and lipoxygenase enzymes that cause off-colors (browning), off-flavors, and texture degradation during frozen storage. Also reduces microbial load. Does NOT sterilize."},
  {id:19,topic:"Microbiology",difficulty:"Hard",q:"The 12D process for canning low-acid foods refers to:",options:["Cooking at 121°C for 12 minutes","Reducing C. botulinum spore count by 12 log cycles (10¹²-fold reduction)","pH reduction to 1.2","Freezing at -12°C"],ans:1,explanation:"12D (12 log cycle) process: reduces initial C. botulinum spore population by 10¹² fold. If initial load = 10¹² spores, 12D leaves <1 survivor per unit. Achieved by F₀ ≥ 3 min at 121°C. Required for all low-acid commercially canned foods."},
  {id:20,topic:"Lab",difficulty:"Hard",q:"Cryoscopy is used to detect adulteration in milk. Pure cow milk has a freezing point of approximately:",options:["-0.150°C","-0.350°C","-0.530°C","-0.750°C"],ans:2,explanation:"Pure cow milk: FP −0.530°C to −0.565°C (due to dissolved solids — lactose, minerals). Adding water raises FP toward 0°C. Each 1% water addition raises FP by ~0.0053°C. % water added = (ΔTf normal − ΔTf sample) / ΔTf normal × 100."},
  // ══ EXPANSION BATCH — additional questions grounded in verified content already in this file ══
  {id:21,topic:"Microbiology",difficulty:"Medium",q:"Why is Listeria monocytogenes considered especially dangerous in refrigerated ready-to-eat foods compared to most other foodborne pathogens?",options:["It produces a heat-stable toxin","It is psychrotrophic and can grow slowly even at refrigerator temperatures (0–4°C)","It only infects immunocompromised people","It cannot survive outside the human body"],ans:1,explanation:"Most foodborne pathogens are inhibited by refrigeration. Listeria is psychrotrophic — it can grow (slowly) at 0–4°C, meaning refrigeration alone does not stop its growth in RTE foods like soft cheese, deli meats, and smoked fish over extended storage."},
  {id:22,topic:"Microbiology",difficulty:"Easy",q:"Which of these is classified as a BENEFICIAL microorganism rather than a pathogen or spoilage organism?",options:["Clostridium botulinum","Salmonella spp.","Lactobacillus spp.","Listeria monocytogenes"],ans:2,explanation:"Lactobacillus spp. are lactic acid bacteria (LAB) used beneficially in fermentation — curd, idli/dosa batter, pickles, and many cheeses. The other three are all significant foodborne pathogens."},
  {id:23,topic:"Microbiology",difficulty:"Hard",q:"A food safety officer finds a sealed can with NO bulging, NO off-odor, and a normal appearance, but the contents taste distinctly sour. Which spoilage type does this best match?",options:["Putrefactive spoilage by Clostridium","Flat sour spoilage by thermophilic spore-formers (e.g. Bacillus coagulans)","Listeria contamination","Aflatoxin contamination"],ans:1,explanation:"'Flat sour' spoilage is caused by thermophilic, acid-producing spore-formers (e.g. Bacillus coagulans) that produce acid WITHOUT gas. The can stays 'flat' (no bulging) because no gas forms, but the product is spoiled and tastes sour — a classic trap in canned food QA."},
  {id:24,topic:"Microbiology",difficulty:"Medium",q:"True or False: Aflatoxin can be present in groundnuts even when no visible mold growth is observed.",options:["True","False"],ans:0,explanation:"True. Aflatoxin contamination can occur without obvious visible mold — by the time mold is clearly visible, toxin levels may already be very high, or toxin may be present from earlier-stage, less-visible fungal activity. Sorting by visual inspection alone is not a reliable safety control."},
  {id:25,topic:"Microbiology",difficulty:"Medium",q:"Why is honey never given to infants under 1 year of age, even though it is otherwise considered a safe, minimally processed food?",options:["Honey has too much sugar for infants","Honey can contain Clostridium botulinum spores, which infant gut flora cannot suppress, risking infant botulism","Honey is always adulterated","Honey causes lactose intolerance in infants"],ans:1,explanation:"Honey can carry C. botulinum spores. In adults and older children, normal gut flora and stomach acidity generally prevent spore germination. In infants (<1 year), the gut microbiota is not yet mature enough to suppress germination, creating a real risk of infant botulism — 'floppy baby syndrome.'"},
  {id:26,topic:"Microbiology",difficulty:"Easy",q:"Which test medium is commonly used to selectively detect coliform bacteria as a hygiene indicator?",options:["MRS agar","VRBA (Violet Red Bile Agar) or similar selective coliform media","PDA (Potato Dextrose Agar)","Baird-Parker agar"],ans:1,explanation:"VRBA and similar selective/chromogenic media are used to detect coliforms as a general hygiene indicator. MRS agar is for lactic acid bacteria, PDA is for yeasts/molds, and Baird-Parker agar is selective for Staphylococcus aureus."},
  {id:27,topic:"Microbiology",difficulty:"Hard",q:"Why does Clostridium botulinum specifically threaten vacuum-packed and canned low-acid foods more than fresh, open-air-stored foods?",options:["It needs light to grow","It is a strict anaerobe — vacuum packing and sealed cans remove the oxygen that would otherwise inhibit it","It only grows in the presence of oxygen","It cannot form spores"],ans:1,explanation:"C. botulinum is a strict (obligate) anaerobe. Open-air storage exposes food to oxygen, which inhibits its growth. Vacuum packaging and hermetically sealed cans create the anaerobic environment it needs — which is exactly why thermal process validation (F₀ ≥ 3) is mandatory for low-acid canned/vacuum-packed foods."},
  {id:28,topic:"NOVA",difficulty:"Medium",q:"Plain dried pasta made only from durum wheat semolina and water, with no added salt, eggs, or preservatives, is generally classified as:",options:["NOVA 1","NOVA 2","NOVA 3","NOVA 4"],ans:0,explanation:"Extrusion and drying with no added substances is treated as a minimal process in the NOVA framework's own conventions for plain dried pasta — similar to how plain milled flour stays NOVA 1 despite being mechanically processed. This is a recognized edge case in NOVA classification."},
  {id:29,topic:"NOVA",difficulty:"Easy",q:"Which single feature is the clearest signal that a food belongs to NOVA Group 2 (processed culinary ingredients) rather than NOVA 1?",options:["It is sold in a package","It is derived from a NOVA 1 food by industrial extraction/pressing/refining but is used to cook other foods rather than eaten alone","It contains added sugar","It has a long shelf life"],ans:1,explanation:"NOVA 2 foods (oils, ghee, butter, sugar, salt, honey) are derived from Group 1 foods by extraction or refining, contain no additives, and are characteristically used AS INGREDIENTS to prepare other foods rather than consumed by themselves."},
  {id:30,topic:"NOVA",difficulty:"Medium",q:"A traditional Indian sweet made from only cashew nuts and sugar, cooked and set into a fudge with no industrial additives, should be classified as:",options:["NOVA 1","NOVA 2","NOVA 3","NOVA 4"],ans:2,explanation:"This matches NOVA 3: a Group 1 food (cashew) combined with a Group 2 ingredient (sugar) using a traditional process (cooking/setting), with no industrial additives such as emulsifiers or preservatives. It would only move to NOVA 4 if industrial additives were introduced."},
  {id:31,topic:"NOVA",difficulty:"Hard",q:"Assertion: Cold-pressed mustard oil with no additives is classified as NOVA 1.\nReason: Cold-pressing is a minimal mechanical process that does not alter the food's nature.\nWhich is correct?",options:["Both assertion and reason are true, and reason correctly explains assertion","Assertion is true but reason is false","Assertion is false but reason is true","Both assertion and reason are false"],ans:3,explanation:"Both statements are false. Cold-pressed mustard oil is NOVA 2, not NOVA 1 — it is an extracted/pressed product derived FROM a NOVA 1 food (mustard seed), used as a culinary ingredient. The mechanical extraction process is exactly why it moves from NOVA 1 (the seed) to NOVA 2 (the oil)."},
  {id:32,topic:"FSSAI",difficulty:"Medium",q:"FSSAI's ban on calcium carbide for fruit ripening (e.g. mango, banana) is primarily due to which contamination concern in commercial-grade calcium carbide?",options:["Excess calcium causing kidney stones","Arsenic and phosphorus impurities, which are carcinogenic and neurotoxic","It makes fruit too sweet","It causes fruit to rot faster"],ans:1,explanation:"Commercial/industrial-grade calcium carbide (CaC₂) used for illegal ripening often contains arsenic and phosphorus impurities. These contaminants are the actual health hazard — not the acetylene gas itself, which is chemically similar to the ethylene used in approved ripening methods."},
  {id:33,topic:"FSSAI",difficulty:"Easy",q:"Under FSSAI's probiotic food regulations, what must be declared on the label of a probiotic dairy product?",options:["Only the brand name","The declared probiotic strain and the viable CFU count at manufacture and at end of shelf life","Only the manufacturing date","Nothing specific is required"],ans:1,explanation:"FSSAI probiotic food guidelines require the specific strain to be named and the viable colony count (CFU) to be declared both at the time of manufacture and at the end of the claimed shelf life — since probiotic viability decreases over time."},
  {id:34,topic:"FSSAI",difficulty:"Medium",q:"True or False: Under FSSAI rules, a food business operator can legally remove visible mold from a loaf of bread and sell the remainder.",options:["True","False"],ans:1,explanation:"False. Visible mold contamination renders a food product unfit for human consumption under the FSS Act 2006. Mold toxins (e.g. patulin from Penicillium) can diffuse through the food well beyond the visibly moldy area, so removing the visible mold does not make the rest of the loaf safe."},
  {id:35,topic:"FSSAI",difficulty:"Hard",q:"Why does FSSAI mandate iron and folic acid fortification specifically in wheat flour (atta) rather than leaving it optional?",options:["To increase the shelf life of the flour","As a public health measure to address widespread micronutrient deficiencies (e.g. anemia) at population scale through a staple food","To make the flour whiter","To reduce production cost"],ans:1,explanation:"Mandatory fortification of a widely-consumed staple (atta) with iron, folic acid, and B12 is a public-health strategy to address common micronutrient deficiencies across the population, since a large fraction of the population consumes this staple regularly regardless of income level."},
  {id:36,topic:"FSSAI",difficulty:"Medium",q:"What is the core reasoning behind FSSAI's Front-of-Pack Nutrition Labelling (FOPNL) requirement for high fat, sugar, or sodium products?",options:["To increase the price of unhealthy products","To give consumers an immediate, visible signal about nutrients of concern without requiring them to read the full nutrition panel","To ban these products entirely","To reduce the shelf life of these products"],ans:1,explanation:"FOPNL is designed so that a consumer scanning a shelf can immediately see if a product is high in fat, sugar, or sodium without needing to read and interpret the full back-of-pack nutrition table — supporting faster, more informed purchase decisions."},
  {id:37,topic:"Processing",difficulty:"Medium",q:"In mango ripening, why is food-grade ethylene gas permitted by FSSAI while calcium carbide is banned, even though both ultimately trigger ripening?",options:["Ethylene is cheaper","Ethylene is the fruit's own natural ripening hormone and food-grade ethylene introduces no toxic impurities, unlike contaminated calcium carbide","Calcium carbide works too fast","Ethylene changes the fruit's color more"],ans:1,explanation:"Ethylene is the plant's own natural ripening hormone — using food-grade ethylene gas essentially mimics natural ripening with no toxic residue. Calcium carbide is banned not because of the ripening mechanism itself, but because of arsenic/phosphorus contamination commonly found in the commercial-grade carbide actually used."},
  {id:38,topic:"Processing",difficulty:"Hard",q:"During ghee-making, why does the clarification step deliberately involve heating to 120–130°C rather than stopping once moisture has evaporated at 100°C?",options:["To save time","To allow Maillard browning of residual milk proteins, which develops the characteristic nutty aroma and color of ghee, and to clarify the fat from milk solids","To kill all bacteria","To increase the fat content"],ans:1,explanation:"Heating beyond 100°C (the point where most water evaporates) to 120–130°C drives Maillard browning of residual milk proteins — this is what creates ghee's distinctive nutty aroma and golden color, and also lets the browned milk solids fully separate and settle for clarification."},
  {id:39,topic:"Processing",difficulty:"Medium",q:"Why are chipping-variety potatoes specifically bred and selected for LOW reducing sugar content?",options:["Low sugar potatoes cook faster","High reducing sugar content drives Maillard browning during frying, causing dark color and elevated acrylamide formation","Low sugar potatoes are cheaper to grow","Sugar content does not matter for chips"],ans:1,explanation:"Reducing sugars react with free amino acids (like asparagine) during high-temperature frying via the Maillard reaction, causing both dark, unattractive coloring AND increased acrylamide formation. Low-reducing-sugar varieties (e.g. Kufri Chipsona) and blanching (which leaches out surface sugars) are both used to manage this."},
  {id:40,topic:"Processing",difficulty:"Medium",q:"What is the primary technical reason curd (dahi) is fermented at 40–42°C rather than at room temperature or refrigeration temperature?",options:["It is just traditional and has no technical basis","40–42°C is the optimum growth temperature range for the thermophilic starter cultures (S. thermophilus and L. delbrueckii subsp. bulgaricus) used in dahi fermentation","Lower temperatures would make the curd too sour","Higher temperatures are required to pasteurize the milk"],ans:1,explanation:"The classic dahi starter combination — Streptococcus thermophilus and Lactobacillus delbrueckii subsp. bulgaricus — are thermophilic lactic acid bacteria whose optimum growth temperature is around 40–45°C. Incubating at this range allows efficient, predictable fermentation within hours rather than days."},
  {id:41,topic:"Processing",difficulty:"Hard",q:"In instant noodle manufacturing, what is the technical purpose of the steaming step that occurs BEFORE frying?",options:["To clean the noodles","To gelatinize the starch in the noodle sheet, which is what allows the noodles to fully rehydrate in just 2–3 minutes of boiling by the end consumer","To add flavor","To reduce the fat content"],ans:1,explanation:"Steaming gelatinizes the starch granules in the noodle dough. This pre-gelatinization is exactly what enables the dramatically fast (2–3 minute) rehydration when the consumer later boils the dried noodle block — without it, the noodles would take much longer to cook through."},
  {id:42,topic:"Lab",difficulty:"Medium",q:"What does a high Peroxide Value (PV) in an edible oil sample indicate?",options:["High protein contamination","Early-stage oxidative rancidity, due to accumulation of primary oxidation products (hydroperoxides)","The oil is freshly pressed and very high quality","High water content"],ans:1,explanation:"Peroxide Value measures primary oxidation products (hydroperoxides) formed when unsaturated fatty acids react with oxygen. A rising PV is one of the earliest measurable signs of oxidative rancidity, often before any noticeable off-flavor develops."},
  {id:43,topic:"Lab",difficulty:"Easy",q:"Which test is used to confirm pasteurization adequacy in milk by detecting residual phosphatase enzyme activity?",options:["Gerber test","Phosphatase test","Clot-on-boiling test","MBRT (Methylene Blue Reduction Test)"],ans:1,explanation:"The phosphatase test checks for residual alkaline phosphatase enzyme activity. Proper pasteurization destroys this enzyme; if the test shows significant residual activity, it indicates inadequate pasteurization or post-pasteurization contamination with raw milk."},
  {id:44,topic:"Lab",difficulty:"Medium",q:"Why is the MBRT (Methylene Blue Reduction Test) used as a rapid milk quality screening test?",options:["It directly counts bacteria under a microscope","Higher bacterial load consumes oxygen faster, reducing (decolorizing) the methylene blue dye more quickly — so faster decolorization indicates poorer microbiological quality","It tests for fat content","It tests for added water"],ans:1,explanation:"Methylene blue is a redox indicator. Bacteria respiring in the milk consume dissolved oxygen; once oxygen is depleted, the dye gets reduced and loses its blue color. Milk with a higher bacterial load decolorizes the dye faster (shorter MBRT time = poorer quality; FSSAI benchmark for good milk is more than 5.5 hours)."},
  {id:45,topic:"Lab",difficulty:"Hard",q:"In adulteration testing, the Baudouin test (furfural + HCl turning pink/red) specifically detects the presence of:",options:["Starch","Sesame oil (a legally mandated marker in vanaspati)","Urea","Heavy metals"],ans:1,explanation:"The Baudouin test detects sesamol from sesame oil. Since vanaspati (hydrogenated vegetable fat) is legally required to contain a small amount of sesame oil as a built-in detection marker, a POSITIVE Baudouin test on a product claiming to be pure ghee or mustard oil indicates vanaspati adulteration."},
  {id:46,topic:"Lab",difficulty:"Medium",q:"Which of the following best describes what Iodine Value (IV) measures in a fat or oil?",options:["Total iodine content for nutritional labeling","The degree of unsaturation (number of carbon-carbon double bonds) in the fatty acids","Microbial contamination level","Moisture content"],ans:1,explanation:"Iodine Value measures how much iodine an oil sample absorbs, which correlates directly with the number of C=C double bonds (degree of unsaturation) in its fatty acids. Highly unsaturated oils (e.g. sunflower, ~125–140) have much higher IV than highly saturated fats (e.g. coconut oil, ~7–10)."},
  {id:47,topic:"FoodChemistry",difficulty:"Medium",q:"What is the Maillard reaction, and at approximately what temperature does it typically become significant in foods?",options:["Enzymatic browning in cut fruit; occurs at room temperature","Non-enzymatic browning between reducing sugars and amino acids/proteins; becomes significant above approximately 140°C (though it proceeds more slowly at lower temperatures over time)","Fermentation of sugars by yeast; occurs at 30°C","Oxidation of fats; occurs at refrigeration temperatures"],ans:1,explanation:"The Maillard reaction is a non-enzymatic browning reaction between reducing sugars and free amino groups (from amino acids/proteins). It is most significant at higher temperatures (frying, baking, roasting — generally above ~140°C) and is responsible for both desirable flavors (bread crust, roasted coffee) and undesirable compounds like acrylamide."},
  {id:48,topic:"FoodChemistry",difficulty:"Easy",q:"Which of these is an example of ENZYMATIC browning, as distinct from the Maillard reaction?",options:["Browning of bread crust during baking","Cut apple or potato turning brown when exposed to air","Caramelization of sugar","Roasting of coffee beans"],ans:1,explanation:"Cut fruit/vegetable browning (apple, potato) is enzymatic browning, caused by polyphenol oxidase enzymes reacting with phenolic compounds in the presence of oxygen — distinct from the Maillard reaction (sugar + amino acid, typically needs heat) and caramelization (pure sugar degradation under heat, no amino component required)."},
  {id:49,topic:"FoodChemistry",difficulty:"Medium",q:"Why does lowering the pH of a food (e.g. through fermentation or acidification) help inhibit pathogen growth?",options:["Low pH directly kills all microorganisms instantly","Most pathogenic bacteria have a fairly narrow optimum pH range (generally near neutral, ~6.5–7.5) and growth slows or stops well outside that range","Low pH increases water activity","Low pH has no real effect on microbial growth"],ans:1,explanation:"Most pathogenic bacteria grow best near neutral pH (around 6.5–7.5) and their growth rate drops sharply as pH moves away from this range. This is why fermentation (lactic acid production, lowering pH to ~4.0–4.6) and acidification are effective, traditional preservation strategies — though it generally slows rather than instantly kills bacteria."},
  {id:50,topic:"FoodChemistry",difficulty:"Hard",q:"Why is water activity (aw) considered a more useful predictor of microbial growth and food stability than total moisture content alone?",options:["aw is easier to measure than moisture content","Water activity reflects how much water is actually available for microbial/chemical reactions, while moisture content includes water that may be tightly bound and unavailable for those reactions","aw and moisture content always give identical readings","aw only matters for dried foods"],ans:1,explanation:"Two foods can have the same total moisture content but very different water activities, because some water may be tightly bound to other molecules (e.g. sugars, salts) and unavailable to support microbial growth or chemical reactions. aw measures the AVAILABLE water, which is what actually drives spoilage risk — this is why honey (high moisture, very low aw) is microbiologically stable."},
  {id:51,topic:"Microbiology",difficulty:"Easy",q:"True or False: Bacterial spores are generally more heat-resistant than the vegetative (actively growing) form of the same bacterium.",options:["True","False"],ans:0,explanation:"True. Spores (e.g. from Clostridium and Bacillus species) are dormant, highly heat-resistant structures specifically built to survive harsh conditions including normal cooking temperatures — this is exactly why canning processes targeting spore-formers (like C. botulinum) require much higher temperatures (121°C) than simple pasteurization."},
  {id:52,topic:"Microbiology",difficulty:"Medium",q:"Match the organism to its primary food safety/quality significance: Match Aspergillus flavus, Penicillium roqueforti, and Lactiplantibacillus plantarum to their roles.\nWhich set is correctly matched?",options:["A. flavus = beneficial cheese mold; P. roqueforti = aflatoxin producer; L. plantarum = pathogen","A. flavus = aflatoxin-producing mold; P. roqueforti = beneficial blue-cheese mold; L. plantarum = beneficial fermentation LAB","A. flavus = beneficial yogurt culture; P. roqueforti = pathogen; L. plantarum = spoilage yeast","All three are pathogens"],ans:1,explanation:"Aspergillus flavus produces aflatoxin (a major mycotoxin concern in groundnuts/cereals). Penicillium roqueforti is deliberately used to create the blue veins and flavor in Roquefort/Gorgonzola-style cheeses. Lactiplantibacillus plantarum (reclassified from Lactobacillus) is a versatile, beneficial lactic acid bacterium used in vegetable fermentation and sourdough."},
  {id:53,topic:"Microbiology",difficulty:"Medium",q:"Why is Cronobacter sakazakii a particular concern specifically in powdered infant formula, more so than in most other powdered foods?",options:["It cannot survive the drying process used for most powders","It survives desiccation/drying well, and powdered infant formula is not a sterile product — even low levels can pose severe risk (meningitis, sepsis) to vulnerable infants, especially premature babies","It only grows in liquid foods","Powdered formula has no risk of contamination"],ans:1,explanation:"Cronobacter sakazakii survives drying processes relatively well, and powdered infant formula is NOT a sterile product (unlike liquid ready-to-feed formula, which is commercially sterilized). Because infants — especially premature or low-birth-weight ones — are highly vulnerable to severe outcomes (meningitis, necrotizing enterocolitis), even low-level contamination is a serious concern, driving strict reconstitution-temperature guidance (e.g. using water above 70°C)."},
  {id:54,topic:"Microbiology",difficulty:"Hard",q:"Why does Vibrio parahaemolyticus specifically require salt (NaCl) to grow, and what does this mean for where it is typically found?",options:["It is a coincidental preference with no ecological significance","It is halophilic (salt-requiring) by nature, which is why it is specifically associated with marine and estuarine seafood rather than freshwater fish or land-based foods","It cannot grow in any salt concentration","It only grows in highly sugared foods"],ans:1,explanation:"Vibrio parahaemolyticus is halophilic — it specifically requires a moderate salt concentration (roughly 1–8% NaCl) to grow, reflecting its natural marine/estuarine habitat. This is why it's a leading cause of seafood-associated gastroenteritis specifically, rather than being commonly associated with freshwater or terrestrial food sources."},
  {id:55,topic:"Processing",difficulty:"Medium",q:"During canned tomato processing, why is the pH of the final product specifically checked and kept below 4.6?",options:["To improve the red color","Below pH 4.6, the product is classified as a 'high-acid' food, which can be safely processed with a much less severe thermal treatment than 'low-acid' foods requiring full F₀≥3 retort sterilization","To make the tomatoes taste sourer","pH has no safety relevance for canning"],ans:1,explanation:"Foods with pH below 4.6 are classified as 'high-acid' (or 'acidified') foods under canning regulations, because this pH level prevents Clostridium botulinum spores from germinating and producing toxin. This allows a much gentler thermal process (e.g. hot-water bath) compared to the F₀≥3 at 121°C required for low-acid canned foods. If the pH rises above 4.6, the product must be treated as low-acid and requires the more severe process."},
  {id:56,topic:"Processing",difficulty:"Easy",q:"What is the main purpose of the tempering (conditioning) step in wheat milling, where water is added to the grain before grinding?",options:["To add nutritional value","To toughen the bran and soften the endosperm, allowing more efficient separation of bran from flour during milling and reducing nutrient loss","To sterilize the wheat","To bleach the flour"],ans:1,explanation:"Tempering adds a controlled amount of water (raising moisture to about 15.5–16.5%) and lets it equilibrate for 24–48 hours. This toughens the bran (so it breaks into larger, easily separable pieces rather than shattering into the flour) and softens the endosperm for more efficient milling, improving both yield and flour quality."},
  {id:57,topic:"FSSAI",difficulty:"Medium",q:"What is the key practical difference between HTST (72°C/15 sec) and UHT (135–140°C/2–4 sec) milk treatment in terms of shelf life and storage?",options:["Both have identical shelf life and storage requirements","HTST-treated milk requires refrigeration and has a shelf life of roughly 2–3 weeks; UHT milk can be stored at ambient temperature unopened for around 6 months due to its more severe thermal treatment destroying nearly all microorganisms and spores","UHT milk must always be frozen","HTST milk lasts longer than UHT milk"],ans:1,explanation:"UHT's much higher temperature for a very short time achieves near-sterility (destroying both vegetative cells and most spores) while minimizing flavor/nutrient damage, allowing ambient shelf-stable storage for months when combined with aseptic packaging. HTST (standard pasteurization) only destroys vegetative pathogens, not spores, so it still requires refrigeration and has a much shorter shelf life."},
  {id:58,topic:"FoodChemistry",difficulty:"Medium",q:"Why does FSSAI regulate trans fatty acid (TFA) content in oils and fried/baked products, capping it at a low percentage of total fat?",options:["Trans fats make food taste bad","Trans fats, mainly formed during partial hydrogenation of vegetable oils, are strongly associated with increased cardiovascular disease risk even at relatively low intake levels","Trans fats reduce shelf life","Trans fats have no health relevance and the rule is purely cosmetic"],ans:1,explanation:"Trans fatty acids, primarily formed via partial hydrogenation (used historically in vanaspati and some margarines), have been strongly linked in research to increased LDL cholesterol and cardiovascular disease risk. This evidence is why regulators including FSSAI have moved to cap TFA content (e.g. to a maximum percentage of total fat) across oils and processed foods."},
  {id:59,topic:"Lab",difficulty:"Easy",q:"What does the abbreviation 'TSS' (as commonly measured in fruit quality testing, e.g. mango ripeness) stand for, and what does it primarily indicate?",options:["Total Suspended Solids; indicates water cleanliness","Total Soluble Solids; primarily indicates sugar content and ripeness, typically measured in °Brix with a refractometer","Total Salt Solubility; indicates salt content","Total Surface Sterility; indicates microbial cleanliness"],ans:1,explanation:"TSS (Total Soluble Solids) is measured using a refractometer and expressed in °Brix. It largely reflects sugar content, and rises significantly as fruit ripens — making it a key, simple, rapid indicator of fruit maturity and sweetness in quality control."},
  {id:60,topic:"Microbiology",difficulty:"Medium",q:"True or False: A food that smells, looks, and tastes completely normal can still contain enough Salmonella, Listeria, or norovirus to cause serious illness.",options:["True","False"],ans:0,explanation:"True — and this is one of the most important food-safety facts to internalize. Unlike obvious spoilage (which is usually caused by different organisms producing visible/smellable changes), many pathogens cause NO noticeable sensory change at infectious levels. This is exactly why food safety relies on controls (cooking temperatures, cold chain, hygiene) rather than just sensory inspection."},
  // ══ EXPANSION BATCH 2 — Adulteration, Spoilage Identification, Farm-to-Fork (previously uncovered site sections) ══
  {id:61,topic:"Adulteration",difficulty:"Medium",q:"What does it mean if a wheat sample shows ash content above 2.5% on a dry-weight basis?",options:["The wheat is unusually high quality","It suggests contamination with sand, soil, or stones (earthy matter), since these inorganic materials inflate the ash residue after combustion","The wheat has been fortified with extra minerals","The wheat is definitely infected with ergot"],ans:1,explanation:"Ash content reflects total mineral residue after combustion. Elevated ash beyond the expected range for clean wheat is a classic sedimentation-test-supported indicator of earthy matter (sand/soil/stones) contamination, which can also hide pesticide residues and cause dental/gut harm if consumed."},
  {id:62,topic:"Adulteration",difficulty:"Hard",q:"Why is Argemone mexicana oil contamination in mustard oil considered a public health emergency rather than just an economic fraud issue, unlike most other oil adulterants?",options:["It only affects the smell of the oil","It contains sanguinarine, an alkaloid that causes Epidemic Dropsy — a potentially fatal condition involving edema, retinal hemorrhage, and cardiac failure, and it is a legally notifiable disease","It is more expensive than mustard oil, so it has no incentive for adulteration","It only causes mild stomach upset"],ans:1,explanation:"Most oil adulterants (e.g. cheaper refined oils diluting mustard oil) are primarily economic fraud. Argemone oil is different: its sanguinarine alkaloid causes Epidemic Dropsy, a serious and potentially fatal illness (edema, retinal hemorrhage, cardiac failure). This severity is why it is treated as a notifiable disease and why detection (e.g. the nitric acid test) is a critical food-safety control, not just a quality check."},
  {id:63,topic:"Adulteration",difficulty:"Medium",q:"In curd (dahi), what does a positive Rosolic acid test (turning red/pink) indicate?",options:["The curd is unusually fresh","Addition of washing soda or a neutralizer, used to mask excess/spoilage-level acidity by artificially raising the pH","The curd has high fat content","The curd contains added sugar"],ans:1,explanation:"The Rosolic acid test detects alkali. A positive result on curd suggests washing soda or another neutralizer has been added — typically done to disguise over-acidified or spoiling curd by bringing the pH back up, which is both a quality fraud and a food-safety concern since it can mask spoilage indicators."},
  {id:64,topic:"Adulteration",difficulty:"Medium",q:"Why does FSSAI specifically prohibit the sale of green or sprouted potatoes?",options:["They taste bitter and customers complain","Green/sprouted potatoes can contain elevated solanine, a glycoalkaloid causing nausea, vomiting, and neurological symptoms","Green potatoes spoil the rest of the batch","Sprouted potatoes have lower nutritional value only"],ans:1,explanation:"Light exposure and sprouting both increase solanine (and related glycoalkaloid) production in potatoes. At elevated levels, solanine causes gastrointestinal and neurological symptoms. This is a genuine natural toxin risk, not just a quality/aesthetic issue, which is why FSSAI guidance addresses it directly rather than treating it as cosmetic."},
  {id:65,topic:"Adulteration",difficulty:"Hard",q:"What does it mean if a sample of 'pure ghee' tests POSITIVE on the Baudouin test?",options:["The ghee is of premium quality","The ghee is likely adulterated with vanaspati (hydrogenated vegetable fat), since vanaspati is legally required to contain a sesame oil marker that the Baudouin test detects","The ghee has been properly clarified","The test result is irrelevant to ghee quality"],ans:1,explanation:"The Baudouin test detects sesame oil (via sesamol). Since vanaspati is legally required to contain sesame oil specifically as a built-in adulteration marker, a positive Baudouin test on a product sold as pure ghee strongly suggests vanaspati dilution — an economic fraud that also introduces trans-fat health concerns vanaspati carries."},
  {id:66,topic:"Adulteration",difficulty:"Medium",q:"Why is 'expired frying oil' treated as a food safety concern in potato chip manufacturing, not just a quality issue?",options:["It only affects the color of the chips slightly","Repeatedly used/degraded oil accumulates lipid oxidation products (aldehydes, ketones, polymers) that are associated with cytotoxicity and carcinogenicity at high chronic exposure","Expired oil makes chips taste better","It has no measurable chemical change"],ans:1,explanation:"As frying oil degrades through repeated use and oxidation, it accumulates secondary oxidation products — aldehydes, ketones, and polymers — some of which are linked to cytotoxic and carcinogenic effects with chronic exposure. This is why frying oil quality (monitored via Peroxide Value, Acid Value, FFA) is an active food-safety control point, not just a taste/quality parameter."},
  {id:67,topic:"Adulteration",difficulty:"Easy",q:"Which of the following is the correct purpose of artificial color or dye adulteration (e.g. unauthorized tartrazine/sunset yellow use) in foods like ripened fruit?",options:["To improve nutritional value","To make underripe, damaged, or lower-quality produce appear more visually appealing/ripe to increase sale value, despite added health risk (e.g. allergic reactions, hyperactivity associations) and legal restriction","To preserve the food for longer","To reduce production costs through better packaging"],ans:1,explanation:"Unauthorized or excessive artificial coloring is typically used to visually mask quality defects or simulate ripeness/freshness that isn't actually present, increasing perceived value to the buyer. This is a deceptive practice with real health considerations (some synthetic dyes are associated with allergic reactions and behavioral effects in children) and is restricted/banned for such uses under food safety regulation."},
  {id:68,topic:"Spoilage",difficulty:"Medium",q:"According to the platform's visual spoilage comparison for bread, what is the single most important safety rule when mold is spotted on a loaf?",options:["Cut away the visible mold and eat the rest, since the interior is unaffected","Discard the entire loaf — Penicillium mold toxins like patulin can diffuse invisibly through bread well beyond the visible mold patch","Toast the bread thoroughly to kill the mold, then eat it","Only avoid the crust, the crumb is always safe"],ans:1,explanation:"A core lesson from the platform's bread spoilage comparison is that visible mold on bread is not safely 'cut away' — mold mycelium and associated toxins (like patulin from Penicillium) can spread through the loaf well beyond what's visibly affected. The safe rule is to discard the entire loaf."},
  {id:69,topic:"Spoilage",difficulty:"Medium",q:"In the milk spoilage comparison, what does it mean if pasteurized milk shows early off-odor and slight souring WITHOUT visibly curdling yet, even when stored at refrigerator temperature?",options:["The milk is perfectly safe and the odor is irrelevant","Psychrotrophic spoilage organisms like Pseudomonas can produce proteolytic/lipolytic enzymes and early off-flavors even at refrigeration temperatures, before obvious curdling occurs","This only happens if the milk was never refrigerated at all","It means the milk has been adulterated with starch"],ans:1,explanation:"Psychrotrophic organisms such as Pseudomonas spp. can grow and produce spoilage enzymes even under refrigeration, causing early-stage off-odors and flavor changes well before the more obvious later-stage signs like curdling or visible separation. This is why sensory changes at any stage should not be ignored, even under proper cold storage."},
  {id:70,topic:"Spoilage",difficulty:"Hard",q:"For mango anthracnose (Colletotrichum gloeosporioides) spoilage, why can small surface lesions sometimes be cut away safely, while large or deep lesions cannot?",options:["There is no meaningful difference — all anthracnose-affected mango must always be discarded entirely regardless of lesion size","Small, shallow, firm lesions may not have spread fungal growth/toxins into the deeper pulp yet, but larger or deep, soft, watery lesions indicate the rot and associated risk has likely spread beyond the visible boundary","Anthracnose lesions are always purely cosmetic with zero food safety relevance at any size","Cutting away lesions always makes the fruit safer regardless of lesion characteristics"],ans:1,explanation:"This is a genuinely nuanced, lesion-dependent judgment (unlike bread mold, where the platform's guidance is a strict 'discard entirely' rule). Small, firm, shallow anthracnept lesions may be more localized, but large, soft, or watery sunken lesions suggest the fungal rot has likely progressed into the pulp beyond the visible surface, at which point the whole fruit should be discarded — never consume fermenting or visibly rotten mango regardless of lesion size."},
  {id:71,topic:"Spoilage",difficulty:"Medium",q:"Why is the consumer advice for moldy groundnuts/peanuts stricter than simply 'remove the visibly moldy ones and eat the rest of the batch'?",options:["Groundnuts have no real spoilage risk worth worrying about","Aflatoxin contamination can be present throughout a batch even in kernels that look visually normal, and aflatoxin is heat-stable so cooking does not destroy it","Moldy groundnuts are always safe once roasted","Sorting visually is 100% reliable for groundnut safety"],ans:1,explanation:"Aflatoxin contamination is not reliably visible — kernels without obvious mold can still carry significant aflatoxin levels from earlier-stage fungal activity. Since aflatoxin is also heat-stable (cooking/roasting does not destroy it), visual sorting and cooking are both insufficient safeguards once a batch shows contamination, which is why the stricter 'discard the affected batch' guidance applies rather than selective sorting."},
  {id:72,topic:"FarmToFork",difficulty:"Medium",q:"In the wheat Farm-to-Fork relationship tree, wheat bran and wheat germ are correctly classified as which type of node?",options:["Raw material","Intermediate product","By-product","Value-added product"],ans:2,explanation:"Wheat bran and wheat germ are by-products of the milling process — they are separated off WHILE producing the main product (atta/maida) rather than being the primary intended output or a further value-added product made from the flour."},
  {id:73,topic:"FarmToFork",difficulty:"Medium",q:"For mustard oil, why does the Farm-to-Fork relationship tree list 'Mustard Oil Cake' as a by-product rather than a processed/value-added product?",options:["Because oil cake is more valuable than the oil itself","Because oil cake is the solid residue left over after oil extraction — it isn't the primary product being sought, but a secondary output captured for additional use (e.g. cattle feed)","Because oil cake is actually the raw material","There is no real distinction between by-products and processed products in this framework"],ans:1,explanation:"In Farm-to-Fork classification, a by-product is something generated as a secondary, non-primary output of producing the main product. Mustard oil extraction's primary goal is the oil; the leftover solid cake is a by-product, valuable in its own right (e.g. for animal feed) but not the intended end-product of the process."},
  {id:74,topic:"FarmToFork",difficulty:"Easy",q:"In the potato Farm-to-Fork tree, which of these is correctly an example of a VALUE-ADDED product rather than a simple processed product?",options:["Fresh, washed potato","Frying oil","Potato Flakes (Instant Mash)","Raw potato peel"],ans:2,explanation:"Potato flakes (instant mash) represent a value-added product — additional processing and formulation transform the basic processed potato/starch into a convenient, ready-to-reconstitute consumer product, going a step beyond simple processed forms like plain chips or starch."},
  {id:75,topic:"FarmToFork",difficulty:"Hard",q:"Why does the Farm-to-Fork relationship tree framework distinguish 'by-products' from 'value-added products,' even though both are derived from processing a raw material?",options:["There is no real difference; the terms are interchangeable","By-products are secondary/incidental outputs of producing the main product (e.g. whey from cheese-making), while value-added products are deliberately created through additional processing of an already-processed product to increase its market value or convenience (e.g. flavored yogurt from plain curd)","Value-added products are always cheaper than by-products","By-products are always more nutritious than value-added products"],ans:1,explanation:"By-products (e.g. whey, bran, oil cake) arise incidentally while making the primary intended product — they weren't the goal, but they have value. Value-added products are the result of DELIBERATELY taking an already-processed item and adding further processing, formulation, or branding to increase its value or appeal (e.g. turning plain curd into flavored, branded yogurt)."},
  {id:76,topic:"FarmToFork",difficulty:"Medium",q:"For curd (dahi), why is 'Whey' classified as a by-product in the relationship tree rather than an intermediate product?",options:["Whey is actually the main goal of curd production","Whey separates out as a secondary liquid fraction during/after curd formation — it isn't a deliberate intermediate step toward making curd, but rather a residual output","Whey and curd are exactly the same substance","There is no whey produced during curd-making"],ans:1,explanation:"An intermediate product is a deliberate step on the way to the final product (e.g. pasteurized milk on the way to curd). Whey, by contrast, separates out as a residual liquid fraction during/after coagulation — it wasn't the intended target of the fermentation process, making it a by-product rather than an intermediate."},
];



// ─── FLASHCARDS ───────────────────────────────────────────────────────────────
const FLASHCARDS=[
  {cat:"NOVA",front:"NOVA Classification System",back:"Food classification by University of São Paulo. Categorises foods by NATURE, EXTENT, and PURPOSE of processing — NOT by nutrient content. 4 groups: (1) Unprocessed/Minimally Processed, (2) Culinary Ingredients, (3) Processed Foods, (4) Ultra-Processed Foods."},
  {cat:"NOVA",front:"NOVA 1 — Key Feature",back:"No substances added. Only physical/minimal thermal processes allowed: cleaning, drying, freezing, milling, pasteurization, refrigeration. Examples: fresh fruits, vegetables, plain milk, eggs, whole grains, fish, fresh meat."},
  {cat:"NOVA",front:"NOVA 2 — Key Feature",back:"Derived from Group 1 by industrial extraction/refining (pressing, milling, churning) but NO additives introduced. Used only for cooking — rarely eaten alone. Examples: oils, ghee, butter, sugar, salt, honey, spices."},
  {cat:"NOVA",front:"NOVA 3 — Key Feature",back:"Made by adding Group 2 ingredients to Group 1 foods. 2–3 ingredients only. Traditional processes: fermentation, baking, pickling, canning, salting, smoking. Examples: cheese, curd, pickles, bread, canned tomatoes, salted nuts."},
  {cat:"NOVA",front:"NOVA 4 — Ultra-Processed",back:"Industrial formulations with 5+ ingredients including additives not used in home cooking: emulsifiers, artificial colors, synthetic flavors, preservatives, anti-foaming agents, humectants. Hyper-palatable, nutrient-poor matrix. Examples: soft drinks, chips, instant noodles, packaged cookies, energy drinks."},
  {cat:"Processing",front:"F₀ Value (Canning Lethality)",back:"Integrated thermal lethality at 121°C reference temp (z=10°C). F₀ = 1 = 1 min at 121°C lethality. For C. botulinum 12D destruction: F₀ ≥ 3 min. Used to validate retort processes for low-acid canned foods (pH > 4.6). Commercial sterility definition."},
  {cat:"Processing",front:"Water Activity (aw)",back:"aw = water vapour pressure in food / VP of pure water. Scale 0–1. Bacterial growth (most): aw > 0.91. S. aureus: > 0.86. Molds: > 0.70. Xerophilic molds: > 0.60. Controls microbial growth, enzymatic activity, and chemical reactions. Key preservation parameter."},
  {cat:"Processing",front:"Maillard Reaction",back:"Non-enzymatic browning between reducing sugars and free amino groups at >140°C (or slower at lower temps with time). Creates melanoidins (brown pigments) and hundreds of aroma compounds (bread crust, roasted coffee, fried chicken). Produces acrylamide (IARC 2A) in starchy foods at >120°C."},
  {cat:"Processing",front:"Blanching",back:"Brief heat treatment (steam/water, 80–100°C, 1–5 min) before canning or freezing. Purpose: inactivate peroxidase and lipoxygenase enzymes (prevent off-colors, off-flavors). Also reduces microbial load by 1–2 log. Does NOT sterilize. Essential before frozen vegetable processing."},
  {cat:"Processing",front:"Pasteurization Types",back:"LTLT: 63°C/30 min (batch). HTST: 72°C/15 sec (continuous — standard milk). UHT: 135–140°C/2–4 sec (ambient shelf life 6 months). Flash: 94°C/0.1 sec. All destroy vegetative pathogens; none destroy spores. Plate heat exchanger for HTST."},
  {cat:"Lab",front:"Kjeldahl Method",back:"Protein determination: (1) Digestion — H₂SO₄+catalyst → N→NH₄⁺; (2) Distillation — NaOH releases NH₃ → absorbed in boric acid; (3) Titration — H₂SO₄ back-titration. %Protein = %N × factor: 5.95 (wheat), 6.25 (meat/general), 6.38 (milk)."},
  {cat:"Lab",front:"Gerber Method",back:"Milk fat test. Add H₂SO₄ (dissolves protein)+amyl alcohol (fat separation aid) to milk in butyrometer → centrifuge 1100 rpm × 5 min → read fat column (% w/v). Quick, cheap, standard industry test. Not suitable for flavored dairy."},
  {cat:"Lab",front:"Soxhlet Method",back:"Fat/oil extraction. Dried sample extracted with petroleum ether (60–80°C bp) in Soxhlet apparatus 6–8h. Solvent evaporated; fat residue weighed. Also called 'ether extract'. Gold standard for fat in feeds, oilseeds, and processed foods."},
  {cat:"Lab",front:"Iodine Value (Wijs Method)",back:"Measures degree of unsaturation (C=C bonds) in fat. Wijs reagent (ICl in acetic acid) + fat; stand 30 min dark; back-titrate with 0.1N Na₂S₂O₃. IV = g I₂ absorbed/100g fat. Mustard oil: 96–112. Coconut oil: 7–10. Sunflower: 125–140."},
  {cat:"Lab",front:"Haugh Unit (Egg Freshness)",back:"HU = 100 × log(H − 1.7W^0.37 + 7.57). H = thick albumen height (mm); W = egg weight (g). Grade AA: HU ≥ 72. Grade A: 60–72. Grade B: < 60. Decreases with age — CO₂ escapes, albumen thins, yolk membrane weakens."},
  {cat:"Lab",front:"Cryoscopy (Milk Adulteration)",back:"Measures milk freezing point. Pure cow milk: −0.530°C to −0.565°C. Water addition raises FP toward 0°C. % water = [(FP normal − FP sample) / FP normal] × 100. Most accurate method for water adulteration detection. FSSAI-accepted test."},
  {cat:"Lab",front:"Falling Number Test",back:"Measures alpha-amylase activity in wheat/flour (Hagberg-Perten FN). High enzyme (pre-harvest sprouting) = low FN. FN <200 sec: severely sprouted (unusable). FN 200–250: marginal. FN >300: good milling wheat. Predicts baking performance."},
  {cat:"FSSAI",front:"Epidemic Dropsy",back:"Disease caused by sanguinarine alkaloid in Argemone mexicana oil adulterating mustard oil. Causes bilateral pitting edema, retinal hemorrhage, cardiac failure, death. Detection: Nitric acid test (yellow → red). Notifiable disease. Criminal offense under FSS Act 2006."},
  {cat:"FSSAI",front:"FOPNL Thresholds",back:"Front-of-Pack Nutrition Labelling (FSS Labelling & Display Regs 2020). Per 100g: Total fat >18g, Saturated fat >4g, Trans fat >0.2g, Total sugar >13.5g, Sodium >600mg. If ANY threshold exceeded → FOPNL label mandatory on front of pack."},
  {cat:"FSSAI",front:"SNF (Solid Not Fat) in Milk",back:"SNF = Total Solids − Fat. Includes lactose (~4.9%), casein+whey proteins (~3.2%), minerals (~0.7%). FSSAI minimum: 8.5% (cow), 9.0% (buffalo), 8.5% (toned milk). Reduced SNF = water adulteration. Measured by lactometer + fat correction."},
  {cat:"FSSAI",front:"FSSAI FSS Act 2006",back:"Apex food safety law. Established FSSAI (Food Safety and Standards Authority of India). Replaced: PFA Act 1954, FPO 1955, AGMARK Regs, Vegetable Oil Rules. Covers entire food chain — import to retail. Provides for food recalls, sampling, penalties."},
  {cat:"Microbiology",front:"Clostridium botulinum Safety",back:"Anaerobic spore-former. Produces most potent biological toxin. Spores: heat-resistant (destroy at 121°C). Growth requires: aw > 0.94, pH > 4.6, anaerobic conditions. Control: F₀≥3 (canning), pH<4.6 (acidification), aw<0.94 (drying). Never feed honey to infants <1 year."},
  {cat:"Microbiology",front:"Aflatoxin B1",back:"Mycotoxin from Aspergillus flavus/parasiticus. IARC Group 1 carcinogen (definite). Found in groundnuts, corn, spices. FSSAI limit: 10 μg/kg (ppb) total aflatoxins; 2 μg/kg baby foods. Heat-stable — cooking does NOT destroy. Detected by ELISA, HPLC, TLC."},
  {cat:"Microbiology",front:"LAB (Lactic Acid Bacteria)",back:"Gram-positive, non-spore-forming. Produce lactic acid from sugars. Key genera: Lactobacillus, Streptococcus, Leuconostoc, Pediococcus. GRAS status. Used in: curd (L. delbrueckii), cheese (L. helveticus), idli/dosa fermentation (L. mesenteroides). Probiotic applications."},
  {cat:"Microbiology",front:"Listeria monocytogenes",back:"Gram-positive, non-spore-forming PSYCHROTROPHIC rod — grows at 0–4°C. Found in RTE meats, soft cheese, smoked fish. Causes listeriosis (30% CFR). FSSAI: absent in 25g. High-risk groups: pregnant women, elderly, immunocompromised. No visible spoilage in food."},
  // ══ EXPANSION BATCH — Adulteration, Spoilage, Farm-to-Fork, and additional verified cards ══
  {cat:"Adulteration",front:"Baudouin Test",back:"Detects sesame oil (sesamol) via furfural + HCl → pink/red colour. Used to detect vanaspati adulteration in ghee/mustard oil, since vanaspati is legally required to contain sesame oil as a built-in marker. Positive result = vanaspati present."},
  {cat:"Adulteration",front:"Nitric Acid (Sanguinarine) Test",back:"Detects Argemone mexicana oil in mustard oil. Add 1 mL conc. HNO₃ to 1 mL oil → yellow colour = positive. Argemone causes Epidemic Dropsy (edema, retinal hemorrhage, cardiac failure, death) — a notifiable, potentially fatal disease, not just economic fraud."},
  {cat:"Adulteration",front:"Rosolic Acid Test",back:"Detects alkali (e.g. washing soda) added to milk/curd to mask spoilage-level acidity. Add a few drops of 0.1% rosolic acid → red/pink colour = alkali present. Masks spoilage indicators, hiding potentially unsafe product from simple pH/taste checks."},
  {cat:"Adulteration",front:"Starch Adulteration Test (Iodine)",back:"Detects starch/corn flour added to thicken curd or other dairy products fraudulently. Add iodine solution → blue-black colour confirms starch presence (starch-iodine complex). Microscopy can also reveal starch granules directly."},
  {cat:"Adulteration",front:"Solanine in Potatoes",back:"Glycoalkaloid (α-solanine, α-chaconine) that increases in green/sprouted potatoes due to light exposure and sprouting. Causes nausea, vomiting, neurological symptoms at elevated levels. FSSAI prohibits sale of green/sprouted potatoes — a natural-toxin safety issue, not just quality."},
  {cat:"Adulteration",front:"Why Visual Sorting Fails for Aflatoxin",back:"Aflatoxin contamination can be present in groundnuts/grains WITHOUT visible mold growth. Sorting out only visibly moldy kernels is not a reliable safety control. Aflatoxin is also heat-stable — cooking does not destroy it. Discard entire contaminated batches."},
  {cat:"Spoilage",front:"Bread Mold — Why Not Cut Away?",back:"Visible Penicillium mold on bread should never just be cut off and the rest eaten. Mycelium and toxins (e.g. patulin) can diffuse through the loaf well beyond the visible patch. Safe rule: discard the entire loaf, not just the visibly affected portion."},
  {cat:"Spoilage",front:"Milk Spoilage Without Refrigeration Failure",back:"Psychrotrophic spoilage bacteria (e.g. Pseudomonas fluorescens) can grow and produce off-flavors/odors even at proper refrigeration temperatures (4°C), just more slowly. Early off-odor/souring can occur before any visible curdling — sensory checks matter even when cold chain was maintained."},
  {cat:"Spoilage",front:"Mango Anthracnose — Lesion Size Matters",back:"Colletotrichum gloeosporioides causes dark, sunken lesions on mango. Small, firm, shallow lesions may be more localized and sometimes cut away; large, soft, watery lesions indicate rot has likely spread into the pulp — discard the whole fruit. Never eat fermenting/rotten mango regardless of lesion size."},
  {cat:"Spoilage",front:"Flat Sour Spoilage",back:"Canned food spoilage caused by thermophilic, acid-producing spore-formers (e.g. Bacillus coagulans) that produce ACID WITHOUT GAS. The can shows no bulging or visible defect, yet the product is spoiled and sour-tasting — a classic trap missed by visual can inspection alone."},
  {cat:"FarmToFork",front:"By-product vs. Value-added Product",back:"By-product: a secondary, incidental output of making the main product (e.g. whey from cheesemaking, wheat bran from milling) — wasn't the goal, but has value. Value-added product: deliberate FURTHER processing of an already-finished product to increase value/convenience (e.g. plain curd → flavored branded yogurt)."},
  {cat:"FarmToFork",front:"Raw Material → Intermediate → Processed",back:"Raw material: minimally altered starting point (e.g. raw milk, mustard seed). Intermediate product: a deliberate step en route to the final product (e.g. pasteurized milk, crude pressed oil). Processed product: the resulting finished/marketed product (e.g. curd, refined mustard oil)."},
  {cat:"FarmToFork",front:"Example — Milk's Full Chain",back:"Raw milk → Intermediate: pasteurized/standardized milk → Processed: curd, paneer, ghee, butter → By-products: whey, skim milk (from standardization) → Value-added: flavored/sweetened yogurt, probiotic drinks. Each stage has a distinct technical and regulatory profile."},
  {cat:"FarmToFork",front:"Example — Mustard Seed's Full Chain",back:"Raw material: mustard seed → Intermediate: crude cold-pressed oil → By-products: oil cake (cattle feed), lecithin (gum fraction) → Processed: refined (RBD) mustard oil → Value-added: pickle bases, flavored oil products."},
  {cat:"Processing",front:"Why Ghee Heating Goes Past 100°C",back:"Ghee clarification deliberately heats past the point where water evaporates (100°C) up to 120–130°C. This drives Maillard browning of residual milk proteins, creating ghee's characteristic nutty aroma and golden color, while also separating and settling the browned milk solids for clarification."},
  {cat:"Processing",front:"Why Curd Ferments at 40–42°C",back:"This matches the optimum growth temperature of the classic thermophilic dahi starter combination — Streptococcus thermophilus and Lactobacillus delbrueckii subsp. bulgaricus. This temperature range allows efficient fermentation within hours rather than days."},
  {cat:"Processing",front:"Why Instant Noodles Are Steamed Before Frying",back:"Steaming gelatinizes the starch in the noodle dough before frying. This pre-gelatinization is exactly what allows the dried noodle block to fully rehydrate in just 2–3 minutes of boiling by the end consumer — without it, cooking time would be much longer."},
  {cat:"Processing",front:"Wheat Tempering (Conditioning)",back:"Adding controlled water to wheat before milling, raising moisture to ~15.5–16.5% and resting 24–48h. Toughens the bran (so it separates in larger pieces rather than shattering into flour) and softens the endosperm — improving both flour yield and quality."},
  {cat:"Processing",front:"High-Acid vs. Low-Acid Canned Foods",back:"Foods with pH below 4.6 (e.g. canned tomatoes) are 'high-acid' — this pH prevents C. botulinum spore germination/toxin production, allowing a much gentler thermal process. Foods at pH above 4.6 are 'low-acid' and require the full F₀≥3 retort sterilization at 121°C."},
  {cat:"NOVA",front:"NOVA Edge Case — Plain Dried Pasta",back:"Plain durum wheat pasta (extruded, dried, no additives) is conventionally classified NOVA 1 in the NOVA framework's own examples, despite extrusion being an industrial process — because no substances are added and the food's essential nature is unchanged. A recognized edge case worth knowing for exams."},
  {cat:"NOVA",front:"NOVA 2 — The 'Used Alone vs. Used to Cook' Test",back:"The clearest practical test for NOVA 2: is the food extracted/refined from a NOVA 1 source AND used to prepare/cook other foods, rather than eaten by itself? (oil, ghee, sugar, salt = yes → NOVA 2). A solid candy made the same way but eaten alone is NOT NOVA 2 — it's NOVA 3/4 depending on additives."},
];


// ─── QUIZ PAGE ────────────────────────────────────────────────────────────────
function QuizPage({setPage}){
  const [topic,setTopic]=useState("all");
  const [difficulty,setDifficulty]=useState("all");
  const [current,setCurrent]=useState(0);
  const [selected,setSelected]=useState(null);
  const [score,setScore]=useState(0);
  const [finished,setFinished]=useState(false);
  const [showExpl,setShowExpl]=useState(false);
  const filtered=useMemo(()=>QUIZ_DATA.filter(q=>(topic==="all"||q.topic===topic)&&(difficulty==="all"||q.difficulty===difficulty)),[topic,difficulty]);
  const q=filtered[current];
  const handleAnswer=i=>{if(selected!==null||!q)return;setSelected(i);setShowExpl(true);if(i===q.ans)setScore(s=>s+1);};
  const handleNext=()=>{setShowExpl(false);setSelected(null);if(current>=filtered.length-1){setFinished(true);}else setCurrent(c=>c+1);};
  const restart=()=>{setCurrent(0);setScore(0);setSelected(null);setFinished(false);setShowExpl(false);};
  const diffColors={Easy:T.green[600],Medium:T.amber[600],Hard:T.red[600]};
  if(!filtered.length)return(<div><button onClick={()=>setPage("home")} style={{background:"none",border:"none",color:"var(--text-secondary)",cursor:"pointer",marginBottom:16,fontSize:14}}>← Home</button><Card style={{textAlign:"center",padding:"2rem"}}><div style={{fontSize:40,marginBottom:12}}>🔍</div><h3>No questions match your filters.</h3><button onClick={()=>{setTopic("all");setDifficulty("all");restart();}} style={{marginTop:12,padding:"8px 20px",background:T.green[600],color:"#fff",border:"none",borderRadius:8,cursor:"pointer"}}>Reset Filters</button></Card></div>);
  if(finished){const pct=Math.round((score/filtered.length)*100);return(<div><button onClick={()=>setPage("home")} style={{background:"none",border:"none",color:"var(--text-secondary)",cursor:"pointer",marginBottom:16,fontSize:14}}>← Home</button><Card style={{textAlign:"center",padding:"3rem"}}><div style={{fontSize:64,marginBottom:16}}>{pct>=80?"🏆":pct>=60?"👍":"📚"}</div><h2 style={{fontWeight:800,fontSize:24,marginBottom:8}}>Quiz Complete!</h2><div style={{fontSize:48,fontWeight:800,color:pct>=80?T.green[600]:pct>=60?T.amber[600]:T.red[600],marginBottom:8}}>{score}/{filtered.length}</div><div style={{fontSize:18,color:"var(--text-secondary)",marginBottom:24}}>{pct}% — {pct>=80?"Excellent!":pct>=60?"Good work!":"Keep studying!"}</div><div style={{display:"flex",gap:10,justifyContent:"center",flexWrap:"wrap"}}><button onClick={restart} style={{padding:"10px 24px",background:T.blue[600],color:"#fff",border:"none",borderRadius:8,cursor:"pointer",fontWeight:700}}>Try Again</button><button onClick={()=>setPage("flashcards")} style={{padding:"10px 24px",background:"var(--bg-secondary)",color:"var(--text-primary)",border:"1px solid var(--border)",borderRadius:8,cursor:"pointer"}}>Study Flashcards</button></div></Card></div>);}
  return(
    <div>
      <button onClick={()=>setPage("home")} style={{background:"none",border:"none",color:"var(--text-secondary)",cursor:"pointer",marginBottom:14,fontSize:14}}>← Home</button>
      <h1 style={{fontWeight:800,fontSize:22,marginBottom:14}}>🧠 Food Science Quiz</h1>
      <div style={{display:"flex",gap:8,flexWrap:"wrap",marginBottom:8}}>
        {[["all","All Topics"],["NOVA","NOVA"],["FSSAI","FSSAI"],["Lab","Lab Methods"],["Microbiology","Microbiology"],["Processing","Processing"],["FoodChemistry","Food Chemistry"],["Adulteration","Adulteration"],["Spoilage","Spoilage"],["FarmToFork","Farm-to-Fork"]].map(([val,label])=>(
          <button key={val} onClick={()=>{setTopic(val);restart();}} style={{padding:"5px 12px",borderRadius:99,border:`1px solid ${topic===val?T.blue[700]:"var(--border)"}`,background:topic===val?T.blue[700]:"transparent",color:topic===val?"#fff":"var(--text-primary)",cursor:"pointer",fontSize:12}}>{label}</button>
        ))}
      </div>
      <div style={{display:"flex",gap:8,marginBottom:16,flexWrap:"wrap"}}>
        {[["all","All Difficulties"],["Easy","Easy"],["Medium","Medium"],["Hard","Hard"]].map(([val,label])=>(
          <button key={val} onClick={()=>{setDifficulty(val);restart();}} style={{padding:"4px 10px",borderRadius:99,border:`1px solid ${difficulty===val?(diffColors[val]||T.gray[600]):"var(--border)"}`,background:difficulty===val?(diffColors[val]||T.gray[600]):"transparent",color:difficulty===val?"#fff":"var(--text-primary)",cursor:"pointer",fontSize:11}}>{label}</button>
        ))}
      </div>
      <div style={{display:"flex",justifyContent:"space-between",marginBottom:10,fontSize:13,color:"var(--text-secondary)"}}>
        <span>Question {current+1} / {filtered.length}</span>
        <span>Score: {score}</span>
      </div>
      <div style={{height:4,background:"var(--border)",borderRadius:99,overflow:"hidden",marginBottom:16}}>
        <div style={{width:`${((current)/filtered.length)*100}%`,height:"100%",background:T.green[600],borderRadius:99,transition:"width .3s"}}/>
      </div>
      <Card style={{marginBottom:14}}>
        <div style={{display:"flex",gap:8,marginBottom:10,flexWrap:"wrap"}}>
          <Pill color={T.blue[700]} bg={T.blue[100]} small>{q.topic}</Pill>
          <Pill color={diffColors[q.difficulty]||T.gray[600]} bg={`${diffColors[q.difficulty]||T.gray[600]}20`} small>{q.difficulty}</Pill>
        </div>
        <p style={{fontWeight:700,fontSize:15,lineHeight:1.6}}>{q.q}</p>
      </Card>
      <div style={{display:"grid",gap:8,marginBottom:14}}>
        {q.options.map((opt,i)=>{
          let bg="var(--card-bg)",border="1px solid var(--border)",color="var(--text-primary)";
          if(selected!==null){if(i===q.ans){bg="#dcfce7";border=`1px solid ${T.green[600]}`;color=T.green[700];}else if(i===selected&&i!==q.ans){bg="#fee2e2";border=`1px solid ${T.red[600]}`;color=T.red[700];}}
          return(<button key={i} onClick={()=>handleAnswer(i)} disabled={selected!==null} style={{background:bg,border,color,borderRadius:10,padding:"12px 16px",textAlign:"left",cursor:selected!==null?"default":"pointer",fontSize:14,fontWeight:500,width:"100%"}}>{String.fromCharCode(65+i)}. {opt}</button>);
        })}
      </div>
      {showExpl&&<Card style={{borderLeft:`3px solid ${T.green[600]}`,marginBottom:14,background:"#f0fdf4"}}><div style={{fontWeight:700,color:T.green[700],marginBottom:6}}>📖 Explanation</div><div style={{fontSize:13,lineHeight:1.7}}>{q.explanation}</div></Card>}
      {selected!==null&&<button onClick={handleNext} style={{width:"100%",padding:"12px",background:T.green[600],color:"#fff",border:"none",borderRadius:10,cursor:"pointer",fontWeight:700,fontSize:15}}>{current>=filtered.length-1?"See Results →":"Next Question →"}</button>}
    </div>
  );
}

// ─── FLASHCARDS PAGE ──────────────────────────────────────────────────────────
function FlashcardsPage({setPage}){
  const [cat,setCat]=useState("all");
  const [idx,setIdx]=useState(0);
  const [flipped,setFlipped]=useState(false);
  const filtered=useMemo(()=>FLASHCARDS.filter(f=>cat==="all"||f.cat===cat),[cat]);
  const card=filtered[idx];
  const cats=["all",...[...new Set(FLASHCARDS.map(f=>f.cat))]];
  return(
    <div>
      <button onClick={()=>setPage("home")} style={{background:"none",border:"none",color:"var(--text-secondary)",cursor:"pointer",marginBottom:14,fontSize:14}}>← Home</button>
      <h1 style={{fontWeight:800,fontSize:22,marginBottom:14}}>🃏 Flashcards</h1>
      <div style={{display:"flex",gap:8,flexWrap:"wrap",marginBottom:16}}>
        {cats.map(c=><button key={c} onClick={()=>{setCat(c);setIdx(0);setFlipped(false);}} style={{padding:"5px 12px",borderRadius:99,border:`1px solid ${cat===c?T.purple[600]:"var(--border)"}`,background:cat===c?T.purple[600]:"transparent",color:cat===c?"#fff":"var(--text-primary)",cursor:"pointer",fontSize:12}}>{c==="all"?"All Categories":c}</button>)}
      </div>
      {card&&(
        <div>
          <div style={{textAlign:"center",marginBottom:10,fontSize:13,color:"var(--text-secondary)"}}>{idx+1} / {filtered.length}</div>
          <div onClick={()=>setFlipped(f=>!f)} style={{cursor:"pointer",minHeight:220,background:flipped?T.purple[100]:"var(--card-bg)",border:`2px solid ${T.purple[600]}`,borderRadius:16,padding:"2rem",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",textAlign:"center",transition:"background .2s",marginBottom:16}}>
            <div style={{fontSize:11,fontWeight:700,color:T.purple[600],textTransform:"uppercase",letterSpacing:1,marginBottom:12}}>{flipped?"ANSWER":"QUESTION"}</div>
            <div style={{fontWeight:flipped?500:700,fontSize:flipped?14:18,lineHeight:1.6,color:"var(--text-primary)"}}>{flipped?card.back:card.front}</div>
            <div style={{marginTop:16,fontSize:12,color:"var(--text-secondary)"}}>Tap to {flipped?"see question":"reveal answer"}</div>
          </div>
          <div style={{display:"flex",gap:10,justifyContent:"center"}}>
            <button onClick={()=>{setIdx(i=>(i-1+filtered.length)%filtered.length);setFlipped(false);}} style={{padding:"10px 20px",background:"var(--bg-secondary)",border:"1px solid var(--border)",borderRadius:8,cursor:"pointer",fontSize:14}}>← Prev</button>
            <button onClick={()=>setFlipped(f=>!f)} style={{padding:"10px 20px",background:T.purple[600],color:"#fff",border:"none",borderRadius:8,cursor:"pointer",fontSize:14,fontWeight:700}}>Flip</button>
            <button onClick={()=>{setIdx(i=>(i+1)%filtered.length);setFlipped(false);}} style={{padding:"10px 20px",background:"var(--bg-secondary)",border:"1px solid var(--border)",borderRadius:8,cursor:"pointer",fontSize:14}}>Next →</button>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── CHATBOT ──────────────────────────────────────────────────────────────────
function Chatbot({onClose}){
  const [msgs,setMsgs]=useState([{role:"ai",text:"Hi! I'm your Food Science assistant. Ask me about NOVA classification, FSSAI standards, lab methods, microbiology, processing technology, or any food safety topic."}]);
  const [input,setInput]=useState("");
  const [loading,setLoading]=useState(false);
  const bottomRef=useState(null);
  const send=async()=>{
    if(!input.trim()||loading)return;
    const userMsg=input.trim();setInput("");
    setMsgs(m=>[...m,{role:"user",text:userMsg}]);
    setLoading(true);
    try{
      const res=await fetch("https://api.anthropic.com/v1/messages",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({model:"claude-sonnet-4-6",max_tokens:1000,system:"You are an expert Food Science and Technology assistant specializing in NOVA classification, FSSAI Indian food safety regulations, food microbiology, food processing technology, lab analysis methods, quality parameters, and food adulteration detection. Provide accurate, concise, educational answers suitable for food science students and professionals. Keep answers under 200 words.",messages:[...msgs.filter(m=>m.role!=="ai"||msgs.indexOf(m)>0).map(m=>({role:m.role==="ai"?"assistant":"user",content:m.text})),{role:"user",content:userMsg}]})});
      const data=await res.json();
      const reply=data.content?.map(c=>c.text||"").join("")||"Sorry, I couldn't process that.";
      setMsgs(m=>[...m,{role:"ai",text:reply}]);
    }catch{setMsgs(m=>[...m,{role:"ai",text:"Connection error. Please check your network and try again."}]);}
    setLoading(false);
  };
  return(
    <div style={{position:"fixed",bottom:72,right:16,width:340,maxWidth:"calc(100vw - 32px)",height:460,background:"var(--card-bg)",border:"1px solid var(--border)",borderRadius:16,boxShadow:"0 8px 32px rgba(0,0,0,.25)",zIndex:500,display:"flex",flexDirection:"column"}}>
      <div style={{padding:"12px 16px",borderBottom:"1px solid var(--border)",display:"flex",justifyContent:"space-between",alignItems:"center",background:T.green[800],borderRadius:"16px 16px 0 0"}}>
        <div style={{fontWeight:700,color:"#fff",fontSize:14}}>🤖 Food Science AI</div>
        <button onClick={onClose} style={{background:"none",border:"none",color:"#fff",cursor:"pointer",fontSize:18,lineHeight:1}}>✕</button>
      </div>
      <div style={{flex:1,overflowY:"auto",padding:12,display:"flex",flexDirection:"column",gap:8}}>
        {msgs.map((m,i)=>(
          <div key={i} style={{display:"flex",justifyContent:m.role==="user"?"flex-end":"flex-start"}}>
            <div style={{maxWidth:"85%",padding:"8px 12px",borderRadius:10,background:m.role==="user"?T.green[600]:"var(--bg-secondary)",color:m.role==="user"?"#fff":"var(--text-primary)",fontSize:13,lineHeight:1.5}}>{m.text}</div>
          </div>
        ))}
        {loading&&<div style={{display:"flex",justifyContent:"flex-start"}}><div style={{padding:"8px 12px",borderRadius:10,background:"var(--bg-secondary)",fontSize:13,color:"var(--text-secondary)"}}>Thinking…</div></div>}
      </div>
      <div style={{padding:"8px 12px",borderTop:"1px solid var(--border)",display:"flex",gap:8}}>
        <input value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>e.key==="Enter"&&send()} placeholder="Ask about food science…" style={{flex:1,padding:"8px 10px",borderRadius:8,border:"1px solid var(--border)",background:"var(--card-bg)",color:"var(--text-primary)",fontSize:13}}/>
        <button onClick={send} disabled={loading} style={{padding:"8px 14px",background:T.green[600],color:"#fff",border:"none",borderRadius:8,cursor:"pointer",fontWeight:700,fontSize:13}}>Send</button>
      </div>
    </div>
  );
}

// ─── EXPORTS FOR ROUTER PAGES ───────────────────────────────────────────────
// This module is the original component tree, unmodified in behavior/markup.
// src/pages/*.jsx wraps each of these with React Router params/navigation so
// the legacy `setPage("product_"+slug)`-style API keeps working underneath
// real URLs (see src/router/useLegacyNav.js).
export {
  T,
  MICROORGANISMS,
  MICRO_BRIEF,
  HomePage,
  HierarchicalBrowser,
  ProductDetailPage,
  CatalogBrowser,
  CatalogItemDetail,
  MicrobiologyHub,
  MicroOrgProfile,
  MicroBriefProfile,
  ProcessingOverviewPage,
  SpoilageIDPage,
  QuizPage,
  FlashcardsPage,
  FSSAIHub,
  Chatbot,
};
