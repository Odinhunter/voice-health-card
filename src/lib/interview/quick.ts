import { normalize, numbersIn } from "@/lib/evidence";
import type { FamilyRelation, Reaction, Since, Treatment } from "@/lib/background/schema";
import { findHits, type LexEntry } from "@/lib/background/lexicon";

/**
 * Answers the phone can understand by itself, with no AI call, so the next
 * question comes at once: a bare "no", "yes", "don't know", "skip" or "later"
 * in any of the app's languages, and the short follow-up answers ("10 saal
 * se", "since 2015", "goli", "insulin", "mummy ko").
 *
 * Bare means nothing else was said: "nahi, bas BP hai" is not a bare "no",
 * because "bas BP hai" is left over, so it goes to the AI.
 *
 * The non-English words were written by a non-native speaker and need native
 * review. A missing word only means the answer goes to the AI instead.
 */

export type Bare = "yes" | "no" | "unknown" | "declined" | "stop";

// Longest phrases first within each group, so "pata nahi" is read before "nahi".
const UNKNOWN = [
  "i don t know", "i dont know", "don t know", "dont know", "do not know", "not sure", "no idea", "can t say", "cant say", "dunno",
  "pata nahi", "pata nahin", "pta nahi", "maloom nahi", "malum nahi", "yaad nahi", "yad nahi", "nahi pata", "nahi maloom",
  "पता नहीं", "पता नही", "मालूम नहीं", "याद नहीं", "नहीं पता", "नहीं मालूम", "कह नहीं सकते",
  "জানি না", "জানিনা", "মনে নেই", "माहीत नाही", "माहिती नाही", "आठवत नाही", "தெரியாது", "தெரியலை", "ஞாபகம் இல்லை",
  "తెలియదు", "గుర్తు లేదు", "ଜାଣି ନାହିଁ", "ଜାଣେନା", "ମନେ ନାହିଁ", "ખબર નથી", "યાદ નથી", "ખબર નહીં",
];
const DECLINED = [
  "prefer not to say", "rather not say", "don t want to say", "dont want to say", "skip", "skip it", "next",
  "nahi batana", "nahin batana", "nahi bataenge", "नहीं बताना", "नहीं बताएंगे", "छोड़ो", "छोड़िए", "अगला", "आगे",
  "বলব না", "সাংগणार नाही", "सांगणार नाही", "சொல்ல மாட்டேன்", "చెప్పను", "କହିବି ନାହିଁ", "નથી કહેવું",
];
const STOP = [
  "later", "stop", "pause", "baad mein", "baad me", "bad mein", "ruko", "ruk jao", "बाद में", "रुको", "रुकिए", "बस करो", "अभी नहीं",
  "পরে", "নंतर", "नंतर", "பிறகு", "அப்புறம்", "తర్వాత", "ପରେ", "પછી",
];
const NO = [
  "no", "nope", "nah", "none", "nothing", "never", "no no", "not really", "nil",
  "nahi", "nahin", "nai", "na", "naa", "nhi", "kuch nahi", "kuchh nahi", "koi nahi", "kabhi nahi", "nahi hai", "nahi ji",
  "नहीं", "नही", "ना", "कुछ नहीं", "कोई नहीं", "कभी नहीं", "नहीं है", "नहीं जी", "जी नहीं",
  "না", "নেই", "কিছু না", "কিছু নেই", "नाही", "नको", "काही नाही", "இல்லை", "இல்ல", "ஒன்றும் இல்லை", "எதுவும் இல்லை",
  "లేదు", "ఏమీ లేదు", "కాదు", "ନା", "ନାହିଁ", "କିଛି ନାହିଁ", "ના", "નથી", "કંઈ નથી", "કશું નથી",
  // "That's all": with nothing on the screen to tap, this is how a list ends. Marked for native-speaker review.
  "thats all", "that s all", "that is all", "thats it", "that s it", "that is it", "nothing else", "nothing more", "no more", "no other", "only that", "only these",
  "bas", "bas itna", "bas itna hi", "bas yahi", "bas yehi", "itna hi", "yahi hai", "aur kuch nahi", "aur kuchh nahi", "aur nahi", "aur koi nahi",
  "बस", "बस इतना", "बस इतना ही", "बस यही", "इतना ही", "यही है", "और कुछ नहीं", "और नहीं", "और कोई नहीं",
  "ব্যস", "এইটুকুই", "এই টুকুই", "আর কিছু না", "আর কিছু নেই", "बस एवढंच", "एवढंच", "आणखी काही नाही",
  "அவ்வளவுதான்", "இவ்வளவுதான்", "வேற எதுவும் இல்லை", "వేరే ఏమీ లేదు", "అంతే", "ఇంకేమీ లేదు",
  "ବାସ୍", "ଏତିକି", "ଆଉ କିଛି ନାହିଁ", "બસ", "બસ એટલું જ", "એટલું જ", "બીજું કંઈ નથી",
];
const YES = [
  "yes", "yeah", "yep", "yes yes", "right", "correct", "haan", "han", "haa", "ha", "haan ji", "ji haan", "hanji", "hai",
  "हाँ", "हां", "हा", "हाँ जी", "जी हाँ", "जी हां", "हां जी", "है", "हाँ है", "हां है",
  "হ্যাঁ", "হাঁ", "আছে", "होय", "हो", "आहे", "ஆமா", "ஆம்", "இருக்கு", "అవును", "ఉంది", "ହଁ", "ଅଛି", "હા", "છે",
];
// Words that add nothing: "ji", "sir", "um", "okay", and the "is" in "nahi hai" etc.
const FILLER = ["ji", "जी", "sir", "madam", "um", "uh", "hmm", "ok", "okay", "acha", "achha", "अच्छा", "तो", "to", "well", "so", "actually"];

