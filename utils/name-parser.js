(function () {
  const IGNORED_NAMES = new Set([
    "",
    "staff",
    "instructor",
    "instructors",
    "tba",
    "to be announced",
    "arranged"
  ]);

  function extractProfessorNames(input) {
    const cleaned = cleanupInput(input);

    if (!cleaned) {
      return [];
    }

    const segments = splitByListSeparators(cleaned);
    const names = [];

    for (const segment of segments) {
      const normalized = cleanupName(segment);

      if (!isLikelyProfessorName(normalized)) {
        continue;
      }

      names.push(normalized);
    }

    return dedupe(names);
  }

  function normalizeForLookup(value) {
    return String(value ?? "")
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s]+/gu, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function cleanupInput(value) {
    return String(value ?? "")
      .replace(/\brmp[\s-]*rating[s]?\b/gi, " ")
      .replace(/\bInstructor\(s\)\s*:/gi, " ")
      .replace(/\bInstructor\s*:/gi, " ")
      .replace(/\bProfessor\(s\)\s*:/gi, " ")
      .replace(/\bProfessor\s*:/gi, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function splitByListSeparators(value) {
    const firstPass = value
      .split(/\n|;|\/|&|\band\b/gi)
      .map((entry) => entry.trim())
      .filter(Boolean);

    const finalSegments = [];

    for (const segment of firstPass) {
      const commaParts = segment.split(",").map((entry) => entry.trim()).filter(Boolean);

      if (commaParts.length === 2 && commaParts.every(isSingleToken)) {
        finalSegments.push(`${commaParts[1]} ${commaParts[0]}`);
        continue;
      }

      if (commaParts.length > 1 && commaParts.every((part) => part.split(/\s+/).length >= 2)) {
        finalSegments.push(...commaParts);
        continue;
      }

      finalSegments.push(segment);
    }

    return finalSegments;
  }

  function cleanupName(value) {
    return String(value ?? "")
      .replace(/\([^)]*\)/g, " ")
      .replace(/\b(Dr|Prof|Professor)\.?\s+/gi, " ")
      .replace(/\S+@\S+\.\S+/g, " ")
      .replace(/[|]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function isLikelyProfessorName(value) {
    if (!value) {
      return false;
    }

    if (IGNORED_NAMES.has(value.toLowerCase())) {
      return false;
    }

    const parts = value.split(/\s+/).filter(Boolean);

    if (parts.length < 2) {
      return false;
    }

    return parts.every((part) => /^[\p{L}.'-]+$/u.test(part));
  }

  function dedupe(values) {
    const seen = new Set();
    const deduped = [];

    for (const value of values) {
      const key = normalizeForLookup(value);

      if (!key || seen.has(key)) {
        continue;
      }

      seen.add(key);
      deduped.push(value);
    }

    return deduped;
  }

  function isSingleToken(value) {
    return value.split(/\s+/).filter(Boolean).length === 1;
  }

  window.NameParser = {
    extractProfessorNames,
    normalizeForLookup
  };
})();
