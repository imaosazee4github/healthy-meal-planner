import NutritionService from './services/NutritionService.mjs';
import StorageService from './services/StorageService.mjs';

const nutritionService = new NutritionService();
const storage = new StorageService();

const nutrients = [
  { key: 'calories', label: 'Calories', unit: 'kcal' },
  { key: 'protein', label: 'Protein', unit: 'g' },
  { key: 'carbohydrates', label: 'Carbohydrates', unit: 'g' },
  { key: 'fat', label: 'Fat', unit: 'g' },
  { key: 'fiber', label: 'Fiber', unit: 'g' },
  { key: 'sugar', label: 'Sugar', unit: 'g' },
];

const $ = (selector) => document.querySelector(selector);

let selectedFood = null;
let selectedLogDate = null;
let isSearching = false;

function formatDate(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function getSelectedDate() {
  return $('#nutrition-date').value;
}

function formatNumber(value) {
  if (value === null || value === undefined) {
    return 'N/A';
  }

  return Number(value).toLocaleString('en-GB', {
    maximumFractionDigits: 2,
  });
}

function showStatus(selector, message, isError = false) {
  const status = $(selector);

  status.textContent = message;
  status.hidden = !message;
  status.classList.toggle('is-error', isError);
}

function createElement(tag, className, content) {
  const element = document.createElement(tag);

  if (className) {
    element.className = className;
  }

  if (content !== undefined) {
    element.textContent = content;
  }

  return element;
}

function createNutrientGrid(food) {
  const grid = createElement('div', 'nutrition-nutrient-grid');

  nutrients.forEach(({ key, label, unit }) => {
    const item = createElement('div', 'nutrition-nutrient-item');

    const title = createElement('span', '', label);

    const value = createElement(
      'strong',
      '',
      food[key] === null || food[key] === undefined
        ? 'N/A'
        : `${formatNumber(food[key])} ${unit}`
    );

    item.append(title, value);
    grid.appendChild(item);
  });

  return grid;
}

function updateDailySummary() {
  const summary = storage.getDailyNutritionSummary(getSelectedDate());

  nutrients.forEach(({ key }) => {
    const incomplete = summary.incompleteNutrients.includes(key);

    $(`#nutrition-${key}`).textContent = incomplete
      ? `${formatNumber(summary[key])}*`
      : formatNumber(summary[key]);
  });

  const warning = $('#nutrition-summary-warning');

  warning.hidden = summary.incompleteNutrients.length === 0;

  warning.textContent = warning.hidden
    ? ''
    : '* Some nutrient values are unavailable. Marked totals include only known values.';

  $('#nutrition-log-count').textContent =
    `${summary.totalFoods} foods recorded · ${formatNumber(summary.totalGrams)} g`;

  $('#clear-nutrition-log').disabled = summary.totalFoods === 0;
}

function createFoodResult(food) {
  const card = createElement('article', 'nutrition-food-card');

  const title = createElement('h3', '', food.name);

  const source = createElement(
    'p',
    'nutrition-food-source',
    `${food.dataType} · Per 100 g`
  );

  const button = createElement('button', 'btn btn-primary', 'Add to Food Log');

  button.type = 'button';

  button.addEventListener('click', () => {
    openFoodDialog(food);
  });

  card.append(title, source, createNutrientGrid(food), button);

  return card;
}

function renderFoodResults(foods) {
  const results = $('#nutrition-search-results');

  results.replaceChildren();

  const fragment = document.createDocumentFragment();

  foods.forEach((food) => {
    fragment.appendChild(createFoodResult(food));
  });

  results.appendChild(fragment);
}

async function searchFoods(query) {
  if (isSearching) {
    return;
  }

  const searchTerm = query.trim();

  if (!searchTerm) {
    showStatus('#nutrition-search-status', 'Please enter a food name.', true);

    return;
  }

  const button = $('#nutrition-search-btn');
  const results = $('#nutrition-search-results');

  isSearching = true;

  button.disabled = true;
  button.textContent = 'Searching...';

  results.replaceChildren();
  results.setAttribute('aria-busy', 'true');

  showStatus('#nutrition-search-status', 'Searching USDA FoodData Central...');

  try {
    const foods = await nutritionService.searchFoods(searchTerm);

    renderFoodResults(foods);

    showStatus(
      '#nutrition-search-status',
      foods.length
        ? `${foods.length} food results found.`
        : 'No foods found. Try another search.'
    );
  } catch (error) {
    showStatus(
      '#nutrition-search-status',
      error.message || 'Unable to retrieve nutrition information.',
      true
    );
  } finally {
    isSearching = false;

    button.disabled = false;
    button.textContent = 'Search Foods';

    results.setAttribute('aria-busy', 'false');
  }
}

function updateQuantityPreview() {
  const preview = $('#nutrition-quantity-preview');
  const input = $('#nutrition-grams');

  preview.replaceChildren();

  if (!selectedFood || !input.checkValidity()) {
    return;
  }

  try {
    const nutrition = nutritionService.calculateNutrition(
      selectedFood,
      Number(input.value)
    );

    preview.append(
      createElement('h3', '', `Estimated Nutrition — ${nutrition.grams} g`),
      createNutrientGrid(nutrition)
    );
  } catch {
    preview.textContent = 'Enter a valid food quantity.';
  }
}

function openFoodDialog(food) {
  selectedFood = food;
  selectedLogDate = getSelectedDate();

  $('#nutrition-entry-form').reset();

  $('#nutrition-selected-food').textContent =
    `${food.name} · ${selectedLogDate}`;

  showStatus('#nutrition-dialog-status', '');

  updateQuantityPreview();

  $('#nutrition-food-dialog').showModal();
}

function createLogEntry(entry) {
  const article = createElement('article', 'nutrition-log-entry');

  const header = createElement('div', 'nutrition-entry-heading');

  const information = createElement('div');

  const title = createElement('h3', '', entry.name);

  const details = createElement(
    'p',
    '',
    `${entry.mealType} · ${formatNumber(entry.grams)} g`
  );

  information.append(title, details);

  const removeButton = createElement(
    'button',
    'shopping-action-btn shopping-remove-btn',
    'Remove'
  );

  removeButton.type = 'button';

  removeButton.setAttribute('aria-label', `Remove ${entry.name} from food log`);

  removeButton.addEventListener('click', () => {
    if (!window.confirm(`Remove ${entry.name} from your food log?`)) {
      return;
    }

    if (!storage.removeNutritionEntry(entry.id)) {
      showStatus(
        '#nutrition-log-status',
        'Unable to remove food. Please try again.',
        true
      );

      return;
    }

    renderDailyLog();

    showStatus('#nutrition-log-status', `${entry.name} has been removed.`);
  });

  header.append(information, removeButton);

  article.append(header, createNutrientGrid(entry));

  return article;
}

function renderDailyLog() {
  const records = storage.getNutritionLogByDate(getSelectedDate());

  const log = $('#nutrition-food-log');

  log.replaceChildren();

  const fragment = document.createDocumentFragment();

  records.forEach((entry) => {
    fragment.appendChild(createLogEntry(entry));
  });

  log.appendChild(fragment);

  $('#nutrition-empty-state').hidden = records.length > 0;

  updateDailySummary();
}

function changeSelectedDate(date) {
  $('#nutrition-date').value = formatDate(date);

  showStatus('#nutrition-log-status', '');

  renderDailyLog();
}

function navigateDate(days) {
  const date = new Date(`${getSelectedDate()}T00:00:00`);

  date.setDate(date.getDate() + days);

  changeSelectedDate(date);
}

function initializeDateControls() {
  const input = $('#nutrition-date');

  input.value = formatDate();

  input.addEventListener('change', () => {
    if (!input.value) {
      input.value = formatDate();
    }

    showStatus('#nutrition-log-status', '');

    renderDailyLog();
  });

  $('#nutrition-previous-day').addEventListener('click', () =>
    navigateDate(-1)
  );

  $('#nutrition-next-day').addEventListener('click', () => navigateDate(1));

  $('#nutrition-today').addEventListener('click', () =>
    changeSelectedDate(new Date())
  );
}

function initializeSearch() {
  $('#nutrition-search-form').addEventListener('submit', (event) => {
    event.preventDefault();

    searchFoods($('#nutrition-search-input').value);
  });
}

function initializeFoodDialog() {
  const dialog = $('#nutrition-food-dialog');
  const form = $('#nutrition-entry-form');

  $('#close-nutrition-dialog').addEventListener('click', () => dialog.close());

  $('#nutrition-grams').addEventListener('input', updateQuantityPreview);

  dialog.addEventListener('close', () => {
    selectedFood = null;
    selectedLogDate = null;
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();

    if (!selectedFood || !selectedLogDate) {
      return;
    }

    try {
      const nutrition = nutritionService.calculateNutrition(
        selectedFood,
        Number($('#nutrition-grams').value)
      );

      const entry = {
        ...nutrition,
        fdcId: selectedFood.fdcId,
        name: selectedFood.name,
        date: selectedLogDate,
        mealType: $('#nutrition-meal-type').value,
      };

      if (!storage.addNutritionEntry(entry)) {
        throw new Error('Unable to save food entry.');
      }

      dialog.close();

      renderDailyLog();

      showStatus(
        '#nutrition-log-status',
        `${entry.name} has been added to your food log.`
      );
    } catch (error) {
      showStatus('#nutrition-dialog-status', error.message, true);
    }
  });
}

function initializeClearLog() {
  $('#clear-nutrition-log').addEventListener('click', () => {
    const date = getSelectedDate();

    if (!window.confirm(`Clear all food records for ${date}?`)) {
      return;
    }

    if (!storage.clearNutritionLogByDate(date)) {
      showStatus(
        '#nutrition-log-status',
        'Unable to clear the food log.',
        true
      );

      return;
    }

    renderDailyLog();

    showStatus('#nutrition-log-status', 'Daily food log cleared successfully.');
  });
}

function initializeNutritionTracker() {
  initializeDateControls();
  initializeSearch();
  initializeFoodDialog();
  initializeClearLog();

  renderDailyLog();
}

initializeNutritionTracker();
