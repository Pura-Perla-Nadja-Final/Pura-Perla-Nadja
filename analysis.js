// AI analysis and Pura Perla cart integration for the existing advisor.

const CART_URL = 'https://puraperla.mk/index.php?route=checkout/cart';
const CART_ENDPOINT = '/.netlify/functions/cart-add';
const ALLOWED_ANALYSIS_QUESTION_IDS = [
  'skinType',
  'afterWash',
  'sensitivity',
  'problems',
  'blackheads',
  'acne',
  'dehydration',
  'seasons',
  'spf',
  'texture',
  'routineTime'
];

let cartAddInProgress = false;
let cartAddSucceeded = false;
let photoAnalysisUsed = false;

// Resets photo-analysis and cart state when the customer starts over.
function resetAnalysisState() {
  cartAddInProgress = false;
  cartAddSucceeded = false;
  photoAnalysisUsed = false;
  analysisObservations = [];
  analysisStatuses = {};
}

// Displays the two routes immediately after the original gender and age questions.
function showRouteChoice() {
  clearApp();
  journeyMode = 'choice';

  const section = createEl('section', 'screen-panel card-surface route-choice-card');
  section.appendChild(
    createEl('p', 'eyebrow', 'Избери како да ја запознаеме твојата кожа')
  );
  section.appendChild(
    createEl('h1', 'route-choice-title', 'Како сакаш да ја запознаеме твојата кожа?')
  );
  section.appendChild(
    createEl(
      'p',
      'route-choice-lead',
      'Двете патеки завршуваат со истиот официјален Pura Perla прашалник и матрица.'
    )
  );

  const grid = createEl('div', 'route-choice-grid');

  const photoCard = createEl('article', 'route-choice-option');
  photoCard.appendChild(
    createEl('h2', 'route-choice-title-small', 'Анализирај ја мојата кожа')
  );
  photoCard.appendChild(
    createEl(
      'p',
      'route-choice-copy',
      'Прикачи фотографија од твојата кожа за персонализиран визуелен преглед со AI.'
    )
  );

  const preview = createEl('div', 'photo-preview-card route-choice-preview');
  preview.setAttribute('aria-live', 'polite');
  const placeholder = createEl('div', 'photo-placeholder');
  placeholder.appendChild(createEl('span', 'photo-placeholder-icon', '＋'));
  placeholder.appendChild(
    createEl('p', 'photo-placeholder-text', 'Фотографијата ќе се прикаже тука')
  );
  preview.appendChild(placeholder);

  const cameraInput = document.createElement('input');
  cameraInput.type = 'file';
  cameraInput.accept = 'image/jpeg,image/png,image/webp';
  cameraInput.capture = 'environment';
  cameraInput.className = 'visually-hidden';
  cameraInput.setAttribute('aria-label', 'Направи фотографија');

  const uploadInput = document.createElement('input');
  uploadInput.type = 'file';
  uploadInput.accept = 'image/jpeg,image/png,image/webp';
  uploadInput.className = 'visually-hidden';
  uploadInput.setAttribute('aria-label', 'Прикачи фотографија');

  let previewUrl = '';

  function resetPhoto() {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      previewUrl = '';
    }
    cameraInput.value = '';
    uploadInput.value = '';
    while (preview.firstChild) {
      preview.removeChild(preview.firstChild);
    }
    preview.appendChild(placeholder);
    replaceBtn.hidden = true;
    removeBtn.hidden = true;
  }

  function showSelectedPhoto(file) {
    if (!file || !file.type.startsWith('image/')) {
      return;
    }
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    previewUrl = URL.createObjectURL(file);
    const image = document.createElement('img');
    image.className = 'photo-preview-image';
    image.src = previewUrl;
    image.alt = 'Избрана фотографија за AI анализата';
    while (preview.firstChild) {
      preview.removeChild(preview.firstChild);
    }
    preview.appendChild(image);
    replaceBtn.hidden = false;
    removeBtn.hidden = false;
  }

  cameraInput.addEventListener('change', () => {
    showSelectedPhoto(cameraInput.files[0]);
  });
  uploadInput.addEventListener('change', () => {
    showSelectedPhoto(uploadInput.files[0]);
  });

  const photoActions = createEl('div', 'photo-analysis-actions route-choice-actions');
  const cameraBtn = createEl('button', 'btn btn-primary', 'Направи фотографија');
  cameraBtn.type = 'button';
  cameraBtn.addEventListener('click', () => cameraInput.click());

  const uploadBtn = createEl('button', 'btn btn-secondary', 'Прикачи фотографија');
  uploadBtn.type = 'button';
  uploadBtn.addEventListener('click', () => uploadInput.click());

  const replaceBtn = createEl('button', 'btn btn-secondary', 'Замени фотографија');
  replaceBtn.type = 'button';
  replaceBtn.hidden = true;
  replaceBtn.addEventListener('click', () => uploadInput.click());

  const removeBtn = createEl('button', 'btn btn-outline-teal', 'Отстрани фотографија');
  removeBtn.type = 'button';
  removeBtn.hidden = true;
  removeBtn.addEventListener('click', resetPhoto);

  photoActions.appendChild(cameraBtn);
  photoActions.appendChild(uploadBtn);
  photoActions.appendChild(replaceBtn);
  photoActions.appendChild(removeBtn);

  photoCard.appendChild(preview);
  photoCard.appendChild(photoActions);
  photoCard.appendChild(cameraInput);
  photoCard.appendChild(uploadInput);
  photoCard.appendChild(
    createEl(
      'p',
      'route-choice-development-message',
      'AI анализата на кожата сè уште е во развој. Оваа функционалност ќе биде достапна наскоро!'
    )
  );
  photoCard.appendChild(
    createEl(
      'p',
      'route-choice-photo-note',
      'Фотографијата се користи само за локален преглед и не се испраќа ниту зачувува.'
    )
  );

  const questionnaireCard = createEl('article', 'route-choice-option');
  questionnaireCard.appendChild(
    createEl('h2', 'route-choice-title-small', 'Продолжи со прашалникот')
  );
  questionnaireCard.appendChild(
    createEl(
      'p',
      'route-choice-copy',
      'Одговори на прашањата за да ја добиеш твојата персонализирана рутина.'
    )
  );
  const questionnaireBtn = createEl(
    'button',
    'btn btn-secondary route-choice-btn',
    'Продолжи со прашалникот'
  );
  questionnaireBtn.type = 'button';
  questionnaireBtn.addEventListener('click', startQuestionnaireRoute);
  questionnaireCard.appendChild(questionnaireBtn);

  grid.appendChild(photoCard);
  grid.appendChild(questionnaireCard);
  section.appendChild(grid);

  const backBtn = createEl('button', 'btn btn-secondary route-choice-back', 'Назад');
  backBtn.type = 'button';
  backBtn.addEventListener('click', () => {
    currentQuestionIndex = 1;
    showQuestion(currentQuestionIndex);
  });
  section.appendChild(backBtn);

  APP_ELEMENT.appendChild(section);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Starts the original questionnaire from the first official skin question.
