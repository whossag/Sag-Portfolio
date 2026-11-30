"use strict";

const viewButtons = Array.from(document.querySelectorAll(".photo-view-button"));
const categoryFilters = document.querySelector("#photo-category-filters");
const results = document.querySelector("#photo-results");
const lightbox = document.querySelector("#photo-lightbox");
const lightboxImage = document.querySelector("#photo-lightbox-image");
const lightboxCaption = document.querySelector("#photo-lightbox-caption");
const lightboxClose = document.querySelector(".photo-lightbox__close");
const portfolioDataUrl = new URL("../data/portfoliofoto.json", window.location.href);
const portfolioPhotoDirectoryUrl = new URL("../Media/Portfolio/Foto/", portfolioDataUrl);

let portfolio;
let photosById;
let projectsById;
let activeView = "projects";
let activeCategoryId = null;
let activeProjectId = null;

function assertUniqueIds(items, label) {
  const ids = new Set();

  items.forEach((item) => {
    if (!item || typeof item.id !== "string" || !item.id.trim()) {
      throw new Error(`Hay un elemento sin identificador válido en ${label}.`);
    }
    if (ids.has(item.id)) {
      throw new Error(`El identificador "${item.id}" está duplicado en ${label}.`);
    }

    ids.add(item.id);
  });

  return ids;
}

function validatePortfolio(data) {
  if (!data || !Array.isArray(data.categories) || !Array.isArray(data.projects) || !Array.isArray(data.photos)) {
    throw new Error("El JSON debe incluir las listas categories, projects y photos.");
  }

  const categoryIds = assertUniqueIds(data.categories, "categories");
  const projectIds = assertUniqueIds(data.projects, "projects");
  const photoIds = assertUniqueIds(data.photos, "photos");

  data.categories.forEach((category) => {
    if (typeof category.label !== "string" || !category.label.trim()) {
      throw new Error(`La categoría "${category.id}" necesita una etiqueta.`);
    }
  });

  data.projects.forEach((project) => {
    if (
      typeof project.title !== "string"
      || !project.title.trim()
      || typeof project.description !== "string"
      || !project.description.trim()
      || !Number.isInteger(project.year)
      || typeof project.coverPhotoId !== "string"
    ) {
      throw new Error(`El proyecto "${project.id}" tiene metadatos incompletos.`);
    }
  });

  data.photos.forEach((photo) => {
    if (
      typeof photo.src !== "string"
      || !photo.src.trim()
      || typeof photo.projectId !== "string"
      || !Array.isArray(photo.categoryIds)
      || photo.categoryIds.length === 0
      || typeof photo.description !== "string"
      || !photo.description.trim()
      || typeof photo.alt !== "string"
      || !photo.alt.trim()
      || typeof photo.featured !== "boolean"
    ) {
      throw new Error(`La fotografía "${photo.id}" tiene metadatos incompletos.`);
    }
    const sourceUrl = new URL(photo.src, portfolioDataUrl);
    if (
      sourceUrl.origin !== portfolioPhotoDirectoryUrl.origin
      || !sourceUrl.pathname.startsWith(portfolioPhotoDirectoryUrl.pathname)
    ) {
      throw new Error(`La fotografía "${photo.id}" debe estar dentro de Media/Portfolio/Foto.`);
    }
    if (!projectIds.has(photo.projectId)) {
      throw new Error(`La fotografía "${photo.id}" apunta a un proyecto inexistente.`);
    }

    const assignedCategories = new Set();
    photo.categoryIds.forEach((categoryId) => {
      if (!categoryIds.has(categoryId)) {
        throw new Error(`La fotografía "${photo.id}" apunta a la categoría "${categoryId}" inexistente.`);
      }
      if (assignedCategories.has(categoryId)) {
        throw new Error(`La categoría "${categoryId}" está repetida en la fotografía "${photo.id}".`);
      }
      assignedCategories.add(categoryId);
    });
  });

  data.projects.forEach((project) => {
    const cover = data.photos.find((photo) => photo.id === project.coverPhotoId);
    if (!photoIds.has(project.coverPhotoId) || !cover || cover.projectId !== project.id) {
      throw new Error(`La portada del proyecto "${project.id}" debe ser una de sus fotografías.`);
    }
  });
}

