import StorageService from './services/StorageService.mjs';
import MealService from './services/MealService.mjs';

const storage = new StorageService();
const mealService = new MealService();

const MEAL_PERIODS = [
  { id: 'breakfast', label: 'Breakfast', icon: '☀️' },
  { id: 'lunch', label: 'Lunch', icon: '🍽️' },
  { id: 'dinner', label: 'Dinner', icon: '🌙' },
];

const TOTAL_MEAL_SLOTS = 21;

let currentWeekStart = getWeekStart(new Date());

let selectedMealSlot = null;

let recipeRequestId = 0;
let isGeneratingShoppingList = false;

/**
 * Get Monday of the selected week.
 */
function getWeekStart(date) {
  const start = new Date(date);

  const day = start.getDay();
  const difference = day === 0 ? -6 : 1 - day;

  start.setDate(start.getDate() + difference);
  start.setHours(0, 0, 0, 0);

  return start;
}

/**
 * Return a new date with the specified number
 * of days added.
 */
function addDays(date, days) {
  const result = new Date(date);

  result.setDate(result.getDate() + days);

  return result;
}

/**
 * Format a date for Local Storage.
 * Use local calendar dates instead of UTC.
 */
function formatDateKey(date) {
  const year = date.getFullYear();

  const month = String(date.getMonth() + 1).padStart(2, '0');

  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

/**
 * Generate the seven dates in the selected week.
 */
function getWeekDates() {
  return Array.from({ length: 7 }, (_, index) =>
    addDays(currentWeekStart, index)
  );
}

/**
 * Format the selected week for display.
 */
function updateWeekLabel() {
  const label = document.querySelector('#planner-week-label');

  const weekEnd = addDays(currentWeekStart, 6);

  const formatter = new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  label.textContent = formatter.formatRange(currentWeekStart, weekEnd);
}

/**
 * Display feedback to the user.
 */
function showPlannerStatus(message) {
  const status = document.querySelector('#planner-status');

  status.textContent = message;
  status.hidden = !message;
}

/**
 * Update weekly meal counts and progress.
 */
function updateWeeklySummary() {
  let plannedMeals = 0;

  getWeekDates().forEach((date) => {
    const dateKey = formatDateKey(date);

    MEAL_PERIODS.forEach((period) => {
      if (storage.getPlannedMeal(dateKey, period.id)) {
        plannedMeals += 1;
      }
    });
  });

  const remainingMeals = TOTAL_MEAL_SLOTS - plannedMeals;

  const percentage = Math.round((plannedMeals / TOTAL_MEAL_SLOTS) * 100);

  document.querySelector('#total-meal-slots').textContent = TOTAL_MEAL_SLOTS;

  document.querySelector('#planned-meal-count').textContent = plannedMeals;

  document.querySelector('#remaining-meal-count').textContent = remainingMeals;

  document.querySelector('#planner-progress-label').textContent =
    `${percentage}%`;

  document.querySelector('#planner-progress-bar').value = plannedMeals;
}

/**
 * Create an empty meal slot.
 */
function createEmptyMealSlot(dateKey, period) {
  const button = document.createElement('button');

  button.type = 'button';
  button.className = 'planner-add-meal';

  button.dataset.date = dateKey;
  button.dataset.period = period.id;
  button.dataset.action = 'add';

  button.setAttribute(
    'aria-label',
    `Add ${period.label.toLowerCase()} for ${dateKey}`
  );

  const icon = document.createElement('span');

  icon.className = 'planner-add-icon';
  icon.textContent = '+';
  icon.setAttribute('aria-hidden', 'true');

  const label = document.createElement('span');

  label.textContent = 'Add Meal';

  button.append(icon, label);

  return button;
}

/**
 * Create a card for an existing planned meal.
 */
function createPlannedMealCard(meal, dateKey, period) {
  const card = document.createElement('div');

  card.className = 'planner-meal-card';

  if (meal.strMealThumb) {
    const image = document.createElement('img');

    image.className = 'planner-meal-image';
    image.src = meal.strMealThumb;
    image.alt = meal.strMeal;
    image.loading = 'lazy';

    card.appendChild(image);
  }

  const content = document.createElement('div');

  content.className = 'planner-meal-content';

  const title = document.createElement('a');

  title.className = 'planner-meal-title';

  title.href = `/recipe/?id=${encodeURIComponent(meal.idMeal)}`;

  title.textContent = meal.strMeal;

  const actions = document.createElement('div');

  actions.className = 'planner-meal-actions';

  const replaceButton = document.createElement('button');

  replaceButton.type = 'button';
  replaceButton.className = 'planner-replace-btn';
  replaceButton.textContent = 'Replace';

  replaceButton.dataset.action = 'replace';
  replaceButton.dataset.date = dateKey;
  replaceButton.dataset.period = period.id;

  replaceButton.setAttribute(
    'aria-label',
    `Replace ${meal.strMeal} for ${period.label.toLowerCase()} on ${dateKey}`
  );

  const removeButton = document.createElement('button');

  removeButton.type = 'button';
  removeButton.className = 'planner-remove-btn';
  removeButton.textContent = 'Remove';

  removeButton.dataset.action = 'remove';
  removeButton.dataset.date = dateKey;
  removeButton.dataset.period = period.id;

  removeButton.setAttribute(
    'aria-label',
    `Remove ${meal.strMeal} from ${period.label.toLowerCase()} on ${dateKey}`
  );

  actions.append(replaceButton, removeButton);

  content.append(title, actions);

  card.appendChild(content);

  return card;
}

/**
 * Create an individual meal period.
 */
function createMealSlot(dateKey, period) {
  const slot = document.createElement('div');

  slot.className = 'planner-meal-slot';

  const heading = document.createElement('h4');

  heading.className = 'planner-meal-period';

  heading.textContent = `${period.icon} ${period.label}`;

  const meal = storage.getPlannedMeal(dateKey, period.id);

  slot.appendChild(heading);

  if (meal) {
    slot.appendChild(createPlannedMealCard(meal, dateKey, period));
  } else {
    slot.appendChild(createEmptyMealSlot(dateKey, period));
  }

  return slot;
}

/**
 * Create a calendar day with three meal slots.
 */
function createDayCard(date) {
  const dateKey = formatDateKey(date);

  const todayKey = formatDateKey(new Date());

  const dayCard = document.createElement('article');

  dayCard.className = 'planner-day';

  const header = document.createElement('div');

  header.className = 'planner-day-header';

  const dayName = document.createElement('h3');

  dayName.textContent = date.toLocaleDateString('en-GB', { weekday: 'long' });

  const dateLabel = document.createElement('time');

  dateLabel.dateTime = dateKey;

  dateLabel.textContent = date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
  });

  header.append(dayName, dateLabel);

  if (dateKey === todayKey) {
    dayCard.classList.add('planner-day-today');

    const todayBadge = document.createElement('span');

    todayBadge.className = 'planner-today-badge';
    todayBadge.textContent = 'Today';

    header.appendChild(todayBadge);
  }

  dayCard.appendChild(header);

  MEAL_PERIODS.forEach((period) => {
    dayCard.appendChild(createMealSlot(dateKey, period));
  });

  return dayCard;
}

