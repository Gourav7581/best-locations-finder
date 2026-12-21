# ExplorePlace — Discover the Best of India

<div align="center">
  <img src="bestlocationfinder/public/assets/image.png" alt="ExplorePlace scenic travel experience" width="100%" />

  <br />

  **A full-stack travel discovery platform for finding attractions, stays, cafés, and restaurants across Indian cities.**

  <br />

  ![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=white)
  ![Node.js](https://img.shields.io/badge/Node.js-Express-339933?style=for-the-badge&logo=node.js&logoColor=white)
  ![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?style=for-the-badge&logo=mongodb&logoColor=white)
  ![OpenStreetMap](https://img.shields.io/badge/Data-OpenStreetMap-7EBC6F?style=for-the-badge&logo=openstreetmap&logoColor=white)
</div>

## Overview

ExplorePlace makes travel research simpler by bringing the most useful parts of city discovery into one responsive experience. Select an Indian state, search for a city, and instantly explore nearby tourist attractions, hotels, cafés, and restaurants.

The application combines live geographic data with a modern card-based interface, dedicated detail pages, Google Maps directions, resilient API fallbacks, and session-aware navigation.

## Highlights

- **Live 3D relief map of India**: more than 2,000 instanced hexagonal columns, drawn with Three.js. Pick a city and the camera flies there along a route arc.
- **City discovery**: search cities in every state and union territory, or tap one on the map.
- **Real, location-checked photos**: images come from Wikipedia and Wikimedia Commons, and an article found by name is used only if it sits at the same spot.
- **Useful ranking**: documented sights come first instead of raw map order.
- **Resilient data**: three OpenStreetMap servers are tried in turn, with Photon as the backup.
- **Place pages**: summary, opening hours, contact details and a map for each place.
- **Light and accessible**: the 3D code loads separately, pauses off screen, lowers its resolution on slow devices and respects reduced-motion settings.

## How It Works

```mermaid
flowchart LR
    A[Choose an Indian state] --> B[Search for a city]
    B --> C[GeoNames resolves coordinates]
    C --> D[Overpass queries OpenStreetMap]
    D --> E[Backend normalizes and groups results]
    E --> F[React renders Places, Hotels, and Cafés]
    F --> G[Open detail page]
    G --> H[View location in Google Maps]
```

GeoNames handles city autocomplete and coordinates. The backend then queries OpenStreetMap through the Overpass API, normalizes inconsistent community data, removes duplicate results, classifies each location, and returns presentation-ready JSON to the React client.

> **Live site:** the frontend now calls GeoNames and OpenStreetMap directly from `bestlocationfinder/src/services/placesService.js`, so only `bestlocationfinder/` needs to be deployed. Photon is used as a backup when Overpass is unavailable. The `backend/` folder and the admin pages are kept for future work and are not part of the live site.

## Technology Stack

| Layer | Technologies |
| --- | --- |
| Frontend | React 19, React Router, React Select |
| UI and motion | Three.js, React Three Fiber, Lucide React, CSS |
| Backend | Node.js, Express 5 |
| Database | MongoDB, Mongoose |
| Uploads | Multer, Express static files |
| External data | GeoNames, OpenStreetMap (Overpass, Photon), Wikipedia, Wikimedia Commons |
| Testing/build | React Testing Library, Jest, Create React App |

## Engineering Decisions

### Free-first discovery pipeline

The primary user flow uses GeoNames and OpenStreetMap, allowing broad geographic discovery without making the experience dependent on a paid places provider. Multiple Overpass servers are configured as fallbacks for better availability.

### Defensive data normalization

Open geographic data varies between locations. The backend safely normalizes tags and only exposes optional details when they exist. The frontend conditionally renders these fields instead of showing empty placeholders.

### Lightweight caching

External city and place responses are cached in memory to reduce repeated network requests. Browser `sessionStorage` preserves the active discovery session and restores the exact result position after viewing a card.

### Honest photos

Sights use a photo from their own Wikipedia article, or the closest geotagged Wikimedia Commons photo within 120 metres. When neither exists the card shows no photo, rather than a stock image of somewhere else.

## Project Structure

```text
best-locations-finder/

├── backend/
│   ├── config/          # Database and upload configuration
│   ├── controllers/     # GeoNames, OSM, Google Places and MongoDB logic
│   ├── models/          # Location, Place, Hotel and Cafe schemas
│   ├── routes/          # Express API routes
│   ├── uploads/         # Locally uploaded images
│   └── server.js        # Backend entry point
│
├── bestlocationfinder/
│   ├── public/          # Static assets
│   └── src/
│       ├── Components/  # Navbar, hero, cards, footer and visual effects
│       ├── data/        # Indian states and sample data
│       ├── pages/       # Public, detail and admin pages
│       ├── App.js       # Client-side routes
│       └── config.js    # Frontend API configuration
│
├── .gitignore
└── README.md
```

## Getting Started

### Prerequisites

- Node.js 18 or newer
- npm
- A local or hosted MongoDB database
- A GeoNames account for production usage
- A Google Maps API key only if using the optional Google Places endpoints

### 1. Clone the repository

```bash
git clone https://github.com/Gourav7581/best-locations-finder.git
cd best-locations-finder
```

### 2. Configure the backend

```bash
cd backend
npm install
npm run dev
```

Create `backend/.env`:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
GEONAMES_USERNAME=your_geonames_username
GOOGLE_MAPS_API_KEY=your_optional_google_maps_api_key
```

Start the API server:

```bash
npm run dev
```

### 3. Configure the frontend

Open a second terminal:

```bash
cd bestlocationfinder
npm install
npm start
```

The application opens at `http://localhost:3000` and uses `http://localhost:5000` as the default backend URL.

For a different backend URL, create `bestlocationfinder/.env`:

```env
REACT_APP_API_URL=https://your-api.example.com
```

## API Overview

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/free/cities?input=&state=` | Search Indian cities through GeoNames |
| `GET` | `/api/free/places?lat=&lng=` | Find and group nearby OSM results |
| `GET` | `/api/google/cities?input=&state=` | Optional Google city autocomplete |
| `GET` | `/api/google/places?city=&state=` | Optional Google category search |
| `GET` | `/api/google/photo?name=` | Proxy a Google place photo |
| `GET` | `/api/location/states` | Retrieve stored states |
| `GET` | `/api/location/cities/:state` | Retrieve cities for a stored state |
| `POST` | `/api/location/create` | Add a state or append cities |
| `POST` | `/api/data/place` | Create a place with an image |
| `POST` | `/api/data/hotel` | Create a hotel with an image |
| `POST` | `/api/data/cafe` | Create a café or restaurant with an image |

## Available Scripts

### Frontend

```bash
npm start       # Start the React development server
npm test        # Run frontend tests
npm run build   # Create an optimized production build
```

### Backend

```bash
npm run dev     # Start with Nodemon
npm start       # Start with Node.js
```

## Current Scope and Next Steps

ExplorePlace currently focuses on discovery without user accounts or bookings. Strong next steps include:

- Authentication and protected admin routes
- Persistent favourites and personalized collections
- Production database validation and rate limiting
- Booking-provider integrations
- Automated backend and end-to-end test coverage
- Deployment with cloud-based image storage and persistent caching

## Author

Built as a full-stack portfolio project to demonstrate responsive product design, third-party API integration, backend normalization, MongoDB modeling, and thoughtful frontend state management.

If you found the project interesting, consider giving it a star.
