export type RecoverySnapshot = Readonly<Record<string, string | readonly string[]>>;

export type Operation = {
  id: number;
  scope: string;
  label: string;
  status: "pending" | "succeeded" | "failed" | "unknown";
  snapshot?: RecoverySnapshot;
  error?: string;
  notice?: string;
};

export type SaveOutcome<T> =
  | { status: "succeeded"; value: T; notice?: string }
  | { status: "failed"; error: string }
  | { status: "unknown" };

export type StartOptions<T> = {
  scope: string;
  label: string;
  snapshot?: RecoverySnapshot;
  authenticationError: string;
  order?: string;
  /** Running it again ends in the same state as running it once, so the person may be offered Try again. */
  repeatable?: boolean;
  send: (accessToken: string, isCurrentAccount: () => boolean) => Promise<SaveOutcome<T>>;
};

type AvailableToken = { accountId: string; accessToken: string; expiresAt: number };
type Settled<T> = SaveOutcome<T> | { status: "account-changed" };

export class OperationOwner {
  private accountId: string | null = null;
  private epoch = 0;
  private transitioning = false;
  private nextId = 0;
  private operations: readonly Operation[] = [];
  private listeners = new Set<() => void>();
  private ordered = new Map<string, Promise<void>>();
  // What it takes to run a repeatable operation again, and which operation of an order came last.
  private repeaters = new Map<number, StartOptions<unknown>>();
  private latestOrdered = new Map<string, number>();
  // Lets go of the line an unsure operation holds, when the person dismisses it or runs it again.
  private released = new Map<number, () => void>();
  // Keeps recently auto-discarded successes so a late notice (e.g. closing an unsent invite link) can still surface.
  private recent = new Map<number, { scope: string; label: string }>();
  private endEpoch!: () => void;
  private epochEnded = new Promise<void>((resolve) => { this.endEpoch = resolve; });

