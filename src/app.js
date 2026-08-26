import express from 'express';

const STUDENT_FIELDS = ['firstname', 'lastname', 'gender', 'age'];

function parseStudent(body) {
  const errors = [];
  const student = {};

  for (const field of ['firstname', 'lastname', 'gender']) {
    if (typeof body?.[field] !== 'string' || body[field].trim() === '') {
      errors.push(`${field} es obligatorio y debe ser texto`);
    } else {
      student[field] = body[field].trim();
      const limit = field === 'gender' ? 40 : 80;
      if (student[field].length > limit) {
        errors.push(`${field} no puede superar ${limit} caracteres`);
      }
    }
  }

  if (body?.age === undefined || body.age === null || body.age === '') {
    student.age = null;
  } else if (!Number.isInteger(body.age) || body.age < 0 || body.age > 130) {
    errors.push('age debe ser un número entero entre 0 y 130');
  } else {
    student.age = body.age;
  }

  const unknownFields = Object.keys(body ?? {}).filter((field) => !STUDENT_FIELDS.includes(field));
  if (unknownFields.length > 0) {
    errors.push(`campos no permitidos: ${unknownFields.join(', ')}`);
  }

  return { student, errors };
}

function parseId(rawId) {
  if (!/^\d+$/.test(rawId)) return null;
  const id = Number(rawId);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

export function createApp(database) {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));

  const listStudents = database.prepare(`
    SELECT id, firstname, lastname, gender, age, created_at, updated_at
    FROM students
    ORDER BY id
  `);
  const findStudent = database.prepare(`
    SELECT id, firstname, lastname, gender, age, created_at, updated_at
    FROM students
    WHERE id = ?
  `);
  const insertStudent = database.prepare(`
    INSERT INTO students (firstname, lastname, gender, age)
    VALUES (@firstname, @lastname, @gender, @age)
  `);
  const updateStudent = database.prepare(`
    UPDATE students
    SET firstname = @firstname,
        lastname = @lastname,
        gender = @gender,
        age = @age,
        updated_at = CURRENT_TIMESTAMP
    WHERE id = @id
  `);
  const deleteStudent = database.prepare('DELETE FROM students WHERE id = ?');

  app.get('/', (_request, response) => {
    response.json({
      name: 'API Students',
      status: 'ok',
      endpoints: '/api/students',
    });
  });

  app.get('/health', (_request, response) => {
    const databaseStatus = database.prepare('SELECT 1 AS ok').get();
    response.json({ status: databaseStatus.ok === 1 ? 'ok' : 'error' });
  });

  app.get('/api/students', (_request, response) => {
    response.json({ data: listStudents.all() });
  });

  app.get('/api/students/:id', (request, response) => {
    const id = parseId(request.params.id);
    if (id === null) {
      return response.status(400).json({ error: 'El id debe ser un entero positivo' });
    }

    const student = findStudent.get(id);
    if (!student) {
      return response.status(404).json({ error: 'Estudiante no encontrado' });
    }

    return response.json({ data: student });
  });

  app.post('/api/students', (request, response) => {
    const { student, errors } = parseStudent(request.body);
    if (errors.length > 0) {
      return response.status(400).json({ error: 'Datos inválidos', details: errors });
    }

    const result = insertStudent.run(student);
    const createdStudent = findStudent.get(result.lastInsertRowid);

    return response
      .status(201)
      .location(`/api/students/${createdStudent.id}`)
      .json({ data: createdStudent });
  });

  app.put('/api/students/:id', (request, response) => {
    const id = parseId(request.params.id);
    if (id === null) {
      return response.status(400).json({ error: 'El id debe ser un entero positivo' });
    }

    const { student, errors } = parseStudent(request.body);
    if (errors.length > 0) {
      return response.status(400).json({ error: 'Datos inválidos', details: errors });
    }

    const result = updateStudent.run({ id, ...student });
    if (result.changes === 0) {
      return response.status(404).json({ error: 'Estudiante no encontrado' });
    }

    return response.json({ data: findStudent.get(id) });
  });

  app.delete('/api/students/:id', (request, response) => {
    const id = parseId(request.params.id);
    if (id === null) {
      return response.status(400).json({ error: 'El id debe ser un entero positivo' });
    }

    const result = deleteStudent.run(id);
    if (result.changes === 0) {
      return response.status(404).json({ error: 'Estudiante no encontrado' });
    }

    return response.status(204).end();
  });

  app.use((request, response) => {
    response.status(404).json({ error: `Ruta no encontrada: ${request.method} ${request.path}` });
  });

  app.use((error, _request, response, _next) => {
    if (error instanceof SyntaxError && error.status === 400 && 'body' in error) {
      return response.status(400).json({ error: 'El cuerpo JSON no es válido' });
    }

    console.error(error);
    return response.status(500).json({ error: 'Error interno del servidor' });
  });

  return app;
}
