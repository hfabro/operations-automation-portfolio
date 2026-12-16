// Volatile, explicitly owned factory session. No ambient state or browser APIs.
// Native replay validators are injected by the caller; this module owns only bytes and lifetime.
const requireCondition = (ok, message) => { if (!ok) throw Error(message); };
const recordEntries = value => {
  requireCondition(value !== null && typeof value === 'object' &&
    (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null),
    'Expected a plain source record.');
  return Reflect.ownKeys(value).map(key => {
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    requireCondition(typeof key === 'string' && descriptor && descriptor.enumerable &&
      Object.hasOwn(descriptor, 'value'), 'Source records require own enumerable data fields.');
    return [key, descriptor.value];
  });
};

// Registry must contain exactly the six admitted, distinct source keys.
// validate(raw) must be the native synchronous replay/restore function (throws on invalid bytes).
export function createFactorySession(registry) {
  requireCondition(Array.isArray(registry) && registry.length === 6, 'Six native source authorities required.');
  const definitions = registry.map(entry => {
    requireCondition(entry && typeof entry.key === 'string' && entry.key.length > 0 &&
      typeof entry.validate === 'function', 'Invalid native source registration.');
    return Object.freeze({ key: entry.key, validate: entry.validate });
  });
  const validators = new Map(definitions.map(({key,validate}) => [key,validate]));
  requireCondition(validators.size === 6, 'Duplicate native source key.');
  let values = new Map(), versions = new Map(), generation = 0, writes = 0;
  let disposed = false, busy = false;
  const live = () => {
    requireCondition(!disposed, 'Factory session disposed.');
    requireCondition(!busy, 'Factory session operation already active.');
  };
  const registered = key => requireCondition(validators.has(key), 'Unknown source key.');
  const raw = key => { registered(key); return values.get(key) ?? null; };
  const version = key => versions.get(key) ?? 0;
  const byte = value => requireCondition(value === null || typeof value === 'string', 'Source bytes must be a string or null.');

  // Compare every precondition and replay every proposed record before replacing the map.
  // No external callback runs after mutation starts; failed validation leaves all bytes intact.
  function transact(expected, next, invalidate = false) {
    live();
    busy = true;
    try {
      const before = new Map(recordEntries(expected));
      if (invalidate) requireCondition(before.size > 0, 'Reset requires explicit source preconditions.');
      const after = invalidate ? new Map([...before.keys()].map(key=>[key,null])) : new Map(recordEntries(next));
      for (const [key, prior] of before) {
        registered(key); byte(prior);
        requireCondition(raw(key) === prior, 'Stale memory source: ' + key);
      }
      for (const [key, value] of after) {
        registered(key); byte(value);
        requireCondition(before.has(key), 'Missing expected source: ' + key);
        if (value !== null) {
          const result = validators.get(key)(value);
          requireCondition(!(result && typeof result.then === 'function'), 'Native validator must be synchronous.');
        }
      }
      const replacement = new Map(values), revisions = new Map(versions);
      let changed = 0;
      for (const [key,value] of after) {
        if (raw(key) === value) continue;
        if (value === null) replacement.delete(key); else replacement.set(key,value);
        revisions.set(key,version(key)+1); changed++;
      }
      values = replacement; versions = revisions; writes += changed;
      // A reset/removal is a lifetime boundary, even if the bytes were already absent.
      if (invalidate || [...after.values()].some(value => value === null)) generation++;
    } finally { busy = false; }
  }

  // Each lease is bound to one lifetime. Controllers must hold their own lease, and
  // obtain another only on an intentional fresh mount/reset, never in a stale callback.
  function open() {
    live();
    const issued = generation, observed = new Map();
    let closed = false;
    const active = () => {
      live();
      requireCondition(!closed && issued === generation, 'Factory session handle revoked.');
    };
    const read = key => { active(); return raw(key); };
    const batch = (expected, next) => { active(); transact(expected,next); };
    // Native scoped journal load/commit/recover use getItem then setItem/removeItem.
    // Only a prior observed byte/version on this lease authorizes the write.
    const getItem = key => {
      const value = read(key);
      observed.set(key,{value,version:version(key)});
      return value;
    };
    const writeObserved = (key,value) => {
      active(); registered(key); byte(value);
      requireCondition(observed.has(key), 'Missing expected source: ' + key);
      const prior = observed.get(key); observed.delete(key);
      requireCondition(prior.version === version(key), 'Stale memory source: ' + key);
      transact({[key]:prior.value},{[key]:value});
    };
    const storage = Object.freeze({
      getItem,
      setItem(key,value) {
        requireCondition(typeof value === 'string', 'setItem requires native serialized bytes.');
        writeObserved(key,value);
      },
      removeItem: key => writeObserved(key,null)
    });
    return Object.freeze({ read, batch, storage, assertActive: active,
      close() { requireCondition(!busy, 'Factory session operation already active.'); closed = true; observed.clear(); } });
  }

  function reset(expected, confirmed) {
    live();
    requireCondition(confirmed === true, 'Scoped reset requires confirmation.');
    transact(expected,null,true);
  }
  function dispose() {
    if (disposed) return;
    live();
    disposed = true; generation++; values.clear(); versions.clear();
  }
  function restart(confirmed) {
    live();
    requireCondition(confirmed === true, 'Restart requires confirmation.');
    const replacement = createFactorySession(definitions);
    dispose();
    return replacement;
  }
  return Object.freeze({ open, reset, restart, dispose,
    stats() { live(); return Object.freeze({writes}); } });
}