/**
 * Render the complete weekly calendar.
 */
function renderWeeklyPlanner() {
  const planner = document.querySelector('#weekly-planner');

  planner.replaceChildren();

  const fragment = document.createDocumentFragment();

  getWeekDates().forEach((date) => {
    fragment.appendChild(createDayCard(date));
  });

  planner.appendChild(fragment);

  updateWeekLabel();
  updateWeeklySummary();
  updateWeeklyShoppingSummary();
}

/**
 * Initialize week navigation.
 */
function initializeWeekNavigation() {
  document.querySelector('#previous-week-btn').addEventListener('click', () => {
    currentWeekStart = addDays(currentWeekStart, -7);

    showPlannerStatus('');
    renderWeeklyPlanner();
  });

  document.querySelector('#next-week-btn').addEventListener('click', () => {
    currentWeekStart = addDays(currentWeekStart, 7);

    showPlannerStatus('');
    renderWeeklyPlanner();
  });

  document.querySelector('#current-week-btn').addEventListener('click', () => {
    currentWeekStart = getWeekStart(new Date());

    showPlannerStatus('');
    renderWeeklyPlanner();
  });
}

/**
 * Display feedback inside the recipe selection dialog.
 */
function showRecipeStatus(message) {
  const status = document.querySelector('#planner-recipe-status');

  status.textContent = message;
  status.hidden = !message;
}

