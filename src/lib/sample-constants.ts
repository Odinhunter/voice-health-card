import type { LanguageCode } from "./languages";

/** Fixed facts of the made-up sample consultation. */
export const SAMPLE_PATIENT = { name: "Sunita Sharma", age: 58, sex: "F" as const, language: "hi-IN" as LanguageCode };

/** What the doctor says in the sample recording (Hindi mixed with English). */
export const SAMPLE_DOCTOR_TEXT =
  "मैं डॉक्टर हूँ। इनको high blood pressure और sugar है। Amlodipine 5 mg रात को, 30 दिन। " +
  "Metformin 500 mg सुबह और रात, खाने के बाद, 30 दिन। एक महीने बाद sugar test करवाकर दिखाइए।";

export const SAMPLE_DOCTOR_AUDIO = "/sample/doctor.mp3";

export const SAMPLE_PROBLEM = "High blood pressure and diabetes";
export const SAMPLE_NEXT_STEP = "Get a sugar test and come back in a month";
