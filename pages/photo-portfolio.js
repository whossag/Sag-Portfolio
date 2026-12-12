"use strict";

const viewButtons = Array.from(document.querySelectorAll(".photo-view-button, .photo-floating-view-button"));
const photoViewSwitch = document.querySelector(".photo-view-switch");
const categoryFilters = document.querySelector("#photo-category-filters");
const results = document.querySelector("#photo-results");
const portfolioContent = document.querySelector(".photo-portfolio-content");
const portfolioIntro = portfolioContent.querySelector(".contact-intro");
const stickyControls = document.querySelector("#photo-sticky-controls");
const stickyCategoryPicker = document.querySelector("#photo-sticky-category-picker");
const stickyCategoryToggle = document.querySelector("#photo-sticky-category-toggle");
const categoryMenu = document.querySelector("#photo-category-menu");
const stickyBackButton = document.querySelector("#photo-sticky-back-button");
const lightbox = document.querySelector("#photo-lightbox");
const lightboxImage = document.querySelector("#photo-lightbox-image");
const lightboxCaption = document.querySelector("#photo-lightbox-caption");
const lightboxClose = document.querySelector(".photo-lightbox__close");
const lightboxPrevious = document.querySelector("#photo-lightbox-previous");
const lightboxNext = document.querySelector("#photo-lightbox-next");
const lightboxCounter = document.querySelector("#photo-lightbox-counter");
const portfolioDataUrl = new URL("../data/portfoliofoto.json", window.location.href);
const portfolioPhotoDirectoryUrl = new URL("../Media/Portfolio/Foto/", portfolioDataUrl);
const svgNamespace = "http://www.w3.org/2000/svg";
const categoryIconShapes = {
  todas: [
    { tagName: "path", attributes: { d: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z" } },
  ],
  tag: [
    { tagName: "path", attributes: { d: "M20 13 13 20 4 11V4h7l9 9Z" } },
    { tagName: "circle", attributes: { cx: "8", cy: "8", r: "1" } },
  ],
  moda: [
    { tagName: "path", attributes: { d: "M12 4a2 2 0 1 0-2 2v2l-7 5v2h18v-2l-7-5" } },
  ],
  producto: [
    { tagName: "path", attributes: { d: "m12 3 9 5v8l-9 5-9-5V8l9-5Z" } },
    { tagName: "path", attributes: { d: "m3.5 8.2 8.5 4.7 8.5-4.7M12 13v8" } },
  ],
  paisaje: [
    { tagName: "circle", attributes: { cx: "17", cy: "6", r: "2" } },
    { tagName: "path", attributes: { d: "m3 20 6-8 4 5 3-4 5 7H3Z" } },
  ],
  editorial: [
    { tagName: "path", attributes: { d: "M5 4h11a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2V4Z" } },
    { tagName: "path", attributes: { d: "M8 8h6M8 12h6M8 16h6" } },
  ],
};

let portfolio;
let photosById;
let projectsById;
let activeView = "projects";
let activeCategoryId = null;
let activeProjectId = null;
let lightboxPhotos = [];
let lightboxIndex = -1;
let lightboxSlideAnimation;
let lightboxEntranceAnimation;
let lightboxEntranceTimer;
const viewStates = {
  projects: { scrollY: 0, projectId: null },
  categories: { scrollY: 0, categoryId: null },
};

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
      || typeof photo.alt !== "string"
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

function createCategoryIcon(categoryId) {
  const icon = document.createElementNS(svgNamespace, "svg");
  icon.classList.add("photo-filter-button__icon");
  icon.setAttribute("viewBox", "0 0 24 24");
  icon.setAttribute("aria-hidden", "true");

  const shapes = Object.prototype.hasOwnProperty.call(categoryIconShapes, categoryId)
    ? categoryIconShapes[categoryId]
    : categoryIconShapes.todas;
  shapes.forEach(({ tagName, attributes }) => {
    const shape = document.createElementNS(svgNamespace, tagName);
    Object.entries(attributes).forEach(([name, value]) => shape.setAttribute(name, value));
    icon.append(shape);
  });

  return icon;
}

function setCategoryMenuOpen(isOpen) {
  const wasOpen = !categoryMenu.hidden;
  categoryMenu.hidden = !isOpen;
  stickyCategoryToggle.setAttribute("aria-expanded", String(isOpen));
  if (!isOpen && wasOpen && categoryMenu.contains(document.activeElement)) {
    stickyCategoryToggle.focus();
  }
}

function isElementInViewport(element) {
  if (!element || element.hidden) {
    return false;
  }

  const bounds = element.getBoundingClientRect();
  return bounds.bottom > 0 && bounds.top < window.innerHeight;
}

function setScrollControlVisibility(element, isVisible) {
  element.dataset.visible = String(isVisible);
  element.setAttribute("aria-hidden", String(!isVisible));
}

function syncStickyControls() {
  setScrollControlVisibility(stickyControls, !isElementInViewport(photoViewSwitch));

  const showCategoryPicker = activeView === "categories"
    && !isElementInViewport(categoryFilters);
  setScrollControlVisibility(stickyCategoryPicker, showCategoryPicker);
  if (!showCategoryPicker) {
    setCategoryMenuOpen(false);
  }

  const originalBackButton = results.querySelector(".photo-back-button");
  const showStickyBackButton = activeView === "projects"
    && Boolean(activeProjectId)
    && !isElementInViewport(originalBackButton);
  setScrollControlVisibility(stickyBackButton, showStickyBackButton);
}

function setActiveView(nextView) {
  if (nextView === activeView) {
    return;
  }

  const currentState = viewStates[activeView];
  currentState.scrollY = window.scrollY;
  if (activeView === "projects") {
    currentState.projectId = activeProjectId;
  } else {
    currentState.categoryId = activeCategoryId;
  }

  activeView = nextView;
  const nextState = viewStates[activeView];
  activeProjectId = activeView === "projects" ? nextState.projectId : null;
  activeCategoryId = activeView === "categories" ? nextState.categoryId : null;
  setCategoryMenuOpen(false);

  if (portfolio) {
    renderCategoryFilters();
    renderResults();
    window.scrollTo(0, nextState.scrollY);
    requestAnimationFrame(syncStickyControls);
  }
}

function showAllProjects() {
  activeProjectId = null;
  viewStates.projects.projectId = null;
  viewStates.projects.scrollY = 0;
  renderResults();
  window.scrollTo(0, 0);
  requestAnimationFrame(syncStickyControls);
}

function photoUrl(photo) {
  return new URL(photo.src, portfolioDataUrl).href;
}

function createPhotoButton(photo, galleryPhotos, isProjectGallery = false) {
  const button = createElement("button", "photo-tile");
  button.type = "button";
  button.dataset.photoId = photo.id;
  button.setAttribute("aria-label", photo.alt.trim()
    ? `Ampliar fotografía: ${photo.alt}`
    : "Ampliar fotografía");

  const image = createElement("img", "photo-tile__image");
  image.alt = "";
  image.loading = isProjectGallery ? "eager" : "lazy";
  image.decoding = "async";
  if (isProjectGallery) {
    button.classList.add("is-image-loading");
    image.addEventListener("load", () => button.classList.remove("is-image-loading"), { once: true });
  }
  button.append(image);
  image.src = photoUrl(photo);

  if (photo.featured) {
    button.append(createElement("span", "photo-tile__badge", "Destacada"));
  }

  button.addEventListener("click", () => openLightbox(photo, galleryPhotos, image));
  return button;
}

function showLightboxPhoto(index, direction = 0) {
  lightboxIndex = index;
  const photo = lightboxPhotos[lightboxIndex];
  lightboxImage.src = photoUrl(photo);
  lightboxImage.alt = photo.alt;
  lightboxCaption.textContent = photo.description;
  lightboxCounter.textContent = `${lightboxIndex + 1} / ${lightboxPhotos.length}`;

  if (lightboxEntranceAnimation) {
    lightboxEntranceAnimation.cancel();
    lightboxEntranceAnimation = null;
  }
  if (lightboxEntranceTimer) {
    window.clearTimeout(lightboxEntranceTimer);
    lightboxEntranceTimer = null;
    lightbox.classList.remove("is-opening");
  }
  if (lightboxSlideAnimation) {
    lightboxSlideAnimation.cancel();
  }
  if (direction !== 0 && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    lightboxSlideAnimation = lightboxImage.animate(
      [
        { transform: `translateX(${direction * 1.25}rem)`, opacity: 0.55 },
        { transform: "translateX(0)", opacity: 1 },
      ],
      { duration: 280, easing: "ease-out" },
    );
  }
}

function openLightbox(photo, galleryPhotos, originImage) {
  lightboxPhotos = galleryPhotos;
  lightboxIndex = galleryPhotos.indexOf(photo);
  if (lightboxIndex === -1) {
    throw new Error(`La fotografía "${photo.id}" no está en la galería actual.`);
  }

  const originRect = originImage.getBoundingClientRect();
  const hasMultiplePhotos = galleryPhotos.length > 1;
  lightboxPrevious.hidden = !hasMultiplePhotos;
  lightboxNext.hidden = !hasMultiplePhotos;
  lightboxCounter.hidden = !hasMultiplePhotos;
  showLightboxPhoto(lightboxIndex);
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduceMotion) {
    lightbox.classList.add("is-opening");
  }
  lightbox.showModal();
  lightboxClose.focus();

  if (!reduceMotion) {
    if (originRect.width > 0 && originRect.height > 0) {
      window.requestAnimationFrame(() => {
        if (!lightbox.open) {
          return;
        }

        const targetRect = lightboxImage.getBoundingClientRect();
        if (targetRect.width === 0 || targetRect.height === 0) {
          return;
        }

        lightboxEntranceAnimation = lightboxImage.animate(
          [
            {
              transform: `translate(${originRect.left - targetRect.left}px, ${originRect.top - targetRect.top}px) scale(${originRect.width / targetRect.width}, ${originRect.height / targetRect.height})`,
              transformOrigin: "top left",
              opacity: 0.72,
            },
            { transform: "translate(0, 0) scale(1)", transformOrigin: "top left", opacity: 1 },
          ],
          { duration: 620, easing: "cubic-bezier(0.22, 0.75, 0.2, 1)" },
        );
        lightboxEntranceAnimation.onfinish = () => {
          lightboxEntranceAnimation.cancel();
          lightboxEntranceAnimation = null;
        };
      });
    }

    lightboxEntranceTimer = window.setTimeout(() => {
      lightbox.classList.remove("is-opening");
      lightboxEntranceTimer = null;
    }, 700);
  }
}

function moveLightboxPhoto(direction) {
  if (!lightbox.open || lightboxPhotos.length < 2) {
    return;
  }

  const nextIndex = (lightboxIndex + direction + lightboxPhotos.length) % lightboxPhotos.length;
  showLightboxPhoto(nextIndex, direction);
}

function showEmptyState(message) {
  results.replaceChildren(createElement("p", "photo-empty-state", message));
}

function renderProjectGallery(project) {
  const projectPhotos = portfolio.photos.filter((photo) => photo.projectId === project.id);
  const heading = createElement("div", "photo-section-heading");
  const backButton = createElement("button", "photo-back-button");
  backButton.type = "button";
  backButton.setAttribute("aria-label", "Todos los proyectos");
  const backIcon = createElement("span", "photo-back-button__icon", "←");
  backIcon.setAttribute("aria-hidden", "true");
  backButton.append(backIcon, createElement("span", "photo-back-button__label", "Todos los proyectos"));
  backButton.addEventListener("click", showAllProjects);

  const titleGroup = createElement("div", "photo-section-heading__copy");
  const titleRow = createElement("div", "photo-section-heading__title-row");
  titleRow.append(createElement("h2", "photo-section-title", project.title));
  titleRow.append(createElement("p", "photo-project-year", String(project.year)));
  titleGroup.append(titleRow);
  titleGroup.append(createElement("p", "photo-section-description", project.description));
  heading.append(backButton, titleGroup);

  const gallery = createElement("div", "photo-gallery photo-gallery--project");
  projectPhotos.forEach((photo) => gallery.append(createPhotoButton(photo, projectPhotos, true)));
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

function animateProjectGallery(gallery, previewRects) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return;
  }

  const tiles = Array.from(gallery.querySelectorAll(".photo-tile"));
  tiles.forEach((tile, index) => {
    const targetRect = tile.getBoundingClientRect();
    const preview = previewRects.get(tile.dataset.photoId);

    if (preview && preview.rect.width > 0 && preview.rect.height > 0 && targetRect.width > 0 && targetRect.height > 0) {
      const delay = preview.order * 110;
      tile.animate(
        [
          {
            transform: `translate(${preview.rect.left - targetRect.left}px, ${preview.rect.top - targetRect.top}px) scale(${preview.rect.width / targetRect.width}, ${preview.rect.height / targetRect.height})`,
            transformOrigin: "top left",
            opacity: 0.78,
          },
          { transform: "translate(0, 0) scale(1)", transformOrigin: "top left", opacity: 1 },
        ],
        { duration: 640, delay, easing: "cubic-bezier(0.22, 0.75, 0.2, 1)", fill: "backwards" },
      );
      return;
    }

    tile.animate(
      [
        { opacity: 0, transform: "translateY(1.25rem) scale(0.94)" },
        { opacity: 1, transform: "translateY(0) scale(1)" },
      ],
      {
        duration: 390,
        delay: Math.min(220 + index * 32, 900),
        easing: "ease-out",
        fill: "backwards",
      },
    );
  });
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
      image.dataset.photoId = photo.id;
      stack.append(image);
    });

    const copy = createElement("span", "photo-project-card__copy");
    copy.append(createElement("span", "photo-project-card__title", project.title));
    card.append(stack, copy);
    card.addEventListener("click", () => {
      const previewRects = new Map(
        Array.from(card.querySelectorAll(".photo-project-card__image")).map((image) => [
          image.dataset.photoId,
          { rect: image.getBoundingClientRect(), order: Number(image.dataset.stackIndex) },
        ]),
      );
      activeProjectId = project.id;
      viewStates.projects.projectId = project.id;
      renderResults();
      const gallery = results.querySelector(".photo-gallery--project");
      if (gallery) {
        animateProjectGallery(gallery, previewRects);
      }
    });
    grid.append(card);
  });

  results.replaceChildren(grid);
}

