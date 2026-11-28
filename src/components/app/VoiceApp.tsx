"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { t, type StringKey } from "@/i18n";
import { player } from "@/lib/audio/player";
import { Recorder, recordingSupported } from "@/lib/audio/recorder";
import { ApiError, extract, fetchLiveAvailable, speech, transcribe } from "@/lib/client/api";
import * as db from "@/lib/client/db";
import { wordCount } from "@/lib/format";
import { languageInfo, type LanguageCode } from "@/lib/languages";
import { readbackText, reminderText } from "@/lib/readback";
import { SAMPLE_DOCTOR_AUDIO, SAMPLE_DOCTOR_TEXT, sampleEarlierVisit, samplePlan } from "@/lib/sample";
import sampleAudio from "@/lib/sample-audio.json";
import type { Dose } from "@/lib/schedule";
import { DEFAULT_SETTINGS, type DoseTaken, type Draft, type Settings, type Visit } from "@/lib/types";
import styles from "./app.module.css";
import { Icon } from "./ui";
import { ConfirmView } from "./views/ConfirmView";
import { HistoryView } from "./views/HistoryView";
import { HomeView } from "./views/HomeView";
import { LanguageView } from "./views/LanguageView";
import { ListeningView, SampleListeningView } from "./views/ListeningView";
import { ProblemView, ProcessingView, RetryView } from "./views/StatusViews";
import { SummaryView } from "./views/SummaryView";
import { TodayView } from "./views/TodayView";

type View =
  | { name: "loading" }
  | { name: "language" }
  | { name: "home" }
  | { name: "listening" }
  | { name: "sampleListening" }
  | { name: "processing" }
  | { name: "retry"; attempts: number }
  | { name: "problem"; message: StringKey; canRetry: boolean }
  | { name: "confirm"; draft: Draft }
  | { name: "summary"; visitId: string; justSaved: boolean }
  | { name: "history" }
  | { name: "today" };

const MAX_SEC = 30;
const SILENCE_SEC = 5;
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

  const couldNotHear = useCallback(() => {
    attempts.current += 1;
    setView({ name: "retry", attempts: attempts.current });
    void say(t(lang, "say.couldNotHear"));
  }, [lang, say]);

  const showConfirm = useCallback(
    (draft: Draft) => {
      setView({ name: "confirm", draft });
      void say(readbackText(draft.plan, lang));
    },
    [lang, say],
  );

  // ----- Live recording -----

  const finishRecording = useCallback(async () => {
    const rec = recorder.current;
    if (!rec) return;
    recorder.current = null;
    const result = await rec.stop();
    if (!result.speechDetected || result.durationSec < 1) return couldNotHear();

    setView({ name: "processing" });
    try {
      const heard = await transcribe(result.wav);
      if (currentView() !== "processing") return;
      if (wordCount(heard.transcript) < 3) return couldNotHear();
      const { plan, isConsultation } = await extract({ transcript: heard.transcript, english: heard.english, language: lang });
      if (currentView() !== "processing") return;
      if (!isConsultation || (plan.medicines.length === 0 && !plan.problem)) return couldNotHear();
      attempts.current = 0;
      showConfirm({ plan, transcript: heard.transcript, english: heard.english, audio: result.wav, createdAt: Date.now(), sample: false });
    } catch (err) {
      showProblem(err);
    }
  }, [couldNotHear, lang, showConfirm, showProblem]);

  const startRecording = useCallback(async () => {
    if (!recordingSupported()) {
      setView({ name: "problem", message: "noMicSupport", canRetry: false });
      return;
    }
    player.stop();
    const rec = new Recorder();
    recorder.current = rec;
    setLevel(0);
    setElapsed(0);
    setView({ name: "listening" });
    try {
      await rec.start({
        maxSec: MAX_SEC,
        silenceSec: SILENCE_SEC,
        onLevel: (l, e) => {
          setLevel(l);
          setElapsed(e);
        },
        onAutoStop: () => void finishRecording(),
      });
    } catch {
      recorder.current = null;
      setView({ name: "problem", message: "micBlocked", canRetry: true });
    }
  }, [finishRecording]);

  // ----- Sample consultation -----

  const startSample = useCallback(async () => {
    attempts.current = 0;
    setView({ name: "sampleListening" });
    await player.play(SAMPLE_DOCTOR_AUDIO);
    if (currentView() !== "sampleListening") return;
    setView({ name: "processing" });
    await delay(1200);
    if (currentView() !== "processing") return;
    showConfirm({ plan: samplePlan(lang), transcript: SAMPLE_DOCTOR_TEXT, english: "", audio: null, createdAt: Date.now(), sample: true });
  }, [lang, showConfirm]);

  // ----- Taps -----

  const onMic = useCallback(() => {
    // Must run inside the tap, before any await, so iPhone allows sound later.
    player.unlock();
    setNotice(null);
    if (live) void startRecording();
    else void startSample();
  }, [live, startRecording, startSample]);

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
        sample: draft.sample,
      };
      await db.saveVisit(visit);
      setVisits((v) => [visit, ...v]);
      setView({ name: "summary", visitId: visit.id, justSaved: true });
      void say(t(lang, "say.saved"));
    },
    [lang, say],
  );

  const onPickLanguage = useCallback(
    async (code: LanguageCode) => {
      const next: Settings = { ...settings, language: code };
      // In sample mode, add one earlier visit so history and reminders aren't empty.
      if (!live && !next.seeded) {
        const earlier = sampleEarlierVisit(Date.now());
        await db.saveVisit(earlier);
        setVisits((v) => (v.some((x) => x.id === earlier.id) ? v : [...v, earlier]));
        next.seeded = true;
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
        />
      );
      break;
    case "listening":
      content = <ListeningView lang={lang} level={level} elapsed={elapsed} maxSec={MAX_SEC} onDone={() => void finishRecording()} />;
      break;
    case "sampleListening":
      content = <SampleListeningView lang={lang} onSkip={() => player.stop()} />;
      break;
    case "processing":
      content = <ProcessingView lang={lang} />;
      break;
    case "retry":
      content = <RetryView lang={lang} attempts={view.attempts} onRetry={onMic} onHome={goHome} />;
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
          onNo={() => {
            // Fixing by voice arrives in the next build step; until then, start over.
            player.stop();
            if (draft.sample) setNotice(t(lang, "fixNeedsKey"));
            goHome();
          }}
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
          <button type="button" className={styles.iconBtn} onClick={goHome} aria-label={t(lang, "back")}>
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
