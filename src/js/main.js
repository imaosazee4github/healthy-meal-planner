
import Header from './components/Header.mjs';
import Footer from './components/Footer.mjs';

function initializeApp() {
  const header = new Header();
  const footer = new Footer();

  header.render();
  footer.render();
}

initializeApp();
