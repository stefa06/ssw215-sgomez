const projectsSection = document.getElementById("projects");
const filterInput = document.getElementById("filter-input");
const categoryFilter = document.getElementById("category-filter");
const statusFilter = document.getElementById("status-filter");
const projectCount = document.getElementById("project-count");
const clearSearch = document.querySelector(".clear-search");
const createForm = document.querySelector(".project-create");
const formTitle = document.getElementById("project-form-title");
const newTitleInput = document.getElementById("new-title");
const newDescriptionInput = document.getElementById("new-description");
const newTechnologiesInput = document.getElementById("new-technologies");
const newCategoryInput = document.getElementById("new-category");
const newGithubUrlInput = document.getElementById("new-github-url");
const newStatusInput = document.getElementById("new-status");
const cancelEditButton = document.getElementById("cancel-edit");
const projectCards = projectsSection?.querySelector(".project-cards");
const projectStatus = document.querySelector(".project-status");
const createButton = createForm?.querySelector('button[type="submit"]');
const savedCount = document.querySelector(".saved-count");
const aiForm = document.getElementById("ai-form");
const aiIdeaInput = document.getElementById("ai-idea");
const aiGenerateButton = document.getElementById("ai-generate");
const aiStatus = document.getElementById("ai-status");
let editingProjectId = null;

if (
  !(projectsSection instanceof HTMLElement) ||
  !(filterInput instanceof HTMLInputElement) ||
  !(categoryFilter instanceof HTMLSelectElement) ||
  !(statusFilter instanceof HTMLSelectElement) ||
  !(projectCount instanceof HTMLElement) ||
  !(clearSearch instanceof HTMLButtonElement) ||
  !(createForm instanceof HTMLFormElement) ||
  !(formTitle instanceof HTMLElement) ||
  !(newTitleInput instanceof HTMLInputElement) ||
  !(newDescriptionInput instanceof HTMLTextAreaElement) ||
  !(newTechnologiesInput instanceof HTMLInputElement) ||
  !(newCategoryInput instanceof HTMLInputElement) ||
  !(newGithubUrlInput instanceof HTMLInputElement) ||
  !(newStatusInput instanceof HTMLSelectElement) ||
  !(cancelEditButton instanceof HTMLButtonElement) ||
  !(projectCards instanceof HTMLElement) ||
  !(projectStatus instanceof HTMLElement) ||
  !(createButton instanceof HTMLButtonElement) ||
  !(savedCount instanceof HTMLElement) ||
  !(aiForm instanceof HTMLFormElement) ||
  !(aiIdeaInput instanceof HTMLTextAreaElement) ||
  !(aiGenerateButton instanceof HTMLButtonElement) ||
  !(aiStatus instanceof HTMLElement)
) {
  throw new Error("The portfolio project controls are missing.");
}

function showStatus(message, isError = false) {
  projectStatus.textContent = message;
  projectStatus.setAttribute("role", isError ? "alert" : "status");
}

function showAiStatus(message, isError = false) {
  aiStatus.textContent = message;
  aiStatus.setAttribute("role", isError ? "alert" : "status");
}

async function readResponse(response) {
  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error(`The server returned an invalid response (${response.status}).`);
  }

  if (!response.ok) {
    throw new Error(
      typeof data.error === "string"
        ? data.error
        : `The request failed (${response.status}).`,
    );
  }
  return data;
}

function applyFilter() {
  const cards = Array.from(projectCards.querySelectorAll(".card"));
  const query = filterInput.value.trim().toLocaleLowerCase();
  const category = categoryFilter.value;
  const status = statusFilter.value;
  let visibleCount = 0;

  for (const card of cards) {
    const matchesText = card.textContent.toLocaleLowerCase().includes(query);
    const matchesCategory = !category || card.dataset.category === category;
    const matchesStatus = !status || card.dataset.status === status;
    const matches = matchesText && matchesCategory && matchesStatus;
    card.classList.toggle("hidden", !matches);
    if (matches) {
      visibleCount += 1;
    }
  }

  const hasFilter = query !== "" || category !== "" || status !== "";
  clearSearch.disabled = !hasFilter;
  projectCount.textContent =
    visibleCount === 0
      ? "No projects found—try another search or filter."
      : hasFilter
        ? `Showing ${visibleCount} of ${cards.length} projects.`
        : `Showing ${cards.length} projects.`;
}

