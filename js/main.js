// Единая точка входа. Каталог маршрутов: data/route.json.
const STORAGE_KEYS = {
  checks: "green-route-intro-checks",
  screen: "cosmos-route-current-screen"
};
const APP_RELEASE = "74";

let steps = [];
let routeObject = null;
let routeCatalog = null;
let activeRouteId = "swedish-line";
let offlineReady = false;
let restoredComplete = false;
let currentStepIndex = 0;
let hasCelebratedFinalStep = false;
let waitingWorker = null;
let deferredInstallPrompt = null;
let modalReturnFocus = null;
let refreshingForUpdate = false;
let touchStartX = 0;
let touchStartY = 0;
let suppressImageClick = false;

const introScreen = document.getElementById("introScreen");
const navScreen = document.getElementById("navScreen");
const introChecks = Array.from(document.querySelectorAll(".intro-check"));
const introStatus = document.getElementById("introStatus");
const startRouteButton = document.getElementById("startRouteButton");
const startOverButton = document.getElementById("startOverButton");
const resumeCard = document.getElementById("resumeCard");
const resumeText = document.getElementById("resumeText");
const timeline = document.getElementById("timeline");
const progressTitle = document.getElementById("progressTitle");
const progressPercent = document.getElementById("progressPercent");
const progressBar = document.getElementById("progressBar");
const mobileProgressTitle = document.getElementById("mobileProgressTitle");
const mobileProgressPercent = document.getElementById("mobileProgressPercent");
const mobileProgressBar = document.getElementById("mobileProgressBar");
const viewerEyebrow = document.getElementById("viewerEyebrow");
const viewer = document.getElementById("viewer");
const footerProgress = document.getElementById("footerProgress");
const stepImage = document.getElementById("stepImage");
const stepImageWebp = document.getElementById("stepImageWebp");
const stepActionOverlay = document.getElementById("stepActionOverlay");
const titleBlock = document.getElementById("titleBlock");
const stepTitle = document.getElementById("stepTitle");
const mobileActionLead = document.getElementById("mobileActionLead");
const finishNote = document.getElementById("finishNote");
const finishConfetti = document.getElementById("finishConfetti");
const stepDescription = document.getElementById("stepDescription");
const actionBox = document.getElementById("actionBox");
const stepAction = document.getElementById("stepAction");
const scriptBox = document.getElementById("scriptBox");
const stepScript = document.getElementById("stepScript");
const detailsBox = document.getElementById("detailsBox");
const stepDetails = document.getElementById("stepDetails");
const helpTriggerButton = document.getElementById("helpTriggerButton");
const helpPopover = document.getElementById("helpPopover");
const helpPopoverStep = document.getElementById("helpPopoverStep");
const helpPopoverHint = document.getElementById("helpPopoverHint");
const copySupervisorButton = document.getElementById("copySupervisorButton");
const copySupervisorButtonHelp = document.getElementById("copySupervisorButtonHelp");
const prevButton = document.getElementById("prevButton");
const restartButton = document.getElementById("restartButton");
const nextButton = document.getElementById("nextButton");
const imageModal = document.getElementById("imageModal");
const modalImage = document.getElementById("modalImage");
const closeModalButton = document.getElementById("closeModalButton");
const networkBanner = document.getElementById("networkBanner");
const networkBannerText = document.getElementById("networkBannerText");
const updateBanner = document.getElementById("updateBanner");
const updateBannerText = document.getElementById("updateBannerText");
const refreshAppButton = document.getElementById("refreshAppButton");
const installBanner = document.getElementById("installBanner");
const installAppButton = document.getElementById("installAppButton");
const objectEyebrow = document.getElementById("objectEyebrow");
const routeDestinationName = document.getElementById("routeDestinationName");
const routeEstimatedTime = document.getElementById("routeEstimatedTime");
const stepCountStat = document.getElementById("stepCountStat");
const SPLASH_KEY = "cosmos-splash-seen";
const isRepeatLaunch = (() => {
  try { return sessionStorage.getItem(SPLASH_KEY) === "1"; } catch (error) { return false; }
})();
const supervisorLabel = document.getElementById("supervisorLabel");
const supervisorNumbers = document.getElementById("supervisorNumbers");
const helpPopoverNumbers = document.getElementById("helpPopoverNumbers");
const viewerDestinationTitle = document.getElementById("viewerDestinationTitle");

const STEP_ICONS = {
  facade: '<svg viewBox="0 0 24 24"><path d="M4 20h16"/><path d="M6 20V9l6-4 6 4v11"/><path d="M10 20v-5h4v5"/></svg>',
  door: '<svg viewBox="0 0 24 24"><path d="M7 20V5h8v15"/><path d="M10 12h.01"/><path d="M15 8h4v8h-4"/></svg>',
  security: '<svg viewBox="0 0 24 24"><path d="M12 3l7 3v5c0 5-3.3 8.6-7 10-3.7-1.4-7-5-7-10V6l7-3z"/><path d="M9.5 12l1.7 1.7 3.8-4"/></svg>',
  locker: '<svg viewBox="0 0 24 24"><rect x="5" y="4" width="14" height="16" rx="2"/><path d="M12 4v16"/><path d="M14.5 12h.01"/></svg>',
  changing: '<svg viewBox="0 0 24 24"><path d="M8 5h8"/><path d="M10 5v4l-2 9"/><path d="M14 5v4l2 9"/><path d="M9 13h6"/></svg>',
  corridor: '<svg viewBox="0 0 24 24"><path d="M4 12h14"/><path d="M14 8l4 4-4 4"/></svg>',
  split: '<svg viewBox="0 0 24 24"><path d="M12 20V8"/><path d="M8 12l4-4 4 4"/><path d="M5 20h14"/></svg>',
  lift: '<svg viewBox="0 0 24 24"><rect x="6" y="4" width="12" height="16" rx="2"/><path d="M12 8v8"/><path d="M9.5 10.5 12 8l2.5 2.5"/><path d="M9.5 13.5 12 16l2.5-2.5"/></svg>',
  "guest-door": '<svg viewBox="0 0 24 24"><path d="M6 20V6h9v14"/><path d="M9 12h.01"/><path d="M18 8v8"/></svg>',
  green: '<svg viewBox="0 0 24 24"><path d="M12 3v18"/><path d="M3 12h18"/><path d="M6.5 6.5l11 11"/><path d="M17.5 6.5l-11 11"/></svg>'
};

