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
  private endEpoch!: () => void;
  private epochEnded = new Promise<void>((resolve) => { this.endEpoch = resolve; });

  constructor(private readonly availableToken: () => AvailableToken | null) {}

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  };

  getSnapshot = () => this.operations;

  getAccountId = () => this.accountId;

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
    this.update([]);
  }

  beginAccountTransition() {
    this.transitioning = true;
    this.accountId = null;
    this.epoch++;
    this.endEpoch();
    this.ordered.clear();
    this.update([]);
  }

  discard(id: number) {
    this.update(this.operations.filter((operation) => operation.id !== id || operation.status === "pending" || operation.status === "unknown"));
  }

  addNotice(id: number, notice: string) {
    this.update(this.operations.map((operation) => operation.id === id && operation.status === "succeeded"
      ? { ...operation, notice } : operation));
  }

  start<T>({
    scope,
    label,
    snapshot,
    authenticationError,
    order,
    send,
  }: {
    scope: string;
    label: string;
    snapshot?: RecoverySnapshot;
    authenticationError: string;
    order?: string;
    send: (accessToken: string, isCurrentAccount: () => boolean) => Promise<SaveOutcome<T>>;
  }): { id: number; settled: Promise<Settled<T>> } {
    const id = ++this.nextId;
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
        if (outcome.status === "unknown") await epochEnded;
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
