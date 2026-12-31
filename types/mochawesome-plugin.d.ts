// The reporter ships without types for its plugin.
declare module 'cypress-mochawesome-reporter/plugin' {
  export default function register(on: Cypress.PluginEvents): void;
}