  constructor(private readonly availableToken: () => AvailableToken | null) {}

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  };

  getSnapshot = () => this.operations;

  getAccountId = () => this.accountId;

  /** Whether a valid, unexpired token for the current account is available right now. */
  hasToken(): boolean {
    if (!this.accountId) return false;
    try {
      const token = this.availableToken();
      return !!token && token.accountId === this.accountId && !!token.accessToken && token.expiresAt > Date.now();
    } catch {
      return false;
    }
  }

  initializeAccount(accountId: string) {
    if (this.epoch === 0 && !this.transitioning) this.setAccount(accountId);
  }

  setAccount(accountId: string | null) {
    if (this.transitioning) return;
    if (accountId === this.accountId) return;
    this.accountId = accountId;
    this.epoch++;
    this.endEpoch();
    this.epochEnded = new Promise<void>((resolve) => { this.endEpoch = resolve; });
    this.ordered.clear();
    this.forget();
    this.update([]);
  }

  beginAccountTransition() {
    this.transitioning = true;
    this.accountId = null;
    this.epoch++;
    this.endEpoch();
    this.ordered.clear();
    this.forget();
    this.update([]);
  }

  private forget() {
    this.repeaters.clear();
    this.latestOrdered.clear();
    this.released.clear();
    this.recent.clear();
  }

  /** Removes an entry that is no longer running. An unsure one stops holding up the operations after it. */
  discard(id: number) {
    const operation = this.operations.find((entry) => entry.id === id);
    if (!operation || operation.status === "pending") return;
    if (operation.status === "succeeded" && !operation.notice) {
      this.recent.set(id, { scope: operation.scope, label: operation.label });
      if (this.recent.size > 50) this.recent.delete(this.recent.keys().next().value!);
    }
    this.released.get(id)?.();
    this.repeaters.delete(id);
    this.update(this.operations.filter((entry) => entry.id !== id));
  }

  /** Whether Try again is on offer: it is safe to repeat, it did not end well, and nothing newer of its kind has been sent. */
  canRepeat(id: number) {
    const operation = this.operations.find((entry) => entry.id === id);
    const again = this.repeaters.get(id);
    return !!operation && !!again && (operation.status === "failed" || operation.status === "unknown")
      && (!again.order || this.latestOrdered.get(again.order) === id);
  }

  /** Runs a repeatable operation again as a new attempt in place of the old entry. */
  repeat(id: number) {
    const again = this.repeaters.get(id);
    if (!again || !this.canRepeat(id)) return undefined;
    this.discard(id);
    return this.start(again);
  }

  addNotice(id: number, notice: string) {
    if (this.operations.some((operation) => operation.id === id)) {
      this.update(this.operations.map((operation) => operation.id === id && operation.status === "succeeded"
        ? { ...operation, notice } : operation));
      return;
    }
    const prev = this.recent.get(id);
    if (!prev) return;
    this.recent.delete(id);
    this.update([...this.operations, { id, ...prev, status: "succeeded", notice }]);
  }

  start<T>({
    scope,
    label,
    snapshot,
    authenticationError,
    order,
    repeatable,
    send,
  }: StartOptions<T>): { id: number; settled: Promise<Settled<T>> } {
    const id = ++this.nextId;
    if (repeatable) this.repeaters.set(id, { scope, label, snapshot, authenticationError, order, repeatable, send });
    if (order) this.latestOrdered.set(order, id);
    if (this.transitioning) return { id, settled: Promise.resolve({ status: "account-changed" }) };
    const accountId = this.accountId;
    const epoch = this.epoch;
    const copiedSnapshot = snapshot && Object.fromEntries(
      Object.entries(snapshot).map(([key, value]) => [key, typeof value === "string" ? value : [...value]]),
    );
    this.update([...this.operations, { id, scope, label, status: "pending", snapshot: copiedSnapshot }]);
    const isCurrent = () => this.epoch === epoch && this.accountId === accountId;
    const epochEnded = this.epochEnded;
    const previous = order && this.ordered.get(order);
    const ready = previous ? new Promise<void>((resolve) => {
      const finish = () => { unsubscribe(); resolve(); };
      const unsubscribe = this.subscribe(() => { if (!isCurrent()) finish(); });
      void previous.then(finish);
    }) : Promise.resolve();
    const settled = ready.then(async (): Promise<Settled<T>> => {
      if (!isCurrent()) return { status: "account-changed" };
      let token: AvailableToken | null;
      try {
        token = this.availableToken();
      } catch {
        console.error("Could not read the available save session.");
        token = null;
      }
      let outcome: SaveOutcome<T>;
      if (!accountId || !token || token.accountId !== accountId || !token.accessToken || token.expiresAt <= Date.now()) {
        outcome = { status: "failed", error: authenticationError };
      } else {
        try {
          outcome = await send(token.accessToken, isCurrent);
        } catch {
          outcome = { status: "unknown" };
        }
      }
      if (!isCurrent()) return { status: "account-changed" };
      this.update(this.operations.map((operation) => {
        if (operation.id !== id) return operation;
        if (outcome.status === "succeeded") return { id, scope, label, status: "succeeded", ...(outcome.notice ? { notice: outcome.notice } : {}) };
        if (outcome.status === "failed") return { ...operation, status: "failed", error: outcome.error };
        return { ...operation, status: "unknown" };
      }));
      return outcome;
    });
    if (order) {
      const tail = settled.then(async (outcome) => {
        if (outcome.status === "unknown") await Promise.race([epochEnded, new Promise<void>((resolve) => { this.released.set(id, resolve); })]);
        this.released.delete(id);
        if (this.ordered.get(order) === tail) this.ordered.delete(order);
      });
      this.ordered.set(order, tail);
    }
    return { id, settled };
  }

  private update(operations: readonly Operation[]) {
    this.operations = operations;
    for (const listener of this.listeners) listener();
  }
}
