export const environment = {
  production: false,
  notionApiBaseUrl: '/api/notion',
  /**
   * Where landing sign-ups are POSTed. Empty means there is no backend
   * yet and SignupsService keeps them in the browser instead — set this
   * to a real endpoint and submissions start leaving the device.
   */
  signupsEndpoint: ''
};
