import StorageService from './services/StorageService.mjs';

const storage = new StorageService();

let currentFilter = 'all';

/**
 * Display feedback messages.
 */
function showStatus(message, isError = false) {
  const status = document.querySelector('#shopping-status');

  status.textContent = message;
  status.hidden = !message;
  status.classList.toggle('is-error', isError);
}

/**
 * Update shopping summary and progress.
 */
function updateShoppingSummary() {
  const summary = storage.getShoppingSummary();

  document.querySelector('#shopping-total-count').textContent = summary.total;

  document.querySelector('#shopping-purchased-count').textContent =
    summary.purchased;

  document.querySelector('#shopping-remaining-count').textContent =
    summary.remaining;

  document.querySelector('#shopping-progress-percentage').textContent =
    `${summary.progress}%`;

  document.querySelector('#shopping-progress-bar').value = summary.progress;

  document.querySelector('#shopping-progress-label').textContent =
    `${summary.purchased} of ${summary.total} items purchased`;

  document.querySelector('#clear-purchased-btn').disabled =
    summary.purchased === 0;

  document.querySelector('#clear-shopping-list-btn').disabled =
    summary.total === 0;
}

/**
 * Retrieve items matching the selected filter.
 */
function getFilteredItems() {
  const items = storage.getShoppingList();

  if (currentFilter === 'remaining') {
    return items.filter((item) => !item.purchased);
  }

  if (currentFilter === 'purchased') {
    return items.filter((item) => item.purchased);
  }

  return items;
}

/**
 * Create a reusable shopping action button.
 */
function createActionButton(label, action, item) {
  const button = document.createElement('button');

  button.type = 'button';
  button.className = `shopping-action-btn shopping-${action}-btn`;
  button.textContent = label;

  button.dataset.action = action;
  button.dataset.id = item.id;

  button.setAttribute('aria-label', `${label} ${item.name}`);

  return button;
}

/**
 * Create an individual shopping item.
 */
function createShoppingItem(item) {
  const listItem = document.createElement('li');

  listItem.className = 'shopping-item';

  if (item.purchased) {
    listItem.classList.add('is-purchased');
  }

  const checkbox = document.createElement('input');

  checkbox.type = 'checkbox';
  checkbox.className = 'shopping-item-checkbox';
  checkbox.checked = item.purchased;

  checkbox.dataset.id = item.id;
  checkbox.dataset.action = 'toggle';

  checkbox.setAttribute(
    'aria-label',
    `Mark ${item.name} as ${item.purchased ? 'not purchased' : 'purchased'}`
  );

  const details = document.createElement('div');
  details.className = 'shopping-item-details';

  const name = document.createElement('h3');
  name.className = 'shopping-item-name';
  name.textContent = item.name;

  const measure = document.createElement('p');
  measure.className = 'shopping-item-measure';
  measure.textContent = item.measure;

  const source = document.createElement('span');
  source.className = 'shopping-item-source';
  source.textContent = item.source || 'Manual';

  details.append(name, measure, source);

  const actions = document.createElement('div');
  actions.className = 'shopping-item-actions';

  actions.append(
    createActionButton('Edit', 'edit', item),
    createActionButton('Remove', 'remove', item)
  );

  listItem.append(checkbox, details, actions);

  return listItem;
}

/**
 * Display the appropriate empty state.
 */
function updateEmptyState(items) {
  const emptyState = document.querySelector('#shopping-empty-state');

  const title = document.querySelector('#shopping-empty-title');

  const message = document.querySelector('#shopping-empty-message');

  emptyState.hidden = items.length > 0;

  if (items.length > 0) {
    return;
  }

  if (currentFilter === 'purchased') {
    title.textContent = 'No purchased items';

    message.textContent = 'Mark shopping items as purchased to view them here.';
  } else if (currentFilter === 'remaining') {
    title.textContent = 'No remaining items';

    message.textContent = 'There are currently no outstanding shopping items.';
  } else {
    title.textContent = 'Your shopping list is empty';

    message.textContent =
      'Add an item manually or discover recipes to start building your grocery list.';
  }
}

/**
 * Render shopping items dynamically.
 */
function renderShoppingList() {
  const container = document.querySelector('#shopping-items');
  const items = getFilteredItems();

  container.replaceChildren();

  const fragment = document.createDocumentFragment();

  items.forEach((item) => {
    fragment.appendChild(createShoppingItem(item));
  });

  container.appendChild(fragment);

  document.querySelector('#shopping-item-count').textContent =
    `${items.length} ${items.length === 1 ? 'item' : 'items'}`;

  updateEmptyState(items);
  updateShoppingSummary();
}

/**
 * Initialize manual item entry.
 */
function initializeAddItemForm() {
  const form = document.querySelector('#shopping-item-form');

  const nameInput = document.querySelector('#shopping-item-name');

  const measureInput = document.querySelector('#shopping-item-measure');

  form.addEventListener('submit', (event) => {
    event.preventDefault();

    const name = nameInput.value.trim();
    const measure = measureInput.value.trim();

    if (!name) {
      showStatus('Please enter an item name.', true);
      nameInput.focus();
      return;
    }

    const success = storage.addShoppingItem({
      name,
      measure,
      source: 'Manual',
    });

    if (!success) {
      showStatus('Unable to save the shopping item.', true);
      return;
    }

    form.reset();

    setFilter('all');

    showStatus(`${name} has been added to your shopping list.`);

    nameInput.focus();
  });
}

