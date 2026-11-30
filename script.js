"use strict";

const photoColumns = [
  {
    direction: "up",
    duration: 90,
    images: [
      "Media/BG/1.webp",
      "Media/BG/2.webp",
      "Media/BG/3.webp",
      "Media/BG/4.webp",
      "Media/BG/5.webp",
      "Media/BG/7.webp",
      "Media/BG/8.webp",
      "Media/BG/41.webp",
      "Media/BG/46.webp",
      "Media/BG/51.webp",
      "Media/BG/57.webp",
      "Media/BG/61.webp",
      "Media/BG/67.webp",
      "Media/BG/68.webp"
    ]
  },
  {
    direction: "down",
    duration: 160,
    images: [
      "Media/BG/9.webp",
      "Media/BG/62.webp",
      "Media/BG/10.webp",
      "Media/BG/11.webp",
      "Media/BG/12.webp",
      "Media/BG/13.webp",
      "Media/BG/14.webp",
      "Media/BG/15.webp",
      "Media/BG/16.webp",
      "Media/BG/47.webp",
      "Media/BG/52.webp",
      "Media/BG/36.webp",
    ]
  },
  {
    direction: "up",
    duration: 120,
    images: [
      "Media/BG/17.webp",
      "Media/BG/18.webp",
      "Media/BG/19.webp",
      "Media/BG/20.webp",
      "Media/BG/21.webp",
      "Media/BG/22.webp",
      "Media/BG/23.webp",
      "Media/BG/24.webp",
      "Media/BG/43.webp",
      "Media/BG/63.webp",
      "Media/BG/48.webp",
      "Media/BG/53.webp",
      "Media/BG/42.webp",
      "Media/BG/58.webp"
    ]
  },
  {
    direction: "down",
    duration: 155,
    images: [
      "Media/BG/25.webp",
      "Media/BG/26.webp",
      "Media/BG/27.webp",
      "Media/BG/28.webp",
      "Media/BG/29.webp",
      "Media/BG/30.webp",
      "Media/BG/31.webp",
      "Media/BG/32.webp",
      "Media/BG/44.webp",
      "Media/BG/64.webp",
      "Media/BG/49.webp",
      "Media/BG/54.webp",
      "Media/BG/35.webp",
      "Media/BG/59.webp"
    ]
  },
  {
    direction: "up",
    duration: 100,
    images: [
      "Media/BG/33.webp",
      "Media/BG/34.webp",
      "Media/BG/57.webp",
      "Media/BG/56.webp",
      "Media/BG/37.webp",
      "Media/BG/38.webp",
      "Media/BG/39.webp",
      "Media/BG/40.webp",
      "Media/BG/45.webp",
      "Media/BG/50.webp",
      "Media/BG/65.webp",
      "Media/BG/55.webp",
      "Media/BG/60.webp",
      "Media/BG/66.webp"
    ]
  }
];

const hero = document.querySelector(".hero");
const mosaic = document.querySelector("#photo-mosaic");
const pageControls = document.querySelector(".about-page");
const topControls = document.querySelector(".top-controls");
const leftControls = document.querySelector(".left-controls");
const cornerControl = document.querySelector(".about-button");
const linktreeLink = document.querySelector(".linktree-link");
const currentPhotoOption = document.querySelector(".photo-portfolio-page .option-button--photo");
const identity = document.querySelector(".identity");
const portfolioToggle = document.querySelector("#portfolio-toggle");
const portfolioOptions = document.querySelector("#portfolio-options");
const motionToggle = document.querySelector("#motion-toggle");
const motionState = document.querySelector("#motion-state");
let portfolioOpen = false;
let previousScrollY = window.scrollY;
const scrollControlsPortfolio = Boolean(mosaic);
let animationSpeed = 1;
let speedTransitionFrame = 0;

function createPhotoGroup(imageIds) {
  const group = document.createElement("div");
  group.className = "photo-column__group";

  imageIds.forEach((imageId) => {
    const image = document.createElement("img");
    image.src = imageId;
    image.alt = "";
    image.decoding = "async";
    group.append(image);
  });

  return group;
}

