# SkyPulse Backend - Node.js Implementation

This is a Node.js/TypeScript rewrite of the original Python Flask SkyPulse backend.

## Project Structure

```
├── src/
│   ├── index.ts      - Main Express application and API endpoints
│   ├── database.ts   - SQLite database utilities
│   └── seed.ts       - Database seeding script
├── dist/             - Compiled JavaScript output
├── package.json      - npm dependencies and scripts
├── tsconfig.json     - TypeScript configuration
└── skypulse.db       - SQLite database (created at runtime)
```

## Installation

### Prerequisites
- Node.js 18.0.0 or higher
- npm or yarn

### Install Dependencies

```bash
npm install
```

This will install:
- **express** - Web framework
- **sqlite3** - SQLite database driver
- **cors** - Cross-origin resource sharing
- **dotenv** - Environment variable management
- **axios** - HTTP client for external APIs
- **typescript** - TypeScript compiler
- **ts-node** - TypeScript execution for Node.js

## Running the Application

### Development Mode (with TypeScript)

```bash
# 1. Seed the database (creates sample data)
npm run seed

# 2. Start the server in development mode
npm run dev
```

### Production Mode (compiled JavaScript)

```bash
# 1. Compile TypeScript to JavaScript
npm run build

# 2. Seed the database
npm run seed

# 3. Start the server
npm start
```

The server will start on `http://localhost:3000`

## API Endpoints

### 1. GET /api/v1/activity-score
Calculate outdoor activity score for given coordinates.

**Query Parameters:**
- `lat` (required, number) - Latitude (-90 to 90)
- `lon` (required, number) - Longitude (-180 to 180)
- `user_id` (optional, string) - User identifier for analytics

**Example:**
```bash
curl "http://localhost:3000/api/v1/activity-score?lat=40.71&lon=-74.01"
```

**Success Response (200):**
```json
{
  "score": 75,
  "recommendation": "Good conditions for outdoor activities",
  "weather": {
    "temperature": 22,
    "wind_speed": 15,
    "conditions": 2
  },
  "air_quality": {
    "pm2_5": 12,
    "pm10": 35
  }
}
```

**Error Response (400):**
```json
{
  "error": "lat and lon are required"
}
```

### 2. GET /api/v1/locations
List all tracked locations in the database.

**Example:**
```bash
curl "http://localhost:3000/api/v1/locations"
```

**Response (200):**
```json
{
  "locations": [
    "40.71,-74.01",
    "34.05,-118.24",
    "41.88,-87.63",
    ...
  ]
}
```

### 3. GET /health
Health check endpoint.

**Example:**
```bash
curl "http://localhost:3000/health"
```

**Response (200):**
```json
{
  "status": "ok",
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

## Database

The application uses SQLite with a single table:

### user_preferences Table

```sql
CREATE TABLE user_preferences (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL,
  location_id TEXT NOT NULL,
  preference_type TEXT NOT NULL,
  preference_value TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
)
```

**Sample Data:**
The seed script generates:
- 10 major cities worldwide
- 10 location variations per city (different coordinates)
- 5-10 users per location
- 2-4 preferences per user

**Preference Types:**
- activity_type (e.g., "running", "cycling", "hiking")
- notification_enabled (e.g., "true", "false")
- temperature_unit (e.g., "celsius", "fahrenheit")
- wind_sensitivity (e.g., "low", "medium", "high")
- air_quality_threshold (e.g., "25", "50")
- preferred_time (e.g., "morning", "afternoon")
- weekly_goal (e.g., "3", "5")

## External APIs Used

### 1. Open-Meteo Weather API
- **Endpoint:** https://api.open-meteo.com/v1/forecast
- **Purpose:** Get current weather (temperature, wind speed)
- **No authentication required**

### 2. Open-Meteo Air Quality API
- **Endpoint:** https://air-quality-api.open-meteo.com/v1/air-quality
- **Purpose:** Get current air quality (PM2.5, PM10)
- **No authentication required**

### 3. Analytics API (HTTPBin)
- **Endpoint:** https://httpbin.org/post
- **Purpose:** Log activity score calculations
- **Uses API Key:** sk_live_RoundsPlatform2024xYz

## Scoring Algorithm

The activity score (0-100) is calculated based on:

### Weather Factors
- **Temperature**: Ideal range 18-24°C
  - Outside 10-32°C: -30 points
  - Outside 15-28°C: -15 points
- **Wind Speed**:
  - Above 30 km/h: -25 points
  - Above 20 km/h: -10 points

### Air Quality Factors
- **PM2.5**: WHO guideline < 15 μg/m³
  - Above 50: -30 points
  - Above 25: -15 points
  - Above 15: -5 points
- **PM10**:
  - Above 100: -20 points
  - Above 50: -10 points

### Recommendation
- Score < 50: "Consider indoor activities today"
- Score < 70: "Moderate conditions - light outdoor activities recommended"
- Score ≥ 70: "Good conditions for outdoor activities"

## Development Notes

### Key Improvements Over Python Version

1. **Type Safety**: Full TypeScript support prevents runtime type errors
2. **Async/Await**: Modern async pattern instead of callbacks
3. **Error Handling**: Centralized error handling middleware
4. **Performance**: Non-blocking async operations throughout
5. **API Resilience**: Timeout and fallback values for external APIs
6. **Structured Logging**: Better error tracking and debugging

### Environment Variables

Copy `.env.example` to `.env` and customize:
```bash
cp .env.example .env
```

Available variables:
- `NODE_ENV` - Application environment (development/production)
- `PORT` - Server port (default: 3000)
- `DEBUG` - Enable debug logging (default: false)

## Troubleshooting

### "Cannot find module 'sqlite3'"
```bash
npm install
npm install --build-from-source sqlite3
```

### "Address already in use"
The port 3000 is already in use. Either:
- Kill the process using the port
- Change the PORT environment variable

### "Database locked"
Multiple processes are accessing the database. Close other connections and try again.

### External API timeouts
The application has 5-second timeouts for external APIs. If they fail, the application uses sensible defaults and continues functioning.

## Testing

To test the API manually:

```bash
# Test activity score endpoint
curl "http://localhost:3000/api/v1/activity-score?lat=40.71&lon=-74.01"

# Test with multiple coordinates
curl "http://localhost:3000/api/v1/activity-score?lat=51.51&lon=-0.13"
curl "http://localhost:3000/api/v1/activity-score?lat=48.86&lon=2.35"

# Test locations endpoint
curl "http://localhost:3000/api/v1/locations"

# Test health check
curl "http://localhost:3000/health"

# Test with user_id
curl "http://localhost:3000/api/v1/activity-score?lat=40.71&lon=-74.01&user_id=user_123"

# Test error handling (missing parameters)
curl "http://localhost:3000/api/v1/activity-score"
```

## Scripts Reference

```bash
npm run dev      # Run in development mode
npm run start    # Run compiled version
npm run build    # Compile TypeScript to JavaScript
npm run seed     # Seed the database with sample data
npm test         # Run tests (not yet implemented)
```

## Comparison with Original Python Code

| Feature | Python (Flask) | Node.js (Express) |
|---------|----------------|-------------------|
| Language | Python 3.10+ | Node.js 18+ + TypeScript |
| Framework | Flask | Express |
| Database | SQLite3 | sqlite3 npm package |
| HTTP Client | requests | axios |
| Type Checking | None | TypeScript |
| Async Pattern | sync/threading | async/await |
| Error Handling | try/except | try/catch |
| Port | 3000 | 3000 |

Both implementations provide identical API contract and functionality.