function startQuestionnaireRoute() {
  questionSequence = QUESTIONS.map((question) => question.id);
  journeyMode = 'questionnaire';
  analysisFlow = false;
  currentQuestionIndex = 2;
  showQuestion(currentQuestionIndex);
}

// Parses JSON responses without exposing raw server or browser errors to the customer.
async function parseResponseJson(response) {
  const rawText = await response.text();
  try {
    return JSON.parse(rawText);
  } catch (error) {
    throw new Error(
      'Серверската интеграција не врати валиден JSON. Проверете дали апликацијата е објавена на Netlify.'
    );
  }
}

// Renders the photo capture/upload screen with explicit consent and local preview.
function showPhotoAnalysis() {
  clearApp();
  journeyMode = 'analysis';

  const section = createEl('section', 'screen-panel card-surface photo-analysis-card');
  section.appendChild(createEl('p', 'eyebrow', 'AI АНАЛИЗА НА КОЖАТА'));
  section.appendChild(
    createEl('h1', 'photo-analysis-title', 'Фотографирај ја својата кожа')
  );
  section.appendChild(
    createEl(
      'p',
      'photo-analysis-lead',
      'AI ќе даде само внимателни визуелни забелешки. Не ја дијагностицира кожата и не ја заменува консултацијата со дерматолог.'
    )
  );

  const preview = createEl('div', 'photo-preview-card');
  preview.setAttribute('aria-live', 'polite');
  const placeholder = createEl('div', 'photo-placeholder');
  placeholder.appendChild(createEl('span', 'photo-placeholder-icon', '＋'));
  placeholder.appendChild(
    createEl('p', 'photo-placeholder-text', 'Фотографијата ќе се прикаже тука')
  );
  preview.appendChild(placeholder);

  const cameraInput = document.createElement('input');
  cameraInput.type = 'file';
  cameraInput.accept = 'image/jpeg,image/png,image/webp';
  cameraInput.capture = 'environment';
  cameraInput.className = 'visually-hidden';

  const uploadInput = document.createElement('input');
  uploadInput.type = 'file';
  uploadInput.accept = 'image/jpeg,image/png,image/webp';
  uploadInput.className = 'visually-hidden';

  let selectedFile = null;
  let previewUrl = '';

  function resetPhoto() {
    selectedFile = null;
    cameraInput.value = '';
    uploadInput.value = '';
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      previewUrl = '';
    }
    while (preview.firstChild) {
      preview.removeChild(preview.firstChild);
    }
    preview.appendChild(placeholder);
    replaceBtn.hidden = true;
    removeBtn.hidden = true;
  }

  function showSelectedPhoto(file) {
    if (!file || !file.type.startsWith('image/')) {
      statusMessage.textContent = 'Изберете JPEG, PNG или WebP фотографија.';
      statusMessage.classList.add('is-error');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      statusMessage.textContent = 'Фотографијата е поголема од 4 MB.';
      statusMessage.classList.add('is-error');
      return;
    }
    selectedFile = file;
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    previewUrl = URL.createObjectURL(file);
    const image = document.createElement('img');
    image.className = 'photo-preview-image';
    image.src = previewUrl;
    image.alt = 'Избрана фотографија за AI анализа';
    while (preview.firstChild) {
      preview.removeChild(preview.firstChild);
    }
    preview.appendChild(image);
    replaceBtn.hidden = false;
    removeBtn.hidden = false;
    statusMessage.textContent = '';
    statusMessage.className = 'analysis-status-message';
  }

  cameraInput.addEventListener('change', () => showSelectedPhoto(cameraInput.files[0]));
  uploadInput.addEventListener('change', () => showSelectedPhoto(uploadInput.files[0]));

  const actions = createEl('div', 'photo-analysis-actions');
  const cameraBtn = createEl('button', 'btn btn-primary', 'Направи фотографија');
  cameraBtn.type = 'button';
  cameraBtn.addEventListener('click', () => cameraInput.click());
  const uploadBtn = createEl('button', 'btn btn-secondary', 'Прикачи фотографија');
  uploadBtn.type = 'button';
  uploadBtn.addEventListener('click', () => uploadInput.click());
  const replaceBtn = createEl('button', 'btn btn-secondary', 'Замени фотографија');
  replaceBtn.type = 'button';
  replaceBtn.hidden = true;
  replaceBtn.addEventListener('click', () => uploadInput.click());
  const removeBtn = createEl('button', 'btn btn-outline-teal', 'Отстрани фотографија');
  removeBtn.type = 'button';
  removeBtn.hidden = true;
  removeBtn.addEventListener('click', resetPhoto);
  actions.appendChild(cameraBtn);
  actions.appendChild(uploadBtn);
  actions.appendChild(replaceBtn);
  actions.appendChild(removeBtn);

  const privacyBox = createEl('aside', 'analysis-privacy-box');
  privacyBox.appendChild(
    createEl('h2', 'analysis-privacy-title', 'Што се случува со фотографијата?')
  );
  privacyBox.appendChild(
    createEl(
      'p',
      'analysis-privacy-text',
      'AI интеграцијата е во подготовка. Во моментов фотографијата не се испраќа до никаков AI сервис. Кога интеграцијата стане достапна, фотографијата ќе се испрати само по твоја изрична согласност.'
    )
  );

  const consentLabel = createEl('label', 'analysis-consent');
  const consent = document.createElement('input');
  consent.type = 'checkbox';
  consentLabel.appendChild(consent);
  consentLabel.appendChild(
    createEl(
      'span',
      '',
      'Се согласувам дека фотографијата може да се испрати до одобрениот AI сервис кога интеграцијата стане достапна.'
    )
  );

  const statusMessage = createEl('p', 'analysis-status-message');
  statusMessage.setAttribute('aria-live', 'polite');

  const analyzeBtn = createEl(
    'button',
    'btn btn-primary analysis-analyze-btn',
    'Анализирај ја мојата кожа'
  );
  analyzeBtn.type = 'button';

  const continueBtn = createEl(
    'button',
    'btn btn-secondary',
    'Продолжи без фотографија'
  );
  continueBtn.type = 'button';
  continueBtn.addEventListener('click', startQuestionnaireRoute);

  const backBtn = createEl('button', 'btn btn-secondary', 'Назад');
  backBtn.type = 'button';
  backBtn.addEventListener('click', showRouteChoice);

  analyzeBtn.addEventListener('click', () => {
    statusMessage.className = 'analysis-status-message';
    if (!selectedFile) {
      statusMessage.textContent = 'Изберете или фотографирајте ја кожата пред анализа.';
      statusMessage.classList.add('is-error');
      return;
    }
    if (!consent.checked) {
      statusMessage.textContent = 'За испраќање на фотографијата е потребна твојата изрична согласност.';
      statusMessage.classList.add('is-error');
      consent.focus();
      return;
    }

    statusMessage.textContent =
      'AI анализата е во подготовка и ќе биде достапна наскоро.';
    statusMessage.classList.add('is-info');
  });

  section.appendChild(preview);
  section.appendChild(actions);
  section.appendChild(cameraInput);
  section.appendChild(uploadInput);
  section.appendChild(privacyBox);
  section.appendChild(consentLabel);
  section.appendChild(statusMessage);
  section.appendChild(analyzeBtn);
  section.appendChild(continueBtn);
  section.appendChild(backBtn);

  APP_ELEMENT.appendChild(section);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Shows AI suggestions and requires customer confirmation before using original questions.
