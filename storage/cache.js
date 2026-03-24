export const PROFESSOR_CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export const DEFAULT_SETTINGS = {
  defaultSchoolName: "City College of New York"
};

const STORAGE_KEYS = {
  professorCache: "professorCache",
  schoolCache: "schoolCache",
  extensionSettings: "extensionSettings"
};

export async function getSettings() {
  const stored = await chrome.storage.local.get(STORAGE_KEYS.extensionSettings);

  return {
    ...DEFAULT_SETTINGS,
    ...(stored.extensionSettings ?? {})
  };
}

export async function setSettings(partialSettings) {
  const current = await getSettings();
  const next = {
    ...current,
    ...partialSettings
  };

  await chrome.storage.local.set({
    [STORAGE_KEYS.extensionSettings]: next
  });

  return next;
}

export async function getSchoolRecord(cacheKey) {
  const stored = await chrome.storage.local.get(STORAGE_KEYS.schoolCache);
  return stored.schoolCache?.[cacheKey] ?? null;
}

export async function setSchoolRecord(cacheKey, record) {
  const stored = await chrome.storage.local.get(STORAGE_KEYS.schoolCache);
  const schoolCache = {
    ...(stored.schoolCache ?? {}),
    [cacheKey]: record
  };

  await chrome.storage.local.set({
    [STORAGE_KEYS.schoolCache]: schoolCache
  });

  return record;
}

export async function getProfessorEntries(cacheKeys) {
  if (!cacheKeys.length) {
    return {};
  }

  const stored = await chrome.storage.local.get(STORAGE_KEYS.professorCache);
  const professorCache = stored.professorCache ?? {};
  const results = {};

  for (const cacheKey of cacheKeys) {
    results[cacheKey] = professorCache[cacheKey] ?? null;
  }

  return results;
}

export async function setProfessorEntry(cacheKey, record) {
  const stored = await chrome.storage.local.get(STORAGE_KEYS.professorCache);
  const professorCache = {
    ...(stored.professorCache ?? {}),
    [cacheKey]: record
  };

  await chrome.storage.local.set({
    [STORAGE_KEYS.professorCache]: professorCache
  });

  return record;
}

export function isFreshProfessorRecord(record) {
  if (!record?.lastFetched) {
    return false;
  }

  return Date.now() - record.lastFetched < PROFESSOR_CACHE_TTL_MS;
}