const sets = (phrases: readonly string[]) => [...new Set(phrases.map(normalize).filter(Boolean))].sort((a, b) => b.length - a.length);
const GROUPS: Array<[Bare, string[]]> = [
  ["unknown", sets(UNKNOWN)],
  ["declined", sets(DECLINED)],
  ["stop", sets(STOP)],
  ["no", sets(NO)],
  ["yes", sets(YES)],
];
const FILLERS = new Set(FILLER.map(normalize));

/** Removes every whole-word occurrence of the phrases; returns what is left and which phrases were found. */
function strip(norm: string, phrases: readonly string[]): { rest: string; found: boolean } {
  let rest = ` ${norm} `;
  let found = false;
  for (const p of phrases) {
    const needle = ` ${p} `;
    while (rest.includes(needle)) {
      rest = rest.replace(needle, " ");
      found = true;
    }
  }
  return { rest: rest.trim(), found };
}

/**
 * The answer, if it is nothing but a yes, no, don't know, skip or later.
 * Null when anything else was said (then the AI reads it).
 */
export function bareAnswer(text: string): Bare | null {
  let norm = normalize(text);
  if (!norm) return null;
  const found = new Set<Bare>();
  for (const [kind, phrases] of GROUPS) {
    const r = strip(norm, phrases);
    if (r.found) found.add(kind);
    norm = r.rest;
  }
  const leftover = norm.split(" ").filter((w) => w && !FILLERS.has(w));
  if (leftover.length > 0) return null;
  // "Ji" alone is a yes; with a no ("nahi ji") it is only politeness.
  if (found.size === 0) return /^(ji|जी)( (ji|जी))*$/.test(normalize(text)) ? "yes" : null;
  // Mixed signals ("haan... nahi") are not bare.
  if (found.has("unknown")) return found.has("yes") ? null : "unknown";
  if (found.has("declined")) return "declined";
  if (found.has("stop")) return "stop";
  if (found.has("no") && found.has("yes")) return null;
  if (found.has("no")) return "no";
  if (found.has("yes")) return "yes";
  return null;
}

