import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Database from 'better-sqlite3';

const moduleDirectory = path.dirname(fileURLToPath(import.meta.url));
const defaultDatabasePath = path.resolve(moduleDirectory, '../data/students.db');

export function createDatabase(databasePath = process.env.DATABASE_PATH || defaultDatabasePath) {
  if (databasePath !== ':memory:') {
    fs.mkdirSync(path.dirname(databasePath), { recursive: true });
  }

  const database = new Database(databasePath);
  database.pragma('journal_mode = WAL');
  database.pragma('foreign_keys = ON');

  database.exec(`
    CREATE TABLE IF NOT EXISTS students (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      firstname TEXT NOT NULL CHECK (length(trim(firstname)) BETWEEN 1 AND 80),
      lastname TEXT NOT NULL CHECK (length(trim(lastname)) BETWEEN 1 AND 80),
      gender TEXT NOT NULL CHECK (length(trim(gender)) BETWEEN 1 AND 40),
      age INTEGER CHECK (age IS NULL OR age BETWEEN 0 AND 130),
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) STRICT;
  `);

  return database;
}
