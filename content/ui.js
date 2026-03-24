(function () {
  function renderProfessorRatings(hostElement, entries) {
    if (!hostElement || !entries.length) {
      return;
    }

    const container = ensureContainer(hostElement);
    const signature = JSON.stringify(
      entries.map(({ name, result }) => ({
        name,
        result
      }))
    );

    if (container.dataset.signature === signature) {
      return;
    }

    container.dataset.signature = signature;
    container.replaceChildren();

    for (const entry of entries) {
      container.appendChild(buildRatingRow(entry));
    }
  }

  function ensureContainer(hostElement) {
    const existing = hostElement.querySelector(".rmp-rating-container");

    if (existing) {
      return existing;
    }

    const container = document.createElement("div");
    container.className = "rmp-rating-container";
    hostElement.appendChild(container);
    return container;
  }

  function buildRatingRow(entry) {
    const row = document.createElement("div");
    row.className = "rmp-rating-row";

    const name = document.createElement("div");
    name.className = "rmp-rating-name";
    name.textContent = entry.name;
    row.appendChild(name);

    const result = entry.result;

    if (!result) {
      row.appendChild(buildState("No data returned"));
      return row;
    }

    if (result.error) {
      row.appendChild(buildState(result.error));
      return row;
    }

    if (!result.found) {
      row.appendChild(buildState("Professor not found or no ratings yet"));
      return row;
    }

    const summary = document.createElement("div");
    summary.className = "rmp-rating-summary";

    const rating = document.createElement("span");
    rating.className = `rmp-rating-pill ${getRatingClass(result.rating)}`;
    rating.textContent = `* ${formatNumber(result.rating)}`;
    summary.appendChild(rating);

    const difficulty = document.createElement("span");
    difficulty.className = "rmp-rating-meta";
    difficulty.textContent = `Difficulty ${formatNumber(result.difficulty)}`;
    summary.appendChild(difficulty);

    const reviews = document.createElement("span");
    reviews.className = "rmp-rating-meta";
    reviews.textContent = `${result.reviews ?? 0} review${result.reviews === 1 ? "" : "s"}`;
    summary.appendChild(reviews);

    if (typeof result.wouldTakeAgain === "number") {
      const wouldTakeAgain = document.createElement("span");
      wouldTakeAgain.className = "rmp-rating-meta";
      wouldTakeAgain.textContent = `${result.wouldTakeAgain}% take again`;
      summary.appendChild(wouldTakeAgain);
    }

    row.appendChild(summary);

    if (result.tags?.length) {
      const tags = document.createElement("div");
      tags.className = "rmp-tag-list";

      for (const tag of result.tags) {
        const chip = document.createElement("span");
        chip.className = "rmp-tag-chip";
        chip.textContent = `${tag.tagName} (${tag.tagCount})`;
        tags.appendChild(chip);
      }

      row.appendChild(tags);
    }

    if (result.profileUrl) {
      const link = document.createElement("a");
      link.className = "rmp-rating-link";
      link.href = result.profileUrl;
      link.target = "_blank";
      link.rel = "noreferrer";
      link.textContent = "View on RMP";
      row.appendChild(link);
    }

    return row;
  }

  function buildState(message) {
    const state = document.createElement("div");
    state.className = "rmp-rating-state";
    state.textContent = message;
    return state;
  }

  function formatNumber(value) {
    if (typeof value !== "number" || Number.isNaN(value)) {
      return "N/A";
    }

    return value.toFixed(1);
  }

  function getRatingClass(value) {
    if (typeof value !== "number" || Number.isNaN(value)) {
      return "rmp-rating-pill--unknown";
    }

    if (value < 2) {
      return "rmp-rating-pill--low";
    }

    if (value < 4) {
      return "rmp-rating-pill--medium";
    }

    return "rmp-rating-pill--high";
  }

  window.RmpUi = {
    renderProfessorRatings
  };
})();
