"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { useEffect, useState } from "react";
import { formatLongDate, toDateKey } from "@/lib/dates";
import { db } from "@/lib/db";
import { go, goBackTo, menuViewUrl, noteUrl } from "@/lib/navigation";
import {
  MAX_NOTE_LENGTH,
  NoteSaver,
  splitNote,
  type SaveStatus,
} from "@/lib/notes";
import { BackIcon, ForwardIcon, NoteIcon, PlusIcon } from "./icons";
import { MenuScreen } from "./menu";

const notesUrl = menuViewUrl("notes");

export function Notes({ today }: { today: string }) {
  const notes = useLiveQuery(() =>
    db.notes.orderBy("updatedAt").reverse().toArray(),
  );

  return (
    <MenuScreen
      view="notes"
      title="Notes"
      subtitle={
        notes
          ? `${notes.length} ${notes.length === 1 ? "note" : "notes"}`
          : ""
      }
      today={today}
    >
      <button
        type="button"
        onClick={() => go(noteUrl(null))}
        className="flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-accent text-[17px] font-semibold text-on-accent transition-opacity active:opacity-80"
      >
        <PlusIcon width={20} height={20} strokeWidth={2.5} />
        New note
      </button>

      {notes?.length === 0 && (
        <div className="mt-8 flex flex-col items-center text-center">
          <span className="grid size-12 place-items-center rounded-full bg-accent/15 text-accent">
            <NoteIcon />
          </span>
          <p className="mt-3 text-lg font-semibold">No notes yet</p>
          <p className="mt-1 text-muted">Notes save by themselves as you type</p>
        </div>
      )}

      <ul className="mt-4 grid gap-3 md:grid-cols-2">
        {notes?.map((note) => {
          const { title, preview } = splitNote(note.text);
          return (
            <li key={note.id} className="min-w-0">
              <button
                type="button"
                onClick={() => go(noteUrl(note.id))}
                className="surface flex h-full w-full items-center gap-3 rounded-[28px] p-4 text-left transition-colors duration-200 active:bg-raised"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[17px] font-semibold">
                    {title}
                  </span>
                  {preview && (
                    <span className="line-clamp-2 text-[15px] leading-snug text-muted [overflow-wrap:anywhere]">
                      {preview}
                    </span>
                  )}
                  <span className="mt-1 block text-[13px] text-muted">
                    {formatLongDate(toDateKey(new Date(note.updatedAt)))}
                  </span>
                </span>
                <span className="shrink-0 text-muted">
                  <ForwardIcon width={20} height={20} />
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </MenuScreen>
  );
}

/** Opens one note, or a blank one when `id` is null. */
export function NoteScreen({ id }: { id: number | null }) {
  const [text, setText] = useState<string | null | undefined>(
    id === null ? "" : undefined,
  );

  useEffect(() => {
    if (id === null) return;
    let active = true;
    // Read once: the editor owns the text from here, so saving can't move the cursor.
    db.notes.get(id).then(
      (note) => {
        if (active) setText(note ? note.text : null);
      },
      (error: unknown) => {
        console.error(error);
        if (active) setText(null);
      },
    );
    return () => {
      active = false;
    };
  }, [id]);

  if (text === undefined) return null;
  if (text === null) {
    return (
      <main className="flex min-h-[80dvh] flex-col items-center justify-center gap-4 text-center">
        <p className="text-lg font-semibold">This note can’t be opened</p>
        <button
          type="button"
          onClick={() => goBackTo(notesUrl)}
          className="min-h-12 rounded-full bg-accent px-6 font-semibold text-on-accent"
        >
          Back to Notes
        </button>
      </main>
    );
  }
  return <NoteEditor id={id} initialText={text} />;
}

function NoteEditor({
  id,
  initialText,
}: {
  id: number | null;
  initialText: string;
}) {
  const [text, setText] = useState(initialText);
  const [status, setStatus] = useState<SaveStatus | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [saver] = useState(() => new NoteSaver(id, initialText, setStatus));

  useEffect(() => {
    const flush = () => void saver.flush();
    // iPhone can close a hidden app without warning, so save the moment it hides.
    document.addEventListener("visibilitychange", flush);
    window.addEventListener("pagehide", flush);
    return () => {
      document.removeEventListener("visibilitychange", flush);
      window.removeEventListener("pagehide", flush);
      saver.close().catch((error: unknown) => console.error(error));
    };
  }, [saver]);

  async function remove() {
    if (!confirmDelete) return setConfirmDelete(true);
    try {
      await saver.remove();
      goBackTo(notesUrl);
    } catch (error) {
      console.error(error);
      setStatus("error");
    }
  }

  return (
    <main className="flex h-[calc(100dvh-var(--spacing-safe-t))] flex-col pb-[max(var(--spacing-safe-b),1rem)] md:mx-auto md:max-w-2xl">
      <header className="flex shrink-0 items-center justify-between gap-3 py-3">
        <button
          type="button"
          aria-label="Back to Notes"
          onClick={() => goBackTo(notesUrl)}
          className="grid size-11 shrink-0 place-items-center rounded-full border border-white/10 bg-white/10 transition-colors active:bg-white/20"
        >
          <BackIcon />
        </button>
        <p
          role="status"
          className={`min-w-0 text-[15px] ${
            status === "error" ? "text-danger" : "text-ink/80"
          }`}
        >
          {status === "saving"
            ? "Saving…"
            : status === "saved"
              ? "Saved"
              : status === "error"
                ? "Not saved. Keep typing to retry."
                : ""}
        </p>
        <button
          type="button"
          onClick={() => void remove()}
          className={`min-h-11 shrink-0 rounded-full border px-4 font-semibold transition-colors duration-200 ${
            confirmDelete
              ? "border-danger bg-danger text-bg"
              : "border-white/10 bg-white/10 text-danger"
          }`}
        >
          {confirmDelete ? "Tap again" : "Delete"}
        </button>
      </header>

      <h1 className="sr-only">{id === null ? "New note" : "Edit note"}</h1>
      <textarea
        aria-label="Note"
        value={text}
        maxLength={MAX_NOTE_LENGTH}
        placeholder="Write your note…"
        onChange={(e) => {
          setText(e.target.value);
          setConfirmDelete(false);
          saver.change(e.target.value);
        }}
        className="surface min-h-0 flex-1 resize-none rounded-[28px] p-5 text-[17px] leading-relaxed placeholder:text-muted"
      />
    </main>
  );
}