const hasWord = (text: string, words: readonly string[]): boolean => {
  const norm = ` ${normalize(text)} `;
  return words.some((w) => {
    const nw = normalize(w);
    if (!nw) return false;
    // Short words must stand alone ("bp", "मां", "મા" is also "of"); longer ones may carry an ending.
    return nw.length <= 4 ? norm.includes(` ${nw} `) : norm.includes(nw);
  });
};

const CHILDHOOD = [
  "childhood", "since birth", "since i was a child", "since i was small", "bachpan", "janam se", "बचपन", "जन्म से", "पैदाइशी",
  "ছোটবেলা", "জন্ম থেকে", "लहानपण", "जन्मापासून", "சிறு வயது", "சின்ன வயசு", "பிறந்ததில்", "చిన్నప్పటి", "పుట్టినప్పటి",
  "ପିଲାଦିନ", "ଜନ୍ମରୁ", "બાળપણ", "જન્મથી",
];
const YEAR_WORDS = [
  "year", "years", "yr", "yrs", "saal", "sal", "baras", "varsh", "साल", "सालों", "वर्ष", "बरस", "বছর", "বৎসর", "वर्षे", "वर्षं",
  "வருடம்", "வருடமா", "வருஷம்", "வருஷமா", "ஆண்டு", "ஆண்டுகள்", "సంవత్సరం", "సంవత్సరాలు", "ఏళ్ళు", "ఏళ్లు", "ବର୍ଷ", "વર્ષ", "વરસ",
];
const MONTH_WORDS = ["month", "months", "mahine", "mahina", "महीने", "महीना", "মাস", "महिने", "महिना", "மாதம்", "மாசம்", "నెల", "నెలలు", "ମାସ", "મહિના", "મહિનો"];
const LAST_YEAR = ["last year", "pichle saal", "pichhle saal", "पिछले साल", "गत वर्ष", "গত বছর", "मागच्या वर्षी", "போன வருடம்", "కిందటి సంవత్సరం", "ଗତ ବର୍ଷ", "ગયા વર્ષે"];
const THIS_YEAR = ["this year", "is saal", "इस साल", "এই বছর", "या वर्षी", "இந்த வருடம்", "ఈ సంవత్సరం", "ଏହି ବର୍ଷ", "આ વર્ષે"];

/**
 * When something started or happened, worked out in code from the words, so
 * the AI never does arithmetic: "2015" → 2015; "10 saal se" → about now − 10;
 * "bachpan se" → childhood; "6 mahine" → about this year. Null when the words
 * hold no time at all.
 */
// How many years, said as a word, in the languages numbersIn() does not cover
// (it reads digits, English, Hindi and Gujarati). Marked for native-speaker review.
const COUNT_WORDS: Record<string, number> = {
  // Hindi in Latin letters
  ek: 1, teen: 3, chaar: 4, panch: 5, paanch: 5, chhe: 6, saat: 7, aath: 8,
  nau: 9, das: 10, dus: 10, barah: 12, baarah: 12, pandrah: 15, bees: 20, pachees: 25, pachchis: 25, tees: 30, chalis: 40, pachas: 50,
  // Bengali
  এক: 1, দুই: 2, তিন: 3, চার: 4, পাঁচ: 5, ছয়: 6, সাত: 7, আট: 8, নয়: 9, দশ: 10, বারো: 12, পনেরো: 15, কুড়ি: 20, বিশ: 20, পঁচিশ: 25, তিরিশ: 30,
  // Marathi
  दोन: 2, सहा: 6, बारा: 12, पंधरा: 15, वीस: 20, पंचवीस: 25,
  // Tamil
  ஒரு: 1, ஒன்று: 1, இரண்டு: 2, ரெண்டு: 2, மூன்று: 3, மூணு: 3, நான்கு: 4, நாலு: 4, ஐந்து: 5, அஞ்சு: 5, ஆறு: 6, ஏழு: 7, எட்டு: 8,
  ஒன்பது: 9, பத்து: 10, பன்னிரண்டு: 12, பதினைந்து: 15, இருபது: 20, இருபத்தைந்து: 25, முப்பது: 30,
  // Telugu
  ఒక: 1, ఒకటి: 1, రెండు: 2, మూడు: 3, నాలుగు: 4, ఐదు: 5, ఆరు: 6, ఏడు: 7, ఎనిమిది: 8, తొమ్మిది: 9, పది: 10, పన్నెండు: 12, పదిహేను: 15,
  ఇరవై: 20, ఇరవై_ఐదు: 25, ముప్పై: 30,
  // Odia
  ଏକ: 1, ଦୁଇ: 2, ତିନି: 3, ଚାରି: 4, ପାଞ୍ଚ: 5, ଛଅ: 6, ସାତ: 7, ଆଠ: 8, ନଅ: 9, ଦଶ: 10, ବାର: 12, ପନ୍ଦର: 15, କୋଡ଼ିଏ: 20, ପଚିଶ: 25, ତିରିଶ: 30,
};
const ABOUT_A_YEAR = ["saal bhar", "sal bhar", "साल भर", "सालभर", "a year", "about a year"];

