// Pura Perla – Clean Skin Ritual Advisor
// Uses client data from products.js, questions.js, rules.js, and test-cases.js.

const APP_ELEMENT = document.getElementById('app');

const MEDICAL_DISCLAIMER =
  'Овој советник дава општи предлози за нега, не медицински совет. За проблеми со кожата, консултирајте дерматолог.';

const PRICE_DISCLAIMER =
  'Цените на производите може да се променат. За актуелни информации, посетете ја официјалната веб-страница на Pura Perla.';

const MISSING_ITEM_LABELS = {
  'Lavender soap (not on the shop yet)':
    'Сапун со лаванда (моментално не е достапен во онлајн продавницата)'
};

// Verified, non-medical summaries sourced strictly from products.js descriptions.
const PRODUCT_EXPLANATIONS = {
  1: 'Маслен серум со брза апсорпција наменет за сува и нормална кожа. Содржи јојоба, невен, масло од дива ружа, витамини А и Е и лаванда, не ги затвора порите и ја остава кожата со здрав сјај.',
  2: 'Маслен серум со брза апсорпција наменет за масна и проблематична кожа. Збогатен со масла од арган, ноќна јаглика, чајно дрво и лаванда за нега и смирувачко чувство на кожата.',
  3: 'Серум со 5% стабилна форма на витамин Ц, витамин Е, сквалан и хијалуронска киселина. Наменет за посветол и порамномерен тен, поддршка на кожната бариера и израмнување на фини линии.',
  4: 'Формула со стабилен витамин Ц, витамин Е, јојоба, сквалан и ундесиленоил фенилаланин. Наменет за баланс и изедначување на тенот, нежна хидратација и свеж изглед на кожата.',
  14: 'Маска со зелена глина, алое вера гел и масла од авокадо, бадем и рицинус. Наменета за длабинско чистење на кожата, со дополнителна хидратација и нега.',
  15: 'Пилинг со зелена глина и растителни масла, наменет за масна и комбинирана кожа. Помага за нежно чистење и ја остава кожата хидрирана, мека и нежна на допир.',
  16: 'Богата маска со бела (каолин) глина и масло од авокадо, наменета за сува и чувствителна кожа. Ја чисти и ја хидрира кожата, оставајќи ја мека и негувана.',
  17: 'Пилинг со бела (каолин) глина, растителни масла, камилица и лаванда, наменет за сува и нормална кожа. Нежно ги чисти порите и ја остава кожата мазна, мека и хидрирана.',
  21: 'Веган сапун без вештачки бои и ароми, со активен јаглен и етерично масло од чајно дрво. Наменет за неабразивно длабинско чистење и нега на масна кожа.',
  23: 'Хијалуронска крема наменета за масна, проблематична и чувствителна кожа. Содржи 10% нијацинамид, хијалуронска киселина и екстракти од зелен чај и салицил врба за баланс на себумот и секојдневна нега.',
  24: 'Хидратантна крема наменета за сува, нормална и чувствителна кожа. Со хијалуронска киселина и сертифицирани екстракти од краставица, женшен и гинко билоба за хидратација, свежина и еластичност.',
  39: 'Маслен отстранувач со растителни масла и путери, протеин од пченица и екстракт од краставица. Погоден за сите типови кожа — лесно ја отстранува шминката и нечистотијата, оставајќи ја кожата мека и хидрирана.'
};

// Returns a safe verified Macedonian explanation for a product from the catalogue.
function getProductExplanation(product) {
  if (PRODUCT_EXPLANATIONS[product.id]) {
    return PRODUCT_EXPLANATIONS[product.id];
  }
  return `Овој производ од колекцијата ${product.collection} е дел од препорачаната рутина на Pura Perla избрана според вашите одговори.`;
}

let currentQuestionIndex = 0;
let answers = {};
let advanceTimerId = null;
let questionSequence = QUESTIONS.map((question) => question.id);
let journeyMode = 'initial';
let analysisFlow = false;
let analysisQuestionIds = [];
let remainingQuestionIds = [];
let analysisObservations = [];
let analysisStatuses = {};

// Creates a DOM element with optional class name and plain text content.
function createEl(tag, className, text) {
  const el = document.createElement(tag);
  if (className) {
    el.className = className;
  }
  if (typeof text === 'string') {
    el.textContent = text;
  }
  return el;
}

