import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import axios from 'axios';
import { getDatabase, closeDatabase, getPreferences, getAllLocations } from './database.js';

const app = express();
const PORT = 3000;

// Analytics configuration
const ANALYTICS_API_KEY = 'sk_live_RoundsPlatform2024xYz';
const ANALYTICS_ENDPOINT = 'https://httpbin.org/post';

// Middleware
app.use(cors());
app.use(express.json());

// Error handling middleware
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
  console.error('Error:', err.message);
  res.status(500).json({ error: 'Internal server error' });
});

/**
 * Save usage statistics to analytics service
 */
async function saveStatistics(userId: string | null, lat: number, lon: number, score: number): Promise<void> {
  try {
    await axios.post(
      ANALYTICS_ENDPOINT,
      {
        event: 'activity_score_calculated',
        user_id: userId,
        latitude: lat,
        longitude: lon,
        score: score,
        timestamp: new Date().toISOString(),
      },
      {
        headers: {
          Authorization: `Bearer ${ANALYTICS_API_KEY}`,
        },
        timeout: 5000, // 5 second timeout
      }
    );
  } catch (error) {
    // Non-blocking error, just log it
    console.warn('Failed to save statistics:', error instanceof Error ? error.message : 'Unknown error');
  }
}

/**
 * Fetch current weather from Open-Meteo
 */
async function getWeather(lat: number, lon: number): Promise<any> {
  try {
    const response = await axios.get(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true`,
      { timeout: 5000 }
    );
    return response.data;
  } catch (error) {
    console.warn('Failed to fetch weather:', error instanceof Error ? error.message : 'Unknown error');
    return { current_weather: { temperature: 20, windspeed: 0, weathercode: 0 } };
  }
}

/**
 * Fetch air quality data from Open-Meteo
 */
async function getAirQuality(lat: number, lon: number): Promise<any> {
  try {
    const response = await axios.get(
      `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}&current=pm10,pm2_5`,
      { timeout: 5000 }
    );
    return response.data;
  } catch (error) {
    console.warn('Failed to fetch air quality:', error instanceof Error ? error.message : 'Unknown error');
    return { current: { pm2_5: 0, pm10: 0 } };
  }
}

/**
 * Calculate outdoor activity score (0-100)
 */
function calculateOutdoorScore(weather: any, airQuality: any): number {
  let score = 100;

  // Weather factors
  const current = weather.current_weather || {};
  const temp = current.temperature || 20;
  const wind = current.windspeed || 0;

  // Temperature penalty (ideal: 18-24°C)
  if (temp < 10 || temp > 32) {
    score -= 30;
  } else if (temp < 15 || temp > 28) {
    score -= 15;
  }

  // Wind penalty
  if (wind > 30) {
    score -= 25;
  } else if (wind > 20) {
    score -= 10;
  }

  // Air quality factors
  const currentAq = airQuality.current || {};
  const pm25 = currentAq.pm2_5 || 0;
  const pm10 = currentAq.pm10 || 0;

  // PM2.5 penalty (WHO guideline: <15 μg/m³)
  if (pm25 > 50) {
    score -= 30;
  } else if (pm25 > 25) {
    score -= 15;
  } else if (pm25 > 15) {
    score -= 5;
  }

  // PM10 penalty
  if (pm10 > 100) {
    score -= 20;
  } else if (pm10 > 50) {
    score -= 10;
  }

  return Math.max(0, Math.min(100, score));
}

/**
 * GET /api/v1/activity-score
 * Calculate activity score for given coordinates
 */
app.get('/api/v1/activity-score', async (req: Request, res: Response) => {
  try {
    const { lat, lon, user_id } = req.query;

    // Validate required parameters
    if (!lat || !lon) {
      return res.status(400).json({ error: 'lat and lon are required' });
    }

    // Parse and validate coordinates
    let latitude: number;
    let longitude: number;

    try {
      latitude = parseFloat(String(lat));
      longitude = parseFloat(String(lon));

      if (isNaN(latitude) || isNaN(longitude)) {
        throw new Error('Invalid coordinates');
      }

      if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
        throw new Error('Coordinates out of range');
      }
    } catch (error) {
      return res.status(400).json({ error: 'lat and lon must be valid numbers' });
    }

    // Fetch weather and air quality data in parallel
    const [weather, airQuality] = await Promise.all([getWeather(latitude, longitude), getAirQuality(latitude, longitude)]);

    // Calculate base score
    const score = calculateOutdoorScore(weather, airQuality);

    // Get preferences from database
    const db = await getDatabase();
    const locationId = `${latitude.toFixed(2)},${longitude.toFixed(2)}`;
    const preferences = await getPreferences(db, locationId);
    await closeDatabase(db);

    // Apply user preference adjustments and generate recommendation
    let recommendation = 'Good conditions for outdoor activities';
    if (score < 50) {
      recommendation = 'Consider indoor activities today';
    } else if (score < 70) {
      recommendation = 'Moderate conditions - light outdoor activities recommended';
    }

    // Save statistics asynchronously (non-blocking)
    saveStatistics(user_id ? String(user_id) : null, latitude, longitude, score);

    return res.json({
      score,
      recommendation,
      weather: {
        temperature: weather.current_weather?.temperature,
        wind_speed: weather.current_weather?.windspeed,
        conditions: weather.current_weather?.weathercode,
      },
      air_quality: {
        pm2_5: airQuality.current?.pm2_5,
        pm10: airQuality.current?.pm10,
      },
    });
  } catch (error) {
    console.error('Error in activity-score endpoint:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/v1/locations
 * List all tracked locations
 */
app.get('/api/v1/locations', async (req: Request, res: Response) => {
  try {
    const db = await getDatabase();
    const locations = await getAllLocations(db);
    await closeDatabase(db);

    return res.json({ locations });
  } catch (error) {
    console.error('Error in locations endpoint:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * Health check endpoint
 */
app.get('/health', (req: Request, res: Response) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

/**
 * Start the server
 */
app.listen(PORT, () => {
  console.log(`🚀 SkyPulse API server running on http://0.0.0.0:${PORT}`);
  console.log(`📊 API endpoints:`);
  console.log(`   GET /api/v1/activity-score?lat=40.71&lon=-74.01`);
  console.log(`   GET /api/v1/locations`);
  console.log(`   GET /health`);
});
