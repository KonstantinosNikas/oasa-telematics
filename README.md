# 🚌 OASA Frontend - React + TypeScript + Vite

A modern React application for accessing OASA (Athens Public Transport) real-time data with a comprehensive API integration.

## 🚀 Features

- **Real-time bus arrivals** - Get live arrival times for any stop
- **Nearby stops finder** - Find closest stops using geolocation
- **Line search** - Search and explore all bus lines
- **Route details** - View complete route information and stops
- **TypeScript support** - Full type safety and IntelliSense
- **Modern React hooks** - Custom hooks for easy API integration
- **Responsive design** - Works great on mobile and desktop

## 📚 Documentation

- **[🚀 Quick Start Guide](./docs/Quick_Start.md)** - Get up and running in minutes
- **[📖 Complete API Guide](./docs/OASA_API_Guide.md)** - Comprehensive documentation
- **[🔧 TypeScript Types](./src/types/oasa-api.types.ts)** - Full type definitions
- **[💡 Examples](./src/utils/oasa-api-examples.ts)** - Practical code examples

## 🏃‍♂️ Quick Start

### Installation

```bash
npm install
npm run dev
```

### Basic Usage

```typescript
import { useStopArrivals, useNearbyStops } from './src/oasa-api';

function MyComponent() {
  // Get arrivals for a specific stop
  const { data: arrivals } = useStopArrivals('400075');
  
  // Get nearby stops (requires user location)
  const { data: nearbyStops } = useNearbyStops({ lat: 37.9838, lng: 23.7275 });
  
  return (
    <div>
      {arrivals?.map(arrival => (
        <div key={arrival.veh_code}>
          Bus {arrival.veh_code}: {arrival.btime2} minutes
        </div>
      ))}
    </div>
  );
}
```

## 📦 What's Included

### Core Components
- **API Client** (`src/utils/oasa-api-client.ts`) - Robust API client with caching, retries, and rate limiting
- **React Hooks** - `useStopArrivals`, `useNearbyStops`, `useLines`, etc.
- **Utility Functions** - Helper functions for common tasks
- **TypeScript Types** - Complete type definitions for all API responses

### Key Features
- ✅ **Auto-refresh** - Real-time data updates
- ✅ **Error handling** - Comprehensive error management
- ✅ **Caching** - Smart caching for better performance
- ✅ **Rate limiting** - Prevents API abuse
- ✅ **TypeScript** - Full type safety
- ✅ **React 18** - Latest React features

## 🛠️ Technical Stack

- **React 18** - Latest React with hooks and concurrent features
- **TypeScript** - Type safety and better development experience
- **Vite** - Fast build tool and development server
- **ESLint** - Code linting and formatting

## 🌟 Example Components

Check out the [Quick Start Guide](./docs/Quick_Start.md) for complete component examples including:

- **Nearby Stops Widget** - Find and display nearby bus stops
- **Stop Arrivals Display** - Show real-time arrival information
- **Line Search** - Search through all available bus lines
- **Route Explorer** - Browse routes and their stops

## 🔧 Development

### Scripts

```bash
npm run dev          # Start development server
npm run build        # Build for production
npm run preview      # Preview production build
npm run lint         # Run ESLint
```

### Project Structure

```
src/
├── types/
│   └── oasa-api.types.ts     # TypeScript type definitions
├── utils/
│   ├── oasa-api-client.ts    # Main API client
│   └── oasa-api-examples.ts  # Example functions
├── oasa-api.ts               # Main exports
└── ...
docs/
├── OASA_API_Guide.md         # Complete documentation
└── Quick_Start.md            # Quick start guide
```

## 📖 API Documentation

The OASA Telematics API provides access to:

- **Stop Arrivals** - Real-time bus arrival times
- **Stop Information** - Stop locations and details
- **Line Data** - Bus line information
- **Route Details** - Complete route and stop data
- **Geolocation Services** - Find nearby stops

See the [complete API guide](./docs/OASA_API_Guide.md) for detailed endpoint documentation.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is open source and available under the MIT License.

---

**Powered by OASA Telematics API** 🚌

For questions or support, please check the documentation or create an issue.
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```