// Clears all children from the main app container before rendering a new screen.
function clearApp() {
  if (advanceTimerId !== null) {
    clearTimeout(advanceTimerId);
    advanceTimerId = null;
  }
  while (APP_ELEMENT.firstChild) {
    APP_ELEMENT.removeChild(APP_ELEMENT.firstChild);
  }
}

// Falls back to a clean text wordmark if the header logo image cannot load.
function setupHeaderLogoFallback() {
  const logoImg = document.getElementById('brand-logo');
  const wordmark = document.getElementById('brand-wordmark');
  if (!logoImg || !wordmark) {
    return;
  }
  logoImg.addEventListener('error', () => {
    logoImg.hidden = true;
    wordmark.hidden = false;
  });
}

// Turns the customer's answers into the 15 true/false flags defined in rules.js.
function getFlags(customerAnswers) {
  const safeAnswers = customerAnswers || {};
  const problems = Array.isArray(safeAnswers.problems) ? safeAnswers.problems : [];

  return {
    oily: safeAnswers.skinType === 'oily',
    dry: safeAnswers.skinType === 'dry',
    tight: safeAnswers.afterWash === 'tight' || safeAnswers.afterWash === 'partly-tight',
    sensitive: safeAnswers.sensitivity === 'often' || safeAnswers.sensitivity === 'very',
    pores: problems.includes('pores'),
    peeling: problems.includes('dry-peeling'),
    spots: problems.includes('pigment-spots') || problems.includes('acne-marks'),
    blackheads: Boolean(safeAnswers.blackheads) && safeAnswers.blackheads !== 'no',
    acneRed: safeAnswers.acne === 'red',
    acneWhiteOrNone: safeAnswers.acne === 'white' || safeAnswers.acne === 'none',
    anyAcne:
      problems.includes('acne') ||
      (Boolean(safeAnswers.acne) && safeAnswers.acne !== 'none'),
    under14: safeAnswers.age === 'under-14',
    over20:
      Boolean(safeAnswers.age) &&
      safeAnswers.age !== 'under-14' &&
      safeAnswers.age !== '14-20',
    shortRoutine: safeAnswers.routineTime === '2-3-min',
    longRoutine: safeAnswers.routineTime === '10-min'
  };
}

// Converts a routine set object into the result format with full product objects.
function buildRoutineResult(routineSet) {
  const products = routineSet.products
    .map((productId) => PRODUCTS.find((item) => item.id === productId))
    .filter(Boolean);

  return {
    id: routineSet.id,
    products: products,
    missing: Array.isArray(routineSet.missing) ? routineSet.missing : []
  };
}

// Picks the first matching routine from ROUTINE_SETS, or BASIC_ROUTINE otherwise.
function getRoutine(customerAnswers) {
  const safeAnswers = customerAnswers || {};

  if (safeAnswers.skinType === 'normal') {
    return buildRoutineResult(BASIC_ROUTINE);
  }

  const flags = getFlags(safeAnswers);

  const matchedSet = ROUTINE_SETS.find((set) => {
    const allNeedsMet = set.needs.every((flagName) => flags[flagName] === true);
    const noForbiddenFlags = !set.mustNot.some((flagName) => flags[flagName] === true);
    return allNeedsMet && noForbiddenFlags;
  });

  const chosenSet = matchedSet || BASIC_ROUTINE;
  return buildRoutineResult(chosenSet);
}

// Resets all saved answers and displays the welcome screen.
function start() {
  answers = {};
  currentQuestionIndex = 0;
  questionSequence = QUESTIONS.map((question) => question.id);
  journeyMode = 'initial';
  analysisFlow = false;
  analysisQuestionIds = [];
  remainingQuestionIds = [];
  analysisObservations = [];
  analysisStatuses = {};
  if (typeof resetAnalysisState === 'function') {
    resetAnalysisState();
  }
  showWelcome();
}