function createCategoryFilterButton(category, count, isAll, isMenuItem) {
  const className = isMenuItem
    ? "photo-filter-button photo-category-menu__item"
    : "photo-filter-button";
  const button = createElement("button", className);
  button.type = "button";
  button.append(createCategoryIcon(isAll ? "todas" : category.id));
  button.append(createElement(
    "span",
    "photo-filter-button__label",
    isAll ? `Todas (${count})` : `${category.label} (${count})`,
  ));
  button.setAttribute("aria-pressed", String(isAll
    ? activeCategoryId === null
    : activeCategoryId === category.id));
  button.addEventListener("click", () => {
    activeCategoryId = isAll ? null : category.id;
    viewStates.categories.categoryId = activeCategoryId;
    setCategoryMenuOpen(false);
    renderCategoryFilters();
    renderResults();
  });

  return button;
}

function renderCategoryFilters() {
  const categories = [...portfolio.categories]
    .sort((first, second) => first.label.localeCompare(second.label, "es", { sensitivity: "base" }));
  const categoryButtons = categories.map((category) => ({
    category,
    count: portfolio.photos.filter((photo) => photo.categoryIds.includes(category.id)).length,
  }));
  const createButtons = (isMenuItem) => [
    createCategoryFilterButton(null, portfolio.photos.length, true, isMenuItem),
    ...categoryButtons.map(({ category, count }) => (
      createCategoryFilterButton(category, count, false, isMenuItem)
    )),
  ];

  categoryFilters.replaceChildren(...createButtons(false));
  categoryMenu.replaceChildren(...createButtons(true));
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
  const heading = createElement("h2", "photo-section-title photo-section-title--category", title);
  const gallery = createElement("div", "photo-gallery");
  photos.forEach((photo) => gallery.append(createPhotoButton(photo, photos)));
  results.replaceChildren(heading, gallery);
}

