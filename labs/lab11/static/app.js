const projectsSection = document.getElementById("projects");

if (!(projectsSection instanceof HTMLElement)) {
  throw new Error("The projects section is required.");
}

const filterInput = document.getElementById("filter-input");
const projectCount = document.getElementById("project-count");
const createForm = document.querySelector(".project-create");
const newTitleInput = document.getElementById("new-title");
const smartCreateForm = document.querySelector(".smart-create");
const smartNotesInput = document.getElementById("smart-notes");
const projectCards = projectsSection.querySelector(".project-cards");
const createButton = createForm && createForm.querySelector('button[type="submit"]');
const smartCreateButton =
  smartCreateForm && smartCreateForm.querySelector('button[type="submit"]');
const githubImportForm = document.querySelector(".github-import");
const githubOwnerInput = document.getElementById("repo-owner");
const githubRepoInput = document.getElementById("repo-name");
const githubImportStatus = document.getElementById("github-import-status");
const githubDraftPanel = document.getElementById("github-draft-panel");
const githubDraftName = document.getElementById("github-draft-name");
const githubDraftSummary = document.getElementById("github-draft-summary");
const githubDraftTechnologies = document.getElementById("github-draft-technologies");
const githubDraftDifficulty = document.getElementById("github-draft-difficulty");
const githubFeedback = document.getElementById("github-feedback");
const githubRefineButton = document.getElementById("github-refine");
const githubRefineBlindButton = document.getElementById("github-refine-blind");
const githubApproveButton = document.getElementById("github-approve");
const githubFetchButton =
  githubImportForm && githubImportForm.querySelector('button[type="submit"]');
let githubSessionId = null;

if (
  !(filterInput instanceof HTMLInputElement) ||
  !(projectCount instanceof HTMLElement) ||
  !(createForm instanceof HTMLFormElement) ||
  !(newTitleInput instanceof HTMLInputElement) ||
  !(smartCreateForm instanceof HTMLFormElement) ||
  !(smartNotesInput instanceof HTMLTextAreaElement) ||
  !(projectCards instanceof HTMLElement) ||
  !(createButton instanceof HTMLButtonElement) ||
  !(smartCreateButton instanceof HTMLButtonElement) ||
  !(githubImportForm instanceof HTMLFormElement) ||
  !(githubOwnerInput instanceof HTMLInputElement) ||
  !(githubRepoInput instanceof HTMLInputElement) ||
  !(githubImportStatus instanceof HTMLElement) ||
  !(githubDraftPanel instanceof HTMLElement) ||
  !(githubDraftName instanceof HTMLElement) ||
  !(githubDraftSummary instanceof HTMLElement) ||
  !(githubDraftTechnologies instanceof HTMLElement) ||
  !(githubDraftDifficulty instanceof HTMLElement) ||
  !(githubFeedback instanceof HTMLTextAreaElement) ||
  !(githubRefineButton instanceof HTMLButtonElement) ||
  !(githubRefineBlindButton instanceof HTMLButtonElement) ||
  !(githubApproveButton instanceof HTMLButtonElement) ||
  !(githubFetchButton instanceof HTMLButtonElement)
) {
  throw new Error("The project filter, count, and create forms are required.");
}

function applyFilter() {
  const cards = Array.from(projectsSection.querySelectorAll(".card"));
  const query = filterInput.value.trim().toLocaleLowerCase();
  let visibleCount = 0;

  for (const card of cards) {
    const matches = card.textContent.toLocaleLowerCase().includes(query);
    card.classList.toggle("hidden", !matches);
    if (matches) {
      visibleCount += 1;
    }
  }

  projectCount.textContent = `Showing ${visibleCount} of ${cards.length} projects`;
  console.log(
    cards
      .filter((card) => !card.classList.contains("hidden"))
      .map((card) => card.querySelector(".card__title").textContent.trim()),
  );
}

function updateTrendingBadge(card, likes) {
  let badge = card.querySelector(".trending-badge");

  if (likes > 10 && !badge) {
    badge = document.createElement("p");
    badge.className = "trending-badge";
    badge.textContent = "Trending";
    const likeCount = card.querySelector(".like-count");
    likeCount.parentElement.before(badge);
  } else if (likes <= 10 && badge) {
    badge.remove();
  }
}

