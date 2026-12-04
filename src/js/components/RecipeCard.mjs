export default class RecipeCard {
  constructor(meal) {
    this.meal = meal;
  }

  /**
   * Create a reusable recipe card.
   */
  render() {
    const { idMeal, strMeal, strMealThumb, strCategory, strArea } = this.meal;

    const card = document.createElement('article');
    card.className = 'recipe-card';

    // Recipe image
    const imageContainer = document.createElement('div');
    imageContainer.className = 'recipe-card-image';

    const image = document.createElement('img');
    image.src = strMealThumb;
    image.alt = strMeal;
    image.loading = 'lazy';
    image.decoding = 'async';

    imageContainer.appendChild(image);

    // Recipe content
    const content = document.createElement('div');
    content.className = 'recipe-card-content';

    // Recipe category
    const category = document.createElement('span');
    category.className = 'recipe-card-category';
    category.textContent = strCategory || 'Recipe';

    // Recipe name
    const title = document.createElement('h3');
    title.className = 'recipe-card-title';
    title.textContent = strMeal;

    content.append(category, title);

    // Cuisine information
    if (strArea) {
      const cuisine = document.createElement('p');
      cuisine.className = 'recipe-card-cuisine';
      cuisine.textContent = `${strArea} cuisine`;

      content.appendChild(cuisine);
    }

    // Recipe details link
    const link = document.createElement('a');
    link.className = 'btn btn-primary recipe-card-link';
    link.href = `/recipe/?id=${encodeURIComponent(idMeal)}`;
    link.textContent = 'View Recipe';

    link.setAttribute('aria-label', `View recipe for ${strMeal}`);

    content.appendChild(link);

    card.append(imageContainer, content);

    return card;
  }
}
