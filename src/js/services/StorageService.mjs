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

  /**
   * Retrieve all planned meals.
   */
  getMealPlan() {
    const mealPlan = this.get(STORAGE_KEYS.MEAL_PLAN, {});

    return mealPlan && typeof mealPlan === 'object' && !Array.isArray(mealPlan)
      ? mealPlan
      : {};
  }

  /**
   * Validate a calendar date and meal period.
   */
  isValidMealSlot(date, mealType) {
    if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return false;
    }

    const parsedDate = new Date(`${date}T00:00:00Z`);

    if (
      Number.isNaN(parsedDate.getTime()) ||
      parsedDate.toISOString().slice(0, 10) !== date
    ) {
      return false;
    }

    return ['breakfast', 'lunch', 'dinner'].includes(mealType);
  }

  /**
   * Retrieve planned meals for a specific date.
   */
  getMealsForDate(date) {
    const mealPlan = this.getMealPlan();

    return mealPlan[date] || {};
  }

  /**
   * Retrieve a specific planned meal.
   */
  getPlannedMeal(date, mealType) {
    if (!this.isValidMealSlot(date, mealType)) {
      return null;
    }

    const dailyMeals = this.getMealsForDate(date);

    return dailyMeals[mealType] || null;
  }

  /**
   * Add or replace a recipe in a meal slot.
   */
  addPlannedMeal(date, mealType, meal) {
    if (
      !this.isValidMealSlot(date, mealType) ||
      !meal?.idMeal ||
      !meal?.strMeal
    ) {
      return false;
    }

    const mealPlan = this.getMealPlan();

    if (!mealPlan[date]) {
      mealPlan[date] = {};
    }

    mealPlan[date][mealType] = {
      idMeal: String(meal.idMeal),
      strMeal: meal.strMeal,
      strMealThumb: meal.strMealThumb || '',
      strCategory: meal.strCategory || '',
      strArea: meal.strArea || '',
      addedAt: new Date().toISOString(),
    };

    return this.set(STORAGE_KEYS.MEAL_PLAN, mealPlan);
  }

  /**
   * Remove a recipe from a specific meal slot.
   */
  removePlannedMeal(date, mealType) {
    if (!this.isValidMealSlot(date, mealType)) {
      return false;
    }

    const mealPlan = this.getMealPlan();

    if (!mealPlan[date]) {
      return true;
    }

    delete mealPlan[date][mealType];

    // Remove the date if no planned meals remain.
    if (Object.keys(mealPlan[date]).length === 0) {
      delete mealPlan[date];
    }

    return this.set(STORAGE_KEYS.MEAL_PLAN, mealPlan);
  }
}

export { STORAGE_KEYS };
