/** One editor owns one queue. Save and publish share it; failed writes never mark a revision saved. */
export class OrderedDraft<T> {
  private tail: Promise<unknown> = Promise.resolve();
  private saved: T;
  value: T;
  error = false;
  pending = 0;
  constructor(initial: T, private write: (value: T) => Promise<unknown>, private changed: () => void = () => {}) {
    this.value = initial;
    this.saved = initial;
  }
  get dirty() { return JSON.stringify(this.value) !== JSON.stringify(this.saved); }
  update(value: T) { this.value = value; this.error = false; this.changed(); }
  private enqueue<R>(operation: () => Promise<R>): Promise<R> {
    this.pending++; this.changed();
    const job = this.tail.catch(() => {}).then(operation).then(result => {
      this.error = false; return result;
    }).catch(error => { this.error = true; throw error; }).finally(() => { this.pending--; this.changed(); });
    this.tail = job;
    return job;
  }
  private async save(value: T) {
    if (JSON.stringify(value) === JSON.stringify(this.saved)) return;
    await this.write(value);
    this.saved = value;
  }
  flush() { const value = this.value; return this.enqueue(() => this.save(value)); }
  afterSave<R>(action: (value: T) => Promise<R>) {
    const value = this.value;
    return this.enqueue(async () => { await this.save(value); return action(value); });
  }
  /** Drain even when the user changed a field while a previous flush was awaiting its response. */
  async leave() { do { await this.flush(); } while (this.dirty); }
  discard() { this.saved = this.value; this.error = false; this.changed(); }
  drain() { return this.tail.catch(() => {}); }
}