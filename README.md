# Welcome to your Lovable project

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Open your project in the [Lovable editor](https://lovable.dev) and keep building.

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: connect the project to GitHub and every change made in Lovable is committed straight to your repository.
- **Full ownership**: this code is yours. Push to your repository and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Built with

- TanStack Start
- TypeScript
- React
- Tailwind CSS

## BeeMusic: building an Android APK with Capacitor

BeeMusic is a web app that stores songs in the browser (IndexedDB). To wrap it for Android:

1. Export the project to your computer and install Node.js, Android Studio and a JDK.
2. `npm install`
3. `npm install @capacitor/core @capacitor/android && npm install -D @capacitor/cli`
4. `npx cap init BeeMusic com.example.beemusic --web-dir dist`
5. Build the web app into static files in `dist/` (`npm run build`). This project renders on a
   server by default, so the build must be switched to static/prerendered output first.
6. `npx cap add android`
7. `npx cap sync android`
8. `npx cap open android`, then in Android Studio: Build > Build APK(s).
9. After each web change: `npm run build && npx cap sync android`.

Native plugins are needed for things a browser cannot do:

- Automatic scan of music files on the phone (for example `@capacitor/filesystem` plus a media-store plugin and storage permissions). Today songs are added through the file picker.
- Background and lock-screen playback (a foreground-service / media-session plugin such as `@capgo/capacitor-media-session` or a native audio plugin).
