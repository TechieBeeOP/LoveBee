import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.techiebee.beemusic",
  appName: "LoveBee",
  webDir: ".output/public",
  plugins: {
    StatusBar: { overlaysWebView: false, style: "LIGHT", backgroundColor: "#f6f4ea" },
  },
};

export default config;