if (mosaic) {
  photoColumns.forEach(({ direction, duration, images }) => {
    const column = document.createElement("div");
    const track = document.createElement("div");
    const firstGroup = createPhotoGroup(images);
    const repeatedGroup = firstGroup.cloneNode(true);

    column.className = "photo-column";
    track.className = "photo-column__track";
    track.dataset.direction = direction;
    track.style.setProperty("--duration", `${duration}s`);
    repeatedGroup.setAttribute("aria-hidden", "true");
    track.append(firstGroup, repeatedGroup);
    column.append(track);
    mosaic.append(column);
  });
}

function syncPortfolioMenu() {
  hero.dataset.menuOpen = String(portfolioOpen);
  portfolioToggle.setAttribute("aria-expanded", String(portfolioOpen));
  portfolioOptions.hidden = !portfolioOpen;
}

function elementsOverlap(first, second) {
  const firstRect = first.getBoundingClientRect();
  const secondRect = second.getBoundingClientRect();

  return firstRect.left < secondRect.right
    && firstRect.right > secondRect.left
    && firstRect.top < secondRect.bottom
    && firstRect.bottom > secondRect.top;
}

function syncResponsiveButtons() {
  const navigationButtons = topControls
    ? Array.from(topControls.querySelectorAll(".control-button"))
    : [];

  navigationButtons.forEach((button) => button.classList.remove("is-icon-only"));
  cornerControl?.classList.remove("is-icon-only");
  linktreeLink?.classList.remove("is-icon-only");
  motionToggle?.classList.remove("is-icon-only");

  const navigationOverflows = navigationButtons.some((button) => {
    const rect = button.getBoundingClientRect();
    return rect.left < 0 || rect.right > window.innerWidth;
  });
  const leftControlArea = leftControls || cornerControl;
  const collidesWithCorner = leftControlArea
    && navigationButtons.some((button) => elementsOverlap(button, leftControlArea));

  if (leftControls && (navigationOverflows || collidesWithCorner)) {
    cornerControl?.classList.add("is-icon-only");

    const navigationStillOverflows = navigationButtons.some((button) => {
      const rect = button.getBoundingClientRect();
      return rect.left < 0 || rect.right > window.innerWidth;
    });
    const stillCollidesWithLeft = navigationButtons
      .some((button) => elementsOverlap(button, leftControls));

    if (navigationStillOverflows || stillCollidesWithLeft) {
      navigationButtons.forEach((button) => button.classList.add("is-icon-only"));
    }
  } else if (navigationOverflows || collidesWithCorner) {
    navigationButtons.forEach((button) => button.classList.add("is-icon-only"));

    if (
      cornerControl?.querySelector(".control-button__icon")
      && navigationButtons.some((button) => elementsOverlap(button, cornerControl))
    ) {
      cornerControl.classList.add("is-icon-only");
    }
  }

  if (motionToggle && identity && elementsOverlap(motionToggle, identity)) {
    motionToggle.classList.add("is-icon-only");
  }

  if (linktreeLink && identity && elementsOverlap(linktreeLink, identity)) {
    linktreeLink.classList.add("is-icon-only");
  }
}

function handleScroll() {
  const currentScrollY = window.scrollY;

  if (scrollControlsPortfolio && currentScrollY !== previousScrollY) {
    portfolioOpen = currentScrollY > previousScrollY;
  }

  if (pageControls) {
    pageControls.dataset.scrolled = String(currentScrollY > 0);
  }

  previousScrollY = currentScrollY;
  syncPortfolioMenu();
}

function togglePortfolioMenu() {
  portfolioOpen = !portfolioOpen;
  syncPortfolioMenu();
}

portfolioToggle.addEventListener("click", togglePortfolioMenu);

currentPhotoOption?.addEventListener("click", () => {
  if (portfolioOpen) {
    togglePortfolioMenu();
    portfolioToggle.focus();
  }
});