// Renders the welcome screen introducing the Pura Perla advisor.
function showWelcome() {
  clearApp();

  const section = createEl('section', 'screen-panel card-surface welcome-card');
  const eyebrow = createEl('p', 'eyebrow', 'Советник за ритуал на чиста кожа');
  const title = createEl('h1', 'welcome-title', 'Откријте ја вашата рутина за нега со Pura Perla');
  const divider = createEl('hr', 'welcome-divider');
  const lead = createEl(
    'p',
    'welcome-lead',
    'Одговорете на краткиот прашалник за вашата кожа и добијте предлог рутина од вистински производи на Pura Perla, прилагодена според вашите одговори.'
  );

  const stepsList = createEl('ol', 'welcome-steps');
  const stepTexts = [
    'Одговорете на 16 кратки прашања, едно по едно (со можност за враќање назад).',
    'За нормална кожа, прашалникот завршува веднаш со основната препорачана рутина.',
    'Добијте ја „Мојата рутина за нега“ со директни линкови до puraperla.mk и опција за печатење или зачувување како PDF.'
  ];

  stepTexts.forEach((text, index) => {
    const li = createEl('li', 'welcome-step');
    const num = createEl('span', 'welcome-step-number', String(index + 1));
    num.setAttribute('aria-hidden', 'true');
    const p = createEl('p', 'welcome-step-text', text);
    li.appendChild(num);
    li.appendChild(p);
    stepsList.appendChild(li);
  });

  const startBtn = createEl('button', 'btn btn-primary welcome-cta', 'Започни прашалник');
  startBtn.type = 'button';
  startBtn.addEventListener('click', () => {
    currentQuestionIndex = 0;
    showQuestion(currentQuestionIndex);
  });

  const meta = createEl(
    'p',
    'welcome-meta',
    'Вашите одговори остануваат само на оваа страница и не се зачувуваат.'
  );

  section.appendChild(eyebrow);
  section.appendChild(title);
  section.appendChild(divider);
  section.appendChild(lead);
  section.appendChild(stepsList);
  section.appendChild(startBtn);
  section.appendChild(meta);

  APP_ELEMENT.appendChild(section);
}

// Checks whether the given question currently has a valid answer selected.
function hasValidAnswer(question) {
  const value = answers[question.id];
  if (question.multiple) {
    return Array.isArray(value) && value.length > 0;
  }
  return typeof value === 'string' && value.length > 0;
}

// Advances to the next question, triggers normal-skin early stop, or shows results.
function goToNextStep(question) {
  if (question.id === 'age') {
    showRouteChoice();
    return;
  }

  if (question.id === 'skinType' && answers.skinType === 'normal') {
    showResult(answers);
    return;
  }

  if (analysisFlow && currentQuestionIndex >= questionSequence.length - 1) {
    analysisFlow = false;
    questionSequence = remainingQuestionIds;
    currentQuestionIndex = 0;
    showQuestion(currentQuestionIndex);
    return;
  }

  if (currentQuestionIndex < questionSequence.length - 1) {
    currentQuestionIndex += 1;
    showQuestion(currentQuestionIndex);
  } else {
    showResult(answers);
  }
}

// Builds a single selectable option row (radio or checkbox) with accessible markup.
function buildOptionElement(question, option, validationMsg) {
  const inputType = question.multiple ? 'checkbox' : 'radio';
  const currentValue = answers[question.id];
  const isSelected = question.multiple
    ? Array.isArray(currentValue) && currentValue.includes(option.value)
    : currentValue === option.value;

  const label = createEl('label', 'option-item');
  if (isSelected) {
    label.classList.add('is-selected');
  }

  const input = document.createElement('input');
  input.type = inputType;
  input.name = question.id;
  input.value = option.value;
  input.checked = isSelected;
  input.className = 'option-input';

  const indicator = createEl(
    'span',
    `option-indicator ${question.multiple ? 'is-checkbox' : 'is-radio'}`
  );
  indicator.setAttribute('aria-hidden', 'true');

  const textSpan = createEl('span', 'option-label-text', option.label);

  input.addEventListener('change', () => {
    validationMsg.hidden = true;
    validationMsg.textContent = '';

    if (question.multiple) {
      const selectedList = Array.isArray(answers[question.id])
        ? answers[question.id].slice()
        : [];
      if (input.checked) {
        if (!selectedList.includes(option.value)) {
          selectedList.push(option.value);
        }
        label.classList.add('is-selected');
      } else {
        const removeIdx = selectedList.indexOf(option.value);
        if (removeIdx !== -1) {
          selectedList.splice(removeIdx, 1);
        }
        label.classList.remove('is-selected');
      }
      answers[question.id] = selectedList;
    } else {
      answers[question.id] = option.value;
      const siblings = label.parentElement.querySelectorAll('.option-item');
      siblings.forEach((item) => item.classList.remove('is-selected'));
      label.classList.add('is-selected');

      if (advanceTimerId !== null) {
        clearTimeout(advanceTimerId);
      }
      advanceTimerId = setTimeout(() => {
        advanceTimerId = null;
        goToNextStep(question);
      }, 220);
    }
  });

  label.appendChild(input);
  label.appendChild(indicator);
  label.appendChild(textSpan);

  return label;
}