function renderResults() {
  results.setAttribute("aria-busy", "false");
  const projectIsOpen = activeView === "projects" && activeProjectId !== null;
  portfolioIntro.hidden = projectIsOpen;
  portfolioContent.classList.toggle("is-project-open", projectIsOpen);
  viewButtons.forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.view === activeView));
  });

  if (activeView === "projects") {
    categoryFilters.hidden = true;
    if (activeProjectId) {
      renderProjectGallery(projectsById.get(activeProjectId));
    } else {
      renderProjectCards();
    }
  } else {
    categoryFilters.hidden = false;
    renderCategoryGallery();
  }
  syncStickyControls();
}

viewButtons.forEach((button) => {
  button.addEventListener("click", () => setActiveView(button.dataset.view));
});

stickyCategoryToggle.addEventListener("click", () => {
  setCategoryMenuOpen(categoryMenu.hidden);
});
stickyBackButton.addEventListener("click", showAllProjects);
document.addEventListener("pointerdown", (event) => {
  if (!stickyCategoryPicker.contains(event.target)) {
    setCategoryMenuOpen(false);
  }
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    setCategoryMenuOpen(false);
  }
});
window.addEventListener("scroll", () => {
  viewStates[activeView].scrollY = window.scrollY;
  syncStickyControls();
}, { passive: true });
window.addEventListener("resize", syncStickyControls);

