let pending: Promise<void> = Promise.resolve();

export function queueProgressOperation<T>(action: () => Promise<T>): Promise<T> {
  const operation = pending.then(action);
  pending = operation.then(() => undefined, () => undefined);
  return operation;
}

export function waitForProgressWrites() {
  return pending;
}