// Renders one questionnaire screen with progress bar, validation, and navigation.
function showQuestion(index) {
  clearApp();

  const questionId = questionSequence[index];
  const question = QUESTIONS.find((item) => item.id === questionId);
  if (!question) {
    showRouteChoice();
    return;
  }

  const total = 16;
  const questionNumber =
    journeyMode === 'analysis'
      ? question.clientNo
      : index + 1;
  const percent = Math.round((questionNumber / total) * 100);

  const section = createEl('section', 'screen-panel card-surface question-card');

  // Progress bar & counter
  const progressHeader = createEl('div', 'progress-header');
  const progressCount = createEl('p', 'progress-count', `Прашање ${questionNumber} од ${total}`);
  const progressPercent = createEl('p', 'progress-percent', `${percent}%`);
  progressHeader.appendChild(progressCount);
  progressHeader.appendChild(progressPercent);

  const progressTrack = createEl('div', 'progress-track');
  progressTrack.setAttribute('role', 'progressbar');
  progressTrack.setAttribute('aria-valuemin', '1');
  progressTrack.setAttribute('aria-valuemax', String(total));
  progressTrack.setAttribute('aria-valuenow', String(questionNumber));
  progressTrack.setAttribute('aria-label', `Прашање ${questionNumber} од ${total}`);
  const progressFill = createEl('div', 'progress-fill');
  progressFill.style.width = `${percent}%`;
  progressTrack.appendChild(progressFill);

  // Question copy
  const groupEl = createEl('p', 'question-group', question.group);
  const titleEl = createEl('h1', 'question-title', question.text);
  const hintText = question.multiple
    ? 'Можете да изберете повеќе одговори, потоа кликнете „Продолжи“.'
    : 'Изберете еден одговор за да продолжите.';
  const hintEl = createEl('p', 'question-hint', hintText);

  // Validation message (hidden until needed)
  const validationMsg = createEl('p', 'validation-message', '');
  validationMsg.hidden = true;
  validationMsg.setAttribute('role', 'alert');

  // Option inputs inside fieldset
  const fieldset = createEl('fieldset', 'options-fieldset');
  const legend = createEl('legend', '', question.text);
  legend.hidden = true;
  fieldset.appendChild(legend);

  const optionsList = createEl('div', 'options-list');
  question.options.forEach((option) => {
    optionsList.appendChild(buildOptionElement(question, option, validationMsg));
  });
  fieldset.appendChild(optionsList);

  // Navigation buttons
  const actions = createEl('div', 'question-actions');

  const backBtn = createEl('button', 'btn btn-secondary', 'Назад');
  backBtn.type = 'button';
  backBtn.addEventListener('click', () => {
    if (advanceTimerId !== null) {
      clearTimeout(advanceTimerId);
      advanceTimerId = null;
    }
    if (journeyMode === 'analysis' && analysisFlow && currentQuestionIndex === 0) {
      showAnalysisConfirmation(analysisObservations);
    } else if (journeyMode === 'analysis' && currentQuestionIndex === 0) {
      showRouteChoice();
    } else if (currentQuestionIndex > 0) {
      currentQuestionIndex -= 1;
      showQuestion(currentQuestionIndex);
    } else {
      showWelcome();
    }
  });

  const nextLabel =
    journeyMode === 'analysis' && analysisFlow
      ? 'Продолжи'
      : index === questionSequence.length - 1
        ? 'Прикажи рутина'
        : 'Продолжи';
  const nextBtn = createEl('button', 'btn btn-primary', nextLabel);
  nextBtn.type = 'button';
  nextBtn.addEventListener('click', () => {
    if (!hasValidAnswer(question)) {
      validationMsg.textContent = question.multiple
        ? 'Ве молиме изберете барем еден одговор за да продолжите.'
        : 'Ве молиме изберете одговор за да продолжите.';
      validationMsg.hidden = false;
      return;
    }
    goToNextStep(question);
  });

  actions.appendChild(backBtn);
  actions.appendChild(nextBtn);

  section.appendChild(progressHeader);
  section.appendChild(progressTrack);
  section.appendChild(groupEl);
  section.appendChild(titleEl);
  section.appendChild(hintEl);
  section.appendChild(fieldset);
  section.appendChild(validationMsg);
  section.appendChild(actions);

  APP_ELEMENT.appendChild(section);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Finds the Macedonian option label for a saved single-choice answer.
function getOptionLabel(questionId, value) {
  const question = QUESTIONS.find((q) => q.id === questionId);
  if (!question) {
    return '';
  }
  const option = question.options.find((opt) => opt.value === value);
  return option ? option.label : '';
}

// Builds short neutral chips summarizing the key answers used for the routine.
function buildProfileChips(customerAnswers) {
  const container = createEl('div', 'profile-chips');
  const keys = [
    { id: 'skinType', prefix: 'Тип на кожа: ' },
    { id: 'age', prefix: 'Возраст: ' },
    { id: 'routineTime', prefix: 'Време за рутина: ' }
  ];

  keys.forEach((entry) => {
    const val = customerAnswers[entry.id];
    if (!val) {
      return;
    }
    const rawLabel = getOptionLabel(entry.id, val);
    if (!rawLabel) {
      return;
    }
    const shortLabel = rawLabel.split(' – ')[0].trim().replace(/\.$/, '');
    container.appendChild(createEl('span', 'profile-chip', entry.prefix + shortLabel));
  });

  return container;
}

// Returns a calm Macedonian explanation of why the routine was shown.
function getResultExplanation(routine, customerAnswers) {
  if (customerAnswers.skinType === 'normal') {
    return 'Бидејќи избравте нормален тип на кожа, прашалникот завршува веднаш и ви ја прикажуваме основната препорачана рутина од Pura Perla.';
  }
  if (routine.id === 'basic') {
    return 'Врз основа на вашите одговори, ви ја прикажуваме основната рутина од Pura Perla.';
  }
  return 'Врз основа на вашите одговори, ова се производите од препорачаната рутина на Pura Perla.';
}

// Creates a safe fallback visual inside the card when a product image cannot load.
function createImageFallback(productName) {
  const fallback = createEl('div', 'product-image-fallback');
  fallback.appendChild(createEl('span', 'product-image-fallback-brand', 'Pura Perla'));
  fallback.appendChild(createEl('span', 'product-image-fallback-name', productName));
  return fallback;
}

// Builds one product card using only real catalogue data and without any prices.
function buildProductCard(product, stepNumber) {
  const card = createEl('article', 'product-card');

  // Image container with safe fallback
  const media = createEl('div', 'product-media');
  if (product.image) {
    const img = document.createElement('img');
    img.className = 'product-image';
    img.src = product.image;
    img.alt = product.name;
    img.loading = 'lazy';
    img.addEventListener('error', () => {
      if (img.parentNode) {
        img.parentNode.replaceChild(createImageFallback(product.name), img);
      }
    });
    media.appendChild(img);
  } else {
    media.appendChild(createImageFallback(product.name));
  }

  const stepBadge = createEl('span', 'product-step-badge', `Чекор ${stepNumber}`);
  media.appendChild(stepBadge);

  // Content body
  const body = createEl('div', 'product-body');

  const metaRow = createEl('div', 'product-meta-row');
  const collectionRow = createEl('p', 'product-collection', '');
  const printStep = createEl('span', 'product-print-step', `Чекор ${stepNumber} · `);
  collectionRow.appendChild(printStep);
  collectionRow.appendChild(document.createTextNode(product.collection));
  metaRow.appendChild(collectionRow);
  if (product.size) {
    metaRow.appendChild(createEl('p', 'product-size', product.size));
  }

  const nameEl = createEl('h3', 'product-name', product.name);
  body.appendChild(metaRow);
  body.appendChild(nameEl);

  if (product.inStock === false) {
    body.appendChild(createEl('p', 'stock-badge', 'Моментално нема на залиха'));
  }

  // Short verified explanation grounded strictly in products.js
  const reasonBox = createEl('div', 'product-reason');
  reasonBox.appendChild(createEl('h4', 'product-reason-title', 'Зошто е дел од твојата рутина?'));
  reasonBox.appendChild(createEl('p', 'product-reason-text', getProductExplanation(product)));
  body.appendChild(reasonBox);

  // Printed URL line (visible only in PDF/print mode)
  body.appendChild(createEl('p', 'product-print-url', product.url));

  const footer = createEl('div', 'product-card-footer');
  const link = createEl('a', 'btn btn-primary product-link-btn', 'Погледни го производот');
  link.href = product.url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  footer.appendChild(link);
  body.appendChild(footer);

  card.appendChild(media);
  card.appendChild(body);
  return card;
}

// Builds the printable header shown only when saving or printing as PDF.
function buildPrintHeader() {
  const header = createEl('div', 'print-brand-header');
  const logo = document.createElement('img');
  logo.className = 'print-brand-logo';
  logo.src = 'https://puraperla.mk/image/catalog/logo_puraperla.png';
  logo.alt = 'Pura Perla';
  logo.addEventListener('error', () => {
    const wordmark = createEl('span', 'brand-wordmark', 'Pura Perla');
    if (logo.parentNode) {
      logo.parentNode.replaceChild(wordmark, logo);
    }
  });

  const meta = createEl(
    'p',
    'print-brand-meta',
    'Pura Perla – Советник за нега на кожата · puraperla.mk'
  );

  header.appendChild(logo);
  header.appendChild(meta);
  return header;
}

// Builds the note box for products in a set that are not yet available in the shop.
function buildMissingNote(missingItems) {
  const box = createEl('aside', 'note-box');
  box.appendChild(
    createEl('h3', 'note-box-title', 'Дополнителна напомена за оваа рутина')
  );
  const list = createEl('ul', 'note-box-list');
  missingItems.forEach((item) => {
    const label = MISSING_ITEM_LABELS[item] || item;
    list.appendChild(createEl('li', '', label));
  });
  box.appendChild(list);
  return box;
}

// Builds the medical and price disclaimer block shown on screen and in PDF printouts.
function buildDisclaimersBox() {
  const box = createEl('section', 'disclaimers-box');
  box.setAttribute('aria-label', 'Важни напомени');
  box.appendChild(createEl('p', 'disclaimer-text is-medical', MEDICAL_DISCLAIMER));
  box.appendChild(createEl('p', 'disclaimer-text is-price', PRICE_DISCLAIMER));
  return box;
}

// Builds the Pura Perla logo element with text wordmark fallback for cards.
function buildBrandLogoElement(imgClass) {
  const logo = document.createElement('img');
  logo.className = imgClass;
  logo.src = 'https://puraperla.mk/image/catalog/logo_puraperla.png';
  logo.alt = 'Pura Perla';
  logo.addEventListener('error', () => {
    const wordmark = createEl('span', 'brand-wordmark', 'Pura Perla');
    if (logo.parentNode) {
      logo.parentNode.replaceChild(wordmark, logo);
    }
  });
  return logo;
}

// Builds the newsletter form without sending email data to an unverified endpoint.
function buildNewsletterSection() {
  const section = createEl('section', 'optional-feature-card newsletter-card');
  section.appendChild(createEl('p', 'optional-feature-eyebrow', 'Pura Perla новости'));
  section.appendChild(createEl('h2', 'optional-feature-title', 'Остани во Pura Perla светот'));
  section.appendChild(
    createEl(
      'p',
      'optional-feature-description',
      'Добиј новости, посебни понуди, промоции и информации за новите производи на Pura Perla директно на твојата е-пошта.'
    )
  );

  const form = createEl('form', 'newsletter-form');
  form.noValidate = true;

  const emailLabel = createEl('label', 'newsletter-label', 'Е-пошта');
  emailLabel.htmlFor = 'newsletter-email';
  const emailInput = document.createElement('input');
  emailInput.id = 'newsletter-email';
  emailInput.className = 'newsletter-input';
  emailInput.type = 'email';
  emailInput.placeholder = 'Твојата е-пошта';
  emailInput.autocomplete = 'email';
  emailInput.required = true;

  const consentLabel = createEl('label', 'newsletter-consent');
  const consent = document.createElement('input');
  consent.type = 'checkbox';
  consent.required = true;
  consent.checked = false;
  consentLabel.appendChild(consent);
  consentLabel.appendChild(
    createEl(
      'span',
      '',
      'Се согласувам да добивам промотивни е-пораки и новости од Pura Perla.'
    )
  );

  const submitBtn = createEl('button', 'btn btn-primary newsletter-submit', 'Пријави се');
  submitBtn.type = 'submit';
  const message = createEl('p', 'newsletter-message');
  message.setAttribute('aria-live', 'polite');

  form.appendChild(emailLabel);
  form.appendChild(emailInput);
  form.appendChild(consentLabel);
  form.appendChild(submitBtn);
  form.appendChild(message);

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    message.className = 'newsletter-message';

    if (!emailInput.value.trim() || !emailInput.validity.valid) {
      message.textContent = 'Внесете валидна е-пошта.';
      message.classList.add('is-error');
      emailInput.focus();
      return;
    }

    if (!consent.checked) {
      message.textContent = 'За пријавување е потребна твојата изрична согласност.';
      message.classList.add('is-error');
      consent.focus();
      return;
    }

    message.textContent =
      'Формата е валидна, но пријавувањето сѐ уште не е поврзано со системот на Pura Perla. Е-поштата не беше испратена или зачувана.';
    message.classList.add('is-info');
  });

  section.appendChild(form);
  section.appendChild(
    createEl(
      'p',
      'optional-feature-note',
      'Пријавата бара реална интеграција со newsletter системот на Pura Perla. Оваа форма не испраќа ниту зачувува е-пошта.'
    )
  );

  return section;
}