function saveToStorage(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); }
  catch (e) { console.warn("Save failed:", e); }
}

function loadFromStorage(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch (e) { return null; }
}

function updateIntroState() {
  const checkedCount = introChecks.filter(c => c.checked).length;
  const isReady = checkedCount === introChecks.length;
  introStatus.textContent = isReady
    ? "Форма в порядке"
    : checkedCount === 0
      ? "Отметь все " + introChecks.length + " пункта"
      : "Отмечено " + checkedCount + " из " + introChecks.length;
  startRouteButton.disabled = !isReady;
  const hasSavedProgress = currentStepIndex > 0;
  resumeCard.hidden = !hasSavedProgress;
  startOverButton.hidden = !hasSavedProgress;
  resumeText.textContent = "Продолжить с шага " + (currentStepIndex + 1);
  startRouteButton.textContent = hasSavedProgress
    ? "Продолжить маршрут"
    : "Открыть маршрут";
  introStatus.classList.toggle("is-ready", isReady);
  saveToStorage(STORAGE_KEYS.checks, introChecks.map(c => c.checked));
}

function applyRouteObject() {
  if (!routeObject) return;
  const numbers = routeObject.supervisor?.numbers || [];

  objectEyebrow.textContent = routeObject.type + " · " + routeObject.name;
  routeDestinationName.textContent = routeObject.destinationType + " «" + routeObject.destinationName + "»";
  routeEstimatedTime.textContent = routeObject.estimatedMinutes || "";
  routeEstimatedTime.parentElement.hidden = !routeObject.estimatedMinutes;
  document.getElementById("routeEstimatedTimeAside").textContent = routeObject.estimatedMinutes || "";
  document.querySelector(".route-panel__duration").hidden = !routeObject.estimatedMinutes;
  document.querySelector(".route-panel__head h2").textContent = routeObject.title;
  document.querySelector(".route-panel__head p").textContent = "Космос Прибалтийская · " + routeObject.floor + " этаж";
  document.querySelector(".welcome-panel__index").textContent = activeRouteId === "swedish-line" ? "МАРШРУТ 01" : "МАРШРУТ 02";
  document.querySelector(".welcome-panel__copy").textContent = activeRouteId === "swedish-line"
    ? "От фасада отеля до ресторана — по фотографиям реальных ориентиров."
    : "От служебного входа до места сбора официантов — зала «Грин 5».";
  document.querySelector(".welcome-stats > div:nth-of-type(2) strong").textContent = routeObject.floor;
  viewerDestinationTitle.textContent = routeObject.destinationType + " " + routeObject.destinationName;
  supervisorLabel.textContent = routeObject.supervisor?.label || "Супервайзер";
  supervisorNumbers.textContent = numbers.length ? "Внутренний номер " + numbers.join(" или ") : "Обратитесь к охране";
  helpPopoverNumbers.textContent = numbers.join(" / ");
  // Restaurant supervisor numbers have not been confirmed for banquet staff.
  document.querySelectorAll(".contact-box, .help-popover__contact, #copySupervisorButtonHelp, .guide-info-contact")
    .forEach(element => { element.hidden = !numbers.length; });
}

function showScreen(screenName) {
  stopGuideVoice();
  setAudioFeedback("");
  document.body.classList.toggle("guide-active", screenName === "nav");
  if (screenName !== "nav") { closeGuideMenu(); closeGuideInfo(); }
  if (screenName === "nav" && installBanner) installBanner.hidden = true;
  introScreen.classList.toggle("is-active", screenName === "intro");
  navScreen.classList.toggle("is-active", screenName === "nav");
  document.getElementById("selectionScreen").classList.toggle("is-active", screenName === "selection");
  document.getElementById("completionScreen").classList.toggle("is-active", screenName === "completion");
  if (screenName !== "nav") document.querySelector(".screen.is-active").scrollTop = 0;
  saveToStorage(STORAGE_KEYS.screen, screenName);
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function buildTimeline() {
  timeline.innerHTML = "";
  steps.forEach((step, index) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "timeline-item";
    const dot = document.createElement("span");
    dot.className = "timeline-item__dot";
    dot.textContent = step.badge;
    const icon = document.createElement("span");
    icon.className = "timeline-item__icon";
    icon.innerHTML = STEP_ICONS[step.icon] || STEP_ICONS.facade;
    const content = document.createElement("span");
    const title = document.createElement("span");
    title.className = "timeline-item__title";
    title.textContent = step.shortTitle;
    const desc = document.createElement("span");
    desc.className = "timeline-item__desc";
    desc.textContent = step.action;
    content.appendChild(title);
    content.appendChild(desc);
    btn.appendChild(dot);
    btn.appendChild(icon);
    btn.appendChild(content);
    btn.addEventListener("click", () => { currentStepIndex = index; renderStep(); closeGuideMenu(); });
    timeline.appendChild(btn);
  });
}

function renderTimelineState() {
  const items = timeline.querySelectorAll(".timeline-item");
  let activeItem = null;
  items.forEach((item, index) => {
    item.classList.toggle("is-active", index === currentStepIndex);
    item.classList.toggle("is-done", index < currentStepIndex);
    if (index === currentStepIndex) activeItem = item;
  });
  if (activeItem) {
    activeItem.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
  }
}

