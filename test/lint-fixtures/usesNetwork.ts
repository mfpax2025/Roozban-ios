// Lint fixture: every line below must be rejected by the offline rules (see test/offlineLint.test.ts).
export async function load(): Promise<unknown> {
  const response = await fetch('https://example.com');
  const request = new XMLHttpRequest();
  const socket = new WebSocket('wss://example.com');
  const viaGlobal = globalThis.fetch;
  return [response, request, socket, viaGlobal];
}
