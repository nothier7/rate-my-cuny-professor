(function () {
  const PROFESSOR_SELECTORS = [
    'div.rightnclear[title="Instructor(s)"]',
    '[title="Instructor(s)"]',
    '[data-title="Instructor(s)"]'
  ];

  let scanTimer = null;
  let isScanning = false;

  scheduleScan();
  observeDomChanges();

  function observeDomChanges() {
    const observer = new MutationObserver(() => {
      scheduleScan();
    });

    observer.observe(document.documentElement, {
      childList: true,
      subtree: true
    });
  }

  function scheduleScan() {
    window.clearTimeout(scanTimer);
    scanTimer = window.setTimeout(runScan, 250);
  }

  async function runScan() {
    if (isScanning || !window.NameParser || !window.RmpUi) {
      return;
    }

    isScanning = true;

    try {
      const targets = collectProfessorTargets();

      if (!targets.length) {
        return;
      }

      const uniqueProfessors = dedupe(
        targets.flatMap((target) => target.professors)
      );

      if (!uniqueProfessors.length) {
        return;
      }

      const response = await chrome.runtime.sendMessage({
        type: "FETCH_RMP_DATA",
        professors: uniqueProfessors,
        schoolName: detectSchoolName()
      });

      const results = response?.results ?? {};

      for (const target of targets) {
        const entries = target.professors.map((name) => ({
          name,
          result: results[name] ?? null
        }));

        window.RmpUi.renderProfessorRatings(target.element, entries);
      }
    } catch (error) {
      console.error("Professor rating overlay failed", error);
    } finally {
      isScanning = false;
    }
  }

  function collectProfessorTargets() {
    const seen = new Set();
    const targets = [];

    for (const selector of PROFESSOR_SELECTORS) {
      const nodes = document.querySelectorAll(selector);

      for (const node of nodes) {
        if (!(node instanceof HTMLElement) || seen.has(node)) {
          continue;
        }

        seen.add(node);

        const rawText = getNodeText(node);
        const professors = window.NameParser.extractProfessorNames(rawText);

        if (!professors.length) {
          continue;
        }

        targets.push({
          element: node,
          professors
        });
      }
    }

    return targets;
  }

  function getNodeText(node) {
    const clone = node.cloneNode(true);
    clone.querySelectorAll(".rmp-rating-container").forEach((element) => element.remove());
    return clone.textContent ?? "";
  }

  function detectSchoolName() {
    const candidates = [
      document.querySelector('meta[name="school-name"]')?.getAttribute("content"),
      document.querySelector("[data-school-name]")?.getAttribute("data-school-name"),
      document.querySelector("#schoolName")?.textContent,
      document.title
    ];

    for (const candidate of candidates) {
      const cleaned = String(candidate ?? "").trim();

      if (cleaned && cleaned.length <= 120) {
        return cleaned;
      }
    }

    return undefined;
  }

  function dedupe(values) {
    const seen = new Set();
    const deduped = [];

    for (const value of values) {
      const key = window.NameParser.normalizeForLookup(value);

      if (!key || seen.has(key)) {
        continue;
      }

      seen.add(key);
      deduped.push(value);
    }

    return deduped;
  }
})();
