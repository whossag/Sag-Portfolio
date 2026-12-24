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
  retrato: [
    { tagName: "rect", attributes: { x: "4", y: "3", width: "16", height: "18", rx: "2" } },
    { tagName: "circle", attributes: { cx: "12", cy: "9.5", r: "2.5" } },
    { tagName: "path", attributes: { d: "M7.5 18a4.5 4.5 0 0 1 9 0" } },
  ],
  conceptual: [
    { tagName: "path", attributes: { d: "M9 18h6M10 21h4" } },
    { tagName: "path", attributes: { d: "M12 3a6 6 0 0 0-3.8 10.6c.6.5 1.1 1.4 1.3 2.4h5c.2-1 .7-1.9 1.3-2.4A6 6 0 0 0 12 3Z" } },
  ],
  "behind-the-scenes": [
    { tagName: "path", attributes: { d: "M4 11h16v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8Z" } },
    { tagName: "path", attributes: { d: "M4 11V7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v4" } },
    { tagName: "path", attributes: { d: "m8 5 2 6M14 5l2 6" } },
  ],
  evento: [
    { tagName: "path", attributes: { d: "M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4V8Z" } },
    { tagName: "path", attributes: { d: "M13 6v2M13 11v2M13 16v2" } },
  ],
  street: [
    { tagName: "path", attributes: { d: "M4 20 8 4M20 20 16 4" } },
    { tagName: "path", attributes: { d: "M12 5v2.5M12 11v3M12 17.5V20" } },
  ],
  "beauty-makeup": [
    { tagName: "path", attributes: { d: "m12 3 1.7 4.8L18.5 9.5l-4.8 1.7L12 16l-1.7-4.8-4.8-1.7 4.8-1.7L12 3Z" } },
    { tagName: "path", attributes: { d: "M18.5 15.5v3M17 17h3M5.5 16v2.5M4.25 17.25h2.5" } },
  ],
};

