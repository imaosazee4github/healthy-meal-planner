import Header from './components/Header.mjs';
import Footer from './components/Footer.mjs';
import MealService from './services/MealService.mjs';
import RecipeCard from './components/RecipeCard.mjs';

const mealService = new MealService();

/**
 * Display a status message.
 */
function showRecipeStatus(message) {
  const status = document.querySelector('#recipe-status');

  if (!status) return;

  status.textContent = message;
  status.hidden = !message;
}

/**
 * Update the number of displayed recipes.
 */
function updateRecipeCount(count) {
  const recipeCount = document.querySelector('#recipe-count');

  if (!recipeCount) return;

  recipeCount.textContent = `${count} ${count === 1 ? 'recipe' : 'recipes'} found`;
}

/**
 * Render recipe cards dynamically.
 */
function renderRecipes(meals) {
  const recipeGrid = document.querySelector('#recipe-grid');

  if (!recipeGrid) return;

  recipeGrid.replaceChildren();

  updateRecipeCount(meals.length);

  if (meals.length === 0) {
    showRecipeStatus('No recipes found. Please try another search.');
    return;
  }

  showRecipeStatus('');

  const fragment = document.createDocumentFragment();

  meals.forEach((meal) => {
    const recipeCard = new RecipeCard(meal);

    fragment.appendChild(recipeCard.render());
  });

  recipeGrid.appendChild(fragment);
}

/**
 * Load featured recipes from TheMealDB.
 */
async function loadFeaturedRecipes() {
  const recipeGrid = document.querySelector('#recipe-grid');
  const recipeCount = document.querySelector('#recipe-count');
  const resultsTitle = document.querySelector('#results-title');

  if (!recipeGrid) return;

  recipeGrid.replaceChildren();

  if (recipeCount) {
    recipeCount.textContent = '';
  }

  if (resultsTitle) {
    resultsTitle.textContent = 'Featured Recipes';
  }

  showRecipeStatus('Loading delicious recipes...');

  recipeGrid.setAttribute('aria-busy', 'true');

  try {
    const meals = await mealService.getFeaturedRecipes(12);

    renderRecipes(meals);
  } catch (error) {
    showRecipeStatus(`Unable to load recipes. ${error.message}`);
  } finally {
    recipeGrid.setAttribute('aria-busy', 'false');
  }
}

/**
 * Initialize the application.
 */

/**
 * Initialize recipe search functionality.
 */
function initializeRecipeSearch() {
  const searchForm = document.querySelector('#recipe-search-form');
  const searchInput = document.querySelector('#recipe-search');
  const recipeGrid = document.querySelector('#recipe-grid');
  const recipeCount = document.querySelector('#recipe-count');
  const resultsTitle = document.querySelector('#results-title');

  if (!searchForm || !searchInput || !recipeGrid) return;

  searchForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    const query = searchInput.value.trim();

    if (recipeGrid.getAttribute('aria-busy') === 'true') {
      return;
    }

    if (!query) {
      await loadFeaturedRecipes();
      return;
    }

    // Reset category selection.
    document.querySelectorAll('[data-category]').forEach((button) => {
      const isActive = button.dataset.category === 'all';

      button.classList.toggle('active', isActive);
      button.setAttribute('aria-pressed', String(isActive));
    });

    recipeGrid.replaceChildren();

    if (recipeCount) {
      recipeCount.textContent = '';
    }

    if (resultsTitle) {
      resultsTitle.textContent = `Search results for "${query}"`;
    }

    showRecipeStatus('Searching for recipes...');

    recipeGrid.setAttribute('aria-busy', 'true');

    try {
      const meals = await mealService.searchRecipes(query);

      renderRecipes(meals);
    } catch (error) {
      showRecipeStatus(`Unable to search recipes. ${error.message}`);
    } finally {
      recipeGrid.setAttribute('aria-busy', 'false');
    }
  });
}

/**
 * Initialize recipe category filtering.
 */
function initializeCategoryFilters() {
  const categoryButtons = document.querySelectorAll('.category-btn');
  const searchInput = document.querySelector('#recipe-search');
  const recipeGrid = document.querySelector('#recipe-grid');
  const recipeCount = document.querySelector('#recipe-count');
  const resultsTitle = document.querySelector('#results-title');

  if (!categoryButtons.length || !recipeGrid) return;

  categoryButtons.forEach((button) => {
    button.addEventListener('click', async () => {
      if (recipeGrid.getAttribute('aria-busy') === 'true') {
        return;
      }

      const category = button.dataset.category;

      // Update the selected category.
      categoryButtons.forEach((categoryButton) => {
        const isActive = categoryButton === button;

        categoryButton.classList.toggle('active', isActive);
        categoryButton.setAttribute('aria-pressed', String(isActive));
      });

      // Clear the previous search.
      if (searchInput) {
        searchInput.value = '';
      }

      // Restore featured recipes.
      if (category === 'all') {
        await loadFeaturedRecipes();
        return;
      }

      // Clear previous results.
      recipeGrid.replaceChildren();

      if (recipeCount) {
        recipeCount.textContent = '';
      }

      if (resultsTitle) {
        resultsTitle.textContent = `${category} Recipes`;
      }

      showRecipeStatus(`Loading ${category.toLowerCase()} recipes...`);

      recipeGrid.setAttribute('aria-busy', 'true');

      try {
        const meals = await mealService.getRecipesByCategory(category);

        // Category API results do not include strCategory.
        const recipes = meals.map((meal) => ({
          ...meal,
          strCategory: category,
        }));

        renderRecipes(recipes);
      } catch (error) {
        showRecipeStatus(`Unable to load recipes. ${error.message}`);
      } finally {
        recipeGrid.setAttribute('aria-busy', 'false');
      }
    });
  });
}

function initializeApp() {
  const header = new Header();
  const footer = new Footer();

  header.render();
  footer.render();

  if (document.querySelector('#recipe-grid')) {
    initializeRecipeSearch();
    initializeCategoryFilters();
    loadFeaturedRecipes();
  }
}

initializeApp();
