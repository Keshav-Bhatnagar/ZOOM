"use client";

import { useEffect, useRef, useState } from "react";
import { MeetingCameraPreview } from "@/components/MeetingCameraPreview";
import { MeetingDeviceSelect } from "@/components/MeetingDeviceSelect";
import { reactionTones, type MeetingPreferences } from "@/lib/useMeetingPreferences";

const sections = ["General", "Video", "Audio", "Background", "Statistics", "About"] as const;
export type SettingsSection = typeof sections[number];

type DeviceSelection = { value: string; onChange: (value: string) => void };
type MediaState = { enabled: boolean; unavailable: boolean; stream: MediaStream | null };

function SettingToggle({ label, checked, onChange }: {
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return <label className="flex cursor-pointer items-center gap-3 text-sm"><input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="size-4 shrink-0 accent-indigo-400" />{label}</label>;
}

function MicrophoneMeter({ stream }: { stream: MediaStream | null }) {
  const meter = useRef<HTMLMeterElement>(null);
  const stopTest = useRef<(() => void) | null>(null);
  const [test, setTest] = useState<{
    stream: MediaStream;
    status: "testing" | "heard" | "silent" | "error";
  } | null>(null);
  const track = stream?.getAudioTracks()[0];
  const status = test?.stream === stream ? test?.status : undefined;

  useEffect(() => () => stopTest.current?.(), [stream]);

  function testMicrophone() {
    if (!stream || !meter.current) return;
    stopTest.current?.();
    const element = meter.current;
    let context: AudioContext | undefined;
    let interval: number | undefined;
    let deadline: number | undefined;
    let detectedSound = false;
    function stop() {
      window.clearInterval(interval);
      window.clearTimeout(deadline);
      element.value = 0;
      if (context && context.state !== "closed") void context.close().catch(() => {});
      stopTest.current = null;
    }
    stopTest.current = stop;
    setTest({ stream, status: "testing" });

    try {
      context = new AudioContext();
      const source = context.createMediaStreamSource(stream);
      const analyser = context.createAnalyser();
      const silentOutput = context.createGain();
      silentOutput.gain.value = 0;
      source.connect(analyser).connect(silentOutput).connect(context.destination);
      const samples = new Float32Array(analyser.fftSize);
      void context.resume().catch(() => {
        if (stopTest.current !== stop) return;
        stop();
        setTest({ stream, status: "error" });
      });
      interval = window.setInterval(() => {
        analyser.getFloatTimeDomainData(samples);
        const rms = Math.sqrt(samples.reduce((sum, value) => sum + value * value, 0) / samples.length);
        element.value = Math.min(1, rms * 8);
        if (rms >= 0.003) detectedSound = true;
      }, 80);
      deadline = window.setTimeout(() => {
        const result = context?.state !== "running" ? "error" : detectedSound ? "heard" : "silent";
        stop();
        setTest({ stream, status: result });
      }, 5000);
    } catch {
      stop();
      setTest({ stream, status: "error" });
    }
  }

  return (
    <div className="grid gap-2">
      {track?.label && <p className="text-xs text-zinc-300">Active input: {track.label}</p>}
      <label className="grid gap-1 text-sm text-zinc-300">Microphone level<meter ref={meter} min={0} max={1} className="w-full" /></label>
      <button type="button" onClick={testMicrophone} disabled={!stream || status === "testing"} className="justify-self-start rounded-lg border border-zinc-600 px-3 py-2 text-sm hover:bg-white/10 disabled:opacity-60">Test microphone</button>
      <div role="status" className="text-xs text-zinc-300">
        {status === "testing" && "Speak normally for five seconds."}
        {status === "heard" && "Microphone input detected."}
        {status === "silent" && "No microphone input detected. Try the other microphone or check your Windows input volume."}
        {status === "error" && "Couldn’t measure microphone input. Try again in a regular browser tab."}
      </div>
    </div>
  );
}

export function MeetingSettings({
  section, onSection, onClose, preferences, update, saveError, devices, cameraSelection,
  microphoneSelection, speakerSelection, camera, microphone, initials, hideSelfView,
  onHideSelfView, participantCount,
}: {
  section: SettingsSection;
  onSection: (section: SettingsSection) => void;
  onClose: () => void;
  preferences: MeetingPreferences;
  update: (change: Partial<MeetingPreferences>) => void;
  saveError: string;
  devices: MediaDeviceInfo[];
  cameraSelection: DeviceSelection;
  microphoneSelection: DeviceSelection;
  speakerSelection: DeviceSelection;
  camera: MediaState;
  microphone: MediaState;
  initials: string;
  hideSelfView: boolean;
  onHideSelfView: (hidden: boolean) => void;
  participantCount: number;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [speakerTest, setSpeakerTest] = useState<"idle" | "playing" | "error" | "done">("idle");

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  async function testSpeaker() {
    let context: (AudioContext & { setSinkId?: (id: string) => Promise<void> }) | undefined;
    setSpeakerTest("playing");
    try {
      context = new AudioContext();
      await context.resume();
      if (speakerSelection.value) {
        if (!context.setSinkId) throw new Error("Speaker selection unavailable");
        await context.setSinkId(speakerSelection.value);
      }
      const tone = context.createOscillator();
      const volume = context.createGain();
      tone.frequency.value = 440;
      volume.gain.setValueAtTime(0.08, context.currentTime);
      volume.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.45);
      tone.connect(volume).connect(context.destination);
      await new Promise<void>((resolve) => {
        tone.onended = () => resolve();
        tone.start();
        tone.stop(tone.context.currentTime + 0.45);
      });
      setSpeakerTest("done");
    } catch {
      setSpeakerTest("error");
    } finally {
      if (context && context.state !== "closed") await context.close();
    }
  }

  const picture = camera.stream?.getVideoTracks()[0]?.getSettings();
  const sound = microphone.stream?.getAudioTracks()[0]?.getSettings();
  const preview = (
    <div className="relative flex aspect-video max-h-64 items-center justify-center overflow-hidden rounded-xl bg-[#14161d]">
      <MeetingCameraPreview {...camera} initials={initials} mirrored={preferences.mirrorVideo} softened={preferences.softenPreview} />
    </div>
  );

  return (
    <dialog ref={dialog} aria-labelledby="meeting-settings-title" onCancel={(event) => { event.preventDefault(); onClose(); }} className="fixed inset-0 m-auto w-[calc(100%-1.5rem)] max-w-2xl overflow-hidden rounded-2xl border border-zinc-600 bg-[#22252e] p-0 text-zinc-100 shadow-2xl backdrop:bg-black/65">
      <div className="flex max-h-[90dvh] flex-col">
        <header className="flex shrink-0 items-center justify-between border-b border-white/10 px-4 py-3 sm:px-5">
          <h2 id="meeting-settings-title" className="font-semibold">Meeting settings</h2>
          <button type="button" onClick={onClose} aria-label="Close meeting settings" className="grid size-8 place-items-center rounded-md text-xl hover:bg-white/10">×</button>
        </header>
        <nav aria-label="Meeting settings sections" className="flex shrink-0 gap-1 overflow-x-auto border-b border-white/10 px-3 py-2">
          {sections.map((item) => (
            <button type="button" key={item} aria-current={section === item ? "true" : undefined} onClick={() => onSection(item)} className="shrink-0 rounded-lg px-3 py-2 text-sm text-zinc-300 hover:bg-white/10 aria-current:bg-indigo-400 aria-current:font-semibold aria-current:text-zinc-950">{item}</button>
          ))}
        </nav>
        <section aria-label={section} className="min-h-0 space-y-4 overflow-y-auto p-4 sm:p-6">
          {saveError && <p role="status" className="text-sm text-amber-200">{saveError}</p>}
          {section === "General" && (
            <>
              <SettingToggle label="Show initials beside chat messages" checked={preferences.chatAvatars} onChange={(chatAvatars) => update({ chatAvatars })} />
              <h3 className="border-t border-white/10 pt-4 text-sm font-semibold">Reactions</h3>
              <div role="group" aria-label="Reaction skin tone" className="flex flex-wrap gap-1">
                {reactionTones.map((tone, index) => (
                  <button type="button" key={tone} aria-pressed={preferences.reactionTone === tone} aria-label={index ? `Skin tone ${index}` : "Default skin tone"} onClick={() => update({ reactionTone: tone })} className="size-9 rounded-lg text-lg hover:bg-white/10 aria-pressed:bg-indigo-400/35">👍{tone}</button>
                ))}
              </div>
              <SettingToggle label="Display reactions above the toolbar" checked={preferences.reactionsByToolbar} onChange={(reactionsByToolbar) => update({ reactionsByToolbar })} />
              <SettingToggle label="Animate reactions" checked={preferences.animateReactions} onChange={(animateReactions) => update({ animateReactions })} />
            </>
          )}
          {section === "Video" && (
            <>
              {preview}
              <MeetingDeviceSelect label="Camera" kind="videoinput" devices={devices} {...cameraSelection} />
              <SettingToggle label="Turn off my camera when joining" checked={preferences.cameraOffOnJoin} onChange={(cameraOffOnJoin) => update({ cameraOffOnJoin })} />
              <SettingToggle label="Mirror my preview" checked={preferences.mirrorVideo} onChange={(mirrorVideo) => update({ mirrorVideo })} />
              <SettingToggle label="Hide self-view in the meeting" checked={hideSelfView} onChange={onHideSelfView} />
            </>
          )}
          {section === "Audio" && (
            <>
              <MeetingDeviceSelect label="Test speaker output" kind="audiooutput" devices={devices} {...speakerSelection} />
              <button type="button" disabled={speakerTest === "playing"} onClick={testSpeaker} className="rounded-lg border border-zinc-600 px-3 py-2 text-sm hover:bg-white/10 disabled:opacity-60">{speakerTest === "playing" ? "Playing test tone…" : "Test speaker"}</button>
              {speakerTest === "error" && <p role="alert" className="text-sm text-rose-200">Couldn’t play through this output. Try the system default or check your browser’s audio permissions.</p>}
              {speakerTest === "done" && <p role="status" className="text-sm text-zinc-300">Test tone played.</p>}
              <MeetingDeviceSelect label="Microphone" kind="audioinput" devices={devices} {...microphoneSelection} />
              <MicrophoneMeter stream={microphone.stream} />
              {!microphone.stream && <p className="text-xs text-zinc-400">Turn on the microphone in the meeting to see its level.</p>}
              <SettingToggle label="Browser noise suppression" checked={preferences.noiseSuppression} onChange={(noiseSuppression) => update({ noiseSuppression })} />
              <SettingToggle label="Mute my microphone when joining" checked={preferences.muteOnJoin} onChange={(muteOnJoin) => update({ muteOnJoin })} />
            </>
          )}
          {section === "Background" && (
            <>
              {preview}
              <SettingToggle label="Soften the entire local preview" checked={preferences.softenPreview} onChange={(softenPreview) => update({ softenPreview })} />
              <SettingToggle label="Mirror my preview" checked={preferences.mirrorVideo} onChange={(mirrorVideo) => update({ mirrorVideo })} />
            </>
          )}
          {section === "Statistics" && (
            <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-3 text-sm">
              <dt>Participants</dt><dd>{participantCount}</dd>
              <dt>Camera resolution</dt><dd>{picture?.width && picture.height ? `${picture.width} × ${picture.height}` : "Unavailable"}</dd>
              <dt>Camera frame rate</dt><dd>{picture?.frameRate ? `${Math.round(picture.frameRate)} fps` : "Unavailable"}</dd>
              <dt>Microphone sample rate</dt><dd>{sound?.sampleRate ? `${sound.sampleRate.toLocaleString()} Hz` : "Unavailable"}</dd>
            </dl>
          )}
          {section === "About" && <p className="text-sm text-zinc-300">Meeting preferences are saved in this browser. Device access is managed by your browser and operating system.</p>}
        </section>
      </div>
    </dialog>
  );
}