function countWords(text: string): number[] {
  return text
    .toLowerCase()
    .split(/[\s,.;:!?।]+/)
    .map((w) => COUNT_WORDS[w])
    .filter((n): n is number => n !== undefined);
}

export function parseSince(text: string, now: number): Since | null {
  const words = text.trim().slice(0, 200) || null;
  const thisYear = new Date(now).getFullYear();
  if (hasWord(text, CHILDHOOD)) return { year: null, approx: false, childhood: true, words };
  const nums = numbersIn(text);
  const fourDigit = nums.find((n) => Number.isInteger(n) && n >= 1930 && n <= thisYear);
  if (fourDigit !== undefined) return { year: fourDigit, approx: false, childhood: false, words };
  if (hasWord(text, LAST_YEAR)) return { year: thisYear - 1, approx: false, childhood: false, words };
  if (hasWord(text, THIS_YEAR)) return { year: thisYear, approx: false, childhood: false, words };
  const small = [...nums, ...countWords(text)].filter((n) => n > 0 && n <= 90);
  if (hasWord(text, YEAR_WORDS)) {
    // One number of years: "10 saal". Two ("8-10 saal"): the larger, marked approximate either way.
    if (small.length >= 1) return { year: thisYear - Math.round(Math.max(...small.slice(0, 2))), approx: true, childhood: false, words };
    // "saal bhar se", "a year": about one year.
    if (hasWord(text, ABOUT_A_YEAR)) return { year: thisYear - 1, approx: true, childhood: false, words };
    // A number we could not read: keep only the words ("said, not clear"), never a guessed year.
    return { year: null, approx: true, childhood: false, words };
  }
  if (hasWord(text, MONTH_WORDS)) {
    if (!small.length && !hasWord(text, ["a month", "ek mahina", "एक महीना", "mahine bhar", "महीने भर"])) return { year: null, approx: true, childhood: false, words };
    const months = small.length ? Math.max(...small.slice(0, 2)) : 1;
    return { year: months >= 12 ? thisYear - Math.floor(months / 12) : thisYear, approx: true, childhood: false, words };
  }
  return null;
}

