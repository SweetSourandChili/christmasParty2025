// Live-backend Capacitor configuration for native Android (.apk) & iOS builds.
// Keeps web and mobile 100% synchronized against a single live Next.js + MongoDB backend.
// See MOBILE_APP.md for Android APK & iPhone distribution instructions.

const capacitorConfig = {
  appId: "com.kiki.afterhours27",
  appName: "kiki ’27",
  webDir: "public",
  server: {
    url: process.env.CAPACITOR_SERVER_URL || "http://localhost:3000",
    cleartext: true,
    allowNavigation: ["*"],
  },
  android: {
    backgroundColor: "#0E0E0D",
    allowMixedContent: true,
  },
  ios: {
    backgroundColor: "#0E0E0D",
    contentInset: "automatic",
  },
};

export default capacitorConfig;