lightboxClose.addEventListener("click", () => lightbox.close());
lightboxPrevious.addEventListener("click", () => moveLightboxPhoto(-1));
lightboxNext.addEventListener("click", () => moveLightboxPhoto(1));
lightbox.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft") {
    event.preventDefault();
    moveLightboxPhoto(-1);
  } else if (event.key === "ArrowRight") {
    event.preventDefault();
    moveLightboxPhoto(1);
  }
});
lightbox.addEventListener("click", (event) => {
  if (event.target === lightbox) {
    lightbox.close();
  }
});
lightbox.addEventListener("close", () => {
  if (lightboxEntranceAnimation) {
    lightboxEntranceAnimation.cancel();
    lightboxEntranceAnimation = null;
  }
  if (lightboxEntranceTimer) {
    window.clearTimeout(lightboxEntranceTimer);
    lightboxEntranceTimer = null;
  }
  lightbox.classList.remove("is-opening");
  if (lightboxSlideAnimation) {
    lightboxSlideAnimation.cancel();
  }
  lightboxImage.removeAttribute("src");
  lightboxImage.alt = "";
  lightboxCaption.textContent = "";
  lightboxCounter.textContent = "";
  lightboxPrevious.hidden = true;
  lightboxNext.hidden = true;
  lightboxCounter.hidden = true;
  lightboxPhotos = [];
  lightboxIndex = -1;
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
