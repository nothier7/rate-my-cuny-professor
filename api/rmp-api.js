const GRAPHQL_URL = "https://www.ratemyprofessors.com/graphql";

const SCHOOL_SEARCH_QUERY = `
  query NewSearchSchoolsQuery($query: SchoolSearchQuery) {
    newSearch {
      schools(query: $query) {
        edges {
          node {
            id
            legacyId
            name
            city
            state
          }
        }
      }
    }
  }
`;

const TEACHER_SEARCH_QUERY = `
  query NewSearchTeachersQuery($query: TeacherSearchQuery!, $count: Int) {
    newSearch {
      teachers(query: $query, first: $count) {
        edges {
          node {
            id
            legacyId
            firstName
            lastName
            avgRating
            avgDifficulty
            numRatings
            wouldTakeAgainPercentRounded
            teacherRatingTags {
              tagName
              tagCount
            }
            school {
              id
              legacyId
              name
            }
          }
        }
      }
    }
  }
`;

export async function searchSchool(schoolName) {
  const data = await postGraphQL(
    SCHOOL_SEARCH_QUERY,
    "NewSearchSchoolsQuery",
    {
      query: {
        text: schoolName
      }
    }
  );

  const edges = data?.newSearch?.schools?.edges ?? [];
  const bestMatch = pickBestSchoolMatch(edges, schoolName);

  return bestMatch?.node ?? null;
}

export async function searchProfessor(professorName, schoolId) {
  const data = await postGraphQL(
    TEACHER_SEARCH_QUERY,
    "NewSearchTeachersQuery",
    {
      count: 8,
      query: {
        text: professorName,
        schoolID: schoolId,
        fallback: true
      }
    }
  );

  const edges = data?.newSearch?.teachers?.edges ?? [];
  const bestMatch = pickBestTeacherMatch(edges, professorName);

  return bestMatch?.node ?? null;
}

export async function fetchProfessorRatings(professorName, schoolId) {
  const teacher = await searchProfessor(professorName, schoolId);

  if (!teacher) {
    return null;
  }

  return {
    id: teacher.id,
    legacyId: teacher.legacyId,
    firstName: teacher.firstName,
    lastName: teacher.lastName,
    rating: teacher.avgRating,
    difficulty: teacher.avgDifficulty,
    reviews: teacher.numRatings,
    wouldTakeAgain: teacher.wouldTakeAgainPercentRounded,
    tags: normalizeTags(teacher.teacherRatingTags),
    school: teacher.school
  };
}

async function postGraphQL(query, operationName, variables) {
  const response = await fetch(GRAPHQL_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      query,
      operationName,
      variables
    })
  });

  if (!response.ok) {
    throw new Error(`RMP request failed with status ${response.status}`);
  }

  const payload = await response.json();

  if (payload.errors?.length) {
    throw new Error(payload.errors.map((entry) => entry.message).join("; "));
  }

  return payload.data;
}

function pickBestSchoolMatch(edges, schoolName) {
  const target = normalizeName(schoolName);
  let best = null;
  let bestScore = -1;

  for (const edge of edges) {
    const school = edge?.node;

    if (!school) {
      continue;
    }

    const candidate = normalizeName(school.name);
    let score = 0;

    if (candidate === target) {
      score += 100;
    } else if (candidate.startsWith(target)) {
      score += 50;
    } else if (candidate.includes(target) || target.includes(candidate)) {
      score += 25;
    }

    if (score > bestScore) {
      best = edge;
      bestScore = score;
    }
  }

  return best ?? edges[0] ?? null;
}

function pickBestTeacherMatch(edges, professorName) {
  const target = normalizeName(professorName);
  const targetTokens = target.split(" ").filter(Boolean);
  let best = null;
  let bestScore = -1;

  for (const edge of edges) {
    const teacher = edge?.node;

    if (!teacher) {
      continue;
    }

    const fullName = normalizeName(`${teacher.firstName} ${teacher.lastName}`);
    const fullTokens = fullName.split(" ").filter(Boolean);
    let score = 0;

    if (fullName === target) {
      score += 100;
    }

    if (targetTokens.length >= 2 && fullTokens.length >= 2) {
      const firstNameMatches = fullTokens[0] === targetTokens[0];
      const lastNameMatches =
        fullTokens[fullTokens.length - 1] === targetTokens[targetTokens.length - 1];

      if (firstNameMatches) {
        score += 25;
      }

      if (lastNameMatches) {
        score += 50;
      }
    }

    if (fullName.includes(target) || target.includes(fullName)) {
      score += 15;
    }

    score += Math.min(Number(teacher.numRatings) || 0, 20);

    if (score > bestScore) {
      best = edge;
      bestScore = score;
    }
  }

  const minimumScore = targetTokens.length >= 2 ? 75 : 100;
  return bestScore >= minimumScore ? best : null;
}

function normalizeTags(tags) {
  return (tags ?? [])
    .map((tag) => ({
      tagName: String(tag?.tagName ?? "").trim(),
      tagCount: Number(tag?.tagCount) || 0
    }))
    .filter((tag) => tag.tagName)
    .sort((left, right) => right.tagCount - left.tagCount || left.tagName.localeCompare(right.tagName))
    .slice(0, 5);
}

function normalizeName(value) {
  return String(value ?? "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}
