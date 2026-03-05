import sqlite3 from 'sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';
import { getDatabase, dbRun, dbAll, closeDatabase, createTables } from './database.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.join(__dirname, '..', 'skypulse.db');

// Sample cities with approximate coordinates
const CITIES = [
  ['40.71,-74.01', 'New York'],
  ['34.05,-118.24', 'Los Angeles'],
  ['41.88,-87.63', 'Chicago'],
  ['29.76,-95.37', 'Houston'],
  ['33.45,-112.07', 'Phoenix'],
  ['47.61,-122.33', 'Seattle'],
  ['51.51,-0.13', 'London'],
  ['48.86,2.35', 'Paris'],
  ['35.68,139.69', 'Tokyo'],
  ['-33.87,151.21', 'Sydney'],
];

const PREFERENCE_TYPES = [
  'activity_type',
  'notification_enabled',
  'temperature_unit',
  'wind_sensitivity',
  'air_quality_threshold',
  'preferred_time',
  'weekly_goal',
];

const ACTIVITY_VALUES = ['running', 'cycling', 'hiking', 'walking', 'swimming', 'tennis', 'golf', 'yoga'];
const BOOL_VALUES = ['true', 'false'];
const TEMP_UNITS = ['celsius', 'fahrenheit'];
const SENSITIVITY_VALUES = ['low', 'medium', 'high'];
const TIME_VALUES = ['morning', 'afternoon', 'evening', 'any'];

/**
 * Get random value for preference type
 */
function getRandomValue(prefType: string): string {
  switch (prefType) {
    case 'activity_type':
      return ACTIVITY_VALUES[Math.floor(Math.random() * ACTIVITY_VALUES.length)];
    case 'notification_enabled':
      return BOOL_VALUES[Math.floor(Math.random() * BOOL_VALUES.length)];
    case 'temperature_unit':
      return TEMP_UNITS[Math.floor(Math.random() * TEMP_UNITS.length)];
    case 'wind_sensitivity':
      return SENSITIVITY_VALUES[Math.floor(Math.random() * SENSITIVITY_VALUES.length)];
    case 'air_quality_threshold':
      return String(Math.floor(Math.random() * (100 - 15 + 1)) + 15);
    case 'preferred_time':
      return TIME_VALUES[Math.floor(Math.random() * TIME_VALUES.length)];
    case 'weekly_goal':
      return String(Math.floor(Math.random() * (7 - 1 + 1)) + 1);
    default:
      return 'unknown';
  }
}

/**
 * Generate location variations around a base point
 */
function generateLocationVariations(baseLat: number, baseLon: number, count: number = 10): string[] {
  const locations: string[] = [];
  for (let i = 0; i < count; i++) {
    const latOffset = (Math.random() - 0.5) * 1;
    const lonOffset = (Math.random() - 0.5) * 1;
    const lat = baseLat + latOffset;
    const lon = baseLon + lonOffset;
    locations.push(`${lat.toFixed(2)},${lon.toFixed(2)}`);
  }
  return locations;
}

/**
 * Main seed function
 */
async function main(): Promise<void> {
  try {
    console.log('Connecting to database...');
    const db = await getDatabase();

    console.log('Creating tables...');
    await createTables(db);

    // Clear existing data
    await dbRun(db, 'DELETE FROM user_preferences');

    console.log('Generating user preference records...');
    const records: [string, string, string, string][] = [];
    let recordCount = 0;

    // Generate records for each city
    for (const [cityCoords, cityName] of CITIES) {
      const [baseLat, baseLon] = cityCoords.split(',').map(Number);

      // Generate location variations for each city
      const locations = generateLocationVariations(baseLat, baseLon, 10);

      for (const locationId of locations) {
        // Generate 5-10 user preferences per location
        const numUsers = Math.floor(Math.random() * (10 - 5 + 1)) + 5;

        for (let userNum = 0; userNum < numUsers; userNum++) {
          const userId = `user_${recordCount}_${userNum}`;

          // Each user has 2-4 preferences
          const numPrefs = Math.floor(Math.random() * (4 - 2 + 1)) + 2;

          // Randomly select preferences (without duplicates)
          const selectedPrefs: string[] = [];
          const prefTypesCopy = [...PREFERENCE_TYPES];
          for (let i = 0; i < numPrefs; i++) {
            const idx = Math.floor(Math.random() * prefTypesCopy.length);
            selectedPrefs.push(prefTypesCopy[idx]);
            prefTypesCopy.splice(idx, 1);
          }

          // Add records for each preference
          for (const prefType of selectedPrefs) {
            const prefValue = getRandomValue(prefType);
            records.push([userId, locationId, prefType, prefValue]);
          }
        }

        recordCount++;
      }
    }

    // Insert all records in batches to avoid too many query placeholders
    console.log(`Inserting ${records.length} records...`);
    const batchSize = 100;
    for (let i = 0; i < records.length; i += batchSize) {
      const batch = records.slice(i, Math.min(i + batchSize, records.length));
      const sql = `
        INSERT INTO user_preferences
        (user_id, location_id, preference_type, preference_value)
        VALUES (?, ?, ?, ?)
      `;

      for (const record of batch) {
        await dbRun(db, sql, record);
      }

      console.log(`  Progress: ${Math.min(i + batchSize, records.length)}/${records.length}`);
    }

    // Get total count
    const countResult = await dbAll<{ count: number }>(db, 'SELECT COUNT(*) as count FROM user_preferences');
    const totalRecords = countResult[0]?.count || 0;

    console.log(`✅ Created ${totalRecords} records in ${DB_PATH}`);

    await closeDatabase(db);
  } catch (error) {
    console.error('❌ Error seeding database:', error);
    process.exit(1);
  }
}

// Run the seed function
main();
