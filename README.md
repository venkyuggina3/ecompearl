# Raja Pearl PWA

A premium online jewelry store Progressive Web App (PWA) built with React, Vite, and Firebase.

## Features
- **PWA Ready**: Installable on mobile and desktop devices.
- **Firebase Backend**: Realtime Firestore database for products and orders.
- **Secure Authentication**: Firebase Auth for Admin Email/Password and Customer Phone OTP.
- **Admin Panel**: Complete dashboard to manage products, view low stock, and track revenue.
- **Responsive UI**: Optimized for mobile and desktop with a premium, elegant design.
- **Performance**: Firestore persistent cache enabled for instant repeat loads.

## Tech Stack
- Frontend: React 18, React Router DOM, Lucide Icons
- Build Tool: Vite + Vite PWA Plugin
- Backend: Firebase (Auth, Firestore, Hosting)
- Styling: Plain CSS with custom properties

## Local Setup

### 1. Prerequisites
- Node.js 18+
- Firebase CLI (`npm install -g firebase-tools`)

### 2. Installation
```bash
git clone https://github.com/YOUR_USERNAME/raja-pearl-pwa.git
cd raja-pearl-pwa
npm install
```

### 3. Environment Variables
Create a `.env` file in the root directory and add your Firebase config:
```env
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
```

### 4. Run Locally
```bash
npm run dev
```

## Deployment
This project uses GitHub Actions for Continuous Deployment (CI/CD) to Firebase Hosting.

Pushing to the `main` branch will automatically trigger a build and deployment to the live URL.

*(To deploy manually):*
```bash
npm run build
firebase deploy --only hosting
```
