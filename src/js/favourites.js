import StorageService from './services/StorageService.mjs';
import RecipeCard from './components/RecipeCard.mjs';

const storageService = new StorageService();

/**
 * Display feedback messages.
 */
function showStatus(message = '') {
  const status = document.querySelector('#favourites-status');

  status.textContent = message;
  status.hidden = !message;
}

/**
 * Update the saved recipe counter.
 */
function updateRecipeCount(count) {
  const counter = document.querySelector('#favourites-count');

  counter.textContent = `${count} ${
    count === 1 ? 'saved recipe' : 'saved recipes'
  }`;
}

/**
 * Create a removal button for a saved recipe.
 */
function createRemoveButton(recipe) {
  const button = document.createElement('button');

  button.type = 'button';
  button.className = 'btn btn-outline favourite-remove-btn';
  button.textContent = '♥ Remove from Favourites';

  button.setAttribute('aria-label', `Remove ${recipe.strMeal} from favourites`);

  button.addEventListener('click', () => {
    const success = storageService.removeFavourite(recipe.idMeal);

    if (!success) {
      showStatus('Unable to remove this recipe. Please try again.');
      return;
    }

    renderFavourites();

    showStatus(`${recipe.strMeal} removed from your favourites.`);

    document.querySelector('#favourites-count').focus();
  });

  return button;
}

/**
 * Render all saved favourite recipes.
 */
function renderFavourites() {
  const grid = document.querySelector('#favourites-grid');
  const emptyState = document.querySelector('#favourites-empty');

  const favourites = storageService.getFavourites();

  grid.replaceChildren();

  updateRecipeCount(favourites.length);

  emptyState.hidden = favourites.length > 0;
  grid.hidden = favourites.length === 0;

  if (favourites.length === 0) {
    return;
  }

  const fragment = document.createDocumentFragment();

  favourites.forEach((recipe) => {
    const card = new RecipeCard(recipe).render();

    const content = card.querySelector('.recipe-card-content');

    content.appendChild(createRemoveButton(recipe));

    fragment.appendChild(card);
  });

  grid.appendChild(fragment);
}

/**
 * Initialize the Favourites page.
 */
function initializeFavourites() {
  const grid = document.querySelector('#favourites-grid');

  if (!grid) {
    return;
  }

  const counter = document.querySelector('#favourites-count');

  counter.setAttribute('tabindex', '-1');

  showStatus();
  renderFavourites();

  // Refresh saved recipes when returning to this page.
  window.addEventListener('pageshow', () => {
    renderFavourites();
  });

  // Synchronize changes made in another browser tab.
  window.addEventListener('storage', (event) => {
    if (
      event.key === storageService.getKey('favourites') ||
      event.key === null
    ) {
      renderFavourites();
    }
  });
}

initializeFavourites();
