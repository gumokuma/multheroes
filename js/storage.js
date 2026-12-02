const prefix = 'multheroes.';

export function read(key, fallback) {
  try {
    const value = localStorage.getItem(prefix + key);
    if (value === null) return fallback;
    return key === 'theme' ? value : JSON.parse(value);
  } catch {
    return fallback;
  }
}

export function write(key, value) {
  try {
    if (value === null) localStorage.removeItem(prefix + key);
    else localStorage.setItem(prefix + key, key === 'theme' ? value : JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
