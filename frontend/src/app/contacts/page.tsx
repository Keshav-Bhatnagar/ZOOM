"use client";

import { useState, type FormEvent } from "react";
import { WorkspacePanel, workspaceButton, workspaceInput } from "@/components/WorkspacePanel";
import { useLocalCollection } from "@/lib/useLocalCollection";

interface Contact {
  id: string;
  name: string;
  email: string;
  starred: boolean;
}

export default function ContactsPage() {
  const [contacts, updateContacts] = useLocalCollection<Contact>("meeting-center-contacts");
  const [query, setQuery] = useState("");
  const [starredOnly, setStarredOnly] = useState(false);
  const [selected, select] = useState("");
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState("");
  const contact = contacts.find(({ id }) => id === selected);
  const search = query.trim().toLowerCase();
  const matches = contacts.filter(({ name, email, starred }) =>
    (!starredOnly || starred) && (name.toLowerCase().includes(search) || email.toLowerCase().includes(search)));

  function addContact(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name")).trim();
    const email = String(form.get("email")).trim();
    if (!name || !email) return;
    const next = { id: crypto.randomUUID(), name, email, starred: false };
    try {
      updateContacts((current) => [...current, next]);
      select(next.id);
      setAdding(false);
      setQuery("");
      setStarredOnly(false);
      setError("");
    } catch {
      setError("Your browser couldn't save the contact.");
    }
  }

  function toggleStar(id: string) {
    try {
      updateContacts((current) => current.map((item) => item.id === id ? { ...item, starred: !item.starred } : item));
      setError("");
    } catch {
      setError("Your browser couldn't update the contact.");
    }
  }

  return (
    <WorkspacePanel title="Contacts" sidebar={
      <>
        <input type="search" aria-label="Search contacts" placeholder="Search contacts" value={query} onChange={(event) => setQuery(event.target.value)} className={workspaceInput} />
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={() => { setAdding(true); setError(""); }} className={workspaceButton}>Add contact</button>
          <button type="button" aria-pressed={starredOnly} onClick={() => setStarredOnly(!starredOnly)} className="rounded-lg px-2 text-sm font-medium aria-pressed:bg-indigo-100">Starred</button>
        </div>
        <ul className="mt-4 space-y-1">
          {matches.map(({ id, name, starred }) => (
            <li key={id}>
              <button type="button" aria-pressed={!adding && selected === id} onClick={() => { select(id); setAdding(false); setError(""); }} className="w-full rounded-lg p-2 text-left text-sm wrap-anywhere hover:bg-white aria-pressed:bg-indigo-100">
                {name}{starred && <span aria-label="Starred"> ★</span>}
              </button>
            </li>
          ))}
        </ul>
        {!matches.length && <p className="mt-3 text-sm text-slate-600">No matching contacts.</p>}
      </>
    }>
      {error && <p role="alert" className="mb-3 text-sm text-red-700">{error}</p>}
      {adding ? (
        <form onSubmit={addContact} className="max-w-sm space-y-4">
          <h2 className="text-lg font-semibold">Add contact</h2>
          <label className="block space-y-1 text-sm font-medium"><span>Name</span><input name="name" required maxLength={100} className={workspaceInput} /></label>
          <label className="block space-y-1 text-sm font-medium"><span>Email</span><input name="email" type="email" required maxLength={254} className={workspaceInput} /></label>
          <div className="flex items-center gap-3">
            <button className={workspaceButton}>Save contact</button>
            <button type="button" onClick={() => { setAdding(false); setError(""); }} className="text-sm font-medium text-slate-600">Cancel</button>
          </div>
        </form>
      ) : contact ? (
        <>
          <h2 className="text-xl font-semibold wrap-anywhere">{contact.name}</h2>
          <a href={`mailto:${contact.email}`} className="mt-2 text-sm text-indigo-700 wrap-anywhere hover:underline">{contact.email}</a>
          <button type="button" aria-pressed={contact.starred} onClick={() => toggleStar(contact.id)} className={`${workspaceButton} mt-5 self-start`}>{contact.starred ? "Remove star" : "Star contact"}</button>
        </>
      ) : (
        <div className="m-auto max-w-sm text-center">
          <h2 className="text-xl font-semibold">Your contacts</h2>
          <p className="mt-2 text-sm text-slate-600">Add or select a contact to see their details.</p>
        </div>
      )}
    </WorkspacePanel>
  );
}
