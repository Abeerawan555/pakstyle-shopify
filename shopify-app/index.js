const express = require('express');
const path = require('node:path');
const { config } = require('dotenv');
const { readConfig, protectLocalAdmin } = require('./security');
const { createAdminClient, AdminError } = require('./lib/admin');
const dashboard = require('./routes/dashboard');
const products = require('./routes/products');
const discounts = require('./routes/discounts');

function createApp(env, request) {
  const settings = readConfig(env);
  const admin = createAdminClient(settings, request);
  const app = express();
  app.disable('x-powered-by');
  app.set('port', settings.port);

  // Gate everything, including HTML, static files, and future routes.
  app.use(protectLocalAdmin(settings));
  app.use(express.json({ limit: '16kb' }));
  app.use('/public', express.static(path.join(__dirname, 'public')));
  app.use('/api/dashboard', dashboard(admin));
  app.use('/api/products', products(admin));
  app.use('/api/discounts', discounts(admin));

  for (const page of ['dashboard', 'products', 'discounts']) {
    const paths = ['/' + page, '/' + page + '.html'];
    if (page === 'dashboard') paths.push('/');
    app.get(paths, (req, res) => res.sendFile(path.join(__dirname, 'views', page + '.html')));
  }
  app.use((req, res) => res.status(404).json({ error: 'Not found.' }));
  app.use((error, req, res, next) => {
    if (res.headersSent) return res.end();
    if (error.type === 'entity.too.large') return res.status(413).json({ error: 'Request too large.' });
    if (error.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON.' });
    if (error instanceof AdminError) return res.status(error.status).json({ error: error.message });
    res.status(502).json({ error: 'The admin request could not be completed.' });
  });
  return app;
}

if (require.main === module) {
  config({ path: path.join(__dirname, '.env') });
  try {
    const app = createApp(process.env);
    app.listen(app.get('port'), '127.0.0.1', () => {
      console.log('PakStyle admin listening on loopback only.');
    }).on('error', () => {
      console.error('Unable to start the local admin listener.');
      process.exitCode = 1;
    });
  } catch {
    console.error('Invalid local admin configuration. Check shopify-app/.env against .env.example.');
    process.exitCode = 1;
  }
}

module.exports = { createApp };
