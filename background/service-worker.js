import {
  DEFAULT_SETTINGS,
  getProfessorEntries,
  getSchoolRecord,
  getSettings,
  isFreshProfessorRecord,
  setProfessorEntry,
  setSchoolRecord,
  setSettings
} from "../storage/cache.js";
import { fetchProfessorRatings, searchSchool } from "../api/rmp-api.js";

const inFlightProfessorRequests = new Map();
const inFlightSchoolRequests = new Map();

chrome.runtime.onInstalled.addListener(async () => {
  const stored = await chrome.storage.local.get("extensionSettings");

  if (!stored.extensionSettings) {
    await setSettings(DEFAULT_SETTINGS);
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type !== "FETCH_RMP_DATA") {
    return undefined;
  }

  handleProfessorLookup(message)
    .then((payload) => sendResponse(payload))
    .catch((error) => {
      sendResponse({
        ok: false,
        error: error.message,
        results: buildErrorResults(message.professors ?? [], "Unable to reach RateMyProfessors")
      });
    });

  return true;
});

async function handleProfessorLookup(message) {
  const professors = dedupeNames(message.professors ?? []);
  const settings = await getSettings();
  const requestedSchoolName = cleanString(message.schoolName);
  const defaultSchoolName = settings.defaultSchoolName || DEFAULT_SETTINGS.defaultSchoolName;

  if (!professors.length) {
    return {
      ok: true,
      school: null,
      results: {}
    };
  }

  let school = null;

  if (requestedSchoolName) {
    school = await getOrResolveSchool(requestedSchoolName);
  }

  if (!school) {
    school = await getOrResolveSchool(defaultSchoolName);
  }

  if (!school) {
    return {
      ok: false,
      error: `Could not resolve school "${requestedSchoolName || defaultSchoolName}" on RateMyProfessors`,
      results: buildErrorResults(professors, "School not found")
    };
  }

  const cacheKeys = professors.map((name) => buildProfessorCacheKey(name, school.id));
  const cachedEntries = await getProfessorEntries(cacheKeys);
  const results = {};
  const pending = [];

  professors.forEach((name, index) => {
    const cacheKey = cacheKeys[index];
    const record = cachedEntries[cacheKey];

    if (isFreshProfessorRecord(record)) {
      results[name] = toPublicResult(record);
      return;
    }

    pending.push(
      getOrFetchProfessor(name, school).then((result) => {
        results[name] = result;
      })
    );
  });

  await Promise.all(pending);

  return {
    ok: true,
    school,
    results
  };
}

async function getOrResolveSchool(schoolName) {
  const cacheKey = normalizeKey(schoolName);

  if (!cacheKey) {
    return null;
  }

  const cached = await getSchoolRecord(cacheKey);

  if (cached?.id) {
    return cached;
  }

  if (inFlightSchoolRequests.has(cacheKey)) {
    return inFlightSchoolRequests.get(cacheKey);
  }

  const request = (async () => {
    const school = await searchSchool(schoolName);

    if (!school) {
      return null;
    }

    const record = {
      id: school.id,
      legacyId: school.legacyId,
      name: school.name,
      city: school.city,
      state: school.state,
      lastFetched: Date.now()
    };

    await setSchoolRecord(cacheKey, record);
    return record;
  })();

  inFlightSchoolRequests.set(cacheKey, request);

  try {
    return await request;
  } finally {
    inFlightSchoolRequests.delete(cacheKey);
  }
}

async function getOrFetchProfessor(name, school) {
  const cacheKey = buildProfessorCacheKey(name, school.id);

  if (inFlightProfessorRequests.has(cacheKey)) {
    return inFlightProfessorRequests.get(cacheKey);
  }

  const request = (async () => {
    const rating = await fetchProfessorRatings(name, school.id);
    const now = Date.now();

    if (!rating) {
      const notFoundRecord = {
        notFound: true,
        lastFetched: now,
        schoolId: school.id,
        schoolName: school.name
      };

      await setProfessorEntry(cacheKey, notFoundRecord);
      return toPublicResult(notFoundRecord);
    }

    const record = {
      ...rating,
      schoolId: school.id,
      schoolName: school.name,
      lastFetched: now
    };

    await setProfessorEntry(cacheKey, record);
    return toPublicResult(record);
  })();

  inFlightProfessorRequests.set(cacheKey, request);

  try {
    return await request;
  } finally {
    inFlightProfessorRequests.delete(cacheKey);
  }
}

function toPublicResult(record) {
  if (!record) {
    return {
      found: false,
      notFound: true
    };
  }

  if (record.notFound) {
    return {
      found: false,
      notFound: true,
      schoolName: record.schoolName
    };
  }

  return {
    found: true,
    id: record.id,
    legacyId: record.legacyId,
    rating: record.rating,
    difficulty: record.difficulty,
    reviews: record.reviews,
    wouldTakeAgain: record.wouldTakeAgain,
    tags: record.tags ?? [],
    schoolName: record.schoolName,
    profileUrl: record.legacyId
      ? `https://www.ratemyprofessors.com/professor/${record.legacyId}`
      : null
  };
}

function buildErrorResults(professors, message) {
  return Object.fromEntries(
    professors.map((name) => [
      name,
      {
        found: false,
        error: message
      }
    ])
  );
}

function dedupeNames(names) {
  const seen = new Set();
  const deduped = [];

  for (const name of names) {
    const cleaned = cleanString(name);

    if (!cleaned) {
      continue;
    }

    const key = normalizeKey(cleaned);

    if (seen.has(key)) {
      continue;
    }

    seen.add(key);
    deduped.push(cleaned);
  }

  return deduped;
}

function buildProfessorCacheKey(name, schoolId) {
  return `${schoolId}::${normalizeKey(name)}`;
}

function normalizeKey(value) {
  return cleanString(value)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function cleanString(value) {
  return String(value ?? "").trim();
}
