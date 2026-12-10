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

  /**
   * Retrieve all shopping list items.
   */
  getShoppingList() {
    const items = this.get(STORAGE_KEYS.SHOPPING_LIST, []);

    return Array.isArray(items) ? items : [];
  }

  /**
   * Add a single item to the shopping list.
   */
  addShoppingItem(item) {
    return this.addShoppingItems([item]);
  }

  /**
   * Add multiple shopping items in one storage operation.
   */
  addShoppingItems(items) {
    if (!Array.isArray(items) || items.length === 0) {
      return false;
    }

    const shoppingList = this.getShoppingList();

    for (const item of items) {
      const name = String(item?.name || '').trim();
      const measure = String(item?.measure || '').trim();

      if (!name || name.length > 100 || measure.length > 100) {
        return false;
      }

      shoppingList.push({
        id: crypto.randomUUID(),
        name,
        measure: measure || 'As needed',
        purchased: false,
        source: String(item.source || 'Manual'),
        recipeId: item.recipeId ? String(item.recipeId) : null,
        addedAt: new Date().toISOString(),
      });
    }

    return this.set(STORAGE_KEYS.SHOPPING_LIST, shoppingList);
  }

  /**
   * Update a shopping item's name or measurement.
   */
  updateShoppingItem(itemId, updates) {
    const shoppingList = this.getShoppingList();

    const item = shoppingList.find((entry) => entry.id === itemId);

    if (!item || !updates) {
      return false;
    }

    const name = String(updates.name ?? item.name).trim();
    const measure = String(updates.measure ?? item.measure).trim();

    if (!name || name.length > 100 || measure.length > 100) {
      return false;
    }

    item.name = name;
    item.measure = measure || 'As needed';

    return this.set(STORAGE_KEYS.SHOPPING_LIST, shoppingList);
  }

  /**
   * Mark an item as purchased or not purchased.
   */
  toggleShoppingItem(itemId) {
    const shoppingList = this.getShoppingList();

    const item = shoppingList.find((entry) => entry.id === itemId);

    if (!item) {
      return false;
    }

    item.purchased = !item.purchased;

    return this.set(STORAGE_KEYS.SHOPPING_LIST, shoppingList);
  }

  /**
   * Remove an individual shopping item.
   */
  removeShoppingItem(itemId) {
    const shoppingList = this.getShoppingList().filter(
      (item) => item.id !== itemId
    );

    return this.set(STORAGE_KEYS.SHOPPING_LIST, shoppingList);
  }

  /**
   * Remove all purchased shopping items.
   */
  clearPurchasedItems() {
    const shoppingList = this.getShoppingList().filter(
      (item) => !item.purchased
    );

    return this.set(STORAGE_KEYS.SHOPPING_LIST, shoppingList);
  }

  /**
   * Clear the entire shopping list.
   */
  clearShoppingList() {
    return this.set(STORAGE_KEYS.SHOPPING_LIST, []);
  }

  /**
   * Calculate shopping list progress.
   */
  getShoppingSummary() {
    const items = this.getShoppingList();

    const total = items.length;
    const purchased = items.filter((item) => item.purchased).length;

    return {
      total,
      purchased,
      remaining: total - purchased,
      progress: total > 0 ? Math.round((purchased / total) * 100) : 0,
    };
  }
}

export { STORAGE_KEYS };