function renderFinishConfetti() {
  const colors = ["#1a6a4d", "#c3a25a", "#7db79d", "#f3d993", "#d7efe2"];
  finishConfetti.innerHTML = "";
  for (let i = 0; i < 18; i++) {
    const piece = document.createElement("span");
    piece.style.left = 6 + Math.random() * 88 + "%";
    piece.style.setProperty("--delay", i * 45 + "ms");
    piece.style.setProperty("--confetti", colors[i % colors.length]);
    finishConfetti.appendChild(piece);
  }
}

function triggerFinishFeedback() {
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches && "vibrate" in navigator) {
    navigator.vibrate([30, 45, 90]);
  }
}

function renderStep() {
  stopGuideVoice();
  setAudioFeedback("");
  const step = steps[currentStepIndex];
  const progress = Math.round(((currentStepIndex + 1) / steps.length) * 100);
  const isFinalStep = currentStepIndex === steps.length - 1;

  const savedProgress = loadFromStorage(CosmosRoutes.progressKey(activeRouteId));
  restoredComplete = savedProgress?.complete === true && steps.some(item => item.id === savedProgress.stepId);
  saveToStorage(CosmosRoutes.progressKey(activeRouteId), { stepId: step.id, complete: restoredComplete });

  viewer.classList.add("is-revealing");

  progressTitle.textContent = "Шаг " + (currentStepIndex + 1) + " из " + steps.length;
  progressPercent.textContent = progress + "%";
  progressBar.style.width = progress + "%";
  progressBar.parentElement.setAttribute("aria-valuenow", String(progress));
  mobileProgressTitle.textContent = progressTitle.textContent;
  mobileProgressPercent.textContent = progressPercent.textContent;
  mobileProgressBar.style.width = progress + "%";
  mobileProgressBar.parentElement.setAttribute("aria-valuenow", String(progress));
  viewerEyebrow.textContent = progressTitle.textContent;
  footerProgress.textContent = "Шаг " + (currentStepIndex + 1) + " из " + steps.length;

  stepImage.classList.remove("is-loaded", "is-swapping");
  // WebP в двух размерах: телефон берёт 1000px, десктоп — 1400px.
  const imageBase = String(step.image).replace(/\.jpe?g$/i, "");
  if (stepImageWebp) {
    stepImageWebp.srcset = imageBase + "-1000.webp 1000w, " + imageBase + "-1400.webp 1400w";
  }
  stepImage.src = step.image;
  // Размытая копия того же оригинального фото заполняет поля без обрезки стрелок.
  const guidePhotoFrame = stepImage.closest('.stage__frame');
  if (guidePhotoFrame) guidePhotoFrame.style.setProperty('--guide-photo-url', `url("${new URL(step.image, window.location.href).href}")`);
  stepImage.classList.add("is-swapping");
  stepImage.onload = function onImageLoaded() {
    stepImage.classList.remove("is-swapping");
    stepImage.classList.add("is-loaded");
    viewer.classList.remove("is-revealing");
  };
  if (stepImage.complete && stepImage.naturalWidth) {
    stepImage.classList.remove("is-swapping");
    stepImage.classList.add("is-loaded");
    viewer.classList.remove("is-revealing");
  }
  stepImage.alt = step.alt;
  const detailButton = document.getElementById("landmarkDetailButton");
  detailButton.hidden = !step.detailImage;
  if (step.detailImage) {
    detailButton.querySelector("img").src = step.detailImage;
    detailButton.querySelector("span").textContent = step.detailLabel + " ↗";
    detailButton.setAttribute("aria-label", "Увеличить ориентир: " + step.detailLabel);
  }
  stepImage.setAttribute("aria-label", "Открыть крупный фото для шага: " + step.shortTitle);
  titleBlock.hidden = false;
  stepTitle.textContent = step.title;
  mobileActionLead.hidden = false;
  mobileActionLead.textContent = step.action;
  finishNote.hidden = !isFinalStep;
  finishNote.querySelector("p").textContent = activeRouteId === "banquet-green-5"
    ? "GREEN 5 — место сбора официантов. Ожидайте здесь."
    : "Добро пожаловать в «Шведскую Линию». Хорошей смены.";
  stepDescription.hidden = false;
  stepDescription.textContent = step.description;
  actionBox.hidden = false;
  stepAction.textContent = step.action;
  stepActionOverlay.textContent = step.action;
  detailsBox.hidden = false;
  helpPopover.hidden = true;
  helpTriggerButton.setAttribute("aria-expanded", "false");
  const previousStep = steps[currentStepIndex - 1];
  helpPopoverStep.textContent = "Вы на шаге «" + step.shortTitle + "». " + step.action;
  helpPopoverHint.textContent = previousStep
    ? "Вернитесь к ориентиру предыдущего шага: «" + previousStep.shortTitle + "». " + previousStep.description
    : "Найдите центральный фасад отеля и служебный вход STAFF ONLY.";

  if (step.script) {
    scriptBox.hidden = false;
    stepScript.textContent = step.script;
  } else {
    scriptBox.hidden = true;
    stepScript.textContent = "";
  }

  stepDetails.innerHTML = "";
  step.details.forEach(detail => {
    const li = document.createElement("li");
    li.textContent = detail;
    stepDetails.appendChild(li);
  });

  if (isFinalStep) {
    renderFinishConfetti();
    if (!hasCelebratedFinalStep) {
      triggerFinishFeedback();
      hasCelebratedFinalStep = true;
    }
  } else {
    finishConfetti.innerHTML = "";
    hasCelebratedFinalStep = false;
  }

  prevButton.disabled = currentStepIndex === 0;
   nextButton.disabled = false;
   nextButton.textContent = isFinalStep ? "Завершить маршрут" : "Далее";

  renderTimelineState();
  updateGuideUI(step);
}

