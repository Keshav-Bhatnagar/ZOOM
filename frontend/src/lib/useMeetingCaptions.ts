"use client";

import { useEffect, useRef, useState } from "react";

type RecognitionResult = ArrayLike<{ transcript: string }> & { isFinal?: boolean };
type LocalOptions = { langs: string[]; processLocally: true };
type Recognition = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  processLocally?: boolean;
  onstart: (() => void) | null;
  onspeechstart: (() => void) | null;
  onspeechend: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onresult: ((event: { resultIndex?: number; results: ArrayLike<RecognitionResult> }) => void) | null;
  start: (track?: MediaStreamTrack) => void;
  stop: () => void;
  abort: () => void;
};
type RecognitionConstructor = {
  new (): Recognition;
  available?: (options: LocalOptions) => Promise<string>;
  install?: (options: LocalOptions) => Promise<boolean>;
};

function getRecognition() {
  const browser = window as Window & {
    SpeechRecognition?: RecognitionConstructor;
    webkitSpeechRecognition?: RecognitionConstructor;
  };
  return browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
}

const errorMessages: Record<string, string> = {
  "not-allowed": "Microphone access for captions was blocked. Check your browser permissions and retry.",
  "audio-capture": "Captions couldn’t access the microphone. Check your selected input and retry.",
  "network": "The browser’s caption service is unreachable.",
  "service-not-allowed": "This browser blocked its speech recognition service.",
  "language-not-supported": "This caption language is unavailable in your browser.",
  "no-transcript": "Microphone sound was detected, but speech recognition returned no words. Check the caption language and retry.",
};

