(() => {
  'use strict';
  const previous = 'pocha-satisfaction-v1:';
  const current = 'pocha-guest-cue-v1:';
  try {
    const marker = current + 'migrated';
    if (localStorage.getItem(marker) === null) {
      const oldKeys = Object.keys(localStorage).filter(key => key.startsWith(previous));
      for (const oldKey of oldKeys) {
        const newKey = current + oldKey.slice(previous.length);
        if (localStorage.getItem(newKey) === null) {
          localStorage.setItem(newKey, localStorage.getItem(oldKey));
        }
      }
      localStorage.setItem(marker, '1');
    }
    const previousPlayer = sessionStorage.getItem(previous + 'rank:current');
    if (previousPlayer && sessionStorage.getItem(current + 'rank:current') === null) {
      sessionStorage.setItem(current + 'rank:current', previousPlayer);
    }
  } catch {
    // The game can still start if browser storage is unavailable or full.
  }
})();
