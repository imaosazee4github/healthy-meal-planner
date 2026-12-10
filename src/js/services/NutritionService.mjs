const BASE_URL = 'https://api.nal.usda.gov/fdc/v1/';
const API_KEY = 'DEMO_KEY';

export default class NutritionService {
  constructor() {
    this.baseUrl = BASE_URL;
    this.apiKey = API_KEY;
  }

  /**
   * Make a request to the USDA FoodData Central API.
   */
  async request(endpoint, parameters = {}) {
    const url = new URL(endpoint, this.baseUrl);

    url.search = new URLSearchParams({
      ...parameters,
      api_key: this.apiKey,
    }).toString();

    const response = await fetch(url);

    if (response.status === 429) {
      throw new Error(
        'The nutrition API request limit has been reached. Please try again later.'
      );
    }

    if (!response.ok) {
      throw new Error(
        `Unable to retrieve nutrition data. Status: ${response.status}`
      );
    }

    return response.json();
  }

  /**
   * Search for foods by name.
   */
  async searchFoods(query, pageSize = 12) {
    const searchTerm = String(query || '').trim();

    if (!searchTerm) {
      return [];
    }

    const data = await this.request('foods/search', {
      query: searchTerm,
      pageSize: String(pageSize),
      dataType: 'Foundation,SR Legacy',
    });

    return (data.foods || []).map((food) => this.normalizeFood(food));
  }

  /**
   * Retrieve a nutrient using its USDA nutrient ID.
   */
  getNutrient(nutrients, nutrientId) {
    const nutrient = nutrients.find(
      (item) => Number(item.nutrientId) === nutrientId
    );

    const value = nutrient?.value;

    if (value === undefined || value === null || value === '') {
      return null;
    }

    const amount = Number(value);

    return Number.isFinite(amount) && amount >= 0 ? amount : null;
  }

  /**
   * Normalize USDA food search results.
   * Nutrient values are expressed per 100 grams.
   */
  normalizeFood(food) {
    const nutrients = food.foodNutrients || [];

    return {
      fdcId: String(food.fdcId),
      name: food.description || 'Unknown Food',
      dataType: food.dataType || 'USDA Food',
      calories:
        this.getNutrient(nutrients, 1008) ??
        this.getNutrient(nutrients, 2048) ??
        this.getNutrient(nutrients, 2047),
      protein: this.getNutrient(nutrients, 1003),
      carbohydrates: this.getNutrient(nutrients, 1005),
      fat: this.getNutrient(nutrients, 1004),
      fiber: this.getNutrient(nutrients, 1079),
      sugar: this.getNutrient(nutrients, 2000),
      source: 'USDA FoodData Central',
    };
  }

  /**
   * Calculate nutritional values for a quantity in grams.
   */
  calculateNutrition(food, grams = 100) {
    const quantity = Number(grams);

    if (!Number.isFinite(quantity) || quantity <= 0) {
      throw new Error('Enter a valid quantity in grams.');
    }

    const multiplier = quantity / 100;

    const calculate = (value) => {
      if (value === null || value === undefined) {
        return null;
      }

      return Math.round(value * multiplier * 100) / 100;
    };

    return {
      grams: quantity,
      calories: calculate(food.calories),
      protein: calculate(food.protein),
      carbohydrates: calculate(food.carbohydrates),
      fat: calculate(food.fat),
      fiber: calculate(food.fiber),
      sugar: calculate(food.sugar),
    };
  }
}