function showAnalysisConfirmation(observations) {
  clearApp();
  journeyMode = 'analysis';
  photoAnalysisUsed = true;
  analysisObservations = Array.isArray(observations) ? observations : [];
  analysisStatuses = {};

  const section = createEl('section', 'screen-panel card-surface analysis-confirm-card');
  section.appendChild(createEl('p', 'eyebrow', 'Потврда на AI забелешките'));
  section.appendChild(
    createEl('h1', 'analysis-confirm-title', 'Што забележува AI анализата?')
  );
  section.appendChild(
    createEl(
      'p',
      'analysis-confirm-lead',
      'Ова се предложени визуелни забелешки, не потврдени факти. Твојот одговор секогаш има предност.'
    )
  );

  const list = createEl('div', 'analysis-observation-list');
  analysisObservations.forEach((observation, index) => {
    const card = createEl('article', 'analysis-observation-card');
    card.appendChild(
      createEl('h2', 'analysis-observation-title', observation.label || 'Визуелна забелешка')
    );
    card.appendChild(
      createEl(
        'p',
        'analysis-observation-text',
        observation.detail || 'Не може да се утврди со сигурност.'
      )
    );

    const controls = createEl('div', 'analysis-confirm-controls');
    const confirmBtn = createEl('button', 'btn btn-secondary', 'Да, точно');
    const correctBtn = createEl('button', 'btn btn-secondary', 'Не, не е точно');
    const uncertainBtn = createEl(
      'button',
      'btn btn-secondary',
      'Не сум сигурен/сигурна'
    );
    const buttons = [confirmBtn, correctBtn, uncertainBtn];
    buttons.forEach((button) => {
      button.type = 'button';
    });

    function selectStatus(status, selectedButton) {
      analysisStatuses[index] = status;
      buttons.forEach((button) => button.classList.remove('is-selected'));
      selectedButton.classList.add('is-selected');
      statusMessage.textContent = '';
      statusMessage.className = 'analysis-status-message';
    }

    confirmBtn.addEventListener('click', () => selectStatus('confirmed', confirmBtn));
    correctBtn.addEventListener('click', () => selectStatus('corrected', correctBtn));
    uncertainBtn.addEventListener('click', () => selectStatus('uncertain', uncertainBtn));

    controls.appendChild(confirmBtn);
    controls.appendChild(correctBtn);
    controls.appendChild(uncertainBtn);
    card.appendChild(controls);
    list.appendChild(card);
  });

  section.appendChild(list);

  const statusMessage = createEl('p', 'analysis-status-message');
  statusMessage.setAttribute('aria-live', 'polite');

  const continueBtn = createEl(
    'button',
    'btn btn-primary analysis-confirm-continue',
    'Продолжи со оригиналните прашања'
  );
  continueBtn.type = 'button';
  continueBtn.addEventListener('click', () => {
    const allConfirmed =
      analysisObservations.length > 0 &&
      analysisObservations.every((_, index) => Boolean(analysisStatuses[index]));
    if (!allConfirmed) {
      statusMessage.textContent =
        'За секоја забелешка изберете „Да“, „Не“ или „Не сум сигурен/сигурна“.';
      statusMessage.classList.add('is-error');
      return;
    }

    const relevantQuestionIds = analysisObservations
      .filter((_, index) =>
        ['confirmed', 'corrected'].includes(analysisStatuses[index])
      )
      .map((observation) => observation.questionId)
      .filter((questionId) => ALLOWED_ANALYSIS_QUESTION_IDS.includes(questionId));

    startAnalysisQuestionFlow(relevantQuestionIds);
  });

  const backBtn = createEl('button', 'btn btn-secondary', 'Назад');
  backBtn.type = 'button';
  backBtn.addEventListener('click', showPhotoAnalysis);

  section.appendChild(statusMessage);
  section.appendChild(continueBtn);
  section.appendChild(backBtn);
  APP_ELEMENT.appendChild(section);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Builds a neutral summary of the customer's confirmed photo observations.
function buildAnalysisSummarySection() {
  if (!photoAnalysisUsed || analysisObservations.length === 0) {
    return null;
  }

  const section = createEl('section', 'analysis-summary-card');
  section.appendChild(
    createEl('h2', 'analysis-summary-title', 'Твоите потврдени забелешки')
  );
  section.appendChild(
    createEl(
      'p',
      'analysis-summary-note',
      'Овие забелешки се само визуелен контекст. Препорачаната рутина се добива од официјалните прашања и матрицата.'
    )
  );

  const list = createEl('div', 'analysis-summary-list');
  analysisObservations.forEach((observation, index) => {
    const status = analysisStatuses[index];
    const statusText =
      status === 'confirmed'
        ? 'Ти потврди: Да, точно'
        : status === 'corrected'
          ? 'Ти коригираше: Не, не е точно'
          : 'Не сум сигурен/сигурна';
    const item = createEl('article', 'analysis-summary-item');
    item.appendChild(
      createEl(
        'h3',
        'analysis-summary-item-title',
        observation.label || 'Визуелна забелешка'
      )
    );
    item.appendChild(
      createEl(
        'p',
        'analysis-summary-item-text',
        observation.detail || 'Не може да се утврди со сигурност.'
      )
    );
    item.appendChild(createEl('p', 'analysis-summary-status', statusText));
    list.appendChild(item);
  });

  section.appendChild(list);
  return section;
}

// Starts only the relevant original questions, then asks every remaining original question.
function startAnalysisQuestionFlow(questionIds) {
  const uniqueIds = [];
  questionIds.forEach((questionId) => {
    if (
      ALLOWED_ANALYSIS_QUESTION_IDS.includes(questionId) &&
      !uniqueIds.includes(questionId)
    ) {
      uniqueIds.push(questionId);
    }
  });

  analysisQuestionIds = uniqueIds;
  remainingQuestionIds = QUESTIONS
    .filter(
      (question) =>
        question.id !== 'gender' &&
        question.id !== 'age' &&
        !analysisQuestionIds.includes(question.id)
    )
    .map((question) => question.id);

  journeyMode = 'analysis';
  analysisFlow = analysisQuestionIds.length > 0;
  questionSequence = analysisFlow ? analysisQuestionIds : remainingQuestionIds;
  currentQuestionIndex = 0;
  showQuestion(currentQuestionIndex);
}

// Builds the one-click cart section using only the exact getRoutine() product ids.
function buildCartSection(routine) {
  const section = createEl('section', 'cart-routine-card no-print');
  section.appendChild(
    createEl('h2', 'cart-routine-title', 'Додај ја целата рутина во кошничка')
  );
  section.appendChild(
    createEl(
      'p',
      'cart-routine-text',
      'Кликот ќе ги испрати точните производи од оваа препорачана рутина до официјалната Pura Perla кошничка.'
    )
  );

  const statusMessage = createEl('p', 'cart-routine-message');
  statusMessage.setAttribute('aria-live', 'polite');

  const button = createEl(
    'button',
    'btn btn-primary cart-routine-button',
    'Додај ги сите производи во кошничка'
  );
  button.type = 'button';
  button.addEventListener('click', async () => {
    if (cartAddInProgress || cartAddSucceeded) {
      return;
    }

    const availableProducts = routine.products.filter(
      (product) => product.inStock !== false
    );
    const unavailable = routine.products.filter(
      (product) => product.inStock === false
    );
    if (availableProducts.length === 0) {
      statusMessage.textContent =
        'Ниту еден препорачан производ не е достапен. Кошничката не беше изменета.';
      statusMessage.classList.add('is-error');
      return;
    }

    cartAddInProgress = true;
    button.disabled = true;
    button.textContent = 'Се додаваат производите…';
    statusMessage.className = 'cart-routine-message';
    statusMessage.textContent = 'Се испраќа барањето до серверската интеграција.';

    try {
      const items = availableProducts.map((product) => ({
        product_id: product.id,
        quantity: 1,
        options: {}
      }));
      const response = await fetch(CART_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items })
      });
      const payload = await parseResponseJson(response);
      if (!response.ok || payload.success !== true) {
        throw new Error(
          payload.error ||
            'Интеграцијата со кошничката не е активна. Ниту еден производ не беше додаден.'
        );
      }

      cartAddSucceeded = true;
      statusMessage.textContent =
        unavailable.length > 0
          ? 'Достапните препорачани производи беа додадени. Некои производи немаат залиха.'
          : 'Сите препорачани производи беа додадени во официјалната кошничка.';
      statusMessage.classList.add('is-success');
      window.setTimeout(() => {
        window.location.assign(CART_URL);
      }, 450);
    } catch (error) {
      cartAddInProgress = false;
      button.disabled = false;
      button.textContent = 'Додај ги сите производи во кошничка';
      statusMessage.textContent =
        error.message ||
        'Не успеа додавањето во кошничката. Ниту еден производ не беше додаден.';
      statusMessage.classList.add('is-error');
    }
  });

  section.appendChild(statusMessage);
  section.appendChild(button);
  return section;
}
