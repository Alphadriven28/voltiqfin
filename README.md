# VoltIQ - EV Fleet Battery Intelligence

VoltIQ is a comprehensive dashboard for EV fleet battery intelligence and management. It provides real-time diagnostics, fleet health monitoring, and an alerts/risk center to ensure optimal performance and longevity of electric vehicle batteries.

## Features

- **Dashboard Overview**: Get a high-level view of your entire EV fleet's status.
- **Vehicle Diagnostics**: Deep dive into individual vehicle metrics, including state of charge (SoC), state of health (SoH), temperature, and voltage/current readings.
- **Fleet Health**: Monitor aggregated data across your fleet to identify trends and anomalies in battery degradation.
- **Alerts & Risk Center**: Stay informed about critical issues with real-time alerts for over-temperature, low voltage, or unusual discharge rates.
- **Reports**: Generate exportable reports for compliance, maintenance scheduling, and performance analysis.

## Tech Stack

This project is built with modern web technologies:

- **React 18** - UI Library
- **Vite** - Build Tool & Development Server
- **TypeScript** - Static Typing
- **React Router** - Navigation
- **Recharts** - Data Visualization
- **Lucide React** - Iconography

## Getting Started

### Prerequisites

Ensure you have [Node.js](https://nodejs.org/) installed on your machine.

### Installation

1. Clone the repository (if not already local).
2. Navigate to the project directory:

```bash
cd dashboard
```

3. Install the dependencies:

```bash
npm install
```

### Development Server

Start the Vite development server:

```bash
npm run dev
```

The application will be available at `http://localhost:5173/` by default.

### Building for Production

To create a production-ready build:

```bash
npm run build
```

This will compile the TypeScript code and bundle the application into the `dist` directory.

To preview the production build locally:

```bash
npm run preview
```

## Project Structure

```text
dashboard/
├── public/             # Static assets
├── src/
│   ├── components/     # Reusable UI components (layout, shared)
│   ├── pages/          # Route components (Diagnostics, Fleet Health, etc.)
│   ├── App.tsx         # Root component
│   └── main.tsx        # Application entry point
├── package.json        # Dependencies and scripts
├── tsconfig.json       # TypeScript configuration
└── vite.config.ts      # Vite configuration
```

## License

This project is proprietary and confidential.