// Renders the elegant introduction card before revealing the full skincare routine.
function showResult(customerAnswers) {
  clearApp();

  const routine = getRoutine(customerAnswers);
  const section = createEl('section', 'screen-panel routine-intro-card');

  const topRule = createEl('div', 'intro-accent-line');
  topRule.setAttribute('aria-hidden', 'true');

  const logoWrap = createEl('div', 'intro-logo-wrap');
  logoWrap.appendChild(buildBrandLogoElement('intro-logo'));

  const eyebrow = createEl('p', 'intro-eyebrow', 'Твоја персонализирана рутина');
  const title = createEl('h1', 'intro-title', 'Твојата рутина е подготвена');
  const divider = createEl('hr', 'welcome-divider');
  const lead = createEl(
    'p',
    'intro-lead',
    'Врз основа на твоите одговори, подготвивме предлог за нега со производи од Pura Perla.'
  );

  const countText =
    routine.products.length === 1
      ? '1 внимателно избран производ'
      : `${routine.products.length} внимателно избрани производи`;
  const summaryPill = createEl('p', 'intro-summary-pill', countText);

  const actions = createEl('div', 'intro-actions');
  const openBtn = createEl('button', 'btn btn-primary intro-cta', 'Отвори ја мојата рутина');
  openBtn.type = 'button';
  openBtn.addEventListener('click', () => {
    showRoutineDetails(customerAnswers, routine);
  });

  const restartBtn = createEl('button', 'btn btn-secondary intro-restart-btn', 'Почни одново');
  restartBtn.type = 'button';
  restartBtn.addEventListener('click', () => {
    start();
  });

  actions.appendChild(openBtn);
  actions.appendChild(restartBtn);

  const bottomRule = createEl('div', 'intro-accent-line is-bottom');
  bottomRule.setAttribute('aria-hidden', 'true');

  section.appendChild(topRule);
  section.appendChild(logoWrap);
  section.appendChild(eyebrow);
  section.appendChild(title);
  section.appendChild(divider);
  section.appendChild(lead);
  section.appendChild(summaryPill);
  section.appendChild(actions);
  section.appendChild(bottomRule);

  APP_ELEMENT.appendChild(section);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Renders the complete personalized routine cards, explanations, PDF action, and disclaimers.
function showRoutineDetails(customerAnswers, existingRoutine) {
  clearApp();

  const routine = existingRoutine || getRoutine(customerAnswers);
  const wrapper = createEl('div', 'screen-panel result-wrapper');

  // Print-only Pura Perla header
  wrapper.appendChild(buildPrintHeader());

  // Navigation link back to the routine introduction card
  const topNav = createEl('div', 'routine-top-nav no-print');
  const backIntroBtn = createEl('button', 'back-intro-link', '← Назад кон воведот');
  backIntroBtn.type = 'button';
  backIntroBtn.addEventListener('click', () => {
    showResult(customerAnswers);
  });
  topNav.appendChild(backIntroBtn);
  wrapper.appendChild(topNav);

  // Hero summary
  const hero = createEl('section', 'result-hero');
  hero.appendChild(createEl('p', 'eyebrow', 'Твоја персонализирана рутина'));
  hero.appendChild(createEl('h1', 'result-title', 'Мојата рутина за нега'));
  hero.appendChild(createEl('hr', 'welcome-divider'));
  hero.appendChild(
    createEl('p', 'result-subtitle', getResultExplanation(routine, customerAnswers))
  );

  const chips = buildProfileChips(customerAnswers);
  if (chips.childNodes.length > 0) {
    hero.appendChild(chips);
  }
  wrapper.appendChild(hero);

  const analysisSummary = buildAnalysisSummarySection();
  if (analysisSummary) {
    wrapper.appendChild(analysisSummary);
  }

  // Products section
  const productsSection = createEl('section', '');
  const headingText =
    routine.products.length === 1
      ? 'Препорачан производ (1)'
      : `Препорачани производи (${routine.products.length})`;
  productsSection.appendChild(createEl('h2', 'result-section-heading', headingText));

  const grid = createEl('div', 'products-grid');
  if (routine.products.length === 2) {
    grid.classList.add('is-count-2');
  }

  routine.products.forEach((product, index) => {
    grid.appendChild(buildProductCard(product, index + 1));
  });
  productsSection.appendChild(grid);
  wrapper.appendChild(productsSection);

  // Missing items note (e.g., Lavender soap for Set 5)
  if (routine.missing.length > 0) {
    wrapper.appendChild(buildMissingNote(routine.missing));
  }

  // Real cart integration is rendered only when the Pura Perla bridge is configured.
  wrapper.appendChild(buildCartSection(routine));

  // Required optional extra: Print / Save routine as PDF
  const saveCard = createEl('section', 'save-routine-card no-print');
  saveCard.appendChild(createEl('h2', 'save-routine-title', 'Зачувај ја мојата рутина'));
  saveCard.appendChild(
    createEl(
      'p',
      'save-routine-text',
      'Зачувајте го прегледот на вашата препорачана рутина за подоцна преку прозорецот за печатење на вашиот прелистувач (одберете „Save as PDF“).'
    )
  );

  const saveActions = createEl('div', 'save-routine-actions');
  const printBtn = createEl('button', 'btn btn-primary', 'Испечати / Зачувај како PDF');
  printBtn.type = 'button';
  printBtn.addEventListener('click', () => {
    window.print();
  });

  const backBtnBottom = createEl('button', 'btn btn-secondary', 'Назад кон воведот');
  backBtnBottom.type = 'button';
  backBtnBottom.addEventListener('click', () => {
    showResult(customerAnswers);
  });

  const restartBtn = createEl('button', 'btn btn-outline-teal', 'Почни одново');
  restartBtn.type = 'button';
  restartBtn.addEventListener('click', () => {
    start();
  });

  saveActions.appendChild(printBtn);
  saveActions.appendChild(backBtnBottom);
  saveActions.appendChild(restartBtn);
  saveCard.appendChild(saveActions);
  wrapper.appendChild(saveCard);

  // Optional newsletter frontend.
  wrapper.appendChild(buildNewsletterSection());

  // Disclaimers (always shown on screen and in PDF)
  wrapper.appendChild(buildDisclaimersBox());

  APP_ELEMENT.appendChild(wrapper);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

setupHeaderLogoFallback();
start();
