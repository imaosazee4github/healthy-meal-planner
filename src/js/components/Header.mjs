
const navigationLinks = [
  { name: 'Home', path: '/' },
  { name: 'Meal Planner', path: '/planner/' },
  { name: 'Favourites', path: '/favourites/' },
  { name: 'Shopping List', path: '/shopping/' },
  { name: 'Nutrition', path: '/nutrition/' },
];

export default class Header {
  constructor(containerId = 'site-header') {
    this.container = document.getElementById(containerId);
  }

  getCurrentPath() {
    return window.location.pathname.replace(/index\.html$/, '');
  }

  renderNavigation() {
    const currentPath = this.getCurrentPath();

    return navigationLinks
      .map(({ name, path }) => {
        const isActive = currentPath === path;

        return `
          <li>
            <a
              href="${path}"
              class="nav-link ${isActive ? 'active' : ''}"
              ${isActive ? 'aria-current="page"' : ''}
            >
              ${name}
            </a>
          </li>
        `;
      })
      .join('');
  }

  render() {
    if (!this.container) return;

    this.container.innerHTML = `
      <a href="#main-content" class="skip-link">
        Skip to main content
      </a>

      <header class="site-header">
        <div class="container header-container">

          <a href="/" class="brand"
             aria-label="Healthy Meal Planner home">

            <span class="brand-icon" aria-hidden="true">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <path d="M20 4c-8 0-15 4-15 11a5 5 0 0 0 5 5c7 0 10-8 10-16Z"/>
                <path d="M3 22 15 10"/>
              </svg>
            </span>

            <span class="brand-text">
              <strong>Healthy Meal</strong>
              <small>PLANNER</small>
            </span>
          </a>

          <button
            type="button"
            class="menu-toggle"
            id="menu-toggle"
            aria-label="Open navigation menu"
            aria-expanded="false"
            aria-controls="main-navigation"
          >
            <span></span>
            <span></span>
            <span></span>
          </button>

          <nav
            id="main-navigation"
            class="main-navigation"
            aria-label="Main navigation"
          >
            <ul class="nav-list">
              ${this.renderNavigation()}
            </ul>
          </nav>

        </div>
      </header>
    `;

    this.initializeEvents();
  }

  initializeEvents() {
    const menuToggle = this.container.querySelector('.menu-toggle');
    const navigation = this.container.querySelector('.main-navigation');

    const setMenuState = (isOpen) => {
      navigation.classList.toggle('is-open', isOpen);

      menuToggle.setAttribute('aria-expanded', String(isOpen));

      menuToggle.setAttribute(
        'aria-label',
        isOpen ? 'Close navigation menu' : 'Open navigation menu'
      );
    };

    menuToggle.addEventListener('click', () => {
      const isOpen =
        menuToggle.getAttribute('aria-expanded') === 'true';

      setMenuState(!isOpen);
    });

    navigation.querySelectorAll('.nav-link').forEach((link) => {
      link.addEventListener('click', () => {
        setMenuState(false);
      });
    });

    this.container.addEventListener('keydown', (event) => {
      if (
        event.key === 'Escape' &&
        menuToggle.getAttribute('aria-expanded') === 'true'
      ) {
        setMenuState(false);
        menuToggle.focus();
      }
    });
  }
}
