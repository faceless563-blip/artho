# ARTHO

**Your money. Your direction.**

ARTHO is a personal finance Progressive Web App (PWA).

## Download ARTHO

**[Download the latest ARTHO PWA build](https://github.com/faceless563-blip/artho/releases/latest/download/ARTHO-PWA.zip)**

The ZIP contains the production-built PWA files. It is intended for deployment to a static web host over HTTPS. It is **not** a native Android APK or Windows installer, and opening the ZIP directly will not install the PWA.

To install ARTHO as an app, open its deployed HTTPS website in a supported browser and use the browser's **Install app** / **Add to Home Screen** option.

## Source code

The source code is available in this public repository. Use GitHub's **Code → Download ZIP** option to download the project source.

## Releases

[View all ARTHO releases](https://github.com/faceless563-blip/artho/releases).

## Building locally

Requirements: Bun.

```bash
bun install --frozen-lockfile
bun run build
```

The production build is generated in the `dist/` directory.

## Publishing a downloadable release

Repository maintainers can open **Actions → Build and publish ARTHO PWA → Run workflow**, enter a version such as `v0.1.0`, and run it. The workflow builds the PWA and attaches `ARTHO-PWA.zip` to a GitHub Release.

