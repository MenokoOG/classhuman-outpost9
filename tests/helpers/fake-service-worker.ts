/** A stand-in for navigator.serviceWorker that tests drive by hand. */
type Listener = () => void;

class Target {
  private readonly listeners = new Map<string, Listener[]>();
  addEventListener(type: string, listener: Listener): void {
    this.listeners.set(type, [...(this.listeners.get(type) ?? []), listener]);
  }
  emit(type: string): void {
    for (const listener of this.listeners.get(type) ?? []) listener();
  }
}

export class FakeWorker extends Target {
  readonly messages: unknown[] = [];
  constructor(public state: ServiceWorkerState) {
    super();
  }
  postMessage(message: unknown): void {
    this.messages.push(message);
  }
  become(state: ServiceWorkerState): void {
    this.state = state;
    this.emit("statechange");
  }
}

export class FakeRegistration extends Target {
  installing: FakeWorker | null = null;
  waiting: FakeWorker | null = null;
  active: FakeWorker | null = null;
}

export class FakeContainer extends Target {
  controller: FakeWorker | null = null;
  readonly registration = new FakeRegistration();
  readonly calls: { url: string; scope?: string }[] = [];
  rejectWith: Error | null = null;
  register(url: string, options?: { scope?: string }): Promise<FakeRegistration> {
    this.calls.push({ url, scope: options?.scope });
    return this.rejectWith ? Promise.reject(this.rejectWith) : Promise.resolve(this.registration);
  }
}

export const asContainer = (container: FakeContainer): ServiceWorkerContainer => container as unknown as ServiceWorkerContainer;
