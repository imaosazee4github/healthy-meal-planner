/**
 * Retrieve a query parameter from the current URL.
 *
 * @param {string} name - The parameter name.
 * @returns {string|null} The parameter value.
 */
export function getParam(name) {
  const params = new URLSearchParams(window.location.search);

  return params.get(name);
}
