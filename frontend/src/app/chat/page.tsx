"use client";

import { useState, type FormEvent } from "react";
import { WorkspacePanel, workspaceButton, workspaceInput } from "@/components/WorkspacePanel";
import { useLocalCollection } from "@/lib/useLocalCollection";

interface Thread {
  id: string;
  title: string;
  notes: string[];
}

export default function ChatPage() {
  const [threads, updateThreads] = useLocalCollection<Thread>("meeting-center-chats");
  const [selected, select] = useState("");
  const [title, setTitle] = useState("");
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const thread = threads.find(({ id }) => id === selected);

  function createThread(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim()) return;
    const next = { id: crypto.randomUUID(), title: title.trim(), notes: [] };
    try {
      updateThreads((current) => [...current, next]);
      select(next.id);
      setTitle("");
      setDraft("");
      setError("");
    } catch {
      setError("Your browser couldn't save the chat.");
    }
  }

  function saveDraft(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.trim() || !thread) return;
    try {
      updateThreads((current) => current.map((item) => item.id === thread.id
        ? { ...item, notes: [...item.notes, draft.trim()] }
        : item));
      setDraft("");
      setError("");
    } catch {
      setError("Your browser couldn't save the draft.");
    }
  }

  return (
    <WorkspacePanel title="Chat" sidebar={
      <>
        <form onSubmit={createThread} className="space-y-2">
          <input aria-label="Chat name" placeholder="Chat name" value={title} onChange={(event) => setTitle(event.target.value)} className={workspaceInput} maxLength={80} required />
          <button className={workspaceButton}>New chat</button>
        </form>
        <ul className="mt-5 space-y-1">
          {threads.map(({ id, title }) => (
            <li key={id}>
              <button type="button" aria-pressed={id === selected} onClick={() => { select(id); setDraft(""); setError(""); }} className="w-full wrap-anywhere rounded-lg p-2 text-left text-sm hover:bg-white aria-pressed:bg-indigo-100">{title}</button>
            </li>
          ))}
        </ul>
      </>
    }>
      {error && <p role="alert" className="mb-3 text-sm text-red-700">{error}</p>}
      {thread ? (
        <>
          <h2 className="wrap-anywhere text-lg font-semibold">{thread.title}</h2>
          <p className="mt-1 text-sm text-slate-600">Drafts are saved in this browser.</p>
          <ul className="my-5 flex max-h-96 flex-1 flex-col items-end gap-2 overflow-y-auto">
            {thread.notes.map((note, index) => <li key={index} className="max-w-full rounded-xl bg-indigo-100 px-3 py-2 text-sm wrap-anywhere whitespace-pre-wrap">{note}</li>)}
          </ul>
          <form onSubmit={saveDraft} className="flex flex-wrap gap-2">
            <textarea aria-label="Message draft" placeholder="Write a draft" value={draft} onChange={(event) => setDraft(event.target.value)} className={`${workspaceInput} min-w-40 flex-1`} maxLength={4000} rows={2} required />
            <button className={`${workspaceButton} self-end`}>Save draft</button>
          </form>
        </>
      ) : (
        <div className="m-auto max-w-sm text-center">
          <h2 className="text-xl font-semibold">Your chat drafts</h2>
          <p className="mt-2 text-sm text-slate-600">Create or select a chat to draft a message.</p>
        </div>
      )}
    </WorkspacePanel>
  );
}
