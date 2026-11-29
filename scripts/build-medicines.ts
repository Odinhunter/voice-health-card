/**
 * Builds src/lib/server/medicines.json, the list of common Indian medicines
 * that spoken names are matched against.
 *
 * Source: the Indian Medicine Dataset (MIT licence,
 * https://github.com/junioralive/Indian-Medicine-Dataset), itself collected
 * from an online pharmacy. Not checked by a pharmacist. The list holds names,
 * salts, form and a broad category only: never doses or timings.
 *
 * Which medicines are kept:
 *  1. Well-known brands from SEED below, only if the dataset has them (so no
 *     name is invented here).
 *  2. Then the brand families with the most products from the 40 largest
 *     makers, until the list holds about MAX_BRANDS products.
 *  3. The most common salts as generic names (Paracetamol, Metformin...).
 *
 * Run: npx tsx scripts/build-medicines.ts path/to/indian_medicine_data.csv
 */
import { readFileSync, writeFileSync } from "node:fs";

const MAX_BRANDS = 1700;
const MAX_GENERICS = 400;
const PER_FAMILY = 6;

// Household names a family is likely to hear at a clinic or chemist.
const SEED = `
dolo crocin calpol combiflam sumo zerodol meftal brufen voveran hifenac aceclo ultracet volini
pan pantocid pantop razo rabekind omez ocid rantac aciloc zinetac digene gelusil cremaffin duphalac looz
ondem emeset vomikind domstal perinorm cyclopam drotin buscopan sporlac econorm eldoper norflox
montek montair telekast allegra cetzine okacet alerid levocet avil atarax sinarest wikoryl coldact
ascoril benadryl grilinctus alex corex tixylix chericof asthalin levolin foracort budecort seroflo duolin
augmentin clavam moxikind mox novamox azithral azee zithromax taxim zifi cefix monocef ceftum cifran
ciplox oflox zanocin norflox metrogyl tinidazole doxy levoflox levomac linid
glycomet gluconorm glucored janumet galvus istavel istamet jalra trajenta amaryl gemer glimisave volix
zoryl voglibose basalog lantus huminsulin mixtard ryzodeg
telma telmikind telista amlong amlokind stamlo amlodac cilacar olmezest olmesar losar repace losacar
concor metolar met nebicard aten tenormin prolomet dilzem nicardia arkamin cardace ramistar
atorva atorlip storvas lipicure rosuvas rosave tonact rozavel ecosprin clopilet deplatt clavix
thyronorm eltroxin thyrox lethyrox
shelcal calcimax ccm uprise d3must becosules neurobion evion limcee zincovit supradyn revital
folvite livogen dexorange feronia autrin orofer
nexito escitalent stalopam sertima daxid fluoxetine prodep oleanz sizodon lonazep clonotril restyl
alprax rivotril zapiz dolonex
levipil eptoin valparin tegretal encorate gabapin pregabid pregalin nervup
ecosprin sorbitrate isordil nitrocontin
candid clotrimazole fluka forcan itraconazole canesten betnovate tenovate fourderm quadriderm
soframycin neosporin betadine silverex
otrivin nasivion
mucinac mucolite ambrodil
liv udiliv ursocol
urimax silodal flomax veltam
ovral susten duphaston deviry primolut meprate
dexona wysolone omnacortil medrol
`.split(/\s+/).filter(Boolean);

// Product words that describe the pack or form, not which medicine it is.
const FORM_WORDS = new Set(
  `tablet tablets tab capsule capsules cap syrup suspension oral injection drop drops cream gel ointment lotion
  solution liquid spray nasal eye ear kid kids paediatric pediatric dt sr pr er xl xr mr cr od soft gelatin sachet
  powder granules infusion inhaler rotacap rotacaps respules transcaps redicaps chewable dispersible effervescent
  vial ampoule for and with flavour orange mango strawberry mint sugar free sf dry plain new junior forte`
    .split(/\s+/)
    .filter(Boolean),
);

// The few product words that do change which medicine it is are kept even if
// they look like form words above: none for now; strengths and letters (LC, FX,
// D, DSR, GP 1, 650) are kept because they are not in FORM_WORDS.

const BLOCK_STEMS = new Set(["new", "neo", "stayhappi", "the", "dr", "baby", "vitamin", "multi"]);

