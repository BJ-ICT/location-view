# Location Viewer

A web application to display and manage locations from MongoDB Atlas on Google Maps.

## Features

- Interactive Google Maps integration
- Add new locations with coordinates
- View all locations from MongoDB Atlas
- Responsive design
- Real-time location updates

## Prerequisites

- Node.js (v14 or higher)
- MongoDB Atlas account
- Google Maps API key

## Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Environment Configuration

Create a `.env` file in the root directory with the following variables:

```env
# MongoDB Atlas Connection String
MONGODB_URI=mongodb+srv://your_username:your_password@your_cluster.mongodb.net/your_database?retryWrites=true&w=majority

# Google Maps API Key
GOOGLE_MAPS_API_KEY=your_google_maps_api_key_here

# Server Port (optional)
PORT=3000
```

#### Getting MongoDB Atlas Connection String:
1. Go to [MongoDB Atlas](https://cloud.mongodb.com/)
2. Create/select your cluster
3. Click "Connect"
4. Choose "Connect your application"
5. Copy the connection string and replace `<password>` with your actual password

#### Getting Google Maps API Key:
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing one
3. Enable Maps JavaScript API
4. Create credentials (API Key)
5. Restrict the API key to your domain for security

### 3. Run the Application

```bash
# Development mode with auto-reload
npm run dev

# Production mode
npm start
```

The application will be available at `http://localhost:3000`

## API Endpoints

- `GET /api/locations` - Get all locations
- `POST /api/locations` - Add new location
- `GET /api/config` - Get configuration (Google Maps API key)
- `GET /api/health` - Health check endpoint

## Troubleshooting

### Common Issues:

1. **"MONGODB_URI environment variable is not set"**
   - Make sure you have a `.env` file in the root directory
   - Check that the connection string is correct

2. **"Failed to connect to MongoDB Atlas"**
   - Verify your MongoDB Atlas connection string
   - Check if your IP address is whitelisted in MongoDB Atlas
   - Ensure your username and password are correct

3. **"Google Maps API key is not configured"**
   - Add your Google Maps API key to the `.env` file
   - Make sure the API key is valid and has Maps JavaScript API enabled

4. **"Invalid coordinates"**
   - Latitude must be between -90 and 90 degrees
   - Longitude must be between -180 and 180 degrees
   - Use decimal format (e.g., 40.7128, not 40°42'46"N)

### Health Check

Visit `/api/health` to check the status of your application and database connection.

## Data Structure

Locations are stored in MongoDB with the following structure:

```json
{
  "_id": "ObjectId",
  "name": "Location Name",
  "coordinates": {
    "latitude": 40.7128,
    "longitude": -74.0060
  },
  "description": "Location description",
  "createdAt": "2024-01-01T00:00:00.000Z"
}
```

## Security Notes

- The application currently has CORS enabled for all origins
- No authentication is implemented
- Consider implementing rate limiting for production use
- Restrict your Google Maps API key to specific domains

## Development

- `npm run dev` - Start with nodemon for development
- `npm start` - Start production server
- Check console logs for detailed error information