const TREATMENT_WORDS: Record<Treatment, readonly string[]> = {
  insulin: ["insulin", "injection", "inj", "इंसुलिन", "इन्सुलिन", "इंजेक्शन", "সুই", "ইনসুলিন", "इन्सुलिन", "இன்சுலின்", "ஊசி", "ఇన్సులిన్", "ఇంజెక్షన్", "ଇନସୁଲିନ", "ଇଞ୍ଜେକସନ", "ઇન્સ્યુલિન", "ઇન્જેક્શન"],
  inhaler: ["inhaler", "pump", "puff", "nebulizer", "इनहेलर", "पंप", "ইনহেলার", "இன்ஹேலர்", "ఇన్హేలర్", "ଇନହେଲର", "ઇન્હેલર"],
  tablets: [
    "tablet", "tablets", "goli", "golis", "pill", "pills", "medicine", "medicines", "dawa", "dawai", "dava", "capsule",
    "गोली", "गोलियाँ", "गोलियां", "दवा", "दवाई", "दवाइयाँ", "टैबलेट", "ওষুধ", "বড়ি", "ট্যাবলেট", "गोळी", "गोळ्या", "औषध",
    "மாத்திரை", "மருந்து", "మాత్ర", "మాత్రలు", "మందు", "ଟାବଲେଟ", "ଔଷଧ", "ગોળી", "દવા",
  ],
  none: ["no medicine", "no treatment", "nothing", "kuch nahi", "koi dawa nahi", "कुछ नहीं", "कोई दवा नहीं", "दवा नहीं", "কিছু না", "काही नाही", "ஒன்றும் இல்லை", "ఏమీ లేదు", "କିଛି ନାହିଁ", "કંઈ નથી"],
};

/** "Tablets, insulin, or nothing?" read from the words. Empty when none is said. */
export function parseTreatment(text: string): Treatment[] {
  const out: Treatment[] = [];
  for (const k of ["insulin", "inhaler", "tablets"] as const) if (hasWord(text, TREATMENT_WORDS[k])) out.push(k);
  if (out.length === 0 && (hasWord(text, TREATMENT_WORDS.none) || bareAnswer(text) === "no")) out.push("none");
  return out;
}

const RELATION_WORDS: Record<Exclude<FamilyRelation, "other">, readonly string[]> = {
  mother: ["mother", "mom", "mum", "mummy", "maa", "ma", "amma", "ammi", "mata", "माँ", "मां", "माता", "मम्मी", "अम्मा", "মা", "আম্মা", "आई", "अम्मा", "அம்மா", "அம்மாவுக்கு", "అమ్మ", "ମା", "ବୋଉ", "મા", "મમ્મી", "બા"],
  father: ["father", "dad", "papa", "pitaji", "pita", "baba", "babuji", "abba", "appa", "पिता", "पापा", "पिताजी", "बाबूजी", "बाबा", "বাবা", "बाबा", "वडील", "अप्पा", "அப்பா", "అప్ప", "నాన్న", "ବାପା", "પપ્પા", "પિતા", "બાપુ"],
  sibling: ["brother", "sister", "bhai", "bhaiya", "behen", "bahan", "didi", "भाई", "भैया", "बहन", "दीदी", "ভাই", "বোন", "দিদি", "भाऊ", "बहीण", "அண்ணன்", "தம்பி", "அக்கா", "தங்கை", "అన్న", "తమ్ముడు", "అక్క", "చెల్లి", "ଭାଇ", "ଭଉଣୀ", "ભાઈ", "બહેન"],
  grandparent: ["grandfather", "grandmother", "grandpa", "grandma", "dada", "dadi", "nana", "nani", "दादा", "दादी", "नाना", "नानी", "ঠাকুরদা", "ঠাকুমা", "দাদু", "দিদিমা", "आजोबा", "आजी", "தாத்தா", "பாட்டி", "తాత", "అమ్మమ్మ", "నానమ్మ", "ଜେଜେ", "ଆଈ", "દાદા", "દાદી", "નાના", "નાની"],
  child: ["son", "daughter", "beta", "beti", "बेटा", "बेटी", "ছেলে", "মেয়ে", "मुलगा", "मुलगी", "மகன்", "மகள்", "కొడుకు", "కూతురు", "ପୁଅ", "ଝିଅ", "દીકરો", "દીકરી"],
};

/** "Who?" for an illness in the family, read from the words. Empty when nobody is named. */
export function parseRelations(text: string): FamilyRelation[] {
  const out: FamilyRelation[] = [];
  for (const k of ["mother", "father", "sibling", "grandparent", "child"] as const) if (hasWord(text, RELATION_WORDS[k])) out.push(k);
  if (out.length === 0 && hasWord(text, ["parents", "माता पिता", "माँ बाप", "मां बाप", "mummy papa", "maa baap"])) out.push("mother", "father");
  return out;
}