/** Broad categories, guessed from the salt. Used only to order suggestions. */
const CATEGORY_SALTS: [string, RegExp][] = [
  ["allergy", /montelukast|levocetirizine|cetirizine|fexofenadine|bilastine|desloratadine|loratadine|chlorphenamine|chlorpheniramine|pheniramine|hydroxyzine|olopatadine|ebastine|rupatadine/],
  ["cough", /ambroxol|guaifenesin|dextromethorphan|bromhexine|terbutaline|codeine|levosalbutamol|salbutamol|acebrophylline|doxofylline|theophylline|budesonide|formoterol|tiotropium|ipratropium|phenylephrine|oxymetazoline|xylometazoline|carbocisteine|acetylcysteine/],
  ["pain", /paracetamol|ibuprofen|diclofenac|aceclofenac|nimesulide|mefenamic|naproxen|etoricoxib|tramadol|ketorolac|piroxicam|serratiopeptidase|thiocolchicoside|chlorzoxazone|tapentadol/],
  ["stomach", /pantoprazole|rabeprazole|omeprazole|esomeprazole|lansoprazole|ranitidine|famotidine|domperidone|ondansetron|itopride|levosulpiride|sucralfate|lactulose|bisacodyl|loperamide|racecadotril|dicyclomine|drotaverine|simethicone|magaldrate|lactobacillus|saccharomyces|ursodeoxycholic|mosapride/],
  ["antibiotic", /amoxycillin|amoxicillin|clavulanic|azithromycin|clarithromycin|cefixime|cefuroxime|cefpodoxime|ceftriaxone|cefadroxil|cephalexin|ciprofloxacin|ofloxacin|levofloxacin|norfloxacin|moxifloxacin|doxycycline|metronidazole|tinidazole|ornidazole|linezolid|nitrofurantoin|faropenem|ampicillin|cloxacillin/],
  ["diabetes", /metformin|glimepiride|gliclazide|glipizide|sitagliptin|vildagliptin|teneligliptin|linagliptin|saxagliptin|dapagliflozin|empagliflozin|canagliflozin|voglibose|acarbose|pioglitazone|insulin/],
  ["bp-heart", /telmisartan|amlodipine|olmesartan|losartan|valsartan|irbesartan|cilnidipine|nifedipine|metoprolol|atenolol|bisoprolol|nebivolol|carvedilol|propranolol|ramipril|enalapril|hydrochlorothiazide|chlorthalidone|indapamide|torsemide|furosemide|spironolactone|isosorbide|nitroglycerin|ivabradine|ranolazine|diltiazem/],
  ["cholesterol-blood", /atorvastatin|rosuvastatin|simvastatin|fenofibrate|ezetimibe|aspirin|clopidogrel|prasugrel|ticagrelor|apixaban|rivaroxaban|dabigatran|warfarin|acenocoumarol/],
  ["thyroid", /thyroxine|levothyroxine|carbimazole|methimazole/],
  ["vitamins", /calcium|cholecalciferol|vitamin|methylcobalamin|folic|ferrous|iron|zinc|multivitamin|ascorbic|pyridoxine|thiamine|riboflavin|niacinamide|biotin|alfacalcidol|calcitriol/],
  ["mind-nerves", /escitalopram|sertraline|fluoxetine|paroxetine|duloxetine|venlafaxine|amitriptyline|nortriptyline|olanzapine|risperidone|quetiapine|aripiprazole|clonazepam|alprazolam|lorazepam|etizolam|zolpidem|levetiracetam|phenytoin|valproate|valproic|carbamazepine|oxcarbazepine|gabapentin|pregabalin|lamotrigine|topiramate|flunarizine|betahistine|cinnarizine/],
  ["skin-fungal", /clotrimazole|fluconazole|itraconazole|terbinafine|ketoconazole|luliconazole|miconazole|betamethasone|clobetasol|mometasone|fusidic|mupirocin|neomycin|framycetin|povidone|silver sulfadiazine|permethrin/],
  ["hormones", /prednisolone|methylprednisolone|dexamethasone|deflazacort|hydrocortisone|progesterone|dydrogesterone|norethisterone|estradiol|levonorgestrel|medroxyprogesterone/],
  ["urinary", /tamsulosin|silodosin|alfuzosin|dutasteride|finasteride|solifenacin|tolterodine|mirabegron/],
];

type Row = Record<string, string>;

/** A small CSV reader for this file: commas, double-quoted fields, no embedded newlines. */
function parseCsv(text: string): Row[] {
  const lines = text.split(/\r?\n/).filter(Boolean);
  const split = (line: string) => {
    const out: string[] = [];
    let cur = "";
    let quoted = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (quoted && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else quoted = !quoted;
      } else if (ch === "," && !quoted) {
        out.push(cur);
        cur = "";
      } else cur += ch;
    }
    out.push(cur);
    return out;
  };
  const head = split(lines[0]);
  return lines.slice(1).map((l) => {
    const cells = split(l);
    return Object.fromEntries(head.map((h, i) => [h, (cells[i] ?? "").trim()]));
  });
}

const saltOf = (comp: string) => comp.replace(/\(.*?\)/g, "").replace(/\s+/g, " ").trim();

function formOf(name: string): string {
  const n = name.toLowerCase();
  const forms: [string, string][] = [
    ["syrup", "syrup"], ["suspension", "syrup"], ["liquid", "syrup"], ["drop", "drops"], ["injection", "injection"],
    ["infusion", "injection"], ["cream", "cream"], ["gel", "cream"], ["ointment", "cream"], ["capsule", "capsule"],
    ["tablet", "tablet"], ["spray", "spray"], ["inhaler", "inhaler"], ["rotacap", "inhaler"], ["respules", "inhaler"],
  ];
  return forms.find(([k]) => n.includes(k))?.[1] ?? "other";
}

