import StorageService from './services/StorageService.mjs';
import MealService from './services/MealService.mjs';
import { getParam } from './utils.mjs';

const mealService = new MealService();
const storageService = new StorageService();

/**
 * Display loading and error messages.
 */
function showStatus(message) {
  const status = document.querySelector('#recipe-detail-status');

  status.textContent = message;
  status.hidden = !message;
}

/**
 * Validate external URLs.
 */
function getSafeUrl(value) {
  if (!value) return null;

  try {
    const url = new URL(value);

    if (url.protocol === 'https:' || url.protocol === 'http:') {
      return url.href;
    }

    return null;
  } catch {
    return null;
  }
}

/**
 * Render the recipe overview.
 */
function renderRecipeOverview(meal) {
  const image = document.querySelector('#recipe-image');
  const name = document.querySelector('#recipe-name');
  const category = document.querySelector('#recipe-category');
  const cuisine = document.querySelector('#recipe-cuisine');

  const imageUrl = getSafeUrl(meal.strMealThumb);

  if (imageUrl) {
    image.src = imageUrl;
  }

  image.alt = meal.strMeal;

  name.textContent = meal.strMeal;
  category.textContent = meal.strCategory || 'Recipe';

  cuisine.textContent = meal.strArea ? `${meal.strArea} cuisine` : '';

  cuisine.hidden = !meal.strArea;

  document.title = `${meal.strMeal} | Healthy Meal Planner`;
}

/**
 * Render ingredients and measurements.
 */
function renderIngredients(meal) {
  const ingredientList = document.querySelector('#recipe-ingredients');
  const ingredientCount = document.querySelector('#ingredient-count');

  const ingredients = mealService.getIngredients(meal);

  ingredientList.replaceChildren();

  ingredientCount.textContent = `${ingredients.length} ingredients`;

  if (!ingredients.length) {
    const message = document.createElement('li');

    message.textContent = 'No ingredients available.';

    ingredientList.appendChild(message);
    return;
  }

  const fragment = document.createDocumentFragment();

  ingredients.forEach((ingredient) => {
    const item = document.createElement('li');
    item.className = 'recipe-ingredient-item';

    const name = document.createElement('span');
    name.className = 'ingredient-name';
    name.textContent = ingredient.name;

    const measure = document.createElement('span');
    measure.className = 'ingredient-measure';
    measure.textContent = ingredient.measure || 'As needed';

    item.append(name, measure);

    fragment.appendChild(item);
  });

  ingredientList.appendChild(fragment);
}

/**
 * Render cooking instructions.
 */
