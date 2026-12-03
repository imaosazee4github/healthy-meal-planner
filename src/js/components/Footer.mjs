
export default class Footer {
  constructor(containerId = 'site-footer') {
    this.container = document.getElementById(containerId);
  }

  render() {
    if (!this.container) return;

    const currentYear = new Date().getFullYear();

    this.container.innerHTML = `
      <footer class="site-footer">
        <div class="container">

          <div class="footer-grid">

            <div class="footer-brand">
              <h2>Healthy Meal Planner</h2>

              <p>
                Discover delicious recipes, plan your weekly
                meals and make informed nutritional choices.
              </p>

              <p class="footer-tagline">
                Good food. Better living.
              </p>
            </div>

            <div class="footer-section">
              <h3>Quick Links</h3>

              <ul class="footer-links">
                <li><a href="/">Home</a></li>
                <li><a href="/planner/">Meal Planner</a></li>
                <li><a href="/favourites/">Favourites</a></li>
                <li><a href="/shopping/">Shopping List</a></li>
                <li><a href="/nutrition/">Nutrition</a></li>
              </ul>
            </div>

            <div class="footer-section">
              <h3>Our Data Sources</h3>

              <ul class="footer-links">
                <li>
                  <a
                    href="https://www.themealdb.com/"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    TheMealDB
                  </a>
                </li>

                <li>
                  <a
                    href="https://fdc.nal.usda.gov/"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    USDA FoodData Central
                  </a>
                </li>
              </ul>

              <p class="footer-disclaimer">
                Nutritional information is provided for
                educational and general informational purposes.
                Nutritional estimates may vary.
              </p>
            </div>

          </div>

          <div class="footer-bottom">
            <p>
              &copy; ${currentYear} Healthy Meal Planner.
              All rights reserved.
            </p>

            <p>
              WDD 330 — Final Personal Project
            </p>
          </div>

        </div>
      </footer>
    `;
  }
}
