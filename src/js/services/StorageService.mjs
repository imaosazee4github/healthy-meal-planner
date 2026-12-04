const STORAGE_PREFIX = 'healthy-meal-planner:';

const STORAGE_KEYS = Object.freeze({
  FAVOURITES: 'favourites',
  MEAL_PLAN: 'meal-plan',
  SHOPPING_LIST: 'shopping-list',
  NUTRITION_LOG: 'nutrition-log',
});

export default class StorageService {
  /**
   * Generate a unique application storage key.
   */
  getKey(key) {
    return `${STORAGE_PREFIX}${key}`;
  }

  /**
   * Retrieve and deserialize stored data.
   */
  get(key, defaultValue = null) {
    try {
      const data = localStorage.getItem(this.getKey(key));

      return data === null ? defaultValue : JSON.parse(data);
    } catch {
      return defaultValue;
    }
  }

  /**
   * Serialize and save data.
   */
  set(key, value) {
    try {
      localStorage.setItem(this.getKey(key), JSON.stringify(value));

      return true;
    } catch {
      return false;
    }
  }

  /**
   * Remove a specific storage entry.
   */
  remove(key) {
    try {
      localStorage.removeItem(this.getKey(key));

      return true;
    } catch {
      return false;
    }
  }

  /**
   * Retrieve all favourite recipes.
   */
  getFavourites() {
    const favourites = this.get(STORAGE_KEYS.FAVOURITES, []);

    return Array.isArray(favourites) ? favourites : [];
  }

  /**
   * Check whether a recipe is already saved.
   */
  isFavourite(recipeId) {
    return this.getFavourites().some(
      (recipe) => String(recipe.idMeal) === String(recipeId)
    );
  }

  /**
   * Save a recipe without creating duplicates.
   */
  addFavourite(meal) {
    if (!meal?.idMeal || !meal?.strMeal) {
      return false;
    }

    if (this.isFavourite(meal.idMeal)) {
      return true;
    }

    const favourites = this.getFavourites();

    const recipe = {
      idMeal: String(meal.idMeal),
      strMeal: meal.strMeal,
      strMealThumb: meal.strMealThumb || '',
      strCategory: meal.strCategory || '',
      strArea: meal.strArea || '',
      savedAt: new Date().toISOString(),
    };

    favourites.push(recipe);

    return this.set(STORAGE_KEYS.FAVOURITES, favourites);
  }

  /**
   * Remove a recipe from favourites.
   */
  removeFavourite(recipeId) {
    const favourites = this.getFavourites().filter(
      (recipe) => String(recipe.idMeal) !== String(recipeId)
    );

    return this.set(STORAGE_KEYS.FAVOURITES, favourites);
  }
}

export { STORAGE_KEYS };
