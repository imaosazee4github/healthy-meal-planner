const STORAGE_PREFIX = 'healthy-meal-planner:';

const STORAGE_KEYS = Object.freeze({
  FAVOURITES: 'favourites',
  MEAL_PLAN: 'meal-plan',
  SHOPPING_LIST: 'shopping-list',
  NUTRITION_LOG: 'nutrition-log',
});

export default class StorageService {
  // =========================================
  // CORE STORAGE METHODS
  // =========================================

  getKey(key) {
    return `${STORAGE_PREFIX}${key}`;
  }

  get(key, defaultValue = null) {
    try {
      const data = localStorage.getItem(this.getKey(key));

      return data === null ? defaultValue : JSON.parse(data);
    } catch {
      return defaultValue;
    }
  }

  set(key, value) {
    try {
      localStorage.setItem(this.getKey(key), JSON.stringify(value));

      return true;
    } catch {
      return false;
    }
  }

  remove(key) {
    try {
      localStorage.removeItem(this.getKey(key));

      return true;
    } catch {
      return false;
    }
  }

  // =========================================
  // FAVOURITE RECIPES
  // =========================================

  getFavourites() {
    const favourites = this.get(STORAGE_KEYS.FAVOURITES, []);

    return Array.isArray(favourites) ? favourites : [];
  }

  isFavourite(recipeId) {
    return this.getFavourites().some(
      (recipe) => String(recipe.idMeal) === String(recipeId)
    );
  }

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

  removeFavourite(recipeId) {
    const favourites = this.getFavourites().filter(
      (recipe) => String(recipe.idMeal) !== String(recipeId)
    );

    return this.set(STORAGE_KEYS.FAVOURITES, favourites);
  }

  // =========================================
  // WEEKLY MEAL PLANNER
  // =========================================

  getMealPlan() {
    const mealPlan = this.get(STORAGE_KEYS.MEAL_PLAN, {});

    return mealPlan && typeof mealPlan === 'object' && !Array.isArray(mealPlan)
      ? mealPlan
      : {};
  }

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

  getMealsForDate(date) {
    const mealPlan = this.getMealPlan();

    return mealPlan[date] || {};
  }

  getPlannedMeal(date, mealType) {
    if (!this.isValidMealSlot(date, mealType)) {
      return null;
    }

    const dailyMeals = this.getMealsForDate(date);

    return dailyMeals[mealType] || null;
  }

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

  removePlannedMeal(date, mealType) {
    if (!this.isValidMealSlot(date, mealType)) {
      return false;
    }

    const mealPlan = this.getMealPlan();

    if (!mealPlan[date]) {
      return true;
    }

    delete mealPlan[date][mealType];

    if (Object.keys(mealPlan[date]).length === 0) {
      delete mealPlan[date];
    }

    return this.set(STORAGE_KEYS.MEAL_PLAN, mealPlan);
  }

  // =========================================
  // SHOPPING LIST MANAGEMENT
  // =========================================

  getShoppingList() {
    const items = this.get(STORAGE_KEYS.SHOPPING_LIST, []);

    return Array.isArray(items) ? items : [];
  }

  addShoppingItem(item) {
    return this.addShoppingItems([item]);
  }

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

  toggleShoppingItem(itemId) {
    const shoppingList = this.getShoppingList();

    const item = shoppingList.find((entry) => entry.id === itemId);

    if (!item) {
      return false;
    }

    item.purchased = !item.purchased;

    return this.set(STORAGE_KEYS.SHOPPING_LIST, shoppingList);
  }

  removeShoppingItem(itemId) {
    const shoppingList = this.getShoppingList().filter(
      (item) => item.id !== itemId
    );

    return this.set(STORAGE_KEYS.SHOPPING_LIST, shoppingList);
  }

  clearPurchasedItems() {
    const shoppingList = this.getShoppingList().filter(
      (item) => !item.purchased
    );

    return this.set(STORAGE_KEYS.SHOPPING_LIST, shoppingList);
  }

  clearShoppingList() {
    return this.set(STORAGE_KEYS.SHOPPING_LIST, []);
  }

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

  // =========================================
  // DAILY NUTRITION TRACKING
  // =========================================

  /**
   * Retrieve all saved nutrition records.
   */
  getNutritionLog() {
    const records = this.get(STORAGE_KEYS.NUTRITION_LOG, []);

    return Array.isArray(records) ? records : [];
  }

  /**
   * Retrieve nutrition records for a selected date.
   */
  getNutritionLogByDate(date) {
    return this.getNutritionLog().filter((record) => record.date === date);
  }

  /**
   * Add a food to the daily nutrition log.
   */
  addNutritionEntry(entry) {
    if (
      !entry?.fdcId ||
      !entry?.name ||
      !this.isValidMealSlot(entry.date, 'breakfast')
    ) {
      return false;
    }

    const grams = Number(entry.grams);

    if (!Number.isFinite(grams) || grams <= 0) {
      return false;
    }

    const normalizeNutrient = (value) => {
      if (value === null || value === undefined || value === '') {
        return null;
      }

      const amount = Number(value);

      return Number.isFinite(amount) && amount >= 0 ? amount : null;
    };

    const records = this.getNutritionLog();

    records.push({
      id: crypto.randomUUID(),
      fdcId: String(entry.fdcId),
      name: String(entry.name),
      date: entry.date,
      mealType: entry.mealType || 'Snack',
      grams,
      calories: normalizeNutrient(entry.calories),
      protein: normalizeNutrient(entry.protein),
      carbohydrates: normalizeNutrient(entry.carbohydrates),
      fat: normalizeNutrient(entry.fat),
      fiber: normalizeNutrient(entry.fiber),
      sugar: normalizeNutrient(entry.sugar),
      source: 'USDA FoodData Central',
      addedAt: new Date().toISOString(),
    });

    return this.set(STORAGE_KEYS.NUTRITION_LOG, records);
  }

  /**
   * Remove an individual nutrition record.
   */
  removeNutritionEntry(entryId) {
    const records = this.getNutritionLog().filter(
      (record) => record.id !== entryId
    );

    return this.set(STORAGE_KEYS.NUTRITION_LOG, records);
  }

  /**
   * Clear nutrition records for a selected date.
   */
  clearNutritionLogByDate(date) {
    const records = this.getNutritionLog().filter(
      (record) => record.date !== date
    );

    return this.set(STORAGE_KEYS.NUTRITION_LOG, records);
  }

  /**
   * Calculate daily nutrition totals.
   */
  getDailyNutritionSummary(date) {
    const records = this.getNutritionLogByDate(date);

    const nutrients = [
      'calories',
      'protein',
      'carbohydrates',
      'fat',
      'fiber',
      'sugar',
    ];

    const summary = {
      totalFoods: records.length,
      totalGrams: 0,
      calories: 0,
      protein: 0,
      carbohydrates: 0,
      fat: 0,
      fiber: 0,
      sugar: 0,
      incompleteNutrients: [],
    };

    records.forEach((record) => {
      summary.totalGrams += Number(record.grams) || 0;

      nutrients.forEach((nutrient) => {
        const value = record[nutrient];

        if (value === null || value === undefined || !Number.isFinite(value)) {
          if (!summary.incompleteNutrients.includes(nutrient)) {
            summary.incompleteNutrients.push(nutrient);
          }

          return;
        }

        summary[nutrient] += value;
      });
    });

    nutrients.forEach((nutrient) => {
      summary[nutrient] = Math.round(summary[nutrient] * 100) / 100;
    });

    summary.totalGrams = Math.round(summary.totalGrams * 100) / 100;

    return summary;
  }
}

export { STORAGE_KEYS };
