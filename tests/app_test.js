
const request = require('supertest');
const app = require('../index.js');

test('homepage loads', async () => {
  const res = await request(app).get('/');
  expect(res.status).toBe(200);
  expect(res.text).toContain('BEINOMUGISHA');
});