/**
 * Create a selectable recipe inside the dialog.
 */
function createSelectableRecipe(meal) {
  const card = document.createElement('button');

  card.type = 'button';
  card.className = 'planner-recipe-option';

  if (meal.strMealThumb) {
    const image = document.createElement('img');

    image.src = meal.strMealThumb;
    image.alt = meal.strMeal;
    image.loading = 'lazy';

    card.appendChild(image);
  }

  const content = document.createElement('div');
  content.className = 'planner-recipe-option-content';

  const title = document.createElement('strong');
  title.textContent = meal.strMeal;

  const category = document.createElement('span');
  category.textContent = meal.strCategory || 'Recipe';

  const action = document.createElement('span');
  action.className = 'planner-recipe-select-label';
  action.textContent = '+ Select Recipe';

  content.append(title, category, action);

  card.appendChild(content);

  card.addEventListener('click', () => {
    assignRecipeToSlot(meal);
  });

  return card;
}

/**
 * Render available recipes inside the dialog.
 */
function renderRecipeResults(recipes) {
  const results = document.querySelector('#planner-recipe-results');

  results.replaceChildren();

  if (!recipes.length) {
    showRecipeStatus('No recipes found. Try another search.');
    return;
  }

  showRecipeStatus(`${recipes.length} recipes available.`);

  const fragment = document.createDocumentFragment();

  recipes.forEach((meal) => {
    fragment.appendChild(createSelectableRecipe(meal));
  });

  results.appendChild(fragment);
}

/**
 * Save the selected recipe to the weekly meal plan.
 */
function assignRecipeToSlot(meal) {
  if (!selectedMealSlot) {
    return;
  }

  const { date, period } = selectedMealSlot;

  const saved = storage.addPlannedMeal(date, period, meal);

  if (!saved) {
    showRecipeStatus('Unable to save this meal. Please try again.');
    return;
  }

  closeMealSelection();

  renderWeeklyPlanner();

  showPlannerStatus(`${meal.strMeal} has been added to your meal plan.`);

  const updatedSlot = document.querySelector(
    `[data-action="replace"][data-date="${date}"][data-period="${period}"]`
  );

  updatedSlot?.focus();
}

/**
 * Open the recipe selection dialog for a meal slot.
 */
function openMealSelection(date, period) {
  const dialog = document.querySelector('#meal-selection-dialog');

  const description = document.querySelector('#meal-dialog-description');

  const mealPeriod = MEAL_PERIODS.find((item) => item.id === period);

  if (!mealPeriod) {
    return;
  }

  recipeRequestId += 1;

  selectedMealSlot = { date, period };

  const formattedDate = new Date(`${date}T00:00:00`).toLocaleDateString(
    'en-GB',
    {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    }
  );

  description.textContent = `Choose a recipe for ${mealPeriod.label.toLowerCase()} on ${formattedDate}.`;

  document.querySelector('#planner-recipe-search').value = '';

  document.querySelector('#planner-recipe-results').replaceChildren();

  showRecipeStatus('');

  dialog.showModal();

  renderRecipeResults(storage.getFavourites());

  if (!storage.getFavourites().length) {
    showRecipeStatus('Search for a recipe to add to your meal plan.');
  }
}

/**
 * Close the recipe selection dialog.
 */
function closeMealSelection() {
  recipeRequestId += 1;

  selectedMealSlot = null;

  const dialog = document.querySelector('#meal-selection-dialog');

  if (dialog.open) {
    dialog.close();
  }
}

/**
 * Search for recipes using TheMealDB API.
 */