export function useMeetingCaptions({
  enabled, track, language, onResult, useSystemMicrophone, microphoneHasSignal,
}: {
  enabled: boolean;
  track: MediaStreamTrack | null;
  language: string;
  onResult: (text: string, isFinal: boolean) => void;
  useSystemMicrophone: boolean;
  microphoneHasSignal: boolean;
}) {
  const callback = useRef(onResult);
  const signal = useRef(microphoneHasSignal);
  const [status, setStatus] = useState("Starting captions…");
  const [action, setAction] = useState<"retry" | "download" | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [installing, setInstalling] = useState(false);

  useEffect(() => { callback.current = onResult; }, [onResult]);
  useEffect(() => { signal.current = microphoneHasSignal; }, [microphoneHasSignal]);

  useEffect(() => {
    if (!enabled || !track) return;
    let disposed = false;
    let engine: Recognition | undefined;
    let restart: number | undefined;
    let startup: number | undefined;
    let watchdog: number | undefined;
    let finalize: number | undefined;
    let idleEnds = 0;
    const input = track;

    async function setup() {
      if (disposed) return;
      setStatus("Starting captions…");
      setAction(null);
      const Constructor = getRecognition();
      if (!Constructor) {
        setStatus("Live transcription is unavailable in this browser. Open the meeting in a browser with speech recognition.");
        return;
      }

      const supported = Constructor.available
        ? await Constructor.available({ langs: [language], processLocally: true }).catch(() => "unavailable")
        : "unavailable";
      if (disposed) return;
      const local = supported === "available";
      let recognition: Recognition;
      try {
        recognition = new Constructor();
      } catch {
        setStatus("The browser couldn’t initialize speech recognition.");
        setAction("retry");
        return;
      }
      engine = recognition;
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = language;
      if (local) recognition.processLocally = true;
      let terminal = false;
      let directMicrophone = useSystemMicrophone && !local;
      let switchingToDirectMic = false;
      let flushRequested = false;
      let heardSpeech = false;
      let receivedWords = false;
      let receivedFinal = false;
      let heardAt = 0;
      let listeningSince = 0;

      function fail(reason: string) {
        if (disposed || terminal) return;
        terminal = true;
        window.clearTimeout(startup);
        window.clearInterval(watchdog);
        const browserServiceFailed = ["network", "service-not-allowed", "language-not-supported", "no-transcript"].includes(reason);
        const canDownload = !local && browserServiceFailed && Boolean(Constructor?.install) &&
          (supported === "downloadable" || supported === "downloading");
        setStatus(canDownload
          ? "Set up on-device captions for this language."
          : errorMessages[reason] ?? "The browser stopped speech recognition. Retry captions.");
        setAction(canDownload ? "download" : "retry");
      }

      function start() {
        if (disposed || terminal || input.readyState !== "live") return;
        heardSpeech = false;
        receivedWords = false;
        receivedFinal = false;
        heardAt = 0;
        listeningSince = 0;
        flushRequested = false;
        try {
          startup = window.setTimeout(() => {
            fail("network");
            try { recognition.abort(); } catch { /* Already stopped. */ }
          }, 8000);
          if (directMicrophone) recognition.start();
          else recognition.start(input);
        } catch {
          if (useSystemMicrophone && !directMicrophone) {
            window.clearTimeout(startup);
            directMicrophone = true;
            start();
          } else fail("start-failed");
        }
      }

      recognition.onstart = () => {
        window.clearTimeout(startup);
        if (disposed || terminal) return;
        listeningSince = Date.now();
        setStatus("Listening for speech…");
      };
      recognition.onspeechstart = () => {
        if (disposed || terminal) return;
        heardSpeech = true;
        receivedWords = false;
        receivedFinal = false;
        heardAt ||= Date.now();
        setStatus("Speech detected. Transcribing…");
      };
      recognition.onspeechend = () => {
        if (disposed || terminal || receivedFinal || flushRequested) return;
        // Some recognition engines only emit a result after the audio segment is finalized.
        finalize = window.setTimeout(() => {
          if (disposed || terminal || receivedFinal || flushRequested) return;
          flushRequested = true;
          try { recognition.stop(); } catch { /* The browser already ended this segment. */ }
        }, 1000);
      };
      recognition.onresult = (event) => {
        if (disposed || terminal) return;
        for (let index = event.resultIndex ?? event.results.length - 1; index < event.results.length; index++) {
          const result = event.results[index];
          const text = result?.[0]?.transcript.trim();
          if (!text) continue;
          receivedWords = true;
          heardAt = 0;
          idleEnds = 0;
          if (result.isFinal) {
            receivedFinal = true;
            window.clearTimeout(finalize);
          }
          callback.current(text, Boolean(result.isFinal));
        }
      };
      recognition.onerror = ({ error }) => {
        if (error === "no-speech") return;
        if (error === "aborted" && switchingToDirectMic) {
          switchingToDirectMic = false;
          return;
        }
        fail(error);
      };
      recognition.onend = () => {
        window.clearTimeout(startup);
        window.clearTimeout(finalize);
        listeningSince = 0;
        if (disposed || terminal) return;
        if (!receivedWords && !directMicrophone && useSystemMicrophone) {
          directMicrophone = true;
          switchingToDirectMic = false;
          setStatus("Retrying with the system microphone…");
          restart = window.setTimeout(start, 250);
          return;
        }
        if (heardSpeech && !receivedWords) {
          idleEnds += 1;
          if (idleEnds >= 4) {
            fail("no-transcript");
            return;
          }
        } else {
          idleEnds = Math.min(idleEnds + 1, 5);
        }
        restart = window.setTimeout(start, Math.min(2000, 350 * idleEnds));
      };
      watchdog = window.setInterval(() => {
        if (!listeningSince || terminal) return;
        if (signal.current && !receivedWords) heardAt ||= Date.now();
        if (!receivedWords && heardAt && Date.now() - heardAt >= 8000) {
          heardAt = 0;
          if (!directMicrophone && useSystemMicrophone) {
            directMicrophone = true;
            switchingToDirectMic = true;
            setStatus("Retrying with the system microphone…");
            try { recognition.abort(); } catch { fail("no-transcript"); }
          } else {
            fail("no-transcript");
            try { recognition.abort(); } catch { /* Already stopped. */ }
          }
        } else if (!receivedWords && !heardAt && Date.now() - listeningSince >= 10000) {
          setStatus("No speech detected yet. Speak into your microphone or check your input level in Audio settings.");
        }
      }, 500);
      start();
    }

    const initial = window.setTimeout(() => void setup(), 0);
    return () => {
      disposed = true;
      window.clearTimeout(initial);
      window.clearTimeout(restart);
      window.clearTimeout(startup);
      window.clearTimeout(finalize);
      window.clearInterval(watchdog);
      if (engine) {
        engine.onend = null;
        engine.onerror = null;
        engine.onresult = null;
        engine.onstart = null;
        engine.onspeechstart = null;
        engine.onspeechend = null;
        try { engine.abort(); } catch { /* Already stopped. */ }
      }
    };
  }, [enabled, track, language, attempt, useSystemMicrophone]);

  async function download() {
    const Constructor = getRecognition();
    if (!Constructor?.install || installing) return;
    setInstalling(true);
    try {
      if (!await Constructor.install({ langs: [language], processLocally: true })) {
        throw new Error("Language pack unavailable");
      }
      setAttempt((current) => current + 1);
    } catch {
      setStatus("The browser couldn’t install the language pack. Try again or select another language.");
    } finally {
      setInstalling(false);
    }
  }

  return {
    status: track ? status : "You can read captions from others. Unmute to caption your own speech.",
    action: track ? action : null,
    retry: () => setAttempt((current) => current + 1),
    download,
    installing,
  };
}