function restartRoute() {
  currentStepIndex = 0;
  saveToStorage(CosmosRoutes.progressKey(activeRouteId), { stepId: steps[0].id, complete: false });
  renderStep();
}

function moveToStep(offset) {
  const nextIndex = currentStepIndex + offset;
  if (nextIndex < 0 || nextIndex >= steps.length) return;
  currentStepIndex = nextIndex;
  renderStep();
}

function openModal() {
  modalReturnFocus = document.activeElement;
  modalImage.src = stepImage.currentSrc || stepImage.src;
  modalImage.alt = stepImage.alt;
  imageModal.hidden = false;
  imageModal.setAttribute("aria-hidden", "false");
  document.body.classList.add("modal-open");
  closeModalButton.focus();
}

function closeModal() {
  imageModal.hidden = true;
  imageModal.setAttribute("aria-hidden", "true");
  modalImage.src = "";
  document.body.classList.remove("modal-open");
  if (modalReturnFocus instanceof HTMLElement) modalReturnFocus.focus();
  modalReturnFocus = null;
}

function restoreState() {
  CosmosRoutes.migrate(loadFromStorage, saveToStorage);
  // Progress survives launches; readiness must be checked each new session.
  introChecks.forEach(check => { check.checked = false; });
  showScreen("selection");
}

function selectRoute(id) {
  stopGuideVoice();
  closeModal();
  const resolved = CosmosRoutes.resolve(routeCatalog, id);
  activeRouteId = id;
  steps = resolved.steps;
  routeObject = resolved.object;
  const saved = loadFromStorage(CosmosRoutes.progressKey(id));
  currentStepIndex = CosmosRoutes.restoreIndex(steps, saved);
  hasCelebratedFinalStep = false;
  applyRouteObject();
  buildTimeline();
  if (stepCountStat) stepCountStat.textContent = steps.length;
  showScreen("intro");
  renderStep();
  // Rendering a resumed final landmark must not erase completed status.
  restoredComplete = saved?.complete === true && steps.some(item => item.id === saved.stepId);
  updateIntroState();
  document.getElementById("introTitle").focus({ preventScroll: true });
}

function returnToSelection() {
  closeModal();
  showScreen("selection");
  document.getElementById("selectionTitle").focus({ preventScroll: true });
  if (guideVoiceEnabled) speakScreenAudio("selection");
}

function showCompletion() {
  stopGuideVoice();
  saveToStorage(CosmosRoutes.progressKey(activeRouteId), {
    stepId: steps[steps.length - 1].id, complete: true
  });
  restoredComplete = true;
  const banquet = activeRouteId === "banquet-green-5";
  document.getElementById("completionDestination").textContent = banquet ? "GREEN 5" : "Шведская линия";
  document.getElementById("completionLocation").textContent = banquet ? "Зал «Грин 5» · 2 этаж" : "Ресторан · 1 этаж";
  document.getElementById("completionPurpose").textContent = banquet ? "Место сбора официантов." : "Добро пожаловать в ресторан.";
  document.getElementById("completionInstruction").textContent = banquet
    ? "Ожидай здесь. Дальнейший маршрут указан на навигационной стойке."
    : "Маршрут до ресторана завершён.";
  showScreen("completion");
  document.getElementById("completionTitle").focus({ preventScroll: true });
  triggerFinishFeedback();
  if (guideVoiceEnabled) speakScreenAudio("completion");
}

function updateOfflineLabels(status = {}) {
  const localFile = window.location.protocol === "file:";
  const text = localFile ? "Локальный запуск · ресурсы из папки проекта" : offlineReady
    ? "Оба маршрута, фото и аудио Stanislav сохранены · доступны без сети"
    : status.failed ? "Загрузка прервана · подключитесь к сети и повторите"
    : "Сохраняем маршруты, фото и доступные записи…";
  document.querySelectorAll(".intro-footnote, .route-panel__offline").forEach(element => {
    element.textContent = text;
  });
  const label = document.getElementById("offlineStatus");
  if (label) label.textContent = text;
  const retry = document.getElementById("offlineRetry");
  if (retry) retry.hidden = offlineReady || localFile;
}