async function searchPlannerRecipes(query) {
  const searchTerm = query.trim();

  const results = document.querySelector('#planner-recipe-results');

  const dialog = document.querySelector('#meal-selection-dialog');

  const requestId = ++recipeRequestId;

  results.replaceChildren();

  if (!searchTerm) {
    showRecipeStatus('Please enter a recipe name.');
    return;
  }

  showRecipeStatus('Searching for recipes...');

  results.setAttribute('aria-busy', 'true');

  try {
    const recipes = await mealService.searchRecipes(searchTerm);

    // Ignore outdated requests or responses
    // received after the dialog has closed.
    if (requestId !== recipeRequestId || !dialog.open) {
      return;
    }

    renderRecipeResults(recipes);
  } catch {
    if (requestId !== recipeRequestId || !dialog.open) {
      return;
    }

    showRecipeStatus(
      'Unable to retrieve recipes. Please check your connection and try again.'
    );
  } finally {
    if (requestId === recipeRequestId) {
      results.setAttribute('aria-busy', 'false');
    }
  }
}

/**
 * Initialize recipe selection dialog events.
 */
function initializeMealDialogEvents() {
  const dialog = document.querySelector('#meal-selection-dialog');

  const searchForm = document.querySelector('#planner-recipe-search-form');

  const searchInput = document.querySelector('#planner-recipe-search');

  const results = document.querySelector('#planner-recipe-results');

  searchForm.addEventListener('submit', (event) => {
    event.preventDefault();

    searchPlannerRecipes(searchInput.value);
  });

  document
    .querySelector('#planner-show-favourites')
    .addEventListener('click', () => {
      recipeRequestId += 1;

      searchInput.value = '';

      results.setAttribute('aria-busy', 'false');

      renderRecipeResults(storage.getFavourites());
    });

  document
    .querySelector('#close-meal-dialog')
    .addEventListener('click', closeMealSelection);

  dialog.addEventListener('close', () => {
    recipeRequestId += 1;

    selectedMealSlot = null;

    results.setAttribute('aria-busy', 'false');
  });
}

/**
 * Initialize weekly meal slot interactions.
 */
function initializeMealSlotEvents() {
  const planner = document.querySelector('#weekly-planner');

  planner.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-action]');

    if (!button || !planner.contains(button)) {
      return;
    }

    const { action, date, period } = button.dataset;

    if (!date || !period) {
      return;
    }

    // Add or replace a planned meal.
    if (action === 'add' || action === 'replace') {
      openMealSelection(date, period);
      return;
    }

    // Remove an existing planned meal.
    if (action === 'remove') {
      const meal = storage.getPlannedMeal(date, period);

      if (!meal) {
        return;
      }

      const confirmed = window.confirm(
        `Remove ${meal.strMeal} from your meal plan?`
      );

      if (!confirmed) {
        return;
      }

      const removed = storage.removePlannedMeal(date, period);

      if (!removed) {
        showPlannerStatus('Unable to remove the meal. Please try again.');

        return;
      }

      renderWeeklyPlanner();

      showPlannerStatus(
        `${meal.strMeal} has been removed from your meal plan.`
      );
    }
  });
}

/**
 * Retrieve all planned meals for the selected week.
 */
function getWeeklyPlannedMeals() {
  const plannedMeals = [];

  getWeekDates().forEach((date) => {
    const dateKey = formatDateKey(date);

    MEAL_PERIODS.forEach((period) => {
      const meal = storage.getPlannedMeal(dateKey, period.id);

      if (meal) {
        plannedMeals.push({
          date: dateKey,
          period: period.id,
          meal,
        });
      }
    });
  });

  return plannedMeals;
}

/**
 * Display weekly shopping list feedback.
 */
function showWeeklyShoppingStatus(message, isError = false) {
  const status = document.querySelector('#planner-shopping-status');

  status.textContent = message;
  status.hidden = !message;
  status.classList.toggle('is-error', isError);
}

/**
 * Update the weekly shopping list summary.
 */
function updateWeeklyShoppingSummary() {
  const plannedMeals = getWeeklyPlannedMeals();

  const weekLabel = document.querySelector('#planner-week-label').textContent;

  document.querySelector('#planner-shopping-week').textContent = weekLabel;

  document.querySelector('#planner-shopping-meal-count').textContent =
    plannedMeals.length;

  const button = document.querySelector('#generate-shopping-list-btn');

  button.disabled = isGeneratingShoppingList || plannedMeals.length === 0;

  button.textContent = isGeneratingShoppingList
    ? 'Generating Shopping List...'
    : 'Generate Weekly Shopping List';

  button.setAttribute('aria-busy', String(isGeneratingShoppingList));
}

