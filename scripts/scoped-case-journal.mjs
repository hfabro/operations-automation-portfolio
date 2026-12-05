// Replay is the sole authority for projected state. Storage contains commands only.
const limit = 32 * 1024;
const commandLimit = 32;
export const checkpointLimit = limit;

export function canonical(value) {
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  if (value !== null && typeof value === 'object') {
    return '{' + Object.keys(value).sort().map(key => JSON.stringify(key) + ':' + canonical(value[key])).join(',') + '}';
  }
  if (value === undefined || typeof value === 'number' && !Number.isFinite(value)) throw Error('Invalid checkpoint value.');
  return JSON.stringify(value);
}

export function exactFields(value, keys) {
  if (!value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).length !== keys.length ||
      keys.some(key => !Object.hasOwn(value, key))) throw Error('Unexpected or missing fields.');
}

export function scopedJournal({ format, scope, source, key, roles, initial, reduce }) {
  function command(expectedRevision, action, actor, payload) {
    if (!Number.isInteger(expectedRevision) || expectedRevision < 0 || expectedRevision >= commandLimit ||
        !Object.hasOwn(roles, action) || roles[action] !== actor) throw Error('Invalid revision, action or role.');
    return { id: scope + '/' + (expectedRevision + 1), scope, source, expectedRevision, action, actor, payload };
  }

  const empty = () => ({ commands: [], state: initial() });
  const serialize = commands => canonical({ format, version: 1, scope, source, commands });

  function append(checkpoint, event) {
    exactFields(event, ['id', 'scope', 'source', 'expectedRevision', 'action', 'actor', 'payload']);
    const expected = command(event.expectedRevision, event.action, event.actor, event.payload);
    if (canonical(event) !== canonical(expected)) throw Error('Wrong source or command identity.');
    const prior = checkpoint.commands[event.expectedRevision];
    if (prior) {
      if (canonical(prior) !== canonical(event)) throw Error('Conflicting command identity.');
      return checkpoint;
    }
    if (event.expectedRevision !== checkpoint.commands.length) throw Error('Stale command revision.');
    return { commands: [...checkpoint.commands, event], state: reduce(checkpoint.state, event) };
  }

  function restore(raw) {
    if (typeof raw !== 'string' || raw.length > limit || new TextEncoder().encode(raw).length > limit) {
      throw Error('Checkpoint exceeds the 32 KiB limit.');
    }
    let envelope;
    try { envelope = JSON.parse(raw); } catch { throw Error('Checkpoint must be valid JSON.'); }
    exactFields(envelope, ['format', 'version', 'scope', 'source', 'commands']);
    const { commands } = envelope;
    if (envelope.format !== format || envelope.version !== 1 || envelope.scope !== scope || envelope.source !== source ||
        !Array.isArray(commands) || commands.length > commandLimit) throw Error('Checkpoint belongs to a different case or source.');
    const checkpoint = commands.reduce(append, empty());
    if (serialize(checkpoint.commands) !== raw) throw Error('Choose an exact downloaded checkpoint.');
    return checkpoint;
  }

  function preview(previousRaw, event) {
    const current = previousRaw === null ? empty() : restore(previousRaw);
    const next = append(current, event);
    if (next === current) return { raw: previousRaw, ...current };
    const raw = serialize(next.commands);
    return { raw, ...restore(raw) };
  }

  function load(storage) {
    const raw = storage.getItem(key);
    return { raw, ...(raw === null ? empty() : restore(raw)) };
  }

  function recover(storage, previousRaw, nextRaw) {
    if (storage.getItem(key) !== previousRaw) throw Error('The saved case changed. Reopen the workspace and review again.');
    const next = nextRaw === null ? empty() : restore(nextRaw);
    if (nextRaw !== previousRaw) {
      if (nextRaw === null) storage.removeItem(key);
      else storage.setItem(key, nextRaw);
    }
    return { raw: nextRaw, ...next };
  }

  return Object.freeze({ command, empty, serialize, restore, preview, load, recover,
    commit(storage, previousRaw, event) {
      return recover(storage, previousRaw, preview(previousRaw, event).raw);
    } });
}