function initRouteSelection() {
  const detail = document.createElement("button");
  detail.type = "button";
  detail.id = "landmarkDetailButton";
  detail.className = "landmark-detail";
  detail.hidden = true;
  detail.setAttribute("aria-haspopup", "dialog");
  detail.innerHTML = '<img alt=""><span></span>';
  document.querySelector(".stage__frame").appendChild(detail);
  detail.addEventListener("click", () => {
    openModal();
    modalImage.src = steps[currentStepIndex].detailImage;
    modalImage.alt = steps[currentStepIndex].detailLabel + " — увеличенный фрагмент исходной фотографии";
  });
  const audioStatus = document.createElement("p");
  audioStatus.id = "guideAudioStatus";
  audioStatus.className = "guide-audio-status";
  audioStatus.setAttribute("role", "status");
  audioStatus.hidden = true;
  document.querySelector(".details").appendChild(audioStatus);
  const completion = document.createElement("section");
  completion.id = "completionScreen";
  completion.className = "screen screen--completion";
  completion.setAttribute("aria-labelledby", "completionTitle");
  completion.innerHTML = `
    <div class="completion-panel">
      <p class="completion-eyebrow">COSMOS · STAFF ROUTE</p>
      <div class="completion-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m5 12 4 4L19 6"/></svg></div>
      <p class="completion-eyebrow">МАРШРУТ ЗАВЕРШЁН</p>
      <h1 id="completionTitle" tabindex="-1">Ты на месте.</h1>
      <h2 id="completionDestination"></h2>
      <p id="completionLocation"></p>
      <p id="completionPurpose"></p>
      <p id="completionInstruction"></p>
      <strong>Хорошей смены!</strong>
      <button type="button" class="button button--text screen-audio-button" data-guide-audio aria-pressed="false">Включить аудиогид Stanislav</button>
      <p class="guide-audio-status" data-audio-feedback role="status" hidden></p>
      <div class="completion-actions"><button type="button" class="route-home-button" data-route-home>Выбрать направление</button>
      <button type="button" class="button button--text" id="backToLandmark">Вернуться к фотографии</button></div>
    </div>`;
  document.querySelector("main").appendChild(completion);
  const selectionAudio = document.createElement("div");
  selectionAudio.className = "screen-audio";
  selectionAudio.innerHTML = '<button type="button" class="button button--text screen-audio-button" data-guide-audio aria-pressed="false">Включить аудиогид Stanislav</button><p class="guide-audio-status" data-audio-feedback role="status" hidden></p>';
  document.querySelector(".selection-heading").appendChild(selectionAudio);
  document.getElementById("backToLandmark").addEventListener("click", () => {
    showScreen("nav");
    renderStep();
  });
  document.querySelectorAll("[data-route-id]").forEach(button => {
    button.addEventListener("click", () => selectRoute(button.dataset.routeId));
  });
  for (const container of [document.querySelector(".intro-panel__head"), document.querySelector(".route-panel__head")]) {
    const home = document.createElement("button");
    home.type = "button";
    home.className = "route-home-button";
    home.dataset.routeHome = "";
    home.textContent = "← Выбрать направление";
    container.prepend(home);
  }
  const routeAudio = document.createElement("button");
  routeAudio.type = "button";
  routeAudio.className = "route-home-button";
  routeAudio.dataset.guideAudio = "";
  routeAudio.setAttribute("aria-pressed", "false");
  routeAudio.textContent = "Включить аудиогид Stanislav";
  document.querySelector(".route-panel__head").appendChild(routeAudio);
  const homeIcon = document.createElement("button");
  homeIcon.type = "button";
  homeIcon.className = "guide-icon-btn";
  homeIcon.dataset.routeHome = "";
  homeIcon.setAttribute("aria-label", "Выбрать другое направление");
  homeIcon.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 11 9-8 9 8M6 9v12h12V9M10 21v-7h4v7"/></svg>';
  document.querySelector(".guide-topbar__controls").prepend(homeIcon);
  document.querySelectorAll("[data-route-home]").forEach(button => button.addEventListener("click", returnToSelection));
  document.querySelector(".brand").addEventListener("click", event => {
    event.preventDefault();
    returnToSelection();
  });
  const offline = document.createElement("div");
  offline.className = "offline-status";
  offline.innerHTML = '<p id="offlineStatus" role="status">Сохраняем маршруты, фото и доступные записи…</p><button id="offlineRetry" type="button" class="button button--text">Сохранить для работы без сети</button>';
  document.getElementById("selectionScreen").appendChild(offline);
  document.getElementById("offlineRetry").addEventListener("click", requestBackgroundWarmUp);
  document.getElementById("introTitle").tabIndex = -1;
  updateOfflineLabels();
}

function setNetworkBannerState(isOnline) {
  if (isOnline) {
    networkBanner.hidden = true;
    return;
  }
  networkBannerText.textContent = offlineReady
    ? "Без сети · оба маршрута, фото и аудио сохранены."
    : "Нет сети. Полная офлайн-загрузка ещё не подтверждена.";
  networkBanner.hidden = false;
}

function updateNetworkState() {
  setNetworkBannerState(navigator.onLine);
}

function showUpdateBanner(message) {
  updateBannerText.textContent = message || "Доступна новая версия маршрута. Обновите страницу.";
  updateBanner.hidden = false;
}

function hideUpdateBanner() {
  updateBanner.hidden = true;
}

async function installApp() {
  if (!deferredInstallPrompt) return;
  deferredInstallPrompt.prompt();
  try { await deferredInstallPrompt.userChoice; } catch (e) { }
  deferredInstallPrompt = null;
  installBanner.hidden = true;
}

function handleWaitingServiceWorker(worker) {
  waitingWorker = worker;
  showUpdateBanner("Доступна новая версия маршрута. Нажмите «Обновить».");
}

async function applyAppUpdate() {
  if (waitingWorker) {
    refreshingForUpdate = true;
    waitingWorker.postMessage({ type: "SKIP_WAITING" });
    return;
  }
  window.location.reload();
}

function requestBackgroundWarmUp() {
  if (!("serviceWorker" in navigator)) return;
  const send = () => {
    navigator.serviceWorker.ready
      .then(registration => {
        const worker = registration.active || navigator.serviceWorker.controller;
        if (worker) worker.postMessage({ type: "WARM_UP", releaseId: APP_RELEASE });
      })
      .catch(() => {});
  };
  // Фоновая догрузка фото и аудио — только когда страница простаивает.
  if ("requestIdleCallback" in window) {
    window.requestIdleCallback(send, { timeout: 4000 });
  } else {
    setTimeout(send, 2500);
  }
}

