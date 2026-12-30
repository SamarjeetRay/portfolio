const { defineConfig } = require('@playwright/test');

const baseURL = 'http://127.0.0.1:49273';
module.exports = defineConfig({
  testMatch: 'portfolio.spec.js',
  use: {
    baseURL,
    channel: process.env.BROWSER_CHANNEL || undefined,
    reducedMotion: 'reduce'
  },
  webServer: {
    command: 'python -m http.server 49273 --bind 127.0.0.1 --directory ..',
    url: baseURL
  }
});