const REACTION_WORDS: Record<Exclude<Reaction, "other">, readonly string[]> = {
  rash: ["rash", "rashes", "itching", "itch", "hives", "red spots", "khujli", "daane", "chakatte", "खुजली", "दाने", "चकत्ते", "লাল", "চুলকানি", "পুরো গায়ে", "खाज", "पुरळ", "அரிப்பு", "தடிப்பு", "దురద", "దద్దుర్లు", "କୁଣ୍ଡେଇ", "ચકામા", "ખંજવાળ"],
  swelling: ["swelling", "swollen", "sujan", "soojan", "सूजन", "फूल गया", "ফোলা", "सूज", "வீக்கம்", "వాపు", "ଫୁଲା", "સોજો"],
  breathing: ["breath", "breathing", "breathless", "saans", "sans", "साँस", "सांस", "দম", "শ্বাস", "श्वास", "மூச்சு", "ఊపిరి", "ଶ୍ୱାସ", "શ્વાસ"],
  vomiting: ["vomit", "vomiting", "ulti", "उल्टी", "জ্বমি", "বমি", "उलटी", "வாந்தி", "వాంతి", "ବାନ୍ତି", "ઉલટી"],
};

/** "What happened?" after a reaction, read from the words. Empty when no reaction is named. */
export function parseReactions(text: string): Reaction[] {
  const out: Reaction[] = [];
  for (const k of ["rash", "swelling", "breathing", "vomiting"] as const) if (hasWord(text, REACTION_WORDS[k])) out.push(k);
  return out;
}

const HEDGES = [
  "maybe", "may be", "i think", "probably", "perhaps", "possibly", "not sure", "shayad", "lagta hai", "lagta h", "sayad",
  "शायद", "लगता है", "लगता", "হয়তো", "মনে হয়", "बहुतेक", "कदाचित", "वाटतं", "இருக்கலாம்", "நினைக்கிறேன்", "కావచ్చు", "అనుకుంటా",
  "ବୋଧହୁଏ", "କଦାଚିତ", "કદાચ", "લાગે છે",
];

/** True if the answer sounds unsure ("shayad", "I think"), so its items get "Please check". */
export function soundsUnsure(text: string): boolean {
  return hasWord(text, HEDGES);
}

const NEGATIONS = ["no", "not", "nahi", "nahin", "nhi", "नहीं", "नही", "না", "নেই", "नाही", "இல்லை", "లేదు", "ନାହିଁ", "નથી", "ના"];

/**
 * True if a "no" sits right next to the quoted words ("sugar nahi hai",
 * "not BP"): the AI may have listed something the person denied. The item is
 * kept but marked unsure, and the read-back lets them remove it.
 */
/**
 * Codes the person named and did not deny: "sugar nahi hai, bas BP hai" gives
 * only BP. Used when no AI is available, and to stop an answer that names an
 * illness from being saved as "none".
 */
export function affirmedCodes(text: string, list: readonly LexEntry[]): string[] {
  return findHits(text, list)
    .filter((h) => !negatedNear(text, h.word))
    .map((h) => h.code);
}

export function negatedNear(transcript: string, quote: string): boolean {
  const t = normalize(transcript);
  const q = normalize(quote);
  if (!q) return false;
  const at = t.indexOf(q);
  if (at < 0) return false;
  // Only the word right before and right after: "BP hai, sugar nahi" must not mark BP.
  const before = t.slice(0, at).split(" ").filter(Boolean).slice(-1);
  const after = t.slice(at + q.length).split(" ").filter(Boolean).slice(0, 1);
  const inside = q.split(" ");
  const negs = new Set(NEGATIONS.map(normalize));
  return [...before, ...after, ...inside].some((w) => negs.has(w));
}
