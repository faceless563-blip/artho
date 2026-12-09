# ARTHO Android APK release setup

This repository wraps the existing production PWA at https://artho-tau.vercel.app as an Android Trusted Web Activity (TWA). The permanent Android application ID is `com.faceless563blip.artho`.

## One-time signing-key setup

The Android signing key is the permanent identity used for every future APK update. Keep a secure offline backup. Never commit the keystore or its passwords to this public repository, share them in chat, or upload them as release assets.

Create the keystore on a trusted computer with Java 17 or later installed:

```bash
keytool -genkeypair -v -keystore artho-upload-key.jks -alias artho -keyalg RSA -keysize 2048 -validity 10000
```

Choose strong, unique passwords and store them in a password manager. Keep the keystore file and its passwords backed up securely. Do not lose them: future APK updates must use the same signing identity.

Convert the keystore file to one base64 line.

macOS/Linux:
```bash
base64 -w 0 artho-upload-key.jks
```

Windows PowerShell:
```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("artho-upload-key.jks"))
```

In GitHub, open **Settings → Secrets and variables → Actions → New repository secret** and add these four secrets:

| Secret name | Value |
|---|---|
| `ARTHO_ANDROID_KEYSTORE_BASE64` | The complete one-line base64 output |
| `ARTHO_ANDROID_KEYSTORE_PASSWORD` | The keystore password |
| `ARTHO_ANDROID_KEY_ALIAS` | `artho` |
| `ARTHO_ANDROID_KEY_PASSWORD` | The key password |

Do not paste the keystore or any password into an issue, README, commit, or chat.

## Build and publish an APK

After all four secrets are saved:

1. Open **Actions → Build ARTHO Android APK**.
2. Choose **Run workflow**.
3. Enter a version such as `0.1.0`.
4. Run the workflow.

The workflow builds a signed APK, derives the public SHA-256 certificate fingerprint, writes the Digital Asset Links file to `public/.well-known/assetlinks.json`, commits that public verification file so Vercel can deploy it, and attaches the APK to a GitHub Release.

The keystore itself is never committed or uploaded as an artifact.

## Verify before sharing

After the workflow succeeds and Vercel finishes deploying the commit, check:

- `https://artho-tau.vercel.app/.well-known/assetlinks.json` returns the expected JSON.
- The Android APK installs on a test device.
- The app opens the verified ARTHO domain in a Trusted Web Activity without browser chrome.
- A later APK built with the same keystore installs as an update.

Do not distribute an APK as a verified TWA until domain verification has been confirmed. If Digital Asset Links are unavailable or incorrect, Android may show browser UI instead of the intended trusted full-screen experience.

## Important

This is an Android APK for direct installation. Android may ask the user to allow installation from the browser or file manager used to download it. This release is not distributed through Google Play.
