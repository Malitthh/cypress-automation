import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import { defineConfig } from 'cypress';
import mochawesome from 'cypress-mochawesome-reporter/plugin';

if (existsSync('.env')) loadEnvFile('.env');

// Every default is a login or address that the practice site itself publishes.
const {
  PIZZA_URL = 'https://quickpizza.grafana.com',
  PIZZA_USERNAME = 'default',
  PIZZA_PASSWORD = '12345678',
  SAUCE_URL = 'https://www.saucedemo.com',
  SAUCE_PASSWORD = 'secret_sauce',
  PETSTORE_URL = 'https://petstore.swagger.io/v2',
  PETSTORE_API_KEY = 'special-key'
} = process.env;

export default defineConfig({
  e2e: {
    baseUrl: PIZZA_URL,
    specPattern: 'cypress/e2e/**/*.cy.ts',
    setupNodeEvents(on) {
      mochawesome(on);
    }
  },

  // Secret values: read them with cy.env([...]). They never reach the page under test.
  env: { PIZZA_USERNAME, PIZZA_PASSWORD, SAUCE_PASSWORD, PETSTORE_API_KEY },
  // Public values: read them with Cypress.expose(...).
  expose: { SAUCE_URL, PETSTORE_URL },

  viewportWidth: 1280,
  viewportHeight: 900,
  defaultCommandTimeout: 8_000,
  requestTimeout: 10_000,
  responseTimeout: 20_000,
  pageLoadTimeout: 30_000,
  // One retry on CI absorbs a hiccup of the public practice sites. Locally a failure is shown at once.
  retries: { runMode: process.env.CI ? 1 : 0, openMode: 0 },
  screenshotOnRunFailure: true,

  reporter: 'cypress-mochawesome-reporter',
  reporterOptions: {
    reportDir: 'cypress/reports',
    reportPageTitle: 'Cypress test report',
    charts: true,
    embeddedScreenshots: true,
    inlineAssets: true
  }
});