function createProjectCard(project) {
  const card = document.createElement("article");
  card.className = "card";
  card.dataset.projectId = String(project.id);

  const title = document.createElement("h3");
  title.className = "card__title";
  title.textContent = project.title;
  card.append(title);

  if (typeof project.author_name === "string") {
    const author = document.createElement("p");
    author.className = "card__author";
    author.textContent = `By ${project.author_name}`;
    card.append(author);
  }

  const description = document.createElement("p");
  description.textContent = project.summary || project.description;
  card.append(description);

  if (project.summary && project.description) {
    const projectDescription = document.createElement("p");
    projectDescription.textContent = project.description;
    card.append(projectDescription);
  }

  if (project.technologies) {
    const technologies = document.createElement("p");
    technologies.textContent = `Technologies: ${project.technologies}`;
    card.append(technologies);
  }

  if (project.difficulty) {
    const difficulty = document.createElement("p");
    difficulty.textContent = `Difficulty: ${project.difficulty}`;
    card.append(difficulty);
  }

  if (project.likes > 10) {
    const badge = document.createElement("p");
    badge.className = "trending-badge";
    badge.textContent = "Trending";
    card.append(badge);
  }

  const likes = document.createElement("p");
  const likeCount = document.createElement("span");
  likeCount.className = "like-count";
  likeCount.textContent = String(project.likes);
  likes.append(likeCount, " likes");
  card.append(likes);

  const upvoteButton = document.createElement("button");
  upvoteButton.className = "button upvote-btn";
  upvoteButton.type = "button";
  upvoteButton.textContent = "Upvote";
  card.append(upvoteButton);

  return card;
}

async function appendCreatedProject(response) {
  if (!response.ok) {
    throw new Error(`Create project request failed with status ${response.status}.`);
  }
  if (response.status !== 201) {
    throw new Error(`Expected create project status 201, received ${response.status}.`);
  }

  const project = await response.json();
  if (
    !Number.isInteger(project.id) ||
    typeof project.title !== "string" ||
    typeof project.description !== "string" ||
    !Number.isInteger(project.likes) ||
    typeof project.summary !== "string" ||
    typeof project.technologies !== "string" ||
    typeof project.difficulty !== "string"
  ) {
    throw new Error("The create project response contained invalid project data.");
  }

  projectCards.append(createProjectCard(project));
  applyFilter();
}

filterInput.addEventListener("input", applyFilter);

createForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  createButton.disabled = true;

  try {
    const response = await fetch("/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: newTitleInput.value }),
    });
    await appendCreatedProject(response);
    newTitleInput.value = "";
  } catch (error) {
    console.error("Failed to create project:", error);
  } finally {
    createButton.disabled = false;
  }
});

smartCreateForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  smartCreateButton.disabled = true;

  try {
    const response = await fetch("/api/projects/smart", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ notes: smartNotesInput.value }),
    });
    await appendCreatedProject(response);
    smartNotesInput.value = "";
  } catch (error) {
    console.error("Failed to smart-create project:", error);
  } finally {
    smartCreateButton.disabled = false;
  }
});

function isValidGitHubDraft(draft) {
  return (
    draft &&
    typeof draft.title === "string" &&
    typeof draft.summary === "string" &&
    Array.isArray(draft.technologies) &&
    draft.technologies.every((technology) => typeof technology === "string") &&
    ["Beginner", "Intermediate", "Advanced"].includes(draft.difficulty)
  );
}

function showGitHubDraft(draft) {
  if (!isValidGitHubDraft(draft)) {
    throw new Error("The GitHub import response contained an invalid draft.");
  }

  githubDraftName.textContent = draft.title;
  githubDraftSummary.textContent = draft.summary;
  githubDraftTechnologies.textContent = draft.technologies.join(", ");
  githubDraftDifficulty.textContent = draft.difficulty;
  githubDraftPanel.classList.remove("hidden");
}

githubImportForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  githubFetchButton.disabled = true;
  githubSessionId = null;
  githubDraftPanel.classList.add("hidden");
  githubImportStatus.textContent = "";

  try {
    const response = await fetch("/api/projects/git-start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        owner: githubOwnerInput.value,
        repo: githubRepoInput.value,
      }),
    });
    if (!response.ok) {
      throw new Error(`GitHub import request failed with status ${response.status}.`);
    }

    const data = await response.json();
    if (typeof data.session_id !== "string" || !isValidGitHubDraft(data.draft)) {
      throw new Error("The GitHub import response contained invalid data.");
    }

    githubSessionId = data.session_id;
    showGitHubDraft(data.draft);
    githubImportStatus.textContent = "Draft fetched. Review it before saving.";
  } catch (error) {
    githubImportStatus.textContent = error.message;
    console.error("Failed to fetch GitHub project draft:", error);
  } finally {
    githubFetchButton.disabled = false;
  }
});

githubRefineButton.addEventListener("click", async () => {
  if (!githubSessionId) {
    githubImportStatus.textContent = "Fetch a draft before sending feedback.";
    return;
  }

  githubRefineButton.disabled = true;
  githubImportStatus.textContent = "";
  try {
    const response = await fetch("/api/projects/git-refine", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        session_id: githubSessionId,
        feedback: githubFeedback.value,
      }),
    });
    if (!response.ok) {
      throw new Error(`Draft refinement failed with status ${response.status}.`);
    }

    const data = await response.json();
    showGitHubDraft(data);
    githubFeedback.value = "";
    githubImportStatus.textContent = "Draft updated.";
  } catch (error) {
    githubImportStatus.textContent = error.message;
    console.error("Failed to refine GitHub project draft:", error);
  } finally {
    githubRefineButton.disabled = false;
  }
});

githubRefineBlindButton.addEventListener("click", async () => {
  if (!githubSessionId) {
    githubImportStatus.textContent = "Fetch a draft before sending feedback.";
    return;
  }

  githubRefineBlindButton.disabled = true;
  githubImportStatus.textContent = "";
  try {
    const response = await fetch("/api/projects/git-refine-blind", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        session_id: githubSessionId,
        feedback: githubFeedback.value,
      }),
    });
    if (!response.ok) {
      throw new Error(`Blind draft refinement failed with status ${response.status}.`);
    }

    const data = await response.json();
    showGitHubDraft(data);
    githubFeedback.value = "";
    githubImportStatus.textContent = "Blind draft displayed. Stored history unchanged.";
  } catch (error) {
    githubImportStatus.textContent = error.message;
    console.error("Failed to blind-refine GitHub project draft:", error);
  } finally {
    githubRefineBlindButton.disabled = false;
  }
});

githubApproveButton.addEventListener("click", async () => {
  if (!githubSessionId) {
    githubImportStatus.textContent = "Fetch a draft before approving it.";
    return;
  }

  githubApproveButton.disabled = true;
  githubImportStatus.textContent = "";
  try {
    const response = await fetch("/api/projects/git-commit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ session_id: githubSessionId }),
    });
    await appendCreatedProject(response);
    githubSessionId = null;
    githubDraftPanel.classList.add("hidden");
    githubImportStatus.textContent = "Project approved and saved.";
  } catch (error) {
    githubImportStatus.textContent = error.message;
    console.error("Failed to save GitHub project:", error);
  } finally {
    githubApproveButton.disabled = false;
  }
});

projectsSection.addEventListener("click", async (event) => {
  if (!(event.target instanceof Element)) {
    return;
  }

  const upvoteButton = event.target.closest(".upvote-btn");
  const card = upvoteButton && upvoteButton.closest(".card");
  const likeCount = card && card.querySelector(".like-count");
  const projectId = card && card.dataset.projectId;

  if (
    !(upvoteButton instanceof HTMLButtonElement) ||
    !(card instanceof HTMLElement) ||
    !(likeCount instanceof HTMLElement) ||
    !projectId
  ) {
    return;
  }

  upvoteButton.disabled = true;

  try {
    const response = await fetch(`/api/projects/${projectId}/upvote`, { method: "POST" });
    if (!response.ok) {
      throw new Error(`Upvote request failed with status ${response.status}.`);
    }

    const data = await response.json();
    if (!Number.isInteger(data.likes)) {
      throw new Error("The upvote response did not include an integer like count.");
    }
    likeCount.textContent = String(data.likes);
    updateTrendingBadge(card, data.likes);
  } catch (error) {
    console.error("Failed to upvote project:", error);
  } finally {
    upvoteButton.disabled = false;
  }
});

applyFilter();