document.querySelectorAll(".contact-card__copy").forEach((button) => {
  const feedback = button.closest(".contact-card").querySelector(".contact-card__copy-feedback");
  let feedbackTimeout;
  let clearFeedbackTimeout;
  let copyAttempt = 0;

  button.addEventListener("click", async () => {
    const value = button.querySelector(".contact-card__copy-value").textContent.trim();
    const currentAttempt = ++copyAttempt;

    window.clearTimeout(feedbackTimeout);
    window.clearTimeout(clearFeedbackTimeout);
    feedback.classList.remove("is-visible");
    feedback.textContent = "";

    let message;

    try {
      if (!navigator.clipboard || typeof navigator.clipboard.writeText !== "function") {
        throw new Error("Clipboard API is unavailable");
      }

      await navigator.clipboard.writeText(value);
      message = "Copiado al portapapeles.";
    } catch (error) {
      console.error("No se pudo copiar el dato de contacto.", error);
      message = "No se pudo copiar. Selecciona y copia el texto manualmente.";
    }

    if (currentAttempt !== copyAttempt) {
      return;
    }

    feedback.textContent = message;
    feedback.classList.add("is-visible");

    feedbackTimeout = window.setTimeout(() => {
      if (currentAttempt !== copyAttempt) {
        return;
      }

      feedback.classList.remove("is-visible");
      clearFeedbackTimeout = window.setTimeout(() => {
        if (currentAttempt === copyAttempt) {
          feedback.textContent = "";
        }
      }, 350);
    }, 2000);
  });
});

if (motionToggle && motionState) {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  function setAnimationSpeed(enabled, immediate = false) {
    if (!mosaic) {
      return;
    }

    if (speedTransitionFrame) {
      cancelAnimationFrame(speedTransitionFrame);
      speedTransitionFrame = 0;
    }

    const animations = Array.from(mosaic.querySelectorAll(".photo-column__track"))
      .flatMap((track) => track.getAnimations());
    const targetSpeed = enabled ? 1 : 0;

    if (immediate) {
      animationSpeed = targetSpeed;
      animations.forEach((animation) => {
        animation.playbackRate = animationSpeed;
      });
      return;
    }

    const startSpeed = animationSpeed;
    const startTime = performance.now();

    function transitionSpeed(currentTime) {
      const progress = Math.min((currentTime - startTime) / 1000, 1);
      const easedProgress = progress * progress * (3 - 2 * progress);
      animationSpeed = startSpeed + (targetSpeed - startSpeed) * easedProgress;
      animations.forEach((animation) => {
        animation.playbackRate = animationSpeed;
      });

      if (progress < 1) {
        speedTransitionFrame = requestAnimationFrame(transitionSpeed);
      } else {
        speedTransitionFrame = 0;
      }
    }

    speedTransitionFrame = requestAnimationFrame(transitionSpeed);
  }

  function setAnimationsEnabled(enabled, immediate = false) {
    hero.dataset.animations = enabled ? "on" : "off";
    motionToggle.setAttribute("aria-pressed", String(enabled));
    motionState.textContent = enabled ? "ON" : "OFF";
    setAnimationSpeed(enabled, immediate);
  }

  function syncReducedMotionPreference() {
    motionToggle.disabled = reducedMotion.matches;
    setAnimationsEnabled(!reducedMotion.matches, reducedMotion.matches);
  }

  motionToggle.addEventListener("click", () => {
    if (!reducedMotion.matches) {
      setAnimationsEnabled(hero.dataset.animations !== "on");
    }
  });

  if (typeof reducedMotion.addEventListener === "function") {
    reducedMotion.addEventListener("change", syncReducedMotionPreference);
  } else {
    reducedMotion.addListener(syncReducedMotionPreference);
  }

  syncReducedMotionPreference();
}

window.addEventListener("scroll", handleScroll, { passive: true });
window.addEventListener("scroll", syncResponsiveButtons, { passive: true });

function scheduleResponsiveButtonsSync() {
  requestAnimationFrame(() => {
    requestAnimationFrame(syncResponsiveButtons);
  });
}

window.addEventListener("resize", scheduleResponsiveButtonsSync);
window.addEventListener("pageshow", scheduleResponsiveButtonsSync);
window.addEventListener("load", scheduleResponsiveButtonsSync);

if (document.fonts) {
  document.fonts.ready.then(scheduleResponsiveButtonsSync);
}

syncResponsiveButtons();
scheduleResponsiveButtonsSync();
handleScroll();