function updateSavedCount() {
  const count = projectCards.querySelectorAll(
    '.favorite-button[aria-pressed="true"]',
  ).length;
  savedCount.textContent =
    count === 0
      ? "No projects saved."
      : `${count} ${count === 1 ? "project" : "projects"} saved.`;
}

function updateCategoryOptions() {
  const currentCategory = categoryFilter.value;
  const categories = Array.from(
    new Set(
      Array.from(projectCards.querySelectorAll(".card"))
        .map((card) => card.dataset.category)
        .filter(Boolean),
    ),
  ).sort((left, right) => left.localeCompare(right));
  categoryFilter.replaceChildren(new Option("All categories", ""));
  for (const category of categories) {
    categoryFilter.add(new Option(category, category));
  }
  categoryFilter.value = categories.includes(currentCategory)
    ? currentCategory
    : "";
}

function addDetail(details, label, value) {
  const detail = document.createElement("p");
  detail.className = "project-detail";
  const detailLabel = document.createElement("strong");
  detailLabel.textContent = `${label}: `;
  detail.append(detailLabel, value || "Not specified");
  details.append(detail);
}

function createProjectCard(project) {
  const card = document.createElement("article");
  card.className = "card";
  card.dataset.projectId = String(project.id);
  card.dataset.category = project.category;
  card.dataset.status = project.status;

  const title = document.createElement("h3");
  title.className = "card__title";
  title.textContent = project.title;
  card.append(title);

  const author = document.createElement("p");
  author.className = "card__author";
  author.textContent = `By ${project.author_name || "Unknown"}`;
  card.append(author);

  const meta = document.createElement("div");
  meta.className = "card__meta";
  for (const value of [project.category, project.status]) {
    const badge = document.createElement("span");
    badge.className = "project-badge";
    badge.textContent = value;
    meta.append(badge);
  }
  card.append(meta);

  const favoriteButton = document.createElement("button");
  favoriteButton.className = "favorite-button";
  favoriteButton.type = "button";
  favoriteButton.setAttribute("aria-pressed", "false");
  favoriteButton.setAttribute("aria-label", `Save ${project.title}`);
  favoriteButton.textContent = "♡ Save project";
  card.append(favoriteButton);

  const detailsId = `project-details-${project.id}`;
  const projectDetails = document.createElement("div");
  projectDetails.className = "project-details";
  projectDetails.id = detailsId;
  projectDetails.hidden = true;
  addDetail(projectDetails, "Description", project.description);
  addDetail(projectDetails, "Technologies", project.technologies);
  addDetail(projectDetails, "Category", project.category);
  addDetail(projectDetails, "Status", project.status);

  const githubDetail = document.createElement("p");
  githubDetail.className = "project-detail";
  const githubLabel = document.createElement("strong");
  githubLabel.textContent = "GitHub URL: ";
  githubDetail.append(githubLabel);
  if (project.github_url) {
    const githubLink = document.createElement("a");
    githubLink.href = project.github_url;
    githubLink.target = "_blank";
    githubLink.rel = "noopener";
    githubLink.textContent = project.github_url;
    githubDetail.append(githubLink);
  } else {
    githubDetail.append("Not specified");
  }
  projectDetails.append(githubDetail);
  card.append(projectDetails);

  const actions = document.createElement("div");
  actions.className = "project-actions";

  const detailsButton = document.createElement("button");
  detailsButton.className = "details-button";
  detailsButton.type = "button";
  detailsButton.setAttribute("aria-expanded", "false");
  detailsButton.setAttribute("aria-controls", detailsId);
  detailsButton.textContent = "More details";
  actions.append(detailsButton);

  const editButton = document.createElement("button");
  editButton.className = "details-button edit-button";
  editButton.type = "button";
  editButton.textContent = "Edit project";
  editButton.setAttribute("aria-label", `Edit ${project.title}`);
  actions.append(editButton);

  const deleteButton = document.createElement("button");
  deleteButton.className = "details-button delete-button";
  deleteButton.type = "button";
  deleteButton.textContent = "Delete project";
  deleteButton.setAttribute("aria-label", `Delete ${project.title}`);
  actions.append(deleteButton);
  card.append(actions);
  return card;
}