async function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  // По file:// service worker зарегистрировать нельзя — тихо пропускаем.
  if (window.location.protocol === "file:") return;

  // Просим браузер не вычищать кеш: офлайн-маршрут должен оставаться доступным.
  if (navigator.storage && typeof navigator.storage.persist === "function") {
    navigator.storage.persist().catch(() => {});
  }
  try {
    navigator.serviceWorker.addEventListener("message", event => {
      if (event.data?.type === "OFFLINE_STATUS" && event.data.releaseId === APP_RELEASE) {
        offlineReady = event.data.ready === true;
        updateOfflineLabels(event.data);
        updateNetworkState();
      }
    });
    const registration = await navigator.serviceWorker.register("./sw.js");
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (refreshingForUpdate) window.location.reload();
    });
    if (registration.waiting) {
      handleWaitingServiceWorker(registration.waiting);
    }
    registration.addEventListener("updatefound", () => {
      const installingWorker = registration.installing;
      if (!installingWorker) return;
      installingWorker.addEventListener("statechange", () => {
        if (installingWorker.state === "installed" && navigator.serviceWorker.controller) {
          handleWaitingServiceWorker(installingWorker);
        }
      });
    });

    // Проверяем обновления, когда пользователь возвращается в приложение:
    // иначе старая сборка из кеша живёт до перезапуска браузера.
    let lastUpdateCheck = Date.now();
    const checkForUpdate = () => {
      if (document.visibilityState !== "visible") return;
      if (Date.now() - lastUpdateCheck < 60000) return;
      lastUpdateCheck = Date.now();
      registration.update().catch(() => {});
    };
    document.addEventListener("visibilitychange", checkForUpdate);
    window.addEventListener("focus", checkForUpdate);
    window.addEventListener("online", requestBackgroundWarmUp);
  } catch (error) {
    console.warn("SW registration failed:", error);
  }
}

function initEventListeners() {
  introChecks.forEach(checkbox => {
    checkbox.addEventListener("change", updateIntroState);
  });

  startRouteButton.addEventListener("click", () => {
    if (startRouteButton.disabled) return;
    if (restoredComplete) { showCompletion(); return; }
    showScreen("nav");
    updateGuideUI(steps[currentStepIndex]);
  });

  startOverButton.addEventListener("click", () => {
    restartRoute();
    updateIntroState();
  });

  prevButton.addEventListener("click", () => {
    if (currentStepIndex > 0) {
      currentStepIndex -= 1;
      renderStep();
    }
  });

  nextButton.addEventListener("click", () => {
    if (currentStepIndex < steps.length - 1) {
      currentStepIndex += 1;
      renderStep();
    } else showCompletion();
  });

  restartButton.addEventListener("click", restartRoute);
  refreshAppButton.addEventListener("click", applyAppUpdate);
  installAppButton.addEventListener("click", installApp);

  helpTriggerButton.addEventListener("click", () => {
    helpPopover.hidden = !helpPopover.hidden;
    helpTriggerButton.setAttribute("aria-expanded", String(!helpPopover.hidden));
  });

  [copySupervisorButton, copySupervisorButtonHelp].filter(Boolean).forEach(button => {
    const originalLabel = button.textContent;
    button.addEventListener("click", async () => {
      const value = routeObject?.supervisor?.numbers?.join(" / ") || "2753 / 2747";
      try {
        await navigator.clipboard.writeText(value);
        button.textContent = "Скопировано";
      } catch (error) {
        button.textContent = value;
      }
      setTimeout(() => button.textContent = originalLabel, 1800);
    });
  });

  stepImage.addEventListener("click", () => {
    if (suppressImageClick) {
      suppressImageClick = false;
      return;
    }
    openModal();
  });
  stepImage.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openModal();
    }
  });

  stepImage.addEventListener("touchstart", (event) => {
    const touch = event.changedTouches[0];
    touchStartX = touch.clientX;
    touchStartY = touch.clientY;
  }, { passive: true });

  stepImage.addEventListener("touchend", (event) => {
    const touch = event.changedTouches[0];
    const deltaX = touch.clientX - touchStartX;
    const deltaY = touch.clientY - touchStartY;
    if (Math.abs(deltaX) < 55 || Math.abs(deltaX) < Math.abs(deltaY) * 1.3) return;
    suppressImageClick = true;
    moveToStep(deltaX < 0 ? 1 : -1);
  }, { passive: true });

  closeModalButton.addEventListener("click", closeModal);
  imageModal.addEventListener("click", (event) => {
    if (event.target === imageModal) closeModal();
  });

  document.addEventListener("keydown", (event) => {
    if (!imageModal.hidden && event.key === "Tab") {
      event.preventDefault();
      closeModalButton.focus();
      return;
    }
    if (event.key === "Escape" && !imageModal.hidden) {
      closeModal();
      return;
    }
    if (event.key === "Escape" && !helpPopover.hidden) {
      helpPopover.hidden = true;
      helpTriggerButton.setAttribute("aria-expanded", "false");
      return;
    }
    if (!navScreen.classList.contains("is-active")) return;
    if (!imageModal.hidden || !guideInfoSheet.hidden || guideMenu.classList.contains("is-open") ||
        event.target.closest?.("input, textarea, select, [contenteditable='true']")) return;
    if (event.key === "ArrowRight" && currentStepIndex < steps.length - 1) {
      event.preventDefault();
      currentStepIndex += 1;
      renderStep();
    }
    if (event.key === "ArrowLeft" && currentStepIndex > 0) {
      event.preventDefault();
      currentStepIndex -= 1;
      renderStep();
    }
  });

  window.addEventListener("online", updateNetworkState);
  window.addEventListener("offline", updateNetworkState);
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredInstallPrompt = event;
    installBanner.hidden = navScreen.classList.contains("is-active");
  });
  window.addEventListener("appinstalled", () => {
    deferredInstallPrompt = null;
    installBanner.hidden = true;
  });

  document.addEventListener("click", (event) => {
    if (helpPopover.hidden) return;
    const insidePopover = helpPopover.contains(event.target);
    const onTrigger = helpTriggerButton.contains(event.target);
    if (!insidePopover && !onTrigger) {
      helpPopover.hidden = true;
      helpTriggerButton.setAttribute("aria-expanded", "false");
    }
  });
}

