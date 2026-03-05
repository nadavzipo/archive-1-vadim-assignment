import sqlite3 from 'sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.join(__dirname, '..', 'skypulse.db');

/**
 * Initialize database connection
 */
export function getDatabase(): Promise<sqlite3.Database> {
  return new Promise((resolve, reject) => {
    const db = new sqlite3.Database(DB_PATH, (err) => {
      if (err) {
        reject(err);
      } else {
        resolve(db);
      }
    });
  });
}

/**
 * Execute a query that returns rows
 */
export function dbAll<T>(
  db: sqlite3.Database,
  sql: string,
  params: any[] = []
): Promise<T[]> {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) {
        reject(err);
      } else {
        resolve((rows as T[]) || []);
      }
    });
  });
}

/**
 * Execute a query that returns a single row
 */
export function dbGet<T>(
  db: sqlite3.Database,
  sql: string,
  params: any[] = []
): Promise<T | undefined> {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) {
        reject(err);
      } else {
        resolve(row as T | undefined);
      }
    });
  });
}

/**
 * Execute a query that modifies data
 */
export function dbRun(
  db: sqlite3.Database,
  sql: string,
  params: any[] = []
): Promise<void> {
  return new Promise((resolve, reject) => {
    db.run(sql, params, (err) => {
      if (err) {
        reject(err);
      } else {
        resolve();
      }
    });
  });
}

/**
 * Close database connection
 */
export function closeDatabase(db: sqlite3.Database): Promise<void> {
  return new Promise((resolve, reject) => {
    db.close((err) => {
      if (err) {
        reject(err);
      } else {
        resolve();
      }
    });
  });
}

/**
 * Create tables in database
 */
export async function createTables(db: sqlite3.Database): Promise<void> {
  const createTableSQL = `
    CREATE TABLE IF NOT EXISTS user_preferences (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT NOT NULL,
      location_id TEXT NOT NULL,
      preference_type TEXT NOT NULL,
      preference_value TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `;

  await dbRun(db, createTableSQL);
}

/**
 * Get preferences for a location
 */
export async function getPreferences(
  db: sqlite3.Database,
  locationId: string
): Promise<Array<{ preference_type: string; preference_value: string }>> {
  const sql = `
    SELECT preference_type, preference_value
    FROM user_preferences
    WHERE location_id = ?
    LIMIT 100
  `;
  return dbAll(db, sql, [locationId]);
}

/**
 * Get all unique locations
 */
export async function getAllLocations(db: sqlite3.Database): Promise<string[]> {
  const sql = `
    SELECT DISTINCT location_id
    FROM user_preferences
    LIMIT 100
  `;
  const rows = await dbAll<{ location_id: string }>(db, sql);
  return rows.map((row) => row.location_id);
}
