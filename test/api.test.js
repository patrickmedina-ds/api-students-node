import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createApp } from '../src/app.js';
import { createDatabase } from '../src/database.js';

let baseUrl;
let database;
let server;

before(async () => {
  database = createDatabase(':memory:');
  server = createApp(database).listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;
});

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
  database.close();
});

test('flujo CRUD completo de estudiantes', async () => {
  const healthResponse = await fetch(`${baseUrl}/health`);
  assert.equal(healthResponse.status, 200);
  assert.deepEqual(await healthResponse.json(), { status: 'ok' });

  const createResponse = await fetch(`${baseUrl}/api/students`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      firstname: 'Ana',
      lastname: 'Torres',
      gender: 'femenino',
      age: 21,
    }),
  });
  assert.equal(createResponse.status, 201);
  const created = (await createResponse.json()).data;
  assert.equal(created.id, 1);
  assert.equal(created.firstname, 'Ana');

  const listResponse = await fetch(`${baseUrl}/api/students`);
  assert.equal(listResponse.status, 200);
  assert.equal((await listResponse.json()).data.length, 1);

  const getResponse = await fetch(`${baseUrl}/api/students/${created.id}`);
  assert.equal(getResponse.status, 200);
  assert.equal((await getResponse.json()).data.lastname, 'Torres');

  const updateResponse = await fetch(`${baseUrl}/api/students/${created.id}`, {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      firstname: 'Ana María',
      lastname: 'Torres',
      gender: 'femenino',
      age: 22,
    }),
  });
  assert.equal(updateResponse.status, 200);
  assert.equal((await updateResponse.json()).data.age, 22);

  const deleteResponse = await fetch(`${baseUrl}/api/students/${created.id}`, {
    method: 'DELETE',
  });
  assert.equal(deleteResponse.status, 204);

  const missingResponse = await fetch(`${baseUrl}/api/students/${created.id}`);
  assert.equal(missingResponse.status, 404);
});

test('rechaza cuerpos y parámetros inválidos', async () => {
  const invalidStudentResponse = await fetch(`${baseUrl}/api/students`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ firstname: '', lastname: 'Pérez', gender: 'masculino', age: 200 }),
  });
  assert.equal(invalidStudentResponse.status, 400);
  const invalidStudent = await invalidStudentResponse.json();
  assert.equal(invalidStudent.error, 'Datos inválidos');
  assert.ok(invalidStudent.details.length >= 2);

  const invalidIdResponse = await fetch(`${baseUrl}/api/students/abc`);
  assert.equal(invalidIdResponse.status, 400);

  const invalidJsonResponse = await fetch(`${baseUrl}/api/students`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: '{',
  });
  assert.equal(invalidJsonResponse.status, 400);
  assert.deepEqual(await invalidJsonResponse.json(), { error: 'El cuerpo JSON no es válido' });
});
