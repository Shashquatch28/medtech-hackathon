# RetinaProof Android app

A Trusted Web Activity (made with [Bubblewrap](https://github.com/GoogleChromeLabs/bubblewrap)):
a thin, signed Android app that opens https://retinaproof.onrender.com full screen, using the
phone's Chrome for the camera, Dr Raj video calls and everything else. Package `com.retinaproof.app`.

## Getting a signed APK (no local Gradle build)

1. Push a change under `android/` (or run the **Android APK (unsigned)** workflow by hand in the
   GitHub Actions tab). GitHub builds the unsigned APK in ~5 minutes.
2. On the machine that holds the signing key: `android/sign-apk.sh`
   It downloads the latest CI build, aligns and signs it, and writes `android/RetinaProof.apk`.
3. Install: copy the APK to the phone and open it (allow "install unknown apps"), or
   `adb install -r android/RetinaProof.apk`.

## The signing key

`android/signing/retinaproof.keystore` + `keystore-password.txt` are **private and never committed**.
Back them up somewhere safe (a password manager or encrypted drive). Every future update of the app
must be signed with the same key, and the site's `/.well-known/assetlinks.json` lists its SHA-256
fingerprint so Android shows the app without a browser bar:

`0D:17:1D:3F:F9:19:AD:56:55:7B:7C:C2:9C:6C:56:01:5A:3F:37:8D:55:8C:5F:AF:14:37:33:DE:A1:18:B4:B6`

## Changing the app

Edit `twa-manifest.json` (name, colours, URL, version) and regenerate with Bubblewrap
(`npx @bubblewrap/cli update`), bump `appVersionCode`, push, then sign again.