function createElement(tagName, className, text) {
  const element = document.createElement(tagName);
  if (className) {
    element.className = className;
  }
  if (text !== undefined) {
    element.textContent = text;
  }

  return element;
}

function photoUrl(photo) {
  return new URL(photo.src, portfolioDataUrl).href;
}

function createPhotoButton(photo) {
  const button = createElement("button", "photo-tile");
  button.type = "button";
  button.setAttribute("aria-label", `Ampliar fotografía: ${photo.alt}`);

  const image = createElement("img", "photo-tile__image");
  image.src = photoUrl(photo);
  image.alt = "";
  image.loading = "lazy";
  image.decoding = "async";
  button.append(image);

  if (photo.featured) {
    button.append(createElement("span", "photo-tile__badge", "Destacada"));
  }

  button.addEventListener("click", () => openLightbox(photo));
  return button;
}

function openLightbox(photo) {
  lightboxImage.src = photoUrl(photo);
  lightboxImage.alt = photo.alt;
  lightboxCaption.textContent = photo.description;
  lightbox.showModal();
  lightboxClose.focus();
}

function showEmptyState(message) {
  results.replaceChildren(createElement("p", "photo-empty-state", message));
}

function renderProjectGallery(project) {
  const projectPhotos = portfolio.photos.filter((photo) => photo.projectId === project.id);
  const heading = createElement("div", "photo-section-heading");
  const backButton = createElement("button", "photo-back-button", "← Todos los proyectos");
  backButton.type = "button";
  backButton.addEventListener("click", () => {
    activeProjectId = null;
    renderResults();
  });

  const titleGroup = createElement("div", "photo-section-heading__copy");
  titleGroup.append(createElement("h2", "photo-section-title", project.title));
  titleGroup.append(createElement("p", "photo-section-description", project.description));
  titleGroup.append(createElement("p", "photo-project-year", String(project.year)));
  heading.append(backButton, titleGroup);

  const gallery = createElement("div", "photo-gallery");
  projectPhotos.forEach((photo) => gallery.append(createPhotoButton(photo)));
  results.replaceChildren(heading, gallery);
}

function projectPreviewPhotos(project) {
  const projectPhotos = portfolio.photos.filter((photo) => photo.projectId === project.id);
  const cover = photosById.get(project.coverPhotoId);
  const otherPhotos = projectPhotos
    .filter((photo) => photo.id !== project.coverPhotoId)
    .sort((first, second) => Number(second.featured) - Number(first.featured));

  return [cover, ...otherPhotos].slice(0, 3);
}

function renderProjectCards() {
  if (portfolio.projects.length === 0) {
    showEmptyState("Pronto encontrarás aquí proyectos de fotografía.");
    return;
  }

  const grid = createElement("div", "photo-project-grid");
  portfolio.projects.forEach((project) => {
    const card = createElement("button", "photo-project-card");
    card.type = "button";
    card.setAttribute("aria-label", `${project.title}, ${project.year}. Ver proyecto.`);

    const stack = createElement("span", "photo-project-card__stack");
    projectPreviewPhotos(project).forEach((photo, index) => {
      const image = createElement("img", "photo-project-card__image");
      image.src = photoUrl(photo);
      image.alt = "";
      image.loading = "lazy";
      image.decoding = "async";
      image.dataset.stackIndex = String(index);
      stack.append(image);
    });

    const copy = createElement("span", "photo-project-card__copy");
    copy.append(createElement("span", "photo-project-card__title", project.title));
    copy.append(createElement("span", "photo-project-card__meta", String(project.year)));
    copy.append(createElement("span", "photo-project-card__description", project.description));
    card.append(stack, copy);
    card.addEventListener("click", () => {
      activeProjectId = project.id;
      renderResults();
    });
    grid.append(card);
  });

  results.replaceChildren(grid);
}

