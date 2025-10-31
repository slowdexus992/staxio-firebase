# Staxio Firebase

> AI-powered warehouse inventory management system with barcode scanning, invoice reconciliation, and multi-warehouse support.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![React](https://img.shields.io/badge/React-19.1.0-blue)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8.2-blue)
![Firebase](https://img.shields.io/badge/Firebase-11.10.0-orange)

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Configuration](#configuration)
- [Development](#development)
- [Build & Deployment](#build--deployment)
- [Project Structure](#project-structure)
- [Key Features](#key-features)
- [Contributing](#contributing)
- [License](#license)

## Features

### Core Functionality
- **Product Catalog Management** - Manage master product definitions with UPC/barcode, supplier codes, and SKUs
- **Barcode Scanning** - Real-time barcode scanner interface for receiving and shipping operations
- **Multi-Warehouse Support** - Track inventory across multiple warehouse locations with aisle/shelf/level hierarchies
- **Invoice Reconciliation** - AI-powered invoice processing using Google Gemini
- **Inventory Tracking** - Track physical inventory items with locations, quantities, and shipment history
- **Team Collaboration** - Built-in messaging system with action requests and file sharing
- **AI Insights** - "Ask Staxio" feature for natural language inventory queries
- **Admin Panel** - User management, error logs, and session replay capabilities

### Technical Features
- **Progressive Web App (PWA)** - Installable on mobile devices with offline support
- **Real-time Updates** - Firebase Firestore real-time listeners for instant data synchronization
- **Dark Mode** - System-wide dark/light theme support
- **Internationalization** - Multi-language support (English, Portuguese)
- **Error Tracking** - Sentry integration for production error monitoring
- **Analytics** - Google Analytics 4 integration
- **Session Recording** - rrweb-based session replay for debugging

## Tech Stack

| Technology | Version | Purpose |
|-----------|---------|---------|
| **React** | 19.1.0 | UI framework |
| **TypeScript** | 5.8.2 | Type safety |
| **Vite** | 6.2.0 | Build tool |
| **Firebase** | 11.10.0 | Backend (Auth, Firestore, Storage) |
| **Google Gemini AI** | 1.8.0 | AI-powered invoice analysis and insights |
| **Tailwind CSS** | (CDN) | Utility-first CSS framework |
| **@heroicons/react** | 2.2.0 | Icon library |
| **Sentry** | 8.17.0 | Error tracking |
| **Google Analytics 4** | 2.1.0 | Usage analytics |

## Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** (v18 or higher)
- **npm** or **yarn**
- **Firebase account** with a project set up
- **Google Gemini API key** ([Get one here](https://makersuite.google.com/app/apikey))

## Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/slowdexus992/staxio-firebase.git
   cd staxio-firebase
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env.local
   ```

4. **Configure your environment variables** (see [Configuration](#configuration) section)

## Configuration

### Required Environment Variables

Create a `.env.local` file in the root directory with the following variables:

```bash
# Firebase Configuration (JSON string)
FIREBASE_CONFIG={"apiKey":"your-api-key","authDomain":"your-project.firebaseapp.com","projectId":"your-project-id","storageBucket":"your-project.appspot.com","messagingSenderId":"your-sender-id","appId":"your-app-id"}

# Google Gemini API Key
GEMINI_API_KEY=your-gemini-api-key-here
API_KEY=your-gemini-api-key-here

# Optional: Sentry Error Tracking
SENTRY_DSN=https://your-sentry-dsn@sentry.io/project-id

# Optional: Google Analytics 4
GA_MEASUREMENT_ID=G-XXXXXXXXXX
```

### Getting Firebase Configuration

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select your project
3. Go to **Project Settings** > **General**
4. Scroll to **Your apps** section
5. Click on **Config** under Firebase SDK snippet
6. Copy the configuration object and convert it to a JSON string

### Getting Google Gemini API Key

1. Visit [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Sign in with your Google account
3. Click **Create API Key**
4. Copy the generated API key

## Development

Start the development server:

```bash
npm run dev
```

The application will be available at `http://localhost:3000`

### Development Features

- **Hot Module Replacement (HMR)** - Instant updates without full page reload
- **TypeScript Support** - Full type checking and IntelliSense
- **Import Maps** - CDN-based dependencies loaded via ES modules
- **Service Worker** - Offline-first capabilities in development

## Build & Deployment

### Production Build

```bash
npm run build
```

This creates an optimized production build in the `dist/` directory.

### Preview Production Build

```bash
npm run preview
```

### Deployment Options

#### Option 1: Firebase Hosting

```bash
# Install Firebase CLI
npm install -g firebase-tools

# Login to Firebase
firebase login

# Initialize Firebase Hosting
firebase init hosting

# Deploy
firebase deploy
```

#### Option 2: Vercel

```bash
# Install Vercel CLI
npm install -g vercel

# Deploy
vercel
```

#### Option 3: Netlify

```bash
# Install Netlify CLI
npm install -g netlify-cli

# Deploy
netlify deploy --prod
```

## Project Structure

```
staxio-firebase/
├── components/               # React components (75+ files)
│   ├── DashboardView.tsx
│   ├── ProductCatalogView.tsx
│   ├── PhysicalScannerView.tsx
│   ├── InvoiceReconciliationView.tsx
│   └── ...
├── contexts/                 # React Context API providers
│   ├── AuthContext.tsx
│   ├── WorkspaceContext.tsx
│   ├── UIContext.tsx
│   └── ...
├── services/                 # Business logic & API integration
│   ├── firebase.ts
│   ├── geminiService.ts
│   ├── productService.ts
│   ├── inventoryService.ts
│   └── ...
├── pages/                    # Page components
│   └── LoginPage.tsx
├── data/                     # Static/seed data
│   ├── warehouseLayout.ts
│   └── seedProducts.ts
├── locales/                  # Internationalization
│   ├── en.json
│   └── pt-BR.json
├── types.ts                  # TypeScript type definitions
├── App.tsx                   # Main application component
├── index.tsx                 # React entry point
├── index.html                # HTML template
├── sw.js                     # Service worker
├── vite.config.ts            # Vite configuration
├── tsconfig.json             # TypeScript configuration
├── manifest.json             # PWA manifest
└── package.json              # Dependencies and scripts
```

## Key Features

### 1. Barcode Scanning

The app supports real-time barcode scanning using the device camera or manual entry:

- **Scan-in workflow** - Receive incoming shipments
- **Scan-out workflow** - Process outgoing shipments
- **Quick lookup** - Find products instantly by barcode

### 2. Invoice Reconciliation

AI-powered invoice processing workflow:

1. Upload invoice image (PDF or photo)
2. Gemini AI extracts line items
3. Match items to product catalog
4. Create inventory items
5. Assign warehouse locations
6. Generate reconciliation report

### 3. Multi-Warehouse Management

Manage inventory across multiple warehouses:

- Pre-configured warehouse layouts (W1, W2)
- Aisle/shelf/level location system
- Visual warehouse map view
- Location picker interface
- Transfer operations between locations

### 4. Team Collaboration

Built-in messaging system:

- Group and direct message chat rooms
- Real-time message synchronization
- File attachments support
- Action requests with status tracking
- User presence indicators

### 5. AI-Powered Insights

Ask Staxio natural language questions:

- "Which items are low on stock?"
- "What is my most valuable product?"
- "Show me demand forecast for next month"
- Storage optimization suggestions
- Inventory analytics and reporting

## Security

### Best Practices Implemented

- **Environment Variables** - Sensitive credentials stored in `.env.local` (not committed to git)
- **Firebase Security Rules** - Backend access control (configure in Firebase Console)
- **Input Sanitization** - DOMPurify for HTML input
- **HTTPS Enforcement** - All API calls over HTTPS
- **PII Masking** - Sentry session replay with text/media masking
- **Authentication** - Firebase Auth with Google OAuth and email/password

### Important Security Notes

1. **Never commit** `.env.local` to version control
2. **Configure Firebase Security Rules** in the Firebase Console
3. **Rotate API keys** regularly
4. **Enable Firebase App Check** for production (recommended)
5. **Review Sentry PII settings** before production deployment

## Troubleshooting

### Common Issues

**Issue:** "Firebase configuration is missing"
- **Solution:** Ensure `FIREBASE_CONFIG` is set in `.env.local` as a valid JSON string

**Issue:** "Missing Gemini API Key"
- **Solution:** Add both `GEMINI_API_KEY` and `API_KEY` to `.env.local`

**Issue:** Service worker not updating
- **Solution:** Hard refresh (Ctrl+Shift+R) or unregister service worker in DevTools

**Issue:** Import errors from CDN
- **Solution:** Check internet connection; CDN dependencies load from esm.sh

## Performance Optimizations

- **Image Compression** - Automatic WebP compression for product images
- **Virtual Scrolling** - TanStack Virtual for large product lists
- **Firestore Caching** - Persistent local cache for offline support
- **Code Splitting** - Dynamic imports for modals and heavy components
- **Service Worker Caching** - App shell caching for instant loads

## Browser Support

- **Chrome/Edge** - ✅ Fully supported
- **Firefox** - ✅ Fully supported
- **Safari** - ✅ Fully supported (iOS 12+)
- **Mobile Browsers** - ✅ Optimized for mobile

## Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Code Style

- Use TypeScript for all new code
- Follow existing component structure
- Add proper types for all props and state
- Write meaningful commit messages
- Add comments for complex logic

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

For issues, questions, or feature requests:

- **Issues**: [GitHub Issues](https://github.com/slowdexus992/staxio-firebase/issues)
- **Discussions**: [GitHub Discussions](https://github.com/slowdexus992/staxio-firebase/discussions)

## Acknowledgments

- Firebase for backend infrastructure
- Google Gemini AI for intelligent invoice processing
- Tailwind CSS for rapid UI development
- React team for the amazing framework
- Open source community for valuable libraries

---

**Built with ❤️ using React, Firebase, and Google Gemini AI**
