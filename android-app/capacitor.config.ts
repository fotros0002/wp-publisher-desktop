import type { CapacitorConfig } from '@capacitor/cli';
const config: CapacitorConfig = {
  appId: 'com.fotros0002.wppublisher',
  appName: 'WP Publisher',
  webDir: 'dist',
  bundledWebRuntime: false,
  android: { allowMixedContent: false },
  plugins: { CapacitorHttp: { enabled: true } }
};
export default config;