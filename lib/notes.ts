import { db } from "./db";

export const MAX_NOTE_LENGTH = 20_000;

export type SaveStatus = "saved" | "saving" | "error";

/** First line as the title, the rest as a preview. */
export function splitNote(text: string): { title: string; preview: string } {
  const lines = text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  return { title: lines[0] ?? "", preview: lines.slice(1).join(" ") };
}

/** Saves one note as it is typed. Writes run one at a time, so they can't overtake each other. */
export class NoteSaver {
  private text: string;
  private savedText: string;
  private timer: number | undefined;
  private queue: Promise<void> = Promise.resolve();
  private removed = false;

  constructor(
    private id: number | null,
    initialText: string,
    private onStatus: (status: SaveStatus) => void,
  ) {
    this.text = initialText;
    this.savedText = initialText;
  }

  change(text: string) {
    this.text = text;
    this.onStatus("saving");
    window.clearTimeout(this.timer);
    this.timer = window.setTimeout(() => void this.flush(), 400);
  }

  flush = (): Promise<void> => {
    window.clearTimeout(this.timer);
    this.queue = this.queue.then(() => this.write());
    return this.queue;
  };

  private async write() {
    if (this.removed) return;
    const { text } = this;
    try {
      if (text !== this.savedText) {
        const now = Date.now();
        if (this.id !== null) {
          await db.notes.update(this.id, { text, updatedAt: now });
        } else if (text.trim()) {
          this.id = await db.notes.add({ text, createdAt: now, updatedAt: now });
        }
        this.savedText = text;
      }
      if (this.text === text) this.onStatus("saved");
    } catch (error) {
      console.error(error);
      this.onStatus("error");
    }
  }

  /** Call when leaving the note. A note left with no text is removed. */
  close = async () => {
    await this.flush();
    if (!this.removed && this.id !== null && !this.text.trim()) {
      await this.remove();
    }
  };

  async remove() {
    window.clearTimeout(this.timer);
    this.removed = true;
    await this.queue;
    if (this.id === null) return;
    try {
      await db.notes.delete(this.id);
    } catch (error) {
      this.removed = false;
      throw error;
    }
  }
}
