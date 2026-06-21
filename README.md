# Carbon Footprint Analyzer & Tracker

An AI-powered, full-stack application built with **React (+ Vite)** on the frontend and **Express** on the backend. This tool helps individuals understand, track, and reduce their carbon footprint through automatic physical receipt scanning, utility bill OCR parsing, lifestyle activity logs, and interactive sustainable level-up quests.

---

## 🚀 Key Features

*   **Carbon Source Parsing Input**: Type lifestyle events, parse invoices, or upload snapshot utility bills/receipts.
*   **Gemini-Powered AI Intelligence**: Extracts items, quantities, and units recursively using Google's modern `@google/genai` model to calculate exact emission weights.
*   **Emissions Dispersion Metric**: Interactive sector pie-chart tracking Food, Transport, Utilities, and Shopping carbon profiles in kilograms of $CO_2e$.
*   **Comparative Carbon Equivalences**: Translates scientific carbon indicators ($CO_2e$) into physical examples (e.g., equivalent miles driven in an average sedan, cellular phone recharges, or trees required to offset).
*   **Quest Challenges Board**: Personalized, actionable micro-tasks to help gamers offset direct emissions and level up their global standing.

---

## 🛠️ Tech Stack & Architecture

*   **Frontend**: React, Tailwind CSS (for modern UI styling), Lucide icons, Motion (for transitions), and Recharts (for allocation spreads).
*   **Backend**: Express Server handles Gemini translation endpoints and mounts the Vite bundler middleware in the development workspace.
*   **Compiler**: `esbuild` bundles server TypeScript into a consolidated CommonJS executable for optimized container cold-starts.

---

## 📦 Prerequisite Requirements

Ensure you have the following installed on your machine:
1.  **Node.js** (v18.0.0 or higher is highly recommended)
2.  **npm** (Node Package Manager, installed automatically with Node)
3.  **Google Gemini API Key**: To power the bills scanner and lifestyle analysis. You can grab one at [Google AI Studio](https://aistudio.google.com/).

---

## ⚙️ Installation & Local Setup

Carry out the following steps to get the application running on your system:

### 1. Download and Extract
Download the project files directly from the export directory inside AI Studio, extract the zip file, and open a terminal inside the project root folder.

### 2. Install Project Dependencies
Run the command below in your terminal to pull in all required libraries:
```bash
npm install
```

### 3. Establish Local Environment Configuration
Create a `.env` file in the root directory by copying the example template:
```bash
cp .env.example .env
```
Open your newly created `.env` file and replace the placeholder keys with your real credentials:
```env
# Google Gemini API Key - required for OCR and AI analysis
GEMINI_API_KEY="your_actual_gemini_api_key_here"

# App URL - where the app is running (defaults to localhost:3000)
APP_URL="http://localhost:3000"
```

---

## 🖥️ Running the Application

This repository comes preloaded with script configs for both active development and production stages:

### A. Run in Development Mode (Live Reloading)
To launch the application in developer mode, where changes to the UI code are compiled incrementally:
```bash
npm run dev
```
Once booted, open your browser and head to:
👉 **[http://localhost:3000](http://localhost:3000)**

### B. Run in Production Mode (Optimized Build)
Always build and deploy static bundles for stable release deployments to minimize CPU usage:

1.  **Create the bundle**:
    ```bash
    npm run build
    ```
2.  **Start the compiled platform**:
    ```bash
    npm run start
    ```

---

## 📂 Project Directory Breakdown

*   `server.ts` — Full-stack entry point configuring Express router endpoints and loading Vite runtime assets.
*   `src/App.tsx` — The primary dashboard container housing the charts, quests, repository logs, and interactive file pickers.
*   `src/carbonUtils.ts` — Precise math functions modeling carbon coefficient indicators per category (Food, Utilities, Transport, Shopping).
*   `src/types.ts` — Strongly typed dataset interfaces for lines, categories, and templates.
*   `src/preloadedData.ts` — Preset green lifestyle activity cards and default historical emissions entries.

---

## 🛡️ License

This project is open-source and available under the MIT License.
