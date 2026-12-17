const assert = require('node:assert/strict');
const { describe, it, before, after } = require('node:test');
const { createApp } = require('../src/app');

describe('Express Application & Dependency Build Verification', () => {
  let server;
  let baseUrl;

  before(async () => {
    const app = createApp();
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  });

  it('GET / mengembalikan status 200 dengan metadata aplikasi', async () => {
    const res = await fetch(`${baseUrl}/`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.app, 'latihan-dependensi-build');
    assert.equal(body.version, '1.0.0');
  });

  it('GET /health mengembalikan status ok', async () => {
    const res = await fetch(`${baseUrl}/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.status, 'ok');
    assert.equal(body.version, '1.0.0');
  });

  it('GET /tidak-ada mengembalikan status 404', async () => {
    const res = await fetch(`${baseUrl}/tidak-ada`);
    assert.equal(res.status, 404);
    const body = await res.json();
    assert.equal(body.error, 'Endpoint tidak ditemukan');
  });
});
