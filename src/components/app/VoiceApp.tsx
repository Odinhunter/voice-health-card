"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { t, type StringKey } from "@/i18n";
import { player } from "@/lib/audio/player";
import { Recorder, recordingSupported, type RecordingResult } from "@/lib/audio/recorder";
import {
  ApiError,
  extract,
  fetchLiveAvailable,
  readPrescription,
  revise,
  speech,
  transcribe,
  type TranscribeResult,
} from "@/lib/client/api";
import { prepareImage } from "@/lib/client/image";
import { mergePhoto, planFromPhoto } from "@/lib/prescription";
import * as db from "@/lib/client/db";
import { wordCount } from "@/lib/format";
import { languageInfo, type LanguageCode } from "@/lib/languages";
import { readbackText, reminderText } from "@/lib/readback";
import {
  SAMPLE_DOCTOR_AUDIO,
  SAMPLE_DOCTOR_TEXT,
  SAMPLE_PRESCRIPTION_IMAGE,
  SAMPLE_REPLY_AUDIO,
  SAMPLE_PATIENT,
  sampleEarlierVisit,
  samplePlan,
  samplePlanCorrected,
} from "@/lib/sample";
import sampleAudio from "@/lib/sample-audio.json";
import type { Dose } from "@/lib/schedule";
import { DEFAULT_SETTINGS, type DoseTaken, type Draft, type Patient, type Settings, type Visit } from "@/lib/types";
import styles from "./app.module.css";
import { Icon } from "./ui";
import { ConfirmView } from "./views/ConfirmView";
import { DoctorCardView } from "./views/DoctorCardView";
import { FixView } from "./views/FixView";
import { PatientView } from "./views/PatientView";
import { PhotoView } from "./views/PhotoView";
import { HistoryView } from "./views/HistoryView";
import { HomeView } from "./views/HomeView";
import { LanguageView } from "./views/LanguageView";
import { ListeningView, SampleListeningView } from "./views/ListeningView";
import { ProblemView, ProcessingView, RetryView } from "./views/StatusViews";
import { SummaryView } from "./views/SummaryView";
import { TodayView } from "./views/TodayView";

/** Why we ask again: we could not hear it, or we heard it but it was not a doctor's plan. */
type RetryReason = "unheard" | "notConsultation";

type View =
  | { name: "loading" }
  | { name: "language" }
  | { name: "home" }
  | { name: "listening"; maxSec: number; instruction: StringKey }
  | { name: "sampleListening" }
  | { name: "processing" }
  | { name: "retry"; attempts: number; reason: RetryReason }
  | { name: "problem"; message: StringKey; canRetry: boolean }
  | { name: "confirm"; draft: Draft }
  | { name: "fix"; draft: Draft }
  | { name: "photo"; sample: boolean; photoOnly: boolean }
  | { name: "summary"; visitId: string; justSaved: boolean }
  | { name: "history" }
  | { name: "today" }
  | { name: "doctor" }
  | { name: "patient" };

