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
 * Render the complete recipe.
 */
function renderRecipe(meal) {
  renderRecipeOverview(meal);
  initializeFavouriteButton(meal);
  renderIngredients(meal);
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