/**
 * Change the active shopping filter.
 */
function setFilter(filter) {
  currentFilter = filter;

  document.querySelectorAll('[data-shopping-filter]').forEach((button) => {
    const active = button.dataset.shoppingFilter === filter;

    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
  });

  renderShoppingList();
}

/**
 * Initialize shopping filters.
 */
function initializeFilters() {
  document.querySelectorAll('[data-shopping-filter]').forEach((button) => {
    button.addEventListener('click', () => {
      showStatus('');
      setFilter(button.dataset.shoppingFilter);
    });
  });
}

/**
 * Open the edit item dialog.
 */
function openEditDialog(item) {
  const dialog = document.querySelector('#edit-shopping-dialog');

  document.querySelector('#edit-shopping-item-id').value = item.id;

  document.querySelector('#edit-shopping-item-name').value = item.name;

  document.querySelector('#edit-shopping-item-measure').value = item.measure;

  const status = document.querySelector('#edit-shopping-status');

  status.textContent = '';
  status.hidden = true;

  dialog.showModal();
}

/**
 * Initialize edit dialog events.
 */
function initializeEditDialog() {
  const dialog = document.querySelector('#edit-shopping-dialog');

  const form = document.querySelector('#edit-shopping-form');

  const closeDialog = () => dialog.close();

  document
    .querySelector('#close-edit-shopping-dialog')
    .addEventListener('click', closeDialog);

  document
    .querySelector('#cancel-edit-shopping-btn')
    .addEventListener('click', closeDialog);

  form.addEventListener('submit', (event) => {
    event.preventDefault();

    const id = document.querySelector('#edit-shopping-item-id').value;

    const name = document
      .querySelector('#edit-shopping-item-name')
      .value.trim();

    const measure = document
      .querySelector('#edit-shopping-item-measure')
      .value.trim();

    const status = document.querySelector('#edit-shopping-status');

    if (!name) {
      status.textContent = 'Please enter an item name.';
      status.hidden = false;
      return;
    }

    const success = storage.updateShoppingItem(id, {
      name,
      measure,
    });

    if (!success) {
      status.textContent = 'Unable to update the shopping item.';
      status.hidden = false;
      return;
    }

    dialog.close();

    renderShoppingList();

    showStatus(`${name} has been updated.`);

    const editButton = Array.from(
      document.querySelectorAll('[data-action="edit"]')
    ).find((button) => button.dataset.id === id);

    editButton?.focus();
  });
}

/**
 * Initialize item actions using event delegation.
 */
function initializeItemActions() {
  const container = document.querySelector('#shopping-items');

  container.addEventListener('change', (event) => {
    const checkbox = event.target.closest('input[data-action="toggle"]');

    if (!checkbox) {
      return;
    }

    const itemId = checkbox.dataset.id;

    const success = storage.toggleShoppingItem(itemId);

    if (!success) {
      checkbox.checked = !checkbox.checked;

      showStatus('Unable to update purchased status.', true);
      return;
    }

    renderShoppingList();

    const updatedCheckbox = Array.from(
      container.querySelectorAll('[data-action="toggle"]')
    ).find((input) => input.dataset.id === itemId);

    if (updatedCheckbox) {
      updatedCheckbox.focus();
    } else {
      document.querySelector('[data-shopping-filter].is-active')?.focus();
    }

    showStatus('Shopping progress updated.');
  });

  container.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-action]');

    if (!button) {
      return;
    }

    const { action, id } = button.dataset;

    const item = storage.getShoppingList().find((entry) => entry.id === id);

    if (!item) {
      return;
    }

    if (action === 'edit') {
      openEditDialog(item);
      return;
    }

    if (action === 'remove') {
      const confirmed = window.confirm(
        `Remove ${item.name} from your shopping list?`
      );

      if (!confirmed) {
        return;
      }

      const success = storage.removeShoppingItem(id);

      if (!success) {
        showStatus('Unable to remove the shopping item.', true);
        return;
      }

      renderShoppingList();

      showStatus(`${item.name} has been removed.`);

      document.querySelector('#shopping-item-name').focus();
    }
  });
}

/**
 * Initialize shopping list cleanup actions.
 */
function initializeClearActions() {
  document
    .querySelector('#clear-purchased-btn')
    .addEventListener('click', () => {
      const confirmed = window.confirm(
        'Remove all purchased items from your shopping list?'
      );

      if (!confirmed) {
        return;
      }

      if (!storage.clearPurchasedItems()) {
        showStatus('Unable to clear purchased items.', true);
        return;
      }

      renderShoppingList();

      showStatus('Purchased items have been cleared.');
      document.querySelector('#shopping-item-name').focus();
    });

  document
    .querySelector('#clear-shopping-list-btn')
    .addEventListener('click', () => {
      const confirmed = window.confirm(
        'Remove all items from your shopping list?'
      );

      if (!confirmed) {
        return;
      }

      if (!storage.clearShoppingList()) {
        showStatus('Unable to clear the shopping list.', true);
        return;
      }

      setFilter('all');

      showStatus('Your shopping list has been cleared.');
      document.querySelector('#shopping-item-name').focus();
    });
}

/**
 * Initialize the shopping list page.
 */
function initializeShoppingList() {
  initializeAddItemForm();
  initializeFilters();
  initializeEditDialog();
  initializeItemActions();
  initializeClearActions();

  renderShoppingList();
}

initializeShoppingList();
