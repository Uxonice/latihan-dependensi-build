const express = require('express');
const pkg = require('../package.json');

function createApp() {
  const app = express();
  const appName = process.env.APP_NAME || pkg.name;

  app.get('/', (_req, res) => {
    res.status(200).json({
      app: appName,
      version: pkg.version,
      message: 'Standar Pengelolaan Dependensi dan Reproducible Build aktif',
    });
  });

  app.get('/health', (_req, res) => {
    res.status(200).json({
      status: 'ok',
      app: appName,
      version: pkg.version,
    });
  });

  app.use((_req, res) => {
    res.status(404).json({ error: 'Endpoint tidak ditemukan' });
  });

  return app;
}

module.exports = { createApp };
