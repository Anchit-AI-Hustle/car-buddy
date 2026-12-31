// Capacitor configuration for packaging Car Buddy as native iOS & Android apps
// Usage: npm run build && npx cap add ios && npx cap add android
const config = {
  appId: "com.anchittandon.carbuddy",
  appName: "Car Buddy",
  webDir: "out",
  server: {
    androidScheme: "https",
    iosScheme: "https",
  },
  ios: {
    contentInset: "automatic",
  },
};

export default config;