/**
 * Generate shopping items from all planned meals.
 */
async function generateWeeklyShoppingList() {
  if (isGeneratingShoppingList) {
    return;
  }

  const plannedMeals = getWeeklyPlannedMeals();

  if (!plannedMeals.length) {
    showWeeklyShoppingStatus(
      'Add at least one meal to your weekly planner.',
      true
    );

    return;
  }

  const selectedWeek = document.querySelector(
    '#planner-week-label'
  ).textContent;

  const confirmed = window.confirm(
    `Generate a shopping list for ${plannedMeals.length} planned meals for ${selectedWeek}? ` +
      'Ingredients will be added to your existing shopping list. ' +
      'Repeated imports may create additional entries.'
  );

  if (!confirmed) {
    return;
  }

  isGeneratingShoppingList = true;

  updateWeeklyShoppingSummary();

  showWeeklyShoppingStatus(
    `Retrieving recipe ingredients for ${selectedWeek}...`
  );

  try {
    // Retrieve each unique recipe only once.
    const uniqueRecipes = new Map();

    plannedMeals.forEach(({ meal }) => {
      uniqueRecipes.set(String(meal.idMeal), meal);
    });

    const recipeIngredients = new Map();

    let completedRecipes = 0;

    // Retrieve complete recipe information.
    for (const [recipeId, plannedMeal] of uniqueRecipes) {
      const recipe = await mealService.getRecipeById(recipeId);

      if (!recipe) {
        throw new Error(`Recipe unavailable: ${plannedMeal.strMeal}.`);
      }

      const ingredients = mealService.getIngredients(recipe);

      if (!ingredients.length) {
        throw new Error(`No ingredients available for ${plannedMeal.strMeal}.`);
      }

      recipeIngredients.set(recipeId, ingredients);

      completedRecipes += 1;

      showWeeklyShoppingStatus(
        `Retrieved ${completedRecipes} of ${uniqueRecipes.size} recipes for ${selectedWeek}...`
      );
    }

    const shoppingItems = [];

    // Include ingredients for every scheduled meal,
    // including recipes scheduled more than once.
    plannedMeals.forEach(({ date, period, meal }) => {
      const ingredients = recipeIngredients.get(String(meal.idMeal));

      ingredients.forEach((ingredient) => {
        shoppingItems.push({
          name: ingredient.name,
          measure: ingredient.measure || 'As needed',
          source: `${meal.strMeal} — ${date} (${period})`,
          recipeId: meal.idMeal,
        });
      });
    });

    if (!shoppingItems.length) {
      throw new Error('No shopping ingredients could be generated.');
    }

    // Save all ingredients together.
    const success = storage.addShoppingItems(shoppingItems);

    if (!success) {
      throw new Error('Unable to save the generated shopping list.');
    }

    showWeeklyShoppingStatus(
      `Successfully added ${shoppingItems.length} ingredients from ` +
        `${plannedMeals.length} planned meals for ${selectedWeek}. ` +
        'Open your shopping list to view the ingredients.'
    );
  } catch (error) {
    showWeeklyShoppingStatus(
      `Unable to generate the weekly shopping list. ${error.message} ` +
        'No new ingredients were saved. Please try again.',
      true
    );
  } finally {
    isGeneratingShoppingList = false;

    updateWeeklyShoppingSummary();
  }
}

/**
 * Initialize weekly shopping list generation.
 */
function initializeWeeklyShoppingList() {
  const button = document.querySelector('#generate-shopping-list-btn');

  button.addEventListener('click', generateWeeklyShoppingList);
}

/**
 * Initialize the weekly meal planner.
 */

/**
 * Initialize the weekly meal planner.
 */
function initializePlanner() {
  initializeWeekNavigation();
  initializeMealDialogEvents();
  initializeMealSlotEvents();
  initializeWeeklyShoppingList();

  renderWeeklyPlanner();
}

initializePlanner();