// Загружает маршрут из data/route.json, а если fetch недоступен
// (открытие index.html напрямую по file:// или офлайн-первый запуск) —
// берёт встроенную копию из data/route.js (window.ROUTE_DATA).
async function loadRouteData() {
  const inline = window.ROUTE_DATA?.schemaVersion === 2 && window.ROUTE_DATA.releaseId === APP_RELEASE ? window.ROUTE_DATA : null;
  // При открытии по file:// браузер блокирует fetch локальных файлов — сразу берём встроенную копию.
  if (window.location.protocol === "file:" && inline) {
    console.info("[main] запуск без сервера — использую встроенные данные data/route.js");
    return inline;
  }
  try {
    const res = await fetch("./data/route.json", { cache: "no-cache" });
    if (!res.ok) throw new Error("route.json: HTTP " + res.status);
    const data = await res.json();
    if (data.schemaVersion !== 2 || data.releaseId !== APP_RELEASE) throw new Error("Mismatched route release");
    return data;
  } catch (firstError) {
    // Один повтор: помогает на нестабильном мобильном соединении.
    try {
      const retry = await fetch("./data/route.json", { cache: "reload" });
      if (retry.ok) {
        const data = await retry.json();
        if (data.schemaVersion === 2 && data.releaseId === APP_RELEASE) return data;
      }
    } catch (retryError) { /* офлайн — уходим во встроенную копию */ }
    if (inline) {
      console.info("[main] route.json недоступен, использую встроенные данные data/route.js");
      return inline;
    }
    throw firstError;
  }
}

async function boot() {
  try {
    const data = await loadRouteData();
    if (data.schemaVersion !== 2 || !data.routes?.length) {
      throw new Error("route.json: routes empty");
    }
    routeCatalog = data;
    initRouteSelection();

    initEventListeners();
    initGuideControls();
    restoreState();
    updateIntroState();
    updateNetworkState();
    registerServiceWorker();
    requestBackgroundWarmUp();
    hideUpdateBanner();
    // Интерфейс отрисован под заставкой до портального перехода.
    document.body.classList.add("is-ready");
    return true;
  } catch (error) {
    console.warn("[main] Failed to boot:", error, error && error.stack ? String(error.stack).split("\n").slice(0,6).join(" | ") : "");
    showBootError();
    document.body.classList.add("is-ready");
    return false;
  }
}

// Заставка запускается inline-загрузчиком сразу после разметки в index.html:
// он стартует анимацию, не дожидаясь загрузки main.js, и получает готовность
// приложения через window.__cosmosReady.


function showBootError() {
  introScreen.classList.add("is-active");
  navScreen.classList.remove("is-active");
  const panel = document.querySelector(".intro-panel");
  if (!panel) return;

  panel.replaceChildren();
  const title = document.createElement("h2");
  title.textContent = "Маршрут не загрузился";
  const message = document.createElement("p");
  message.textContent = window.location.protocol === "file:"
    ? "Не удалось прочитать данные маршрута. Проверьте, что рядом с index.html есть папка data с файлами route.json и route.js, или запустите open-route.command в папке проекта."
    : "Проверьте соединение и попробуйте ещё раз. Если сеть недоступна, откройте приложение после первого онлайн-запуска.";
  const retry = document.createElement("button");
  retry.type = "button";
  retry.className = "button button--primary";
  retry.textContent = "Повторить загрузку";
  retry.addEventListener("click", () => window.location.reload());
  panel.append(title, message, retry);
  retry.focus();
}


/* ══════════════════════════════════════════════════
   COSMOS GUIDE · мобильно-фото навигация и голосовые подсказки
   Only supplied Stanislav MP3. Never synthesize or substitute a browser voice.
   ══════════════════════════════════════════════════ */
let guideVoiceEnabled = false;
let guideSpeechSequence = 0;
const guideAudioPlayer = new Audio();
guideAudioPlayer.preload = 'auto';
const guideStepCounter = document.getElementById('guideStepCounter');
const guideProgressFill = document.getElementById('guideProgressFill');
const guideAudioButton = document.getElementById('guideAudioButton');
const guideMenuButton = document.getElementById('guideMenuButton');
const guideMenu = document.getElementById('guideMenu');
const guideMenuBackdrop = document.getElementById('guideMenuBackdrop');
const guideMoreButton = document.getElementById('guideMoreButton');
const guideInfoSheet = document.getElementById('guideInfoSheet');
const guideInfoBackdrop = document.getElementById('guideInfoBackdrop');
const guideInfoClose = document.getElementById('guideInfoClose');
const guideInfoBack = document.getElementById('guideInfoBack');