function renderInstructions(meal) {
  const container = document.querySelector('#recipe-instructions');

  container.replaceChildren();

  const instructions = meal.strInstructions?.trim();

  if (!instructions) {
    container.textContent = 'Cooking instructions are unavailable.';
    return;
  }

  const paragraphs = instructions
    .split(/\r?\n+/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

  paragraphs.forEach((paragraph) => {
    const element = document.createElement('p');

    element.textContent = paragraph;

    container.appendChild(element);
  });
}

/**
 * Render the cooking tutorial link.
 */
function renderVideo(meal) {
  const section = document.querySelector('#recipe-video-section');
  const link = document.querySelector('#recipe-video-link');

  const videoUrl = getSafeUrl(meal.strYoutube);

  section.hidden = true;

  if (!videoUrl) return;

  const hostname = new URL(videoUrl).hostname;

  const isYouTube =
    hostname === 'youtube.com' ||
    hostname.endsWith('.youtube.com') ||
    hostname === 'youtu.be';

  if (!isYouTube) return;

  link.href = videoUrl;
  section.hidden = false;
}

/**
 * Render the original recipe source.
 */
function renderSource(meal) {
  const section = document.querySelector('#recipe-source-section');
  const link = document.querySelector('#recipe-source-link');

  const sourceUrl = getSafeUrl(meal.strSource);

  section.hidden = true;

  if (!sourceUrl) return;

  link.href = sourceUrl;
  section.hidden = false;
}

/**
 * Format a date using the user's local calendar.
 */
function formatLocalDate(date = new Date()) {
  const year = date.getFullYear();

  const month = String(date.getMonth() + 1).padStart(2, '0');

  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

/**
 * Initialize the favourite recipe button.
 */
function initializeFavouriteButton(meal) {
  const button = document.querySelector('#save-favourite-btn');

  if (!button) {
    return;
  }

  function updateButton() {
    const isSaved = storageService.isFavourite(meal.idMeal);

    button.textContent = isSaved
      ? '♥ Remove from Favourites'
      : '♡ Save to Favourites';

    button.setAttribute('aria-pressed', String(isSaved));
    button.classList.toggle('is-saved', isSaved);
  }

  button.disabled = false;

  updateButton();

  button.onclick = () => {
    const isSaved = storageService.isFavourite(meal.idMeal);

    const success = isSaved
      ? storageService.removeFavourite(meal.idMeal)
      : storageService.addFavourite(meal);

    if (!success) {
      window.alert('Unable to update favourites. Please try again.');

      return;
    }

    updateButton();
  };
}

/**
 * Initialize the Add to Meal Planner functionality.
 */
function initializeMealPlannerButton(meal) {
  const button = document.querySelector('#add-to-planner-btn');

  const dialog = document.querySelector('#add-to-planner-dialog');

  const form = document.querySelector('#add-to-planner-form');

  const dateInput = document.querySelector('#planner-meal-date');

  const periodInput = document.querySelector('#planner-meal-period');

  const warning = document.querySelector('#planner-existing-meal-warning');

  const status = document.querySelector('#add-planner-status');

  const confirmButton = document.querySelector('#confirm-add-planner-btn');

  const closeButton = document.querySelector('#close-add-planner-dialog');

  const cancelButton = document.querySelector('#cancel-add-planner-btn');

  const recipeName = document.querySelector('#planner-selected-recipe-name');

  const recipeImage = document.querySelector('#planner-selected-recipe-image');

  if (!button || !dialog || !form) {
    return;
  }

  /**
   * Display feedback inside the dialog.
   */
  function showFeedback(message) {
    status.textContent = message;
    status.hidden = !message;
  }

  /**
   * Check whether the selected meal slot is occupied.
   */
  function checkExistingMeal() {
    const date = dateInput.value;
    const period = periodInput.value;

    warning.hidden = true;
    warning.textContent = '';

    confirmButton.textContent = 'Add to Meal Planner';

    confirmButton.disabled = !storageService.isValidMealSlot(date, period);

    if (confirmButton.disabled) {
      return;
    }

    const existingMeal = storageService.getPlannedMeal(date, period);

    if (existingMeal) {
      warning.textContent =
        `${existingMeal.strMeal} is already planned for this meal period. ` +
        'Continuing will replace the existing recipe.';

      warning.hidden = false;

      confirmButton.textContent = 'Replace Existing Meal';
    }
  }

  /**
   * Open the meal planning dialog.
   */
  button.disabled = false;

  button.onclick = () => {
    form.reset();

    dateInput.value = formatLocalDate();

    recipeName.textContent = meal.strMeal;

    const imageUrl = getSafeUrl(meal.strMealThumb);

    recipeImage.hidden = !imageUrl;

    if (imageUrl) {
      recipeImage.src = imageUrl;
      recipeImage.alt = meal.strMeal;
    }

    showFeedback('');
    checkExistingMeal();

    dialog.showModal();
  };

  /**
   * Close the dialog.
   */
  closeButton.onclick = () => dialog.close();

  cancelButton.onclick = () => dialog.close();

  dialog.onclose = () => {
    button.focus();
  };

  /**
   * Check availability when the selection changes.
   */
  dateInput.onchange = () => {
    showFeedback('');
    checkExistingMeal();
  };

  periodInput.onchange = () => {
    showFeedback('');
    checkExistingMeal();
  };

  /**
   * Save the selected recipe to the meal planner.
   */
  form.onsubmit = (event) => {
    event.preventDefault();

    const date = dateInput.value;
    const period = periodInput.value;

    if (!storageService.isValidMealSlot(date, period)) {
      showFeedback('Please select a valid date and meal period.');

      return;
    }

    const existingMeal = storageService.getPlannedMeal(date, period);

    if (existingMeal) {
      const confirmed = window.confirm(
        `Replace ${existingMeal.strMeal} with ${meal.strMeal}?`
      );

      if (!confirmed) {
        return;
      }
    }

    const success = storageService.addPlannedMeal(date, period, meal);

    if (!success) {
      showFeedback('Unable to save your meal plan. Please try again.');

      return;
    }

    dialog.close();

    window.alert(`${meal.strMeal} has been added to your meal planner.`);
  };
}

/**
 * Initialize the Add to Shopping List functionality.
 */
function initializeShoppingListButton(meal) {
  const button = document.querySelector('#add-to-shopping-btn');

  const status = document.querySelector('#recipe-shopping-status');

  const shoppingLink = document.querySelector('#view-shopping-list-link');

  if (!button || !status || !shoppingLink) {
    return;
  }

  const ingredients = mealService.getIngredients(meal);

  /**
   * Display shopping list feedback.
   */
  function showFeedback(message, isError = false) {
    status.textContent = message;
    status.hidden = !message;
    status.classList.toggle('is-error', isError);
  }

  button.disabled = ingredients.length === 0;

  shoppingLink.hidden = true;

  if (!ingredients.length) {
    showFeedback(
      'No ingredients are available to add to your shopping list.',
      true
    );

    return;
  }

  button.onclick = () => {
    showFeedback('');

    shoppingLink.hidden = true;

    const existingItems = storageService
      .getShoppingList()
      .filter((item) => String(item.recipeId) === String(meal.idMeal));

    if (existingItems.length > 0) {
      const confirmed = window.confirm(
        `Ingredients from ${meal.strMeal} already exist in your shopping list. Add another set of ingredients?`
      );

      if (!confirmed) {
        return;
      }
    }

    const shoppingItems = ingredients.map((ingredient) => ({
      name: ingredient.name,
      measure: ingredient.measure || 'As needed',
      source: meal.strMeal,
      recipeId: meal.idMeal,
    }));

    const success = storageService.addShoppingItems(shoppingItems);

    if (!success) {
      showFeedback('Unable to add ingredients. Please try again.', true);

      return;
    }

    showFeedback(
      `${shoppingItems.length} ingredients from ${meal.strMeal} have been added to your shopping list.`
    );

    shoppingLink.hidden = false;
  };
}

/**
 * Render the complete recipe.
 */

/**
 * Render the complete recipe.
 */
function renderRecipe(meal) {
  renderRecipeOverview(meal);

  initializeFavouriteButton(meal);
  initializeMealPlannerButton(meal);

  renderIngredients(meal);

  initializeShoppingListButton(meal);

  renderInstructions(meal);
  renderVideo(meal);
  renderSource(meal);

  document.querySelector('#recipe-details').hidden = false;

  showStatus('');
}

/**
 * Retrieve the selected recipe from TheMealDB.
 */
async function initializeRecipeDetails() {
  const details = document.querySelector('#recipe-details');

  const recipeId = getParam('id');

  if (!recipeId || !/^\d+$/.test(recipeId)) {
    showStatus(
      'Invalid recipe ID. Please return to the homepage and select a recipe.'
    );

    return;
  }

  details.hidden = true;

  details.setAttribute('aria-busy', 'true');

  showStatus('Loading recipe details...');

  try {
    const meal = await mealService.getRecipeById(recipeId);

    if (!meal) {
      showStatus(
        'Recipe not found. Please return to the homepage and select another recipe.'
      );

      return;
    }

    renderRecipe(meal);
  } catch {
    showStatus(
      'Unable to load recipe details. Please check your connection and try again.'
    );
  } finally {
    details.setAttribute('aria-busy', 'false');
  }
}

initializeRecipeDetails();