function renderCategoryFilters() {
  const allButton = createElement("button", "photo-filter-button", `Todas (${portfolio.photos.length})`);
  allButton.type = "button";
  allButton.setAttribute("aria-pressed", String(activeCategoryId === null));
  allButton.addEventListener("click", () => {
    activeCategoryId = null;
    renderCategoryFilters();
    renderResults();
  });

  const buttons = [allButton];
  portfolio.categories.forEach((category) => {
    const count = portfolio.photos.filter((photo) => photo.categoryIds.includes(category.id)).length;
    const button = createElement("button", "photo-filter-button", `${category.label} (${count})`);
    button.type = "button";
    button.setAttribute("aria-pressed", String(activeCategoryId === category.id));
    button.addEventListener("click", () => {
      activeCategoryId = category.id;
      renderCategoryFilters();
      renderResults();
    });
    buttons.push(button);
  });

  categoryFilters.replaceChildren(...buttons);
}

function renderCategoryGallery() {
  const category = portfolio.categories.find((item) => item.id === activeCategoryId);
  const photos = activeCategoryId === null
    ? portfolio.photos
    : portfolio.photos.filter((photo) => photo.categoryIds.includes(activeCategoryId));

  if (photos.length === 0) {
    showEmptyState(category
      ? `Aún no hay fotografías en la categoría ${category.label}.`
      : "Pronto encontrarás aquí fotografías.");
    return;
  }

  const title = category ? category.label : "Todas las fotografías";
  const heading = createElement("h2", "photo-section-title", title);
  const gallery = createElement("div", "photo-gallery");
  photos.forEach((photo) => gallery.append(createPhotoButton(photo)));
  results.replaceChildren(heading, gallery);
}

function renderResults() {
  results.setAttribute("aria-busy", "false");
  if (activeView === "projects") {
    categoryFilters.hidden = true;
    if (activeProjectId) {
      renderProjectGallery(projectsById.get(activeProjectId));
    } else {
      renderProjectCards();
    }
    return;
  }

  categoryFilters.hidden = false;
  renderCategoryGallery();
}

viewButtons.forEach((button) => {
  button.addEventListener("click", () => {
    activeView = button.dataset.view;
    activeProjectId = null;
    activeCategoryId = null;
    viewButtons.forEach((viewButton) => {
      viewButton.setAttribute("aria-pressed", String(viewButton === button));
    });
    if (portfolio) {
      renderCategoryFilters();
      renderResults();
    }
  });
});

lightboxClose.addEventListener("click", () => lightbox.close());
lightbox.addEventListener("click", (event) => {
  if (event.target === lightbox) {
    lightbox.close();
  }
});
lightbox.addEventListener("close", () => {
  lightboxImage.removeAttribute("src");
  lightboxImage.alt = "";
  lightboxCaption.textContent = "";
});

async function loadPortfolio() {
  try {
    const response = await fetch(portfolioDataUrl);
    if (!response.ok) {
      throw new Error(`No se pudo cargar el portfolio (HTTP ${response.status}).`);
    }

    const data = await response.json();
    validatePortfolio(data);
    portfolio = data;
    photosById = new Map(data.photos.map((photo) => [photo.id, photo]));
    projectsById = new Map(data.projects.map((project) => [project.id, project]));
    renderCategoryFilters();
    renderResults();
  } catch (error) {
    console.error("No se pudo cargar el portfolio de fotografía.", error);
    results.setAttribute("aria-busy", "false");
    showEmptyState("No se pudo cargar el portfolio. Inténtalo de nuevo más tarde.");
  }
}

loadPortfolio();
