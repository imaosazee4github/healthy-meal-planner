const BASE_URL = 'https://www.themealdb.com/api/json/v1/1/';

export default class MealService {
  constructor() {
    this.baseUrl = BASE_URL;
  }

  /**
   * Make a request to TheMealDB API.
   */
  async request(endpoint) {
    const response = await fetch(`${this.baseUrl}${endpoint}`);

    if (!response.ok) {
      throw new Error(
        `Unable to retrieve recipe data. Status: ${response.status}`
      );
    }

    return await response.json();
  }

  /**
   * Retrieve featured recipes.
   */
  async getFeaturedRecipes(limit = 12) {
    const data = await this.request('search.php?s=');

    return (data.meals || []).slice(0, limit);
  }

  /**
   * Search recipes by name.
   */
  async searchRecipes(query) {
    const searchTerm = query.trim();

    if (!searchTerm) {
      return this.getFeaturedRecipes();
    }

    const data = await this.request(
      `search.php?s=${encodeURIComponent(searchTerm)}`
    );

    return data.meals || [];
  }

  /**
   * Retrieve recipes by category.
   */
  async getRecipesByCategory(category) {
    if (!category || category.toLowerCase() === 'all') {
      return this.getFeaturedRecipes();
    }

    const data = await this.request(
      `filter.php?c=${encodeURIComponent(category)}`
    );

    return data.meals || [];
  }

  /**
   * Retrieve a recipe using its unique ID.
   */
  async getRecipeById(id) {
    if (!id) {
      throw new Error('A recipe ID is required.');
    }

    const data = await this.request(`lookup.php?i=${encodeURIComponent(id)}`);

    return data.meals?.[0] || null;
  }

  /**
   * Retrieve all available recipe categories.
   */
  async getCategories() {
    const data = await this.request('categories.php');

    return data.categories || [];
  }

  /**
   * Extract ingredients and measurements
   * from a complete recipe object.
   */
  getIngredients(meal) {
    if (!meal) {
      return [];
    }

    const ingredients = [];

    for (let index = 1; index <= 20; index++) {
      const ingredient = meal[`strIngredient${index}`]?.trim();

      const measure = meal[`strMeasure${index}`]?.trim() || '';

      if (ingredient) {
        ingredients.push({
          name: ingredient,
          measure: measure,
        });
      }
    }

    return ingredients;
  }
}