function projectIsValid(project) {
  return (
    project !== null &&
    typeof project === "object" &&
    Number.isInteger(project.id) &&
    typeof project.title === "string" &&
    typeof project.description === "string" &&
    typeof project.technologies === "string" &&
    typeof project.category === "string" &&
    typeof project.github_url === "string" &&
    typeof project.status === "string" &&
    (project.author_name === null || typeof project.author_name === "string")
  );
}

function renderProjects(projects) {
  projectCards.replaceChildren(...projects.map(createProjectCard));
  updateCategoryOptions();
  applyFilter();
  updateSavedCount();
}

async function loadProjects() {
  projectCount.textContent = "Loading projects...";
  showStatus("");

  try {
    const response = await fetch("/api/projects", { method: "GET" });
    const projects = await readResponse(response);
    if (!Array.isArray(projects) || projects.some((project) => !projectIsValid(project))) {
      throw new Error("The server returned an invalid project list.");
    }
    renderProjects(projects);
  } catch (error) {
    projectCount.textContent = "Projects could not be loaded.";
    showStatus(`Unable to load projects: ${error.message}`, true);
  }
}

function resetProjectForm() {
  editingProjectId = null;
  createForm.reset();
  formTitle.textContent = "Add a Project";
  createButton.textContent = "Add Project";
  cancelEditButton.hidden = true;
}

function startEditing(card) {
  editingProjectId = Number(card.dataset.projectId);
  newTitleInput.value = card.querySelector(".card__title").textContent;
  newDescriptionInput.value = card.querySelector(
    ".project-detail strong",
  ).nextSibling.textContent.trim();
  const details = Array.from(card.querySelectorAll(".project-detail"));
  newTechnologiesInput.value = details[1].lastChild.textContent.trim();
  newCategoryInput.value = card.dataset.category;
  const githubLink = card.querySelector(".project-detail a");
  newGithubUrlInput.value = githubLink ? githubLink.href : "";
  newStatusInput.value = card.dataset.status;
  formTitle.textContent = "Edit Project";
  createButton.textContent = "Save Changes";
  cancelEditButton.hidden = false;
  newTitleInput.focus();
  createForm.scrollIntoView({ behavior: "smooth", block: "center" });
}

filterInput.addEventListener("input", applyFilter);
categoryFilter.addEventListener("change", applyFilter);
statusFilter.addEventListener("change", applyFilter);
clearSearch.addEventListener("click", () => {
  filterInput.value = "";
  categoryFilter.value = "";
  statusFilter.value = "";
  applyFilter();
});
cancelEditButton.addEventListener("click", resetProjectForm);

createForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  createButton.disabled = true;
  showStatus("");
  const projectData = {
    title: newTitleInput.value.trim(),
    description: newDescriptionInput.value.trim(),
    technologies: newTechnologiesInput.value.trim(),
    category: newCategoryInput.value.trim(),
    github_url: newGithubUrlInput.value.trim(),
    status: newStatusInput.value,
  };
  const projectId = editingProjectId;

  try {
    const response = await fetch(
      projectId === null ? "/api/projects" : `/api/projects/${projectId}`,
      {
        method: projectId === null ? "POST" : "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(projectData),
      },
    );
    const project = await readResponse(response);
    if (!projectIsValid(project)) {
      throw new Error("The server returned an invalid project.");
    }

    if (projectId === null) {
      projectCards.append(createProjectCard(project));
      showStatus("Project added successfully.");
    } else {
      const oldCard = projectCards.querySelector(
        `.card[data-project-id="${projectId}"]`,
      );
      const replacement = createProjectCard(project);
      if (oldCard) {
        const wasSaved =
          oldCard.querySelector(".favorite-button").getAttribute("aria-pressed") ===
          "true";
        const wasExpanded =
          oldCard.querySelector(".details-button").getAttribute("aria-expanded") ===
          "true";
        if (wasSaved) {
          const button = replacement.querySelector(".favorite-button");
          button.setAttribute("aria-pressed", "true");
          button.setAttribute("aria-label", `Unsave ${project.title}`);
          button.textContent = "♥ Saved";
          replacement.classList.add("card--saved");
        }
        projectCards.replaceChild(replacement, oldCard);
        if (wasExpanded) {
          replacement.querySelector(".project-details").hidden = false;
          const button = replacement.querySelector(".details-button");
          button.setAttribute("aria-expanded", "true");
          button.textContent = "Hide details";
        }
      }
      showStatus("Project updated successfully.");
    }

    resetProjectForm();
    updateCategoryOptions();
    applyFilter();
    updateSavedCount();
  } catch (error) {
    showStatus(error.message, true);
  } finally {
    createButton.disabled = false;
  }
});

