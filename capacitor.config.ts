import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.techiebee.beemusic",
  appName: "LoveBee",
  webDir: ".output/public",
  plugins: {
    StatusBar: { overlaysWebView: true, style: "LIGHT", backgroundColor: "#00000000" },
  },
};

export default config;