let portfolio;
let photosById;
let projectsById;
let shuffledCatalogPhotos = [];
let activeView = "projects";
let activeCategoryId = null;
let activeProjectId = null;
let lightboxPhotos = [];
let lightboxIndex = -1;
let lightboxSlideAnimation;
let lightboxEntranceAnimation;
let lightboxEntranceTimer;
let pinboardResizeObserver;
let pinboardLayoutFrame = 0;
let galleryResizeObserver;
let galleryImageObserver;
let galleryLayoutFrame = 0;
let galleryScrollUnlockCleanup = null;
let deferredImageTimers = [];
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
    if (photo.width !== undefined && (!Number.isInteger(photo.width) || photo.width <= 0)) {
      throw new Error(`La fotografía "${photo.id}" tiene un ancho inválido.`);
    }
    if (photo.height !== undefined && (!Number.isInteger(photo.height) || photo.height <= 0)) {
      throw new Error(`La fotografía "${photo.id}" tiene un alto inválido.`);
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
    : categoryIconShapes.tag;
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
    renderResults(nextState.scrollY);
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

function setImageFetchPriority(image, priority) {
  image.fetchPriority = priority;
  image.setAttribute("fetchpriority", priority);
}

function clearDeferredImageTimers() {
  deferredImageTimers.forEach((timerId) => window.clearTimeout(timerId));
  deferredImageTimers = [];
}

function scheduleDeferredTask(callback, delayMs) {
  const timerId = window.setTimeout(() => {
    deferredImageTimers = deferredImageTimers.filter((id) => id !== timerId);
    callback();
  }, delayMs);
  deferredImageTimers.push(timerId);
  return timerId;
}

function hasPhotoDimensions(photo) {
  return Number.isInteger(photo.width) && photo.width > 0
    && Number.isInteger(photo.height) && photo.height > 0;
}

function parseCssLengthToPx(value, fallbackPx) {
  if (!value) {
    return fallbackPx;
  }
  const trimmed = value.trim();
  const numeric = Number.parseFloat(trimmed);
  if (!Number.isFinite(numeric)) {
    return fallbackPx;
  }
  if (trimmed.endsWith("rem")) {
    const rootFontSize = Number.parseFloat(window.getComputedStyle(document.documentElement).fontSize) || 16;
    return numeric * rootFontSize;
  }
  return numeric;
}

function calculateGalleryColumnCount(gallery, itemCount) {
  const styles = window.getComputedStyle(gallery);
  const maxCols = Math.max(1, Number.parseInt(styles.getPropertyValue("--gallery-max-columns"), 10) || 5);
  const minColWidth = parseCssLengthToPx(styles.getPropertyValue("--gallery-min-column-width"), 168);
  const gap = parseCssLengthToPx(styles.columnGap || styles.getPropertyValue("--gallery-gap"), 11.2);
  const width = gallery.clientWidth;

  let cols = maxCols;
  if (width > 0) {
    cols = Math.max(1, Math.min(maxCols, Math.floor((width + gap) / (minColWidth + gap))));
  }

  return Math.max(1, Math.min(cols, itemCount || 1));
}

function getEntryHeightRatio(entry) {
  if (hasPhotoDimensions(entry.photo)) {
    return entry.photo.height / entry.photo.width;
  }
  if (entry.image.naturalWidth > 0 && entry.image.naturalHeight > 0) {
    return entry.image.naturalHeight / entry.image.naturalWidth;
  }
  return 1.25;
}

function layoutMasonryGallery(gallery, entries, force = false) {
  if (!gallery || !gallery.isConnected || entries.length === 0) {
    return false;
  }

  const colCount = calculateGalleryColumnCount(gallery, entries.length);
  if (!force && Number(gallery.dataset.masonryColumns) === colCount) {
    return false;
  }

  const styles = window.getComputedStyle(gallery);
  const gapPx = parseCssLengthToPx(styles.columnGap || styles.getPropertyValue("--gallery-gap"), 11.2);
  const rowGapPx = parseCssLengthToPx(styles.getPropertyValue("--gallery-row-gap"), gapPx);
  const availableWidth = gallery.clientWidth > 0 ? gallery.clientWidth : 1000;
  const colWidth = Math.max((availableWidth - gapPx * (colCount - 1)) / colCount, 100);

  gallery.dataset.masonryColumns = String(colCount);
  gallery.style.setProperty("--gallery-columns", String(colCount));

  const columnElements = Array.from({ length: colCount }, () => createElement("div", "photo-gallery__column"));
  const columnHeights = new Array(colCount).fill(0);

  entries.forEach((entry) => {
    let bestCol = 0;
    for (let col = 1; col < colCount; col += 1) {
      if (columnHeights[col] < columnHeights[bestCol]) {
        bestCol = col;
      }
    }

    const rowInCol = columnElements[bestCol].childElementCount;
    entry.colIndex = bestCol;
    entry.rowInCol = rowInCol;
    entry.estimatedTop = columnHeights[bestCol];
    entry.tile.dataset.masonryCol = String(bestCol);
    entry.tile.dataset.masonryRow = String(rowInCol);

    columnElements[bestCol].append(entry.tile);
    columnHeights[bestCol] += colWidth * getEntryHeightRatio(entry) + rowGapPx;
  });

  gallery.replaceChildren(...columnElements);

  if (galleryImageObserver) {
    entries.forEach((entry) => {
      if (!entry.image.getAttribute("src")) {
        galleryImageObserver.unobserve(entry.tile);
        galleryImageObserver.observe(entry.tile);
      }
    });
  }

  return true;
}

function scheduleMasonryRelayout(gallery, entries) {
  if (galleryLayoutFrame) {
    cancelAnimationFrame(galleryLayoutFrame);
  }
  galleryLayoutFrame = requestAnimationFrame(() => {
    galleryLayoutFrame = 0;
    layoutMasonryGallery(gallery, entries, false);
  });
}

function observeMasonryGallery(gallery, entries) {
  if (galleryResizeObserver) {
    galleryResizeObserver.disconnect();
    galleryResizeObserver = null;
  }

  if (typeof ResizeObserver === "function") {
    galleryResizeObserver = new ResizeObserver(() => scheduleMasonryRelayout(gallery, entries));
    galleryResizeObserver.observe(gallery);
  }
}

function startPrioritizedGalleryLoad(gallery, entries, prioritizedIds = null) {
  if (!gallery || !gallery.isConnected || entries.length === 0) {
    return;
  }

  const viewportHeight = window.innerHeight || 900;
  const entryByTile = new Map();
  const highWave = [];
  const deferredWave = [];

  entries.forEach((entry) => {
    entryByTile.set(entry.tile, entry);
    const rect = entry.tile.getBoundingClientRect();
    const isBoosted = Boolean(prioritizedIds && prioritizedIds.has(entry.photo.id));
    const isNearViewport = rect.bottom >= -200 && rect.top <= viewportHeight * 1.15;
    if (isBoosted || isNearViewport) {
      highWave.push({ entry, isBoosted, rectTop: rect.top });
    } else {
      deferredWave.push(entry);
    }
  });

  if (highWave.length === 0) {
    const remaining = [];
    deferredWave.forEach((entry) => {
      if (entry.rowInCol <= 1) {
        highWave.push({ entry, isBoosted: false, rectTop: entry.estimatedTop });
      } else {
        remaining.push(entry);
      }
    });
    deferredWave.length = 0;
    deferredWave.push(...remaining);
  }

  highWave.sort((first, second) => {
    if (first.isBoosted !== second.isBoosted) {
      return Number(second.isBoosted) - Number(first.isBoosted);
    }
    if (Math.abs(first.rectTop - second.rectTop) > 1) {
      return first.rectTop - second.rectTop;
    }
    return first.entry.colIndex - second.entry.colIndex;
  });

  const assignEntry = (entry, loading, priority) => {
    if (!gallery.isConnected || entry.image.getAttribute("src")) {
      return;
    }
    entry.image.loading = loading;
    setImageFetchPriority(entry.image, priority);
    entry.image.src = photoUrl(entry.photo);
    if (entry.image.complete && entry.image.naturalWidth > 0) {
      entry.tile.classList.remove("is-image-loading");
    }
  };

  let observerStarted = false;
  const startProgressiveObserver = () => {
    if (observerStarted || !gallery.isConnected) {
      return;
    }
    observerStarted = true;
    if (galleryScrollUnlockCleanup) {
      galleryScrollUnlockCleanup();
      galleryScrollUnlockCleanup = null;
    }

    if (deferredWave.length === 0) {
      return;
    }

    if (typeof IntersectionObserver !== "function") {
      deferredWave.forEach((entry) => assignEntry(entry, "lazy", "low"));
      return;
    }

    if (galleryImageObserver) {
      galleryImageObserver.disconnect();
    }

    galleryImageObserver = new IntersectionObserver(
      (ioEntries) => {
        const intersecting = ioEntries
          .filter((ioEntry) => ioEntry.isIntersecting)
          .sort((first, second) => {
            const topDiff = first.boundingClientRect.top - second.boundingClientRect.top;
            return Math.abs(topDiff) > 1
              ? topDiff
              : first.boundingClientRect.left - second.boundingClientRect.left;
          });

        intersecting.forEach((ioEntry) => {
          const entry = entryByTile.get(ioEntry.target);
          if (!entry) {
            return;
          }
          galleryImageObserver?.unobserve(ioEntry.target);
          assignEntry(entry, "eager", "auto");
        });
      },
      { rootMargin: "800px 0px" },
    );

    deferredWave.forEach((entry) => {
      if (!entry.image.getAttribute("src")) {
        galleryImageObserver.observe(entry.tile);
      }
    });
  };

  if (highWave.length === 0) {
    startProgressiveObserver();
    return;
  }

  let remainingHigh = highWave.length;
  const onHighSettled = () => {
    remainingHigh -= 1;
    if (remainingHigh <= 0) {
      startProgressiveObserver();
    }
  };

  const onEarlyScroll = () => startProgressiveObserver();
  window.addEventListener("scroll", onEarlyScroll, { passive: true, once: true });
  galleryScrollUnlockCleanup = () => {
    window.removeEventListener("scroll", onEarlyScroll);
  };

  highWave.forEach(({ entry }) => {
    entry.image.addEventListener("load", onHighSettled, { once: true });
    entry.image.addEventListener("error", onHighSettled, { once: true });
    assignEntry(entry, "eager", "high");
  });

  scheduleDeferredTask(startProgressiveObserver, 180);
}

function mountMasonryGallery(gallery, photos, prioritizedIds = null, targetScrollY = null) {
  if (photos.length < 5) {
    gallery.classList.add("photo-gallery--compact-count");
    gallery.style.setProperty("--category-columns", String(photos.length));
  }

  const entries = photos.map((photo, index) => {
    const tile = createPhotoButton(photo, photos, true);
    return {
      tile,
      image: tile.querySelector(".photo-tile__image"),
      photo,
      index,
      colIndex: 0,
      rowInCol: 0,
      estimatedTop: 0,
    };
  });

  layoutMasonryGallery(gallery, entries, true);
  observeMasonryGallery(gallery, entries);

  if (typeof targetScrollY === "number") {
    window.scrollTo(0, targetScrollY);
  }

  startPrioritizedGalleryLoad(gallery, entries, prioritizedIds);
}

function createPhotoButton(photo, galleryPhotos, deferSrc = false) {
  const button = createElement("button", "photo-tile");
  button.type = "button";
  button.dataset.photoId = photo.id;
  button.setAttribute("aria-label", photo.alt.trim()
    ? `Ampliar fotografía: ${photo.alt}`
    : "Ampliar fotografía");

  const media = createElement("span", "photo-tile__media");
  const image = createElement("img", "photo-tile__image");
  image.alt = "";
  image.loading = deferSrc ? "lazy" : "eager";
  image.decoding = "async";

  if (hasPhotoDimensions(photo)) {
    button.classList.add("has-known-aspect");
    button.style.setProperty("--photo-aspect", `${photo.width} / ${photo.height}`);
    image.width = photo.width;
    image.height = photo.height;
  }

  button.classList.add("is-image-loading");
  image.addEventListener("load", () => {
    if (!button.classList.contains("has-known-aspect") && image.naturalWidth > 0 && image.naturalHeight > 0) {
      button.classList.add("has-known-aspect");
      button.style.setProperty("--photo-aspect", `${image.naturalWidth} / ${image.naturalHeight}`);
    }
    button.classList.remove("is-image-loading");
  }, { once: true });
  image.addEventListener("error", () => button.classList.remove("is-image-loading"), { once: true });

  media.append(image);
  button.append(media);
  if (!deferSrc) {
    image.src = photoUrl(photo);
    if (image.complete && image.naturalWidth > 0) {
      button.classList.remove("is-image-loading");
    }
  }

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
  renderTextWithInstagramMentions(lightboxCaption, photo.description);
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

function disconnectLayoutObservers() {
  clearDeferredImageTimers();
  if (galleryLayoutFrame) {
    cancelAnimationFrame(galleryLayoutFrame);
    galleryLayoutFrame = 0;
  }
  if (galleryScrollUnlockCleanup) {
    galleryScrollUnlockCleanup();
    galleryScrollUnlockCleanup = null;
  }
  if (galleryResizeObserver) {
    galleryResizeObserver.disconnect();
    galleryResizeObserver = null;
  }
  if (galleryImageObserver) {
    galleryImageObserver.disconnect();
    galleryImageObserver = null;
  }
  if (pinboardResizeObserver) {
    pinboardResizeObserver.disconnect();
    pinboardResizeObserver = null;
  }
}

function showEmptyState(message) {
  disconnectLayoutObservers();
  results.replaceChildren(createElement("p", "photo-empty-state", message));
}

function photoFileName(photo) {
  const normalized = photo.src.split(/[?#]/)[0];
  const segments = normalized.split("/");
  return segments[segments.length - 1] || photo.id;
}

function comparePhotosByFileName(first, second) {
  return photoFileName(first).localeCompare(photoFileName(second), "es", {
    numeric: true,
    sensitivity: "base",
  });
}

function getProjectPhotos(projectId) {
  return portfolio.photos
    .filter((photo) => photo.projectId === projectId)
    .sort(comparePhotosByFileName);
}

function shufflePhotosByCatalogSeed(photos) {
  const sortedById = [...photos].sort((first, second) => first.id.localeCompare(second.id, "en"));
  const catalogSignature = sortedById.map((photo) => photo.id).join("|");
  const rand = createSeededRandom(hashSeed(`catalog:${catalogSignature}`));
  const shuffled = [...sortedById];

  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(rand() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }

  return shuffled;
}

const instagramMentionPattern = /(^|[^A-Za-z0-9._@])@([A-Za-z0-9_](?:[A-Za-z0-9._]{0,28}[A-Za-z0-9_])?)(?=$|[^A-Za-z0-9_])/g;

function renderTextWithInstagramMentions(container, text) {
  container.replaceChildren();
  if (!text) {
    return;
  }

  let lastIndex = 0;
  instagramMentionPattern.lastIndex = 0;

  let match = instagramMentionPattern.exec(text);
  while (match !== null) {
    const [fullMatch, prefix, handle] = match;
    const mentionStart = match.index + prefix.length;
    if (mentionStart > lastIndex) {
      container.append(document.createTextNode(text.slice(lastIndex, mentionStart)));
    }

    const link = createElement("a", "photo-mention-link", `@${handle}`);
    link.href = `https://www.instagram.com/${encodeURIComponent(handle)}/`;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.setAttribute("aria-label", `Abrir perfil de Instagram de @${handle} en una nueva pestaña`);
    container.append(link);

    lastIndex = match.index + fullMatch.length;
    match = instagramMentionPattern.exec(text);
  }

  if (lastIndex < text.length) {
    container.append(document.createTextNode(text.slice(lastIndex)));
  }
}

function renderProjectGallery(project, targetScrollY = null) {
  disconnectLayoutObservers();
  const projectPhotos = getProjectPhotos(project.id);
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
  const description = createElement("p", "photo-section-description");
  renderTextWithInstagramMentions(description, project.description);
  titleGroup.append(description);
  heading.append(backButton, titleGroup);

  const gallery = createElement("div", "photo-gallery photo-gallery--project");
  results.replaceChildren(heading, gallery);
  const previewIds = new Set(projectPreviewPhotos(project).map((photo) => photo.id));
  mountMasonryGallery(gallery, projectPhotos, previewIds, targetScrollY);
}

function projectPreviewPhotos(project) {
  const projectPhotos = getProjectPhotos(project.id);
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

  const measured = tiles.map((tile, index) => ({
    tile,
    index,
    rect: tile.getBoundingClientRect(),
    rowInCol: Number(tile.dataset.masonryRow) || 0,
    colIndex: Number(tile.dataset.masonryCol) || 0,
  }));

  measured.forEach(({ tile, rect: targetRect, rowInCol, colIndex }) => {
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

    const verticalDelay = Math.min(200 + rowInCol * 68 + colIndex * 16, 860);
    tile.animate(
      [
        { opacity: 0, transform: "translateY(1.25rem) scale(0.94)" },
        { opacity: 1, transform: "translateY(0) scale(1)" },
      ],
      {
        duration: 390,
        delay: verticalDelay,
        easing: "ease-out",
        fill: "backwards",
      },
    );
  });
}

function hashSeed(text) {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function createSeededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value ^= value + Math.imul(value ^ (value >>> 7), 61 | value);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function createCardPinboardStyle(project, index) {
  const rand = createSeededRandom(hashSeed(`${project.id}-${index}`));
  const tiltDirection = index % 2 === 0 ? -1 : 1;
  const cardRotation = tiltDirection * (1.8 + rand() * 3.8);
  const cardScale = 0.91 + rand() * 0.16;
  const pinOffset = (rand() - 0.5) * 6;
  const fanFlip = rand() > 0.5 ? 1 : -1;

  return {
    cardRotation,
    cardScale,
    pinOffset,
    photos: [
      {
        dx: (rand() - 0.5) * 2.5,
        dy: (rand() - 0.5) * 2,
        rotate: (rand() - 0.5) * 4.2,
      },
      {
        dx: fanFlip * (4.5 + rand() * 3.5),
        dy: (rand() - 0.5) * 3,
        rotate: fanFlip * (5.5 + rand() * 5.5),
      },
      {
        dx: -fanFlip * (4.5 + rand() * 3.5),
        dy: (rand() - 0.5) * 3,
        rotate: -fanFlip * (5.5 + rand() * 5.5),
      },
    ],
    jitterX: rand() - 0.5,
    jitterY: rand() - 0.5,
  };
}

function buildHoneycombRows(count, maxCenterCols) {
  if (count <= maxCenterCols) {
    return [{ row: 0, count }];
  }

  // Choose the tightest center row width (up to maxCenterCols) that gives a balanced diamond/honeycomb taper
  let centerCols = Math.min(maxCenterCols, count);
  if (count <= 10 && maxCenterCols >= 4) {
    // For 7..10 items, a 4-wide center yields crisp interlocked 2-4-2 / 3-4-2 / 3-4-3 diamond silhouettes
    centerCols = count >= 8 ? 4 : Math.min(3, maxCenterCols);
  }

  const rowCounts = new Map([[0, centerCols]]);
  let remaining = count - centerCols;
  let ring = 1;

  while (remaining > 0) {
    const ringCapacity = Math.max(2, centerCols - (ring % 2 === 1 ? 1 : 0) - (ring >= 2 ? 1 : 0));
    const upperCount = Math.min(ringCapacity, Math.ceil(remaining / 2));
    const lowerCount = Math.min(ringCapacity, remaining - upperCount);

    if (upperCount > 0) {
      rowCounts.set(-ring, upperCount);
      remaining -= upperCount;
    }
    if (lowerCount > 0) {
      rowCounts.set(ring, lowerCount);
      remaining -= lowerCount;
    }
    ring += 1;
  }

  // Order rows outward from the center so the main projects anchor the heart of the honeycomb
  return Array.from(rowCounts.entries())
    .map(([row, rowCount]) => ({ row, count: rowCount }))
    .sort((first, second) => {
      const distDiff = Math.abs(first.row) - Math.abs(second.row);
      return distDiff !== 0 ? distDiff : first.row - second.row;
    });
}

function layoutHoneycombPinboard(items, boardWidth, bandLeft, bandWidth, gapX, gapY, topPad) {
  const bandRight = bandLeft + bandWidth;
  const centerX = boardWidth / 2;
  const avgWidth = items.reduce((sum, item) => sum + item.width, 0) / items.length;
  const maxCenterCols = Math.max(2, Math.min(5, Math.floor((bandWidth + gapX) / (avgWidth + gapX + 4))));

  const rowSpecs = buildHoneycombRows(items.length, maxCenterCols);
  const rowsByIndex = new Map();
  let cursor = 0;

  rowSpecs.forEach(({ row, count }) => {
    const rowItems = items.slice(cursor, cursor + count);
    cursor += count;
    // Place earlier items closer to the horizontal center of their row
    const orderedRow = [];
    rowItems.forEach((item, idx) => {
      if (idx % 2 === 0) {
        orderedRow.push(item);
      } else {
        orderedRow.unshift(item);
      }
    });
    rowsByIndex.set(row, orderedRow);
  });

  // Pack each row around centerX with natural honeycomb interlock + pronounced organic horizontal offsets
  const centerRowItems = rowsByIndex.get(0) || [];
  const positionRowHorizontally = (rowItems, rowIndex) => {
    const rowGaps = rowItems.slice(0, -1).map((item, idx) => {
      const nextItem = rowItems[idx + 1];
      const organicGap = ((item.jitterX + 0.5) * 0.6 + (nextItem.jitterY + 0.5) * 0.4) * 38;
      return gapX + organicGap;
    });
    const totalRowWidth = rowItems.reduce((sum, item) => sum + item.width, 0)
      + rowGaps.reduce((sum, spacing) => sum + spacing, 0);
    // Slight organic row sway so stacked rows with equal counts still stay visibly interlocked
    const sameParityAsCenter = rowIndex !== 0 && (rowItems.length % 2 === centerRowItems.length % 2);
    const interlockNudge = sameParityAsCenter
      ? (rowIndex < 0 ? -avgWidth * 0.24 : avgWidth * 0.24)
      : 0;
    const rowSway = rowItems.length > 0 ? rowItems[0].jitterX * 42 : 0;
    let x = centerX - totalRowWidth / 2 + interlockNudge + rowSway;
    if (x < bandLeft) {
      x = bandLeft;
    } else if (x + totalRowWidth > bandRight) {
      x = Math.max(bandLeft, bandRight - totalRowWidth);
    }

    rowItems.forEach((item, idx) => {
      item.x = x;
      if (idx < rowGaps.length) {
        x += item.width + rowGaps[idx];
      }
    });
  };

  rowsByIndex.forEach((rowItems, rowIndex) => {
    positionRowHorizontally(rowItems, rowIndex);
  });

  // Position center row around baseline y=0 with expressive organic vertical stagger
  const placed = [];
  centerRowItems.forEach((item, idx) => {
    const wave = (idx % 2 === 0 ? -1 : 1) * 28;
    item.y = -item.height / 2 + wave + item.jitterY * 68;
    placed.push(item);
  });

  // Pack upper rows (-1, -2, ...) snugly DOWN onto previously placed rows with expressive vertical offsets
  const maxRing = Math.max(0, ...Array.from(rowsByIndex.keys()).map((row) => Math.abs(row)));
  for (let ring = 1; ring <= maxRing; ring += 1) {
    const upperRow = rowsByIndex.get(-ring) || [];
    upperRow.forEach((item, idx) => {
      let ceilingY = Infinity;
      placed.forEach((other) => {
        if (item.x < other.x + other.width + 2 && item.x + item.width + 2 > other.x) {
          ceilingY = Math.min(ceilingY, other.y);
        }
      });
      if (!Number.isFinite(ceilingY)) {
        ceilingY = Math.min(...placed.map((other) => other.y));
      }
      const upperRhythm = [6, 54, 24][idx % 3];
      const organicLift = upperRhythm + (item.jitterY + 0.5) * 44;
      item.y = ceilingY - gapY - item.height - organicLift;
    });
    placed.push(...upperRow);

    // Pack lower rows (+1, +2, ...) snugly UP against previously placed rows with expressive vertical offsets
    const lowerRow = rowsByIndex.get(ring) || [];
    lowerRow.forEach((item, idx) => {
      let floorY = -Infinity;
      placed.forEach((other) => {
        if (item.x < other.x + other.width + 2 && item.x + item.width + 2 > other.x) {
          floorY = Math.max(floorY, other.y + other.height);
        }
      });
      if (!Number.isFinite(floorY)) {
        floorY = Math.max(...placed.map((other) => other.y + other.height));
      }
      const lowerRhythm = [48, 6, 30][idx % 3];
      const organicDrop = lowerRhythm + (item.jitterY + 0.5) * 44;
      item.y = floorY + gapY + organicDrop;
    });
    placed.push(...lowerRow);
  }

  // Final light clearance pass in case of extreme aspect differences
  for (let iteration = 0; iteration < 16; iteration += 1) {
    let hadOverlap = false;
    for (let firstIndex = 0; firstIndex < items.length; firstIndex += 1) {
      const first = items[firstIndex];
      for (let secondIndex = firstIndex + 1; secondIndex < items.length; secondIndex += 1) {
        const second = items[secondIndex];
        const minDistX = (first.width + second.width) / 2 + gapX;
        const minDistY = (first.height + second.height) / 2 + gapY;
        const deltaX = (second.x + second.width / 2) - (first.x + first.width / 2);
        const deltaY = (second.y + second.height / 2) - (first.y + first.height / 2);
        const overlapX = minDistX - Math.abs(deltaX);
        const overlapY = minDistY - Math.abs(deltaY);

        if (overlapX > 0.5 && overlapY > 0.5) {
          hadOverlap = true;
          const directionY = deltaY >= 0 ? 1 : -1;
          const shiftY = overlapY * 0.52;
          first.y -= directionY * shiftY;
          second.y += directionY * shiftY;
        }
      }
    }
    if (!hadOverlap) {
      break;
    }
  }
}

function layoutProjectPinboard(board) {
  if (!board || !board.isConnected) {
    return;
  }

  const cards = Array.from(board.querySelectorAll(".photo-project-card"));
  if (cards.length === 0) {
    board.style.removeProperty("height");
    return;
  }

  const boardWidth = board.clientWidth;
  if (boardWidth <= 0) {
    return;
  }

  const isCompact = boardWidth < 560;
  const isMedium = boardWidth >= 560 && boardWidth < 860;
  const padX = isCompact ? 6 : 12;
  const topPad = isCompact ? 10 : 14;
  const bottomPad = isCompact ? 20 : 26;
  const usableWidth = Math.max(boardWidth - padX * 2, 160);
  const bandWidth = isCompact
    ? usableWidth
    : isMedium
      ? Math.min(usableWidth, 780)
      : Math.min(usableWidth, 1120);
  const bandLeft = (boardWidth - bandWidth) / 2;

  const gapX = isCompact ? 10 : isMedium ? 7 : 8;
  const gapY = isCompact ? 12 : isMedium ? 8 : 8;

  const baseCardWidth = isCompact
    ? Math.min(Math.max((bandWidth - gapX) * 0.45, 118), 152)
    : isMedium
      ? Math.min(Math.max(bandWidth * 0.255, 152), 184)
      : Math.min(Math.max(bandWidth * 0.185, 174), 202);

  const items = cards.map((card, index) => {
    const scale = Number(card.dataset.pinScale) || 1;
    const maxCompactWidth = Math.max((bandWidth - gapX) * 0.475, 112);
    const width = isCompact
      ? Math.min(baseCardWidth * (0.95 + (scale - 0.91) * 0.45), maxCompactWidth)
      : baseCardWidth * scale;
    card.style.width = `${width.toFixed(1)}px`;
    return {
      card,
      index,
      width,
      height: 0,
      x: 0,
      y: 0,
      jitterX: Number(card.dataset.pinJitterX) || 0,
      jitterY: Number(card.dataset.pinJitterY) || 0,
    };
  });

  // Measure rendered heights after setting widths
  items.forEach((item) => {
    item.height = Math.max(item.card.offsetHeight, item.width * 0.72);
  });

  if (!isCompact) {
    layoutHoneycombPinboard(items, boardWidth, bandLeft, bandWidth, gapX, gapY, topPad);
  } else {
    const avgHeight = items.reduce((sum, item) => sum + item.height, 0) / items.length;
    const stepY = avgHeight * 0.52;

    items.forEach((item, index) => {
      const maxCardX = Math.max(bandWidth - item.width, 0);
      const side = index % 2 === 0 ? 0.04 : 0.96;
      const normX = Math.min(Math.max(side + item.jitterX * 0.14, 0), 1);

      item.x = bandLeft + normX * maxCardX;
      item.y = Math.max(topPad, topPad + index * stepY + item.jitterY * 16);
    });

    const bandRight = bandLeft + bandWidth;
    const iterations = 48;
    for (let iteration = 0; iteration < iterations; iteration += 1) {
      let moved = false;
      for (let firstIndex = 0; firstIndex < items.length; firstIndex += 1) {
        const first = items[firstIndex];
        for (let secondIndex = firstIndex + 1; secondIndex < items.length; secondIndex += 1) {
          const second = items[secondIndex];
          const firstCenterX = first.x + first.width / 2;
          const firstCenterY = first.y + first.height / 2;
          const secondCenterX = second.x + second.width / 2;
          const secondCenterY = second.y + second.height / 2;

          const minDistX = (first.width + second.width) / 2 + gapX;
          const minDistY = (first.height + second.height) / 2 + gapY;
          const deltaX = secondCenterX - firstCenterX;
          const deltaY = secondCenterY - firstCenterY;
          const overlapX = minDistX - Math.abs(deltaX);
          const overlapY = minDistY - Math.abs(deltaY);

          if (overlapX > 0 && overlapY > 0) {
            moved = true;
            const maxFirstX = Math.max(bandLeft, bandRight - first.width);
            const maxSecondX = Math.max(bandLeft, bandRight - second.width);
            const canSeparateHorizontally = iteration < 28 && overlapX < overlapY * 1.15;

            if (canSeparateHorizontally) {
              const directionX = deltaX >= 0 ? 1 : -1;
              const shiftX = overlapX * 0.54;
              const prevFirstX = first.x;
              const prevSecondX = second.x;
              first.x = Math.min(Math.max(first.x - directionX * shiftX, bandLeft), maxFirstX);
              second.x = Math.min(Math.max(second.x + directionX * shiftX, bandLeft), maxSecondX);

              const actualGainX = Math.abs(first.x - prevFirstX) + Math.abs(second.x - prevSecondX);
              if (actualGainX < overlapX * 0.6) {
                const directionY = deltaY >= 0 ? 1 : -1;
                const shiftY = overlapY * 0.58;
                first.y = Math.max(topPad, first.y - directionY * shiftY * 0.25);
                second.y = Math.max(topPad, second.y + directionY * shiftY * 0.75);
              }
            } else {
              const directionY = deltaY >= 0 ? 1 : -1;
              const shiftY = overlapY * 0.58;
              first.y = Math.max(topPad, first.y - directionY * shiftY * 0.25);
              second.y = Math.max(topPad, second.y + directionY * shiftY * 0.75);
            }
          } else if (iteration < 20 && Math.abs(deltaY) < 16 && Math.abs(deltaX) < minDistX * 1.65) {
            const nudge = (16 - Math.abs(deltaY)) * 0.35;
            const nudgeDir = (secondIndex % 2 === 0 ? 1 : -1);
            second.y = Math.max(topPad, second.y + nudge * nudgeDir);
          }
        }
      }
      if (!moved) {
        break;
      }
    }
  }

  // Center the entire chaotic composition horizontally and normalize top padding
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  items.forEach((item) => {
    minX = Math.min(minX, item.x);
    maxX = Math.max(maxX, item.x + item.width);
    minY = Math.min(minY, item.y);
    maxY = Math.max(maxY, item.y + item.height);
  });

  const groupWidth = maxX - minX;
  const centerShiftX = (boardWidth - groupWidth) / 2 - minX;
  const shiftY = topPad - minY;

  items.forEach((item) => {
    const finalX = Math.min(
      Math.max(item.x + centerShiftX, padX * 0.5),
      Math.max(padX * 0.5, boardWidth - padX * 0.5 - item.width),
    );
    const finalY = item.y + shiftY;
    item.card.style.left = `${finalX.toFixed(1)}px`;
    item.card.style.top = `${finalY.toFixed(1)}px`;
  });

  board.style.height = `${Math.ceil(maxY - minY + topPad + bottomPad)}px`;
  board.dataset.pinboardReady = "true";
}

function schedulePinboardLayout(board) {
  if (pinboardLayoutFrame) {
    cancelAnimationFrame(pinboardLayoutFrame);
  }
  pinboardLayoutFrame = requestAnimationFrame(() => {
    pinboardLayoutFrame = 0;
    layoutProjectPinboard(board);
  });
}

function observePinboard(board) {
  if (pinboardResizeObserver) {
    pinboardResizeObserver.disconnect();
    pinboardResizeObserver = null;
  }

  if (typeof ResizeObserver === "function") {
    pinboardResizeObserver = new ResizeObserver(() => schedulePinboardLayout(board));
    pinboardResizeObserver.observe(board);
  }
}

function syncProjectStackAspect(stack, board) {
  const images = Array.from(stack.querySelectorAll(".photo-project-card__image"));
  const loaded = images.filter((image) => image.complete && image.naturalWidth > 0 && image.naturalHeight > 0);
  if (loaded.length === 0) {
    return;
  }

  const maxHeightRatio = Math.max(
    ...loaded.map((image) => 0.9 / (image.naturalWidth / image.naturalHeight)),
  );

  if (maxHeightRatio < 0.82) {
    const fittedHeightRatio = Math.min(Math.max(maxHeightRatio + 0.08, 0.54), 0.87);
    const nextAspect = (1 / fittedHeightRatio).toFixed(3);
    if (stack.style.aspectRatio !== nextAspect) {
      stack.style.aspectRatio = nextAspect;
      if (board && board.isConnected) {
        schedulePinboardLayout(board);
      }
    }
  } else if (stack.style.aspectRatio) {
    stack.style.removeProperty("aspect-ratio");
    if (board && board.isConnected) {
      schedulePinboardLayout(board);
    }
  }
}

function renderProjectCards() {
  disconnectLayoutObservers();

  if (portfolio.projects.length === 0) {
    showEmptyState("Pronto encontrarás aquí proyectos de fotografía.");
    return;
  }

  const grid = createElement("div", "photo-project-grid photo-project-board");
  const coverLoadEntries = [];
  const backLoadEntries = [];

  portfolio.projects.forEach((project, projectIndex) => {
    const card = createElement("button", "photo-project-card");
    const pinStyle = createCardPinboardStyle(project, projectIndex);
    card.type = "button";
    card.setAttribute("aria-label", `${project.title}, ${project.year}. Ver proyecto.`);
    card.dataset.pinScale = pinStyle.cardScale.toFixed(3);
    card.dataset.pinJitterX = pinStyle.jitterX.toFixed(3);
    card.dataset.pinJitterY = pinStyle.jitterY.toFixed(3);
    card.style.setProperty("--card-rotation", `${pinStyle.cardRotation.toFixed(2)}deg`);
    card.style.setProperty("--pin-offset", `${pinStyle.pinOffset.toFixed(1)}px`);

    const pin = createElement("span", "photo-project-card__pin");
    pin.setAttribute("aria-hidden", "true");

    const stack = createElement("span", "photo-project-card__stack");
    const onPreviewLoad = () => syncProjectStackAspect(stack, grid);
    projectPreviewPhotos(project).forEach((photo, index) => {
      const image = createElement("img", "photo-project-card__image");
      const photoOffset = pinStyle.photos[index] || pinStyle.photos[0];
      const isCover = index === 0;
      image.alt = "";
      image.loading = isCover ? "eager" : "lazy";
      image.decoding = "async";
      setImageFetchPriority(image, isCover ? "high" : "low");
      image.dataset.stackIndex = String(index);
      image.dataset.photoId = photo.id;
      image.style.setProperty("--stack-dx", `${photoOffset.dx.toFixed(1)}%`);
      image.style.setProperty("--stack-dy", `${photoOffset.dy.toFixed(1)}%`);
      image.style.setProperty("--stack-rotate", `${photoOffset.rotate.toFixed(2)}deg`);
      image.addEventListener("load", onPreviewLoad, { once: true });
      stack.append(image);

      const entry = { image, url: photoUrl(photo), card, stackIndex: index };
      if (isCover) {
        coverLoadEntries.push(entry);
      } else {
        backLoadEntries.push(entry);
      }
    });
    stack.append(pin);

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
  layoutProjectPinboard(grid);
  observePinboard(grid);

  // Start cover images first (ordered top-to-bottom on the pinboard), then load behind-stack images
  const sortByCardTop = (first, second) => {
    const topDiff = (Number.parseFloat(first.card.style.top) || 0) - (Number.parseFloat(second.card.style.top) || 0);
    return topDiff !== 0 ? topDiff : first.stackIndex - second.stackIndex;
  };
  coverLoadEntries.sort(sortByCardTop);
  backLoadEntries.sort((first, second) => (
    first.stackIndex !== second.stackIndex
      ? first.stackIndex - second.stackIndex
      : sortByCardTop(first, second)
  ));

  let backStarted = false;
  const startBackImages = () => {
    if (backStarted || !grid.isConnected) {
      return;
    }
    backStarted = true;
    backLoadEntries.forEach(({ image, url }) => {
      if (!image.getAttribute("src")) {
        image.src = url;
      }
    });
  };

  let remainingCovers = coverLoadEntries.length;
  const onCoverSettled = () => {
    remainingCovers -= 1;
    if (remainingCovers <= 0) {
      startBackImages();
    }
  };

  coverLoadEntries.forEach(({ image, url }) => {
    image.addEventListener("load", onCoverSettled, { once: true });
    image.addEventListener("error", onCoverSettled, { once: true });
    image.src = url;
  });

  if (coverLoadEntries.length === 0) {
    startBackImages();
  } else {
    scheduleDeferredTask(startBackImages, 350);
  }

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      if (grid.isConnected) {
        schedulePinboardLayout(grid);
      }
    });
  }
}

function createCategoryFilterButton(category, isAll, isMenuItem) {
  const className = isMenuItem
    ? "photo-filter-button photo-category-menu__item"
    : "photo-filter-button";
  const button = createElement("button", className);
  button.type = "button";
  button.append(createCategoryIcon(isAll ? "todas" : category.id));
  button.append(createElement(
    "span",
    "photo-filter-button__label",
    isAll ? "Todas" : category.label,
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
  const createButtons = (isMenuItem) => [
    createCategoryFilterButton(null, true, isMenuItem),
    ...categories.map((category) => (
      createCategoryFilterButton(category, false, isMenuItem)
    )),
  ];

  categoryFilters.replaceChildren(...createButtons(false));
  categoryMenu.replaceChildren(...createButtons(true));
}

function renderCategoryGallery(targetScrollY = null) {
  disconnectLayoutObservers();
  const category = portfolio.categories.find((item) => item.id === activeCategoryId);
  const photos = activeCategoryId === null
    ? shuffledCatalogPhotos
    : shuffledCatalogPhotos.filter((photo) => photo.categoryIds.includes(activeCategoryId));

  if (photos.length === 0) {
    showEmptyState(category
      ? `Aún no hay fotografías en la categoría ${category.label}.`
      : "Pronto encontrarás aquí fotografías.");
    return;
  }

  const title = category ? category.label : "Todas las fotografías";
  const heading = createElement("h2", "photo-section-title photo-section-title--category", title);
  const gallery = createElement("div", "photo-gallery photo-gallery--category");
  results.replaceChildren(heading, gallery);
  mountMasonryGallery(gallery, photos, null, targetScrollY);
}

function renderResults(targetScrollY = null) {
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
      renderProjectGallery(projectsById.get(activeProjectId), targetScrollY);
    } else {
      renderProjectCards();
    }
  } else {
    categoryFilters.hidden = false;
    renderCategoryGallery(targetScrollY);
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
window.addEventListener("resize", () => {
  syncStickyControls();
  const board = results.querySelector(".photo-project-board");
  if (board) {
    schedulePinboardLayout(board);
  }
});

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
    shuffledCatalogPhotos = shufflePhotosByCatalogSeed(data.photos);
    renderCategoryFilters();
    renderResults();
  } catch (error) {
    console.error("No se pudo cargar el portfolio de fotografía.", error);
    results.setAttribute("aria-busy", "false");
    showEmptyState("No se pudo cargar el portfolio. Inténtalo de nuevo más tarde.");
  }
}

loadPortfolio();
