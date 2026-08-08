"use client";

import { useEffect, useReducer, useRef, useState, type RefObject } from "react";

import { ControlZone } from "@/components/practice/control-zone";
import { Transcript } from "@/components/practice/transcript";
import { turnFailureSchema, turnResponseSchema } from "@/lib/turn/contracts";
import {
  initialPracticeState,
  practiceReducer,
  toTurnHistory,
  type MicrophoneStatus,
  type PracticeState,
} from "@/lib/turn/practice-machine";
import { audioBlobFromBase64 } from "@/lib/turn/replay-audio";
import {
  startRealtimeTranscription,
  type RealtimeTranscriptionSession,
} from "@/lib/turn/realtime-transcription";
import {
  createSpeechEndDetector,
  type SpeechEndDetector,
} from "@/lib/turn/speech-end-detector";

const TURN_TIMEOUT_MS = 15_000;
const RECORDING_LIMIT_MS = 60_000;
const PLAYBACK_UNLOCK_AUDIO = "/audio/silence.wav";

export function PracticeScreen() {
  const [state, dispatch] = useReducer(practiceReducer, initialPracticeState);
  const [level, setLevel] = useState(0);
  const [longThinkingTurn, setLongThinkingTurn] = useState<number | null>(null);
  const stateRef = useRef(state);
  const turnCounterRef = useRef(0);
  const requestControllerRef = useRef<AbortController | null>(null);
  const transcriptionSetupControllerRef = useRef<AbortController | null>(null);
  const transcriptionRef = useRef<RealtimeTranscriptionSession | null>(null);
  const speechEndDetectorRef = useRef<SpeechEndDetector | null>(null);
  const pendingTranscriptionTurnRef = useRef<number | null>(null);
  const recordingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const playbackRef = useRef<HTMLAudioElement | null>(null);
  const playbackRunRef = useRef(0);
  const replayAudioUrlsRef = useRef(new Set<string>());

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    const retainedUrls = new Set(
      state.history.flatMap((entry) =>
        entry.role === "assistant" ? [entry.audioUrl] : [],
      ),
    );

    for (const audioUrl of replayAudioUrlsRef.current) {
      if (!retainedUrls.has(audioUrl)) {
        URL.revokeObjectURL(audioUrl);
        replayAudioUrlsRef.current.delete(audioUrl);
      }
    }
  }, [state.history]);

  useEffect(() => {
    if (state.lifecycle !== "thinking") {
      return;
    }

    const turnId = state.activeTurnId;
    const timer = setTimeout(() => setLongThinkingTurn(turnId), 4_000);
    return () => clearTimeout(timer);
  }, [state.activeTurnId, state.lifecycle]);

  useEffect(() => {
    const playback = playbackRef.current;
    const replayAudioUrls = replayAudioUrlsRef.current;

    function interruptWhenHidden() {
      if (document.visibilityState !== "hidden") {
        return;
      }

      const turnId = ++turnCounterRef.current;
      requestControllerRef.current?.abort();
      requestControllerRef.current = null;
      transcriptionSetupControllerRef.current?.abort();
      transcriptionSetupControllerRef.current = null;
      pendingTranscriptionTurnRef.current = null;
      transcriptionRef.current?.abort();
      transcriptionRef.current = null;
      playbackRunRef.current += 1;
      playbackRef.current?.pause();
      stopListeningCue(recordingTimerRef, speechEndDetectorRef, setLevel);
      dispatch({ turnId, type: "interrupt" });
    }

    document.addEventListener("visibilitychange", interruptWhenHidden);
    return () => {
      document.removeEventListener("visibilitychange", interruptWhenHidden);
      requestControllerRef.current?.abort();
      transcriptionSetupControllerRef.current?.abort();
      pendingTranscriptionTurnRef.current = null;
      transcriptionRef.current?.abort();
      playbackRunRef.current += 1;
      playback?.pause();
      for (const audioUrl of replayAudioUrls) {
        URL.revokeObjectURL(audioUrl);
      }
      replayAudioUrls.clear();
      stopListeningCue(recordingTimerRef, speechEndDetectorRef, setLevel);
    };
  }, []);

  function stopActiveWork(turnId: number) {
    requestControllerRef.current?.abort();
    requestControllerRef.current = null;
    transcriptionSetupControllerRef.current?.abort();
    transcriptionSetupControllerRef.current = null;
    pendingTranscriptionTurnRef.current = null;
    transcriptionRef.current?.abort();
    transcriptionRef.current = null;
    playbackRunRef.current += 1;
    playbackRef.current?.pause();
    stopListeningCue(recordingTimerRef, speechEndDetectorRef, setLevel);
    dispatch({ turnId, type: "interrupt" });
  }

  async function permissionAfterDenial(): Promise<
    Exclude<MicrophoneStatus, "ready">
  > {
    try {
      const permission = await navigator.permissions.query({
        name: "microphone",
      });
      return permission.state === "denied" ? "blocked" : "needed";
    } catch {
      return "needed";
    }
  }

  function unlockPlayback() {
    const audio = playbackRef.current;

    if (audio === null) {
      return;
    }

    audio.pause();
    audio.src = PLAYBACK_UNLOCK_AUDIO;
    audio.currentTime = 0;
    void audio.play().catch(() => undefined);
  }

  async function playError(turnId: number) {
    if (turnCounterRef.current !== turnId) {
      return;
    }

    const repeated = stateRef.current.errorCount > 0;
    playbackRunRef.current += 1;
    dispatch({ turnId, type: "fail" });
    const audio = playbackRef.current;

    if (audio !== null) {
      audio.pause();
      audio.src = repeated
        ? "/audio/fixed/error-repeated.mp3"
        : "/audio/fixed/error-first.mp3";
      audio.currentTime = 0;
      await audio.play().catch(() => undefined);
    }
  }

  async function submitTurn(turnId: number, said: string) {
    if (turnCounterRef.current !== turnId) {
      return;
    }

    const history = toTurnHistory(stateRef.current.history);
    dispatch({ said, turnId, type: "think" });
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), TURN_TIMEOUT_MS);
    requestControllerRef.current = controller;

    try {
      const response = await fetch("/api/turn", {
        body: JSON.stringify({ history, said }),
        headers: { "Content-Type": "application/json" },
        method: "POST",
        signal: controller.signal,
      });
      const body: unknown = await response.json();

      if (!response.ok) {
        turnFailureSchema.parse(body);
        throw new Error("Turn request failed");
      }

      const result = turnResponseSchema.parse(body);

      if (turnCounterRef.current !== turnId) {
        return;
      }

      const audio = playbackRef.current;

      if (audio === null) {
        throw new Error("Playback element unavailable");
      }

      const audioUrl = URL.createObjectURL(audioBlobFromBase64(result.audio));
      replayAudioUrlsRef.current.add(audioUrl);
      dispatch({
        audioUrl,
        text: result.text,
        turnId,
        type: "receive",
      });
      playbackRunRef.current += 1;
      audio.pause();
      audio.src = audioUrl;
      audio.currentTime = 0;
      await audio.play();
    } catch {
      await playError(turnId);
    } finally {
      clearTimeout(timeout);
      if (requestControllerRef.current === controller) {
        requestControllerRef.current = null;
      }
    }
  }

  async function completeListening(turnId: number) {
    if (turnCounterRef.current !== turnId) {
      return;
    }

    stopListeningCue(recordingTimerRef, speechEndDetectorRef, setLevel);
    dispatch({ turnId, type: "finish" });
    const transcription = transcriptionRef.current;
    transcriptionRef.current = null;

    if (transcription === null) {
      if (pendingTranscriptionTurnRef.current === turnId) {
        pendingTranscriptionTurnRef.current = null;
        const interruptTurnId = ++turnCounterRef.current;
        dispatch({ turnId: interruptTurnId, type: "interrupt" });
      }
      return;
    }

    try {
      const transcript = await transcription.stop();

      if (turnCounterRef.current === turnId) {
        await submitTurn(turnId, transcript);
      }
    } catch {
      await playError(turnId);
    }
  }

  async function startListening(repairLatest = false) {
    if (pendingTranscriptionTurnRef.current !== null) {
      return;
    }

    const turnId = ++turnCounterRef.current;
    stopActiveWork(turnId);
    unlockPlayback();
    const setupController = new AbortController();
    transcriptionSetupControllerRef.current = setupController;
    pendingTranscriptionTurnRef.current = turnId;
    dispatch({ turnId, type: repairLatest ? "repair" : "start" });

    try {
      const transcription = await startRealtimeTranscription({
        onError: () => {
          if (
            turnCounterRef.current !== turnId ||
            transcriptionRef.current === null
          ) {
            return;
          }

          transcriptionRef.current.abort();
          transcriptionRef.current = null;
          stopListeningCue(recordingTimerRef, speechEndDetectorRef, setLevel);
          void playError(turnId);
        },
        onLevel: (nextLevel) => {
          if (
            turnCounterRef.current === turnId &&
            transcriptionRef.current !== null
          ) {
            setLevel(nextLevel);
            speechEndDetectorRef.current?.observe(nextLevel);
          }
        },
        onTranscript: (text) => {
          if (
            turnCounterRef.current !== turnId ||
            transcriptionRef.current === null
          ) {
            return;
          }

          dispatch({ text, turnId, type: "interim" });
        },
        signal: setupController.signal,
      });

      if (turnCounterRef.current !== turnId) {
        transcription.abort();
        return;
      }

      pendingTranscriptionTurnRef.current = null;
      transcriptionRef.current = transcription;
      speechEndDetectorRef.current = createSpeechEndDetector(
        () => void completeListening(turnId),
      );
      recordingTimerRef.current = setTimeout(
        () => void completeListening(turnId),
        RECORDING_LIMIT_MS,
      );
      dispatch({ turnId, type: "listen" });
    } catch (error) {
      if (turnCounterRef.current !== turnId) {
        return;
      }

      pendingTranscriptionTurnRef.current = null;
      transcriptionRef.current = null;
      stopListeningCue(recordingTimerRef, speechEndDetectorRef, setLevel);

      if (
        error instanceof DOMException &&
        (error.name === "NotAllowedError" || error.name === "SecurityError")
      ) {
        const microphone = await permissionAfterDenial();

        if (turnCounterRef.current === turnId) {
          dispatch({ microphone, turnId, type: "permission" });
        }
        return;
      }

      await playError(turnId);
    } finally {
      if (transcriptionSetupControllerRef.current === setupController) {
        transcriptionSetupControllerRef.current = null;
      }
    }
  }

  function startOver() {
    const turnId = ++turnCounterRef.current;
    stopActiveWork(turnId);
    dispatch({ turnId, type: "reset" });
  }

  function activateTalkControl() {
    if (state.lifecycle === "listening") {
      void completeListening(state.activeTurnId);
      return;
    }

    void startListening();
  }

  function repairLatestTurn() {
    void startListening(true);
  }

  async function replayReply(audioUrl: string) {
    if (state.lifecycle !== "idle" && state.lifecycle !== "speaking") {
      return;
    }

    const audio = playbackRef.current;
    const turnId = state.activeTurnId;

    if (audio === null) {
      await playError(turnId);
      return;
    }

    const playbackRun = ++playbackRunRef.current;
    audio.pause();
    audio.src = audioUrl;
    audio.currentTime = 0;
    dispatch({ turnId, type: "replay" });

    try {
      await audio.play();
    } catch {
      if (
        playbackRunRef.current === playbackRun &&
        turnCounterRef.current === turnId
      ) {
        await playError(turnId);
      }
    }
  }

  return (
    <main
      className="practice-shell bg-canvas relative mx-auto grid h-dvh w-full max-w-[42rem] grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden"
      data-recording={state.lifecycle === "listening"}
    >
      <div aria-hidden="true" className="recording-wash" />
      <PracticeHeader onStartOver={startOver} />
      <Transcript onReplay={replayReply} state={state} />
      <ControlZone
        canRepairLatest={canRepairLatestTurn(state)}
        level={level}
        onActivate={activateTalkControl}
        onRepairLatest={repairLatestTurn}
        state={state}
        stillThinking={
          state.lifecycle === "thinking" &&
          longThinkingTurn === state.activeTurnId
        }
      />
      <audio
        className="hidden"
        onEnded={() => {
          if (stateRef.current.lifecycle === "speaking") {
            dispatch({
              turnId: stateRef.current.activeTurnId,
              type: "idle",
            });
          }
        }}
        preload="auto"
        ref={playbackRef}
        src={PLAYBACK_UNLOCK_AUDIO}
      />
    </main>
  );
}