// The consultation: up to 30 s, stops after 5 s of silence.
const CONSULT = { maxSec: 30, silenceSec: 5 };
// A spoken answer to "Is this right?": shorter.
const ANSWER = { maxSec: 15, silenceSec: 3 };
const sampleFiles = (sampleAudio as { files: Record<string, string> }).files;
const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function VoiceApp() {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [visits, setVisits] = useState<Visit[]>([]);
  const [taken, setTaken] = useState<DoseTaken[]>([]);
  const [live, setLive] = useState(false);
  const [view, setView] = useState<View>({ name: "loading" });
  const [level, setLevel] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [speaking, setSpeaking] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const recorder = useRef<Recorder | null>(null);
  // What to do with the recording once it stops (consultation or answer).
  const onRecorded = useRef<((result: RecordingResult) => void) | null>(null);
  // The consultation recording, transcribing in the background while the photo is taken.
  const pending = useRef<{ heard: Promise<TranscribeResult>; wav: Blob } | null>(null);
  const attempts = useRef(0);
  const viewRef = useRef<View>(view);
  useEffect(() => {
    viewRef.current = view;
  }, [view]);
  // Async steps check this before moving on, in case the user has left the screen.
  const currentView = () => viewRef.current.name;

  const lang: LanguageCode = settings.language ?? "en-IN";

  // Load what this device remembers, and whether live speech is available.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [s, v, d, isLive] = await Promise.all([db.loadSettings(), db.loadVisits(), db.loadDoses(), fetchLiveAvailable()]);
      if (cancelled) return;
      setSettings(s);
      setVisits(v);
      setTaken(d);
      setLive(isLive);
      setView(s.language ? { name: "home" } : { name: "language" });
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Keep "now" fresh so the next dose updates while the app is open.
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  // Stop the microphone and any speech if the app unmounts.
  useEffect(() => () => {
    recorder.current?.cancel();
    player.stop();
  }, []);

  /**
   * Speaks a sentence: the bundled recording if the sample has one, otherwise
   * Sarvam (live mode only). Speech is a bonus; the text is always on screen.
   */
  const say = useCallback(
    async (text: string, language: LanguageCode = lang) => {
      const bundled = sampleFiles[`${language}|${text}`];
      setSpeaking(true);
      try {
        if (bundled) await player.play(bundled);
        else if (live) await player.play(await speech(text, language));
      } catch {
        // Ignore: speaking failed, the screen still shows everything.
      } finally {
        setSpeaking(false);
      }
    },
    [lang, live],
  );

  const goHome = useCallback(() => {
    recorder.current?.cancel();
    recorder.current = null;
    pending.current = null;
    player.stop();
    setView({ name: "home" });
  }, []);

  const showProblem = useCallback(
    (err: unknown) => {
      const code = err instanceof ApiError ? err.code : "upstream_error";
      if (code === "key_not_set") {
        setLive(false);
        setNotice(t(lang, "keyNotSet"));
        setView({ name: "home" });
        return;
      }
      const message: StringKey =
        code === "rate_limited" ? "rateLimited" : code === "budget_exhausted" ? "budgetUsed" : "somethingWrong";
      setView({ name: "problem", message, canRetry: code !== "budget_exhausted" });
    },
    [lang],
  );

  const askAgain = useCallback(
    (reason: RetryReason) => {
      attempts.current += 1;
      setView({ name: "retry", attempts: attempts.current, reason });
      void say(t(lang, reason === "unheard" ? "say.couldNotHear" : "say.notConsultation"));
    },
    [lang, say],
  );
  const couldNotHear = useCallback(() => askAgain("unheard"), [askAgain]);

  const showConfirm = useCallback(
    (draft: Draft) => {
      setView({ name: "confirm", draft });
      void say(readbackText(draft.plan, lang));
    },
    [lang, say],
  );

  // ----- Recording -----

  const stopRecording = useCallback(async () => {
    const rec = recorder.current;
    if (!rec) return;
    recorder.current = null;
    const result = await rec.stop();
    const handle = onRecorded.current;
    onRecorded.current = null;
    handle?.(result);
  }, []);

  const beginRecording = useCallback(
    async (limits: { maxSec: number; silenceSec: number }, instruction: StringKey, handle: (r: RecordingResult) => void) => {
      if (!recordingSupported()) {
        setView({ name: "problem", message: "noMicSupport", canRetry: false });
        return;
      }
      player.stop(); // never record while the app is speaking
      const rec = new Recorder();
      recorder.current = rec;
      onRecorded.current = handle;
      setLevel(0);
      setElapsed(0);
      setView({ name: "listening", maxSec: limits.maxSec, instruction });
      try {
        await rec.start({
          ...limits,
          onLevel: (l, e) => {
            setLevel(l);
            setElapsed(e);
          },
          onAutoStop: () => void stopRecording(),
        });
      } catch {
        recorder.current = null;
        onRecorded.current = null;
        setView({ name: "problem", message: "micBlocked", canRetry: true });
      }
    },
    [stopRecording],
  );

  /**
   * After speaking: start transcribing straight away, and ask for the
   * prescription photo while that runs.
   */
  const handleConsultation = useCallback(
    (result: RecordingResult) => {
      if (!result.speechDetected || result.durationSec < 1) return couldNotHear();
      const heard = transcribe(result.wav);
      heard.catch(() => undefined); // handled when awaited
      pending.current = { heard, wav: result.wav };
      setView({ name: "photo", sample: false, photoOnly: false });
    },
    [couldNotHear],
  );

  /**
   * Builds the plan from speech, the photo, or both. The photo's medicine names
   * are matched against what was said (src/lib/prescription.ts).
   */
  const finishWithPhoto = useCallback(
    async (file: File | null) => {
      const spoken = pending.current;
      pending.current = null;
      setView({ name: "processing" });
      try {
        // Read the photo in parallel. If reading fails, carry on with speech alone.
        const photoTask = file
          ? prepareImage(file).then(async (jpeg) => ({ jpeg, reading: await readPrescription(jpeg) }))
          : Promise.resolve(null);
        const photo = spoken ? photoTask.catch(() => null) : photoTask;
        const newId = () => crypto.randomUUID();

        if (!spoken) {
          const result = await photo;
          if (currentView() !== "processing") return;
          if (!result || result.reading.medicines.length === 0) {
            setView({ name: "problem", message: "photoUnreadable", canRetry: false });
            return;
          }
          attempts.current = 0;
          showConfirm({
            plan: planFromPhoto(result.reading.medicines, result.reading.diagnosis, newId),
            transcript: "",
            english: "",
            audio: null,
            photo: result.jpeg,
            createdAt: Date.now(),
            sample: false,
          });
          return;
        }

        const heard = await spoken.heard;
        if (currentView() !== "processing") return;
        if (wordCount(heard.transcript) < 3) return couldNotHear();
        const [extracted, result] = await Promise.all([
          extract({ transcript: heard.transcript, english: heard.english, language: lang }),
          photo,
        ]);
        if (currentView() !== "processing") return;
        const { plan, isConsultation } = extracted;
        if (!isConsultation || (plan.medicines.length === 0 && !plan.problem)) return askAgain("notConsultation");
        attempts.current = 0;
        showConfirm({
          plan: result ? mergePhoto(plan, result.reading.medicines, newId) : plan,
          transcript: heard.transcript,
          english: heard.english,
          audio: spoken.wav,
          photo: result?.jpeg ?? null,
          createdAt: Date.now(),
          sample: false,
        });
      } catch (err) {
        showProblem(err);
      }
    },
    [askAgain, couldNotHear, lang, showConfirm, showProblem],
  );

  const startConsultation = useCallback(
    () => beginRecording(CONSULT, "listeningSteps", handleConsultation),
    [beginRecording, handleConsultation],
  );

  // ----- Confirm, by voice -----

  const askWhatToChange = useCallback(
    (draft: Draft) => {
      setView({ name: "fix", draft });
      void say(t(lang, "say.whatToChange"));
    },
    [lang, say],
  );

  // Declared below; referenced here through a ref to avoid a dependency cycle.
  const confirmRef = useRef<(draft: Draft) => void>(() => undefined);

  /** Handles a spoken "yes", "no" or correction. Only the mentioned field changes. */
  const handleAnswer = useCallback(
    async (draft: Draft, result: RecordingResult) => {
      const backToConfirm = () => {
        setView({ name: "confirm", draft });
        void say(t(lang, "say.couldNotHear"));
      };
      if (!result.speechDetected || result.durationSec < 0.5) return backToConfirm();
      setView({ name: "processing" });
      try {
        const heard = await transcribe(result.wav);
        if (currentView() !== "processing") return;
        if (!heard.transcript.trim()) return backToConfirm();
        const answer = await revise({ plan: draft.plan, reply: heard.transcript, replyEnglish: heard.english, language: lang });
        if (currentView() !== "processing") return;
        if (answer.intent === "confirm") confirmRef.current(draft);
        else if (answer.intent === "change") showConfirm({ ...draft, plan: answer.plan });
        else if (answer.intent === "reject") askWhatToChange(draft);
        else backToConfirm();
      } catch (err) {
        showProblem(err);
      }
    },
    [askWhatToChange, lang, say, showConfirm, showProblem],
  );

  const startAnswer = useCallback(
    (draft: Draft, instruction: StringKey) => {
      player.unlock();
      void beginRecording(ANSWER, instruction, (r) => void handleAnswer(draft, r));
    },
    [beginRecording, handleAnswer],
  );

  /** Sample mode: play the recorded patient reply, then read back the corrected plan. */
  const simulateCorrection = useCallback(
    async (draft: Draft) => {
      player.unlock();
      setView({ name: "sampleListening" });
      await player.play(SAMPLE_REPLY_AUDIO);
      if (currentView() !== "sampleListening") return;
      showConfirm({ ...draft, plan: samplePlanCorrected(lang) });
    },
    [lang, showConfirm],
  );

  // ----- Sample consultation -----

  const startSample = useCallback(async () => {
    attempts.current = 0;
    setView({ name: "sampleListening" });
    await player.play(SAMPLE_DOCTOR_AUDIO);
    if (currentView() !== "sampleListening") return;
    setView({ name: "photo", sample: true, photoOnly: false });
  }, []);

  /** Sample mode: "read" the bundled sample prescription, then read back. */
  const finishSample = useCallback(async () => {
    setView({ name: "processing" });
    await delay(1200);
    if (currentView() !== "processing") return;
    showConfirm({
      plan: samplePlan(lang),
      transcript: SAMPLE_DOCTOR_TEXT,
      english: "",
      audio: null,
      photo: null,
      createdAt: Date.now(),
      sample: true,
    });
  }, [lang, showConfirm]);

  // ----- Taps -----

  const onMic = useCallback(() => {
    // Must run inside the tap, before any await, so iPhone allows sound later.
    player.unlock();
    setNotice(null);
    if (live) void startConsultation();
    else void startSample();
  }, [live, startConsultation, startSample]);

  const onSample = useCallback(() => {
    player.unlock();
    void startSample();
  }, [startSample]);

  const onConfirmYes = useCallback(
    async (draft: Draft) => {
      player.stop();
      const visit: Visit = {
        id: crypto.randomUUID(),
        createdAt: draft.createdAt,
        plan: draft.plan,
        transcript: draft.transcript,
        english: draft.english,
        language: lang,
        audio: draft.audio ? await draft.audio.arrayBuffer() : null,
        audioType: draft.audio?.type ?? null,
        audioUrl: draft.sample ? SAMPLE_DOCTOR_AUDIO : undefined,
        photo: draft.photo ? await draft.photo.arrayBuffer() : null,
        photoType: draft.photo?.type ?? null,
        photoUrl: draft.sample ? SAMPLE_PRESCRIPTION_IMAGE : undefined,
        sample: draft.sample,
      };
      await db.saveVisit(visit);
      setVisits((v) => [visit, ...v]);
      setView({ name: "summary", visitId: visit.id, justSaved: true });
      void player.chime().then(() => say(t(lang, "say.saved")));
    },
    [lang, say],
  );
  useEffect(() => {
    confirmRef.current = (draft) => void onConfirmYes(draft);
  }, [onConfirmYes]);

  const onPickLanguage = useCallback(
    async (code: LanguageCode) => {
      const next: Settings = { ...settings, language: code };
      // In sample mode, add one earlier visit so history and reminders aren't empty.
      if (!live && !next.seeded) {
        const earlier = sampleEarlierVisit(Date.now());
        await db.saveVisit(earlier);
        setVisits((v) => (v.some((x) => x.id === earlier.id) ? v : [...v, earlier]));
        next.seeded = true;
        // The made-up sample patient, only if no real details were typed in.
        if (!next.patient) next.patient = { name: SAMPLE_PATIENT.name, age: SAMPLE_PATIENT.age, sex: SAMPLE_PATIENT.sex };
      }
      await db.saveSettings(next);
      setSettings(next);
      setView({ name: "home" });
    },
    [live, settings],
  );

  const onClearData = useCallback(async () => {
    await db.clearAll();
    setVisits([]);
    setTaken([]);
    setSettings(DEFAULT_SETTINGS);
    setView({ name: "language" });
  }, []);

  const onSavePatient = useCallback(
    async (patient: Patient) => {
      const next: Settings = { ...settings, patient };
      await db.saveSettings(next);
      setSettings(next);
      setView({ name: "doctor" });
    },
    [settings],
  );

  const onTaken = useCallback(async (dose: Dose) => {
    const record = { key: dose.key, takenAt: Date.now() };
    await db.saveDose(record);
    setTaken((d) => [...d.filter((x) => x.key !== dose.key), record]);
  }, []);

  const playVisitRecording = (visit: Visit) => {
    player.unlock();
    if (visit.audio && visit.audioType) void player.play(new Blob([visit.audio], { type: visit.audioType }));
    else if (visit.audioUrl) void player.play(visit.audioUrl);
  };

  // ----- Render -----

  const showBack = !["loading", "home", "listening", "sampleListening", "processing"].includes(view.name)
    && !(view.name === "language" && !settings.language);

  let content: React.ReactNode = null;
  switch (view.name) {
    case "loading":
      content = <p className="app-loading">…</p>;
      break;
    case "language":
      content = (
        <LanguageView
          current={settings.language}
          onPick={(c) => void onPickLanguage(c)}
          onClearData={settings.language ? () => void onClearData() : undefined}
        />
      );
      break;
    case "home":
      content = (
        <HomeView
          lang={lang}
          live={live}
          notice={notice}
          onMic={onMic}
          onSample={onSample}
          onToday={() => setView({ name: "today" })}
          onHistory={() => setView({ name: "history" })}
          onDoctor={() => setView({ name: "doctor" })}
        />
      );
      break;
    case "listening":
      content = (
        <ListeningView
          lang={lang}
          level={level}
          elapsed={elapsed}
          maxSec={view.maxSec}
          instruction={view.instruction}
          onDone={() => void stopRecording()}
        />
      );
      break;
    case "sampleListening":
      content = <SampleListeningView lang={lang} onSkip={() => player.stop()} />;
      break;
    case "processing":
      content = <ProcessingView lang={lang} />;
      break;
    case "retry":
      content = (
        <RetryView
          lang={lang}
          attempts={view.attempts}
          reason={view.reason}
          onRetry={onMic}
          onHome={goHome}
          onPhotoOnly={
            live
              ? () => {
                  pending.current = null;
                  setView({ name: "photo", sample: false, photoOnly: true });
                }
              : null
          }
        />
      );
      break;
    case "problem":
      content = <ProblemView lang={lang} message={view.message} canRetry={view.canRetry} onRetry={onMic} onHome={goHome} />;
      break;
    case "confirm": {
      const draft = view.draft;
      content = (
        <ConfirmView
          lang={lang}
          draft={draft}
          speaking={speaking}
          onHearAgain={() => void say(readbackText(draft.plan, lang))}
          onYes={() => void onConfirmYes(draft)}
          onNo={() => askWhatToChange(draft)}
          onVoiceAnswer={live && !draft.sample ? () => startAnswer(draft, "sayYesOrNo") : null}
        />
      );
      break;
    }
    case "photo":
      content = (
        <PhotoView
          lang={lang}
          sample={view.sample}
          photoOnly={view.photoOnly}
          onPhoto={(file) => void finishWithPhoto(file)}
          onSkip={() => void finishWithPhoto(null)}
          onUseSample={() => void finishSample()}
        />
      );
      break;
    case "fix": {
      const draft = view.draft;
      content = (
        <FixView
          lang={lang}
          sample={draft.sample || !live}
          onSpeak={() => startAnswer(draft, "whatToChange")}
          onSimulate={() => void simulateCorrection(draft)}
        />
      );
      break;
    }
    case "summary": {
      const visit = visits.find((v) => v.id === view.visitId);
      content = visit ? (
        <SummaryView
          lang={lang}
          visit={visit}
          justSaved={view.justSaved}
          now={now}
          onPlayRecording={visit.audio || visit.audioUrl ? () => playVisitRecording(visit) : null}
          onToday={() => setView({ name: "today" })}
        />
      ) : null;
      break;
    }
    case "history":
      content = <HistoryView lang={lang} visits={visits} onOpen={(id) => setView({ name: "summary", visitId: id, justSaved: false })} />;
      break;
    case "doctor":
      content = (
        <DoctorCardView
          patient={settings.patient}
          language={lang}
          visits={visits}
          now={now}
          onPlay={playVisitRecording}
          onEditPatient={() => setView({ name: "patient" })}
        />
      );
      break;
    case "patient":
      content = <PatientView lang={lang} patient={settings.patient} onSave={(p) => void onSavePatient(p)} />;
      break;
    case "today":
      content = (
        <TodayView
          lang={lang}
          visits={visits}
          taken={taken}
          meals={settings.meals}
          now={now}
          onHear={(dose) => {
            player.unlock();
            void say(reminderText(dose.medicine, lang));
          }}
          onTaken={(dose) => void onTaken(dose)}
        />
      );
      break;
  }

  const dark = view.name === "listening" || view.name === "sampleListening";
  return (
    <div className={`${styles.app} ${dark ? styles.dark : ""}`} lang={lang.slice(0, 2)}>
      <header className={styles.top}>
        {showBack && (
          <button
            type="button"
            className={styles.iconBtn}
            // From "what should I change?" go back to the read-back, not home.
            onClick={
              view.name === "fix"
                ? () => setView({ name: "confirm", draft: view.draft })
                : view.name === "patient"
                  ? () => setView({ name: "doctor" })
                  : goHome
            }
            aria-label={t(lang, "back")}
          >
            <Icon name="back" size={20} />
          </button>
        )}
        <h1 className={styles.topTitle}>Voice Health Card</h1>
        {settings.language && view.name === "home" && (
          <button type="button" className={styles.iconBtn} onClick={() => setView({ name: "language" })}>
            <Icon name="globe" size={18} />
            <span lang={lang.slice(0, 2)}>{languageInfo(lang).native}</span>
          </button>
        )}
      </header>
      {content}
    </div>
  );
}
