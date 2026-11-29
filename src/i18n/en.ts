/**
 * English source strings. Every other language is generated from these by
 * scripts/translate-strings.ts and stored in src/i18n/locales/.
 *
 * Keys starting with "say." are spoken aloud in the read-back. They are short
 * fragments joined by src/lib/readback.ts. Words in {braces} are filled in by
 * the app and must survive translation unchanged.
 */
export const en = {
  // First launch
  chooseLanguage: "Choose your language",
  languageHint: "The app will speak to you in this language",

  // Home
  greeting: "Hello, {name}",
  handToDoctor: "Hand the phone to the doctor",
  "tab.home": "Home",
  "tab.medicines": "Medicines",
  "tab.visits": "Visits",
  "tab.doctor": "Doctor card",
  speak: "Speak",
  pressToSpeak: "Press and speak · 20 seconds",
  whoIsItFor: "Say who is speaking, and who it is for: \"I am the doctor, this is for her mother\"",
  todayMedicines: "Today's medicines",
  showDoctor: "Show the doctor",
  pastVisits: "Past visits",
  trySample: "Play a sample consultation",
  sampleMode: "Sample mode",
  sampleBanner: "Sample mode: no API key is set, so the app plays a recorded sample consultation.",
  sampleShort: "Sample mode · plays a recorded visit",
  playingSample: "Playing a sample consultation…",
  language: "Language",
  clearData: "Delete all data on this device",
  keyNotSet: "API key not set. Live speech is off; the sample still works.",
  rateLimited: "Too many requests right now. Please wait a minute.",
  budgetUsed: "Today's limit for live speech is used up. You can still play the sample.",
  noMicSupport: "This browser can't record audio. Try Chrome or Safari.",

  // Listening
  listening: "Listening…",
  listeningSteps: "First say who is speaking. Then what is wrong, which medicines, and what to do next.",
  done: "Done",
  micBlocked: "The microphone is blocked. Allow it in your browser settings and try again.",

  // Processing
  understanding: "Understanding…",

  // Trouble hearing
  couldNotHear: "I couldn't hear that clearly",
  holdCloser: "Hold the phone closer and say it again",
  notConsultation: "That didn't sound like a doctor's plan",
  notConsultationHint: "Please say what is wrong, which medicines to take, and what to do next.",
  tryAgain: "Try again",
  somethingWrong: "Something went wrong. Please try again.",
  creditsUsed: "Live speech is out of credits. The sample still works.",
  offline: "No internet connection. Check it and try again.",

  // Prescription photo
  photoTitle: "Take a photo of the prescription",
  photoHint: "Medicine names are read from the paper, so they are spelled right.",
  takePhoto: "Take photo",
  skipPhoto: "Skip",
  useSamplePhoto: "Use the sample prescription",
  usePhotoOnly: "Continue with a photo only",
  photoUnreadable: "Couldn't read any medicines on this photo. Try a clearer photo.",
  showPrescription: "Show the prescription",

  // Confirm
  isThisRight: "Is this right?",
  hearAgain: "Hear it again",
  problem: "Problem",
  medicines: "Medicines",
  nextStep: "Next step",
  yesCorrect: "Yes, correct",
  tapOrSayYes: "Tap or say yes",
  noFix: "No, fix it by speaking",
  pleaseCheck: "Please check",
  notSaid: "not said",
  namesNotChecked: "Medicine names not checked against a prescription photo",
  namesFromPhotoOnly: "Some names were read only from the photo. Please check them against the paper.",
  nothingSaved: "Nothing is saved until you say yes",

  // Fixing by voice
  whatToChange: "What should I change? Say it now.",
  sayYesOrNo: "Say yes, or say what to change",
  speakNow: "Tap and speak",
  fixNeedsKey: "Fixing by voice needs an API key. This sample uses a recorded reply.",
  simulatedReply: "Simulated reply",

  // Summary
  forSomeone: "For {who}",
  medicineCount: "{n} medicines",
  medicineOne: "1 medicine",
  courseDay: "Day {n} of {total}",
  saved: "Saved",
  doctorSaid: "Doctor said",
  patientSaid: "Patient said",
  playRecording: "Play the recording",
  daysLeft: "{n} days left",
  courseDone: "Course finished",
  noEndDate: "No end date said",
  home: "Home",
  back: "Back",

  // Today
  nextDose: "Next medicine",
  taken: "Taken",
  hearIt: "Hear it",
  allDoneToday: "All of today's medicines are taken",
  noMedicines: "No medicines yet",
  laterToday: "Later today",
  noMoreToday: "No more medicines today",
  tomorrow: "Tomorrow",

  // Patient details (for the doctor card)
  patientDetails: "Patient details",
  patientDetailsHint: "Shown to the doctor on the doctor card. Kept only on this phone.",
  patientName: "Name",
  patientAge: "Age in years",
  patientSex: "Sex",
  "sex.F": "Female",
  "sex.M": "Male",
  "sex.other": "Other",
  saveDetails: "Save details",

  // Family
  family: "Family",
  whoIsThisFor: "Who is this visit for?",
  forPerson: "For {name}",
  addPerson: "Add someone",
  addShort: "Add",
  editPerson: "Edit details",
  relationLabel: "Relation",
  languageLabel: "Language they understand",
  languageYou: "Language you understand",
  "relation.self": "Me",
  "relation.mother": "Mother",
  "relation.father": "Father",
  "relation.spouse": "Husband or wife",
  "relation.son": "Son",
  "relation.daughter": "Daughter",
  "relation.grandparent": "Grandparent",
  "relation.grandchild": "Grandchild",
  "relation.sibling": "Brother or sister",
  "relation.inlaw": "In-law",
  "relation.other": "Other",
  yearsOld: "{n} years",
  removePerson: "Remove this person",
  removePersonConfirm: "Tap again to remove {name} and their visits",
  removeSampleFamily: "Remove the sample family",
  settingsTitle: "Settings",
  appLanguage: "Language of the screens",

  // Onboarding
  "onb.welcome": "Your family's health card, by voice",
  "onb.welcomeHint": "The doctor speaks once. You hear it in your language. The next doctor reads it in English.",
  "onb.start": "Set up my family",
  "onb.sample": "Try with a sample family",
  "onb.pickLanguage": "Which language should the app use?",
  "onb.you": "About you",
  "onb.youHint": "Only your name is needed. It stays on this phone.",
  "onb.family": "Whose health do you look after?",
  "onb.familyHint": "Add parents, children or anyone else. Each person gets their own card. You can add more later.",
  "onb.justMe": "Just me for now",
  "onb.addAnother": "Add another person",
  "onb.cancel": "Cancel",
  "onb.next": "Next",
  "onb.finish": "Open my health card",
  "onb.privacy": "No account and no password. Your family's details stay on this phone.",
  "onb.step": "Step {n} of {total}",

  // Past visits
  noVisits: "No visits yet. Press the big button after your next consultation.",

  // Display words
  "timing.morning": "Morning",
  "timing.afternoon": "Afternoon",
  "timing.evening": "Evening",
  "timing.night": "Night",
  "food.before_food": "Before food",
  "food.after_food": "After food",
  "food.with_food": "With food",
  "food.empty_stomach": "Empty stomach",
  days: "{n} days",
  dayOne: "1 day",

  // Spoken read-back fragments
  "say.problem": "You have {problem}.",
  "say.medicine": "Take {details}.",
  "say.when.morning": "in the morning",
  "say.when.afternoon": "in the afternoon",
  "say.when.evening": "in the evening",
  "say.when.night": "at night",
  "say.and": "and",
  "say.food.before_food": "before food",
  "say.food.after_food": "after food",
  "say.food.with_food": "with food",
  "say.food.empty_stomach": "on an empty stomach",
  "say.days": "for {n} days",
  "say.dayOne": "for 1 day",
  "say.unit.mg": "milligrams",
  "say.unit.mcg": "micrograms",
  "say.unit.g": "grams",
  "say.unit.ml": "millilitres",
  "say.unit.iu": "units",
  "say.unit.tab": "tablets",
  "say.unit.cap": "capsules",
  "say.strengthMissing": "strength not said",
  "say.timingMissing": "time not said",
  "say.daysMissing": "number of days not said",
  "say.nameUnclear": "The name {name} is not clear. Please check it with the doctor or chemist.",
  "say.namesUnchecked": "Please check the medicine names against the prescription.",
  "say.nextStep": "Next: {step}.",
  "say.noMedicines": "No medicines were said.",
  "say.isThisRight": "Is this right?",
  "say.reminder": "Time to take {name} {strength}.",
  "say.saved": "All done. You will be reminded when each medicine is due.",
  "say.whatToChange": "What should I change?",
  "say.notConsultation": "That didn't sound like a doctor's plan. Please say what is wrong, which medicines to take, and what to do next.",
  "say.couldNotHear": "I couldn't hear that clearly. Please hold the phone closer and say it again.",
} as const;

export type StringKey = keyof typeof en;
export type Strings = Record<StringKey, string>;