function stopListeningCue(
  recordingTimerRef: RefObject<ReturnType<typeof setTimeout> | null>,
  speechEndDetectorRef: RefObject<SpeechEndDetector | null>,
  setLevel: (value: number) => void,
) {
  if (recordingTimerRef.current !== null) {
    clearTimeout(recordingTimerRef.current);
    recordingTimerRef.current = null;
  }
  speechEndDetectorRef.current?.stop();
  speechEndDetectorRef.current = null;
  setLevel(0);
}

function PracticeHeader({ onStartOver }: { onStartOver: () => void }) {
  return (
    <header className="gap-md px-lg max-[359px]:px-md flex min-h-16 shrink-0 items-center justify-between pt-[env(safe-area-inset-top)]">
      <h1 className="font-reading text-section-title">Practice</h1>
      <button
        type="button"
        className="rounded-control border-line-strong bg-canvas px-md text-button text-ink focus-visible:ring-focus focus-visible:ring-offset-canvas min-h-12 border py-[14px] focus-visible:ring-3 focus-visible:ring-offset-2 focus-visible:outline-none"
        onClick={onStartOver}
      >
        Start over
      </button>
    </header>
  );
}
function canRepairLatestTurn(state: PracticeState) {
  return (
    (state.lifecycle === "thinking" ||
      state.lifecycle === "speaking" ||
      state.lifecycle === "idle") &&
    state.history.some((entry) => entry.role === "user")
  );
}