projectsSection.addEventListener("click", async (event) => {
  if (!(event.target instanceof Element)) {
    return;
  }

  const card = event.target.closest(".card");
  if (!(card instanceof HTMLElement)) {
    return;
  }

  const favoriteButton = event.target.closest(".favorite-button");
  if (favoriteButton instanceof HTMLButtonElement) {
    const isSaved = favoriteButton.getAttribute("aria-pressed") !== "true";
    favoriteButton.setAttribute("aria-pressed", String(isSaved));
    favoriteButton.setAttribute(
      "aria-label",
      `${isSaved ? "Unsave" : "Save"} ${card.querySelector(".card__title").textContent}`,
    );
    favoriteButton.textContent = isSaved ? "♥ Saved" : "♡ Save project";
    card.classList.toggle("card--saved", isSaved);
    updateSavedCount();
    return;
  }

  const detailsButton = event.target.closest(".details-button");
  if (
    detailsButton instanceof HTMLButtonElement &&
    detailsButton.classList.contains("edit-button")
  ) {
    startEditing(card);
    return;
  }

  if (
    detailsButton instanceof HTMLButtonElement &&
    detailsButton.classList.contains("delete-button")
  ) {
    const title = card.querySelector(".card__title").textContent;
    if (!window.confirm(`Delete "${title}"? This cannot be undone.`)) {
      return;
    }

    const id = card.dataset.projectId;
    try {
      const response = await fetch(`/api/projects/${id}`, { method: "DELETE" });
      await readResponse(response);
      card.remove();
      if (editingProjectId === Number(id)) {
        resetProjectForm();
      }
      updateCategoryOptions();
      applyFilter();
      updateSavedCount();
      showStatus("Project deleted successfully.");
    } catch (error) {
      showStatus(error.message, true);
    }
    return;
  }

  if (detailsButton instanceof HTMLButtonElement) {
    const isExpanded = detailsButton.getAttribute("aria-expanded") !== "true";
    const details = card.querySelector(".project-details");
    details.hidden = !isExpanded;
    detailsButton.setAttribute("aria-expanded", String(isExpanded));
    detailsButton.textContent = isExpanded ? "Hide details" : "More details";
  }
});

aiForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  aiGenerateButton.disabled = true;
  aiGenerateButton.textContent = "Generating...";
  showAiStatus("Generating project details...");

  try {
    const response = await fetch("/api/ai/process", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idea: aiIdeaInput.value.trim() }),
    });
    const generated = await readResponse(response);
    if (
      typeof generated.title !== "string" ||
      typeof generated.description !== "string" ||
      typeof generated.category !== "string" ||
      typeof generated.technologies !== "string"
    ) {
      throw new Error("The AI service returned invalid project details.");
    }

    resetProjectForm();
    newTitleInput.value = generated.title;
    newDescriptionInput.value = generated.description;
    newCategoryInput.value = generated.category;
    newTechnologiesInput.value = generated.technologies;
    newGithubUrlInput.value = "";
    newStatusInput.value = "Planned";
    showAiStatus("Generated details are ready to review. Submit the project form to save.");
    formTitle.textContent = "Review Generated Project";
    createForm.scrollIntoView({ behavior: "smooth", block: "center" });
    newTitleInput.focus();
  } catch (error) {
    showAiStatus(error.message, true);
  } finally {
    aiGenerateButton.disabled = false;
    aiGenerateButton.textContent = "Generate project details";
  }
});

loadProjects();
