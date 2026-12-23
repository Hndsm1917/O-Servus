export const environment = {
  production: false,
  /**
   * Where landing sign-ups are POSTed. Empty means there is no backend
   * yet and SignupsService keeps them in the browser instead — set this
   * to a real endpoint and submissions start leaving the device.
   */
  signupsEndpoint: '',
  /**
   * Base URL of the content API (e.g. '/api'). Empty means there is no API:
   * content is read from the static files in public/data (GitHub Pages demo).
   */
  apiBaseUrl: '/api'
};