function closeGuideMenu() {
  if (!guideMenu) return;
  guideMenu.classList.remove('is-open');
  guideMenuBackdrop.hidden = true;
  guideMenuButton.setAttribute('aria-expanded', 'false');
  guideMenuButton.setAttribute('aria-label', 'Открыть список шагов');
}
function toggleGuideMenu() {
  if (!guideMenu) return;
  const open = !guideMenu.classList.contains('is-open');
  guideMenu.classList.toggle('is-open', open);
  guideMenuBackdrop.hidden = !open;
  guideMenuButton.setAttribute('aria-expanded', String(open));
  guideMenuButton.setAttribute('aria-label', open ? 'Закрыть список шагов' : 'Открыть список шагов');
}
function closeGuideInfo() {
  if (!guideInfoSheet) return;
  guideInfoSheet.hidden = true;
  guideInfoBackdrop.hidden = true;
}
function openGuideInfo() {
  if (!guideInfoSheet || !steps.length) return;
  const step = steps[currentStepIndex];
  document.getElementById('guideInfoTitle').textContent = step.title;
  document.getElementById('guideInfoAction').textContent = step.action;
  const list = document.getElementById('guideInfoDetails');
  list.replaceChildren();
  (step.details || []).forEach(s => {
    const li = document.createElement('li');
    li.textContent = s;
    list.appendChild(li);
  });
  const script = document.getElementById('guideInfoScript');
  script.hidden = !step.script;
  document.getElementById('guideInfoScriptText').textContent = step.script || '';
  document.getElementById('guideInfoContact').textContent = (routeObject?.supervisor?.numbers || []).join(' / ');
  guideInfoBackdrop.hidden = false;
  guideInfoSheet.hidden = false;
  guideInfoClose.focus();
}
function stopGuideVoice() {
  guideSpeechSequence++;
  guideAudioPlayer.onerror = null;
  guideAudioPlayer.onended = null;
  guideAudioPlayer.pause();
  try { guideAudioPlayer.currentTime = 0; } catch (_) { /* no media loaded yet */ }
  guideAudioPlayer.removeAttribute("src");
  guideAudioPlayer.load();
}
function setGuideAudioState() {
  guideAudioButton.classList.toggle('is-on', guideVoiceEnabled);
  guideAudioButton.setAttribute('aria-pressed', String(guideVoiceEnabled));
  guideAudioButton.setAttribute('aria-label', guideVoiceEnabled ? 'Выключить голосовые подсказки' : 'Включить голосовые подсказки');
  guideAudioButton.title = guideVoiceEnabled ? 'Аудиогид включён' : 'Включить аудиогид';
  document.querySelectorAll("[data-guide-audio]").forEach(button => {
    button.setAttribute("aria-pressed", String(guideVoiceEnabled));
    button.textContent = guideVoiceEnabled ? "Выключить аудиогид Stanislav" : "Включить аудиогид Stanislav";
  });
}
function setAudioFeedback(text) {
  document.querySelectorAll("#guideAudioStatus, [data-audio-feedback]").forEach(status => {
    status.textContent = text; status.hidden = !text;
  });
}
function speakGuideStep() {
  playGuideTracks([steps[currentStepIndex]?.audio]);
}
function speakScreenAudio(screenName, includeWelcome = false) {
  const audio = routeCatalog.screenAudio || {};
  const files = screenName === "selection"
    ? [...(includeWelcome ? [audio.welcome] : []), audio["choose-direction"]]
    : activeRouteId === "banquet-green-5" ? [audio["complete-green-five"]] : [];
  playGuideTracks(files);
}
function playGuideTracks(files) {
  stopGuideVoice();
  setAudioFeedback("");
  if (!guideVoiceEnabled || document.visibilityState === "hidden") return;
  const tracks = files.filter(Boolean);
  if (!tracks.length) return;
  const sequence = guideSpeechSequence;
  function play(index) {
    if (sequence !== guideSpeechSequence || !guideVoiceEnabled || document.visibilityState === "hidden") return;
    guideAudioPlayer.onerror = () => {
      if (sequence === guideSpeechSequence) setAudioFeedback("Запись недоступна. Следуйте текстовой инструкции.");
    };
    guideAudioPlayer.onended = () => {
      if (index + 1 < tracks.length) play(index + 1);
    };
    guideAudioPlayer.src = tracks[index];
    guideAudioPlayer.load();
    const playPromise = guideAudioPlayer.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(error => {
        if (sequence !== guideSpeechSequence || error?.name === 'AbortError') return;
        if (error?.name === 'NotAllowedError') {
          stopGuideVoice();
          guideVoiceEnabled = false;
          setGuideAudioState();
          setAudioFeedback("Нажмите «Включить аудиогид» для запуска записи.");
          return;
        }
        setAudioFeedback("Запись недоступна. Следуйте текстовой инструкции.");
      });
    }
  }
  play(0);
}
function updateGuideUI(step) {
  if (!step || !steps.length) return;
  guideStepCounter.innerHTML = `${String(currentStepIndex + 1).padStart(2, '0')} <span>/ ${String(steps.length).padStart(2, '0')}</span>`;
  guideProgressFill.style.width = Math.round(100 * (currentStepIndex + 1) / steps.length) + '%';
  closeGuideInfo();
  if (guideVoiceEnabled && navScreen.classList.contains('is-active')) speakGuideStep();
}
function initGuideControls() {
  guideMenuButton.addEventListener('click', toggleGuideMenu);
  guideMenuBackdrop.addEventListener('click', closeGuideMenu);
  guideMoreButton.addEventListener('click', openGuideInfo);
  guideInfoClose.addEventListener('click', closeGuideInfo);
  guideInfoBack.addEventListener('click', closeGuideInfo);
  guideInfoBackdrop.addEventListener('click', closeGuideInfo);
  guideAudioButton.addEventListener('click', () => {
    guideVoiceEnabled = !guideVoiceEnabled;
    setGuideAudioState();
    if (guideVoiceEnabled) speakGuideStep();
    else stopGuideVoice();
  });
  document.querySelectorAll("[data-guide-audio]").forEach(button => button.addEventListener("click", () => {
    guideVoiceEnabled = !guideVoiceEnabled;
    setGuideAudioState();
    if (!guideVoiceEnabled) { stopGuideVoice(); setAudioFeedback(""); return; }
    if (navScreen.classList.contains("is-active")) { speakGuideStep(); return; }
    const screenName = document.getElementById("selectionScreen").classList.contains("is-active") ? "selection" : "completion";
    speakScreenAudio(screenName, screenName === "selection");
  }));
  window.addEventListener('pagehide', stopGuideVoice);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === "hidden") stopGuideVoice();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (!guideInfoSheet.hidden) { event.stopPropagation(); closeGuideInfo(); guideMoreButton.focus(); }
    else if (guideMenu.classList.contains('is-open')) { event.stopPropagation(); closeGuideMenu(); guideMenuButton.focus(); }
  }, true);
  setGuideAudioState();
}

// Сообщаем заставке реальную готовность приложения (без таймеров и повторного boot()).
const appBoot = boot();
if (window.__cosmosReady && typeof window.__cosmosReady.resolve === "function") {
  appBoot.then(ok => window.__cosmosReady.resolve(ok));
} else {
  appBoot.then(() => document.body.classList.add("is-ready"));
}
