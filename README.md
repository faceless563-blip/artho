# ARTHO

**Your money. Your direction.**

ARTHO is a personal finance Progressive Web App (PWA), with an Android application package built from the same production website.

## Download ARTHO for Android

**[Download the latest Android APK](https://github.com/faceless563-blip/artho/releases/latest)**

Open the latest release and download the `.apk` asset. On Android, open the downloaded file and follow the installation prompts. Android may require permission to install apps from the browser or file manager.

ARTHO's Android app uses the production website at https://artho-tau.vercel.app. An internet connection is required to load the app's live experience; offline behaviour depends on the PWA service worker and cached resources.

## Use ARTHO on the web

[Open ARTHO](https://artho-tau.vercel.app)

## Source code

The source code is available in this public repository. Use GitHub's **Code → Download ZIP** option to download it.

## Releases

[View all ARTHO releases](https://github.com/faceless563-blip/artho/releases).

## Build the web app

Requirements: Bun.

```bash
bun install --frozen-lockfile
bun run build
```

The production build is generated in `dist/`.

## Android release setup

The Android application uses the permanent package ID `com.faceless563blip.artho` and is packaged as a Trusted Web Activity (TWA).

Before the first APK can be published, the repository owner must configure the private signing-key GitHub Actions secrets. Follow [Android release setup](docs/ANDROID-RELEASE-SETUP.md). Never commit the Android keystore or its passwords.