/** "Montek LC Kid Tablet" -> "Montek LC"; "PAN 40 Tablet" -> "Pan 40". */
function displayName(name: string): string {
  const tokens = name.replace(/[()]/g, " ").split(/\s+/).filter(Boolean);
  const kept = tokens.filter((t, i) => i === 0 || !FORM_WORDS.has(t.toLowerCase()));
  const [first, ...rest] = kept;
  const stem = first
    .split("-")
    .map((part, i) => (i === 0 ? part.charAt(0).toUpperCase() + part.slice(1).toLowerCase() : part))
    .join("-");
  return [stem, ...rest].join(" ").trim();
}

function categoryOf(salt: string): string | null {
  const s = salt.toLowerCase();
  return CATEGORY_SALTS.find(([, re]) => re.test(s))?.[0] ?? null;
}

const FORM_RANK: Record<string, number> = { tablet: 0, capsule: 1, syrup: 2, drops: 3, inhaler: 4, cream: 5, spray: 6, injection: 7, other: 8 };

function main() {
  const path = process.argv[2];
  if (!path) throw new Error("Pass the path to indian_medicine_data.csv");
  const rows = parseCsv(readFileSync(path, "utf8")).filter((r) => r.Is_discontinued === "FALSE" && r.type === "allopathy");

  const stemOf = (name: string) => (name.split(/[\s-]/)[0] ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const families = new Map<string, Row[]>();
  for (const r of rows) {
    const stem = stemOf(r.name);
    if (stem.length < 3 || BLOCK_STEMS.has(stem) || /^\d/.test(stem)) continue;
    const list = families.get(stem) ?? [];
    list.push(r);
    families.set(stem, list);
  }

  const makerCount = new Map<string, number>();
  for (const r of rows) makerCount.set(r.manufacturer_name, (makerCount.get(r.manufacturer_name) ?? 0) + 1);
  const bigMakers = new Set([...makerCount].sort((a, b) => b[1] - a[1]).slice(0, 40).map(([m]) => m));
  const familyScore = (stem: string) => (families.get(stem) ?? []).filter((r) => bigMakers.has(r.manufacturer_name)).length;

  const order = [
    ...SEED.filter((s) => families.has(s)),
    ...[...families.keys()].filter((s) => !SEED.includes(s) && familyScore(s) >= 3).sort((a, b) => familyScore(b) - familyScore(a)),
  ];

  type Entry = { name: string; salt: string; form: string; cat: string | null; generic?: true };
  const entries: Entry[] = [];
  const seenNames = new Set<string>();
  const missingSeeds = SEED.filter((s) => !families.has(s));

  for (const stem of order) {
    if (entries.length >= MAX_BRANDS) break;
    const fam = families.get(stem) ?? [];
    // In a family, the main maker's products: the maker with the most products under this name.
    const byMaker = new Map<string, number>();
    for (const r of fam) byMaker.set(r.manufacturer_name, (byMaker.get(r.manufacturer_name) ?? 0) + 1);
    const maker = [...byMaker].sort((a, b) => b[1] - a[1])[0]?.[0];
    const products = fam
      .filter((r) => r.manufacturer_name === maker)
      .map((r) => ({
        name: displayName(r.name),
        salt: [saltOf(r.short_composition1), saltOf(r.short_composition2)].filter(Boolean).join(" + "),
        form: formOf(r.name),
      }))
      .filter((p) => p.name.length >= 3 && p.salt)
      .sort((a, b) => FORM_RANK[a.form] - FORM_RANK[b.form]);
    let added = 0;
    for (const p of products) {
      const key = p.name.toLowerCase();
      if (seenNames.has(key) || added >= PER_FAMILY) continue;
      seenNames.add(key);
      entries.push({ ...p, cat: categoryOf(p.salt) });
      added++;
    }
  }

  // Generic names: single salts that appear most often.
  const saltCount = new Map<string, number>();
  for (const r of rows) {
    for (const comp of [r.short_composition1, r.short_composition2]) {
      const s = saltOf(comp);
      if (s && !s.includes("+") && s.length >= 4 && s.length <= 40) saltCount.set(s, (saltCount.get(s) ?? 0) + 1);
    }
  }
  const generics = [...saltCount].sort((a, b) => b[1] - a[1]).slice(0, MAX_GENERICS);
  for (const [salt] of generics) {
    const key = salt.toLowerCase();
    if (seenNames.has(key)) continue;
    seenNames.add(key);
    entries.push({ name: salt, salt, form: "other", cat: categoryOf(salt), generic: true });
  }

  const out = {
    source: "Indian Medicine Dataset (MIT), github.com/junioralive/Indian-Medicine-Dataset. Not checked by a pharmacist.",
    built: new Date().toISOString().slice(0, 10),
    medicines: entries,
  };
  writeFileSync("src/lib/server/medicines.json", JSON.stringify(out) + "\n");
  console.log(`${entries.length} medicines (${entries.filter((e) => !e.generic).length} brands, ${entries.filter((e) => e.generic).length} generics)`);
  console.log(`Seeds not in the dataset (skipped): ${missingSeeds.join(", ") || "none"}`);
}

main();
