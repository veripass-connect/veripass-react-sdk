import { createVeripassKeyProof, isSessionProtected } from '../../config/veripass-session-vault';
import { KEY_PROOF_HEADER, bearerTokenOf } from './transport-headers';

const FRAME_SEPARATOR = /\r?\n\r?\n/;

/**
 * The headers a service would send, for a request it cannot make with axios: a stream of server-sent
 * events read with `fetch`, since `EventSource` cannot carry a Bearer token or an api-key.
 */
export async function streamHeadersOf({ service, settings, url }) {
  const client = service.request(settings);
  const headers = Object.fromEntries(Object.entries(client.defaults.headers).filter(([, value]) => typeof value === 'string'));

  if (isSessionProtected()) {
    const proof = await createVeripassKeyProof({
      method: 'get',
      url,
      token: settings?.proofFor || bearerTokenOf(headers) || null,
    });

    if (proof) {
      headers[KEY_PROOF_HEADER] = proof;
    }
  }

  return { ...headers, Accept: 'text/event-stream', ...(settings?.headers || {}) };
}

/** One frame of the stream: its `event:` name and its `data:` lines, parsed as JSON when they are. */
export function readEventFrame(frame) {
  const lines = frame.split(/\r?\n/);
  const name =
    lines
      .find((line) => line.startsWith('event:'))
      ?.slice(6)
      .trim() || 'message';
  const text = lines
    .filter((line) => line.startsWith('data:'))
    .map((line) => line.slice(5).replace(/^ /, ''))
    .join('\n');

  if (!text) {
    return { name, data: null };
  }

  try {
    return { name, data: JSON.parse(text) };
  } catch (error) {
    return { name, data: text };
  }
}

/**
 * Reads a stream until it ends or `signal` aborts. Answers `{ success, status }`: a refused stream is
 * an answer, not an exception, so the caller decides whether to try again.
 */
export async function readEventStream({ url, headers, signal, onEvent }) {
  let response;

  try {
    response = await fetch(url, { method: 'GET', headers, signal, cache: 'no-store' });
  } catch (error) {
    return { success: false, status: 0, isAborted: Boolean(signal?.aborted) };
  }

  if (!response.ok || !response.body) {
    return { success: false, status: response.status };
  }

  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = '';

  try {
    for (;;) {
      const { value, done } = await reader.read();

      if (done) {
        break;
      }

      buffer += value;

      const frames = buffer.split(FRAME_SEPARATOR);

      buffer = frames.pop() || '';
      frames.filter((frame) => frame.trim() && !frame.startsWith(':')).forEach((frame) => onEvent(readEventFrame(frame)));
    }
  } catch (error) {
    return { success: false, status: response.status, isAborted: Boolean(signal?.aborted) };
  }

  return { success: true, status: response.status };
}
