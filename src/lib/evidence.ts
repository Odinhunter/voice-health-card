/**
 * Checks that what the AI extracted is backed by what was actually said.
 *
 * The AI must return, for every value, the exact words from the transcript it
 * relied on. Plain code then confirms those words are really in the transcript
 * and that they mention the value (the number, the time of day, food...). If
 * not, the value is dropped and shown as "not said". This turns "please don't
 * invent things" from a request to the AI into a rule it cannot get around.
 */

export function normalize(text: string): string {
  return toAsciiDigits(text.normalize("NFC"))
    .toLowerCase()
    .replace(/[\p{P}\p{S}]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Converts Indian-script digits (०-९, ০-৯, ୦-୯, ௦-௯, ౦-౯ ...) to 0-9. */
export function toAsciiDigits(text: string): string {
  const zeros = [0x0966, 0x09e6, 0x0a66, 0x0ae6, 0x0b66, 0x0be6, 0x0c66, 0x0ce6, 0x0d66];
  let out = "";
  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 0;
    const zero = zeros.find((z) => code >= z && code <= z + 9);
    out += zero === undefined ? ch : String(code - zero);
  }
  return out;
}

/** True if the quote appears, word for word, in any of the transcripts. */
export function quoteFound(quote: string | null | undefined, sources: readonly string[]): boolean {
  if (!quote) return false;
  const q = normalize(quote);
  if (q.length < 2) return false;
  return sources.some((s) => normalize(s).includes(q));
}

const EN_UNITS: Record<string, number> = {
  zero: 0, one: 1, a: 1, an: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
  ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17,
  eighteen: 18, nineteen: 19, half: 0.5,
};
const EN_TENS: Record<string, number> = {
  twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
};
const HI_NUMBERS: Record<string, number> = {
  एक: 1, दो: 2, तीन: 3, चार: 4, पांच: 5, पाँच: 5, छह: 6, छः: 6, सात: 7, आठ: 8, नौ: 9, दस: 10,
  पंद्रह: 15, बीस: 20, पच्चीस: 25, तीस: 30, चालीस: 40, पचास: 50, साठ: 60, नब्बे: 90, आधा: 0.5,
};
const GU_NUMBERS: Record<string, number> = {
  એક: 1, બે: 2, ત્રણ: 3, ચાર: 4, પાંચ: 5, છ: 6, સાત: 7, આઠ: 8, નવ: 9, દસ: 10,
  પંદર: 15, વીસ: 20, પચીસ: 25, ત્રીસ: 30, ચાળીસ: 40, પચાસ: 50, સાઠ: 60, અડધી: 0.5, અડધું: 0.5,
};
const HUNDRED = new Set(["hundred", "सौ", "સો"]);
const THOUSAND = new Set(["thousand", "हज़ार", "हजार", "હજાર"]);

/** Every number mentioned in the text, as digits or as English, Hindi or Gujarati words. */
export function numbersIn(text: string): number[] {
  const found: number[] = [];
  const norm = normalize(text);
  for (const m of norm.matchAll(/\d+(?:\.\d+)?/g)) found.push(Number(m[0]));
  // "0.5" loses its dot in normalize(); read decimals from the raw text too.
  for (const m of toAsciiDigits(text).matchAll(/\d+\.\d+/g)) found.push(Number(m[0]));

  let current: number | null = null;
  const flush = () => {
    if (current !== null) found.push(current);
    current = null;
  };
  for (const word of norm.split(" ")) {
    const unit = EN_UNITS[word] ?? HI_NUMBERS[word] ?? GU_NUMBERS[word];
    const ten = EN_TENS[word];
    if (unit !== undefined && word !== "a" && word !== "an") {
      current = (current ?? 0) + unit;
    } else if ((word === "a" || word === "an") && current === null) {
      current = 1;
    } else if (ten !== undefined) {
      current = (current ?? 0) + ten;
    } else if (HUNDRED.has(word)) {
      current = (current ?? 1) * 100;
    } else if (THOUSAND.has(word)) {
      current = (current ?? 1) * 1000;
    } else if (word === "and" && current !== null) {
      continue;
    } else {
      flush();
    }
  }
  flush();
  return found;
}

export function mentionsNumber(text: string, value: number): boolean {
  return numbersIn(text).some((n) => Math.abs(n - value) < 1e-9);
}

const hasAny = (text: string, words: readonly string[]) => {
  const norm = ` ${normalize(text)} `;
  return words.some((w) => norm.includes(` ${w} `) || (w.length > 3 && norm.includes(w)));
};

const WEEK_WORDS = ["week", "weeks", "हफ्ते", "हफ्ता", "हफ़्ते", "हफ़्ता", "सप्ताह", "અઠવાડિયું", "અઠવાડિયા", "અઠવાડિયે", "સપ્તાહ"];
const MONTH_WORDS = ["month", "months", "महीने", "महीना", "महीनों", "मास", "મહિનો", "મહિના", "મહિને"];

export function supportsDays(quote: string, days: number): boolean {
  if (mentionsNumber(quote, days)) return true;
  const nums = numbersIn(quote);
  if (hasAny(quote, WEEK_WORDS) && days % 7 === 0) {
    return days === 7 ? true : nums.includes(days / 7);
  }
  if (hasAny(quote, MONTH_WORDS) && (days % 30 === 0 || days === 31)) {
    return days <= 31 ? true : nums.includes(days / 30);
  }
  return false;
}

export function supportsStrength(quote: string, strength: string): boolean {
  const amount = strength.match(/\d+(?:\.\d+)?/)?.[0];
  return amount !== undefined && mentionsNumber(quote, Number(amount));
}

const TIMING_WORDS = [
  "morning", "afternoon", "noon", "evening", "night", "bedtime", "daily", "once", "twice", "thrice",
  "times", "od", "bd", "bid", "tds", "tid", "hs", "breakfast", "lunch", "dinner",
  "सुबह", "दोपहर", "शाम", "रात", "बार", "रोज", "रोज़", "सोते", "नाश्ते", "नाश्ता",
  // Gujarati
  "સવાર", "સવારે", "બપોર", "બપોરે", "સાંજ", "સાંજે", "રાત", "રાત્રે", "વાર", "રોજ", "દરરોજ", "નાસ્તો", "નાસ્તા",
];

export function supportsTiming(quote: string): boolean {
  return hasAny(quote, TIMING_WORDS) || /\b[01]\s*-\s*[01]\s*-\s*[01]\b/.test(toAsciiDigits(quote));
}

const FOOD_WORDS = [
  "food", "meal", "meals", "eat", "eating", "breakfast", "lunch", "dinner", "stomach", "khana", "khane",
  "खाना", "खाने", "भोजन", "नाश्ता", "नाश्ते", "पेट",
  // Gujarati
  "જમ્યા", "જમતા", "જમવા", "ખાધા", "ખાલી", "પેટ", "ભોજન", "નાસ્તો",
];

export function supportsFood(quote: string): boolean {
  return hasAny(quote, FOOD_WORDS);
}

// "Doctor" in every script the app speaks: Hindi and Marathi, Gujarati, Bengali, Tamil, Telugu, Odia.
const DOCTOR_WORDS = [
  "doctor", "dr", "डॉक्टर", "डाक्टर", "चिकित्सक", "ડૉક્ટર", "ડોક્ટર", "ডাক্তার", "டாக்டர்", "மருத்துவர்", "డాక్టర్", "ଡାକ୍ତର",
];

export function supportsDoctor(quote: string): boolean {
  return hasAny(quote, DOCTOR_WORDS);
}

/** Medicine names are kept in English letters, exactly as written. */
export function isLatinName(name: string): boolean {
  return /^[A-Za-z][A-Za-z0-9 .+\-/()]*$/.test(name.trim());
}

