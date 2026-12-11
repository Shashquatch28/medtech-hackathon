#!/usr/bin/env bash
# Signs the unsigned APK that GitHub Actions builds (workflow "Android APK (unsigned)")
# with the private keystore in android/signing/ (never committed). Takes seconds.
# Usage: android/sign-apk.sh                       # downloads the latest successful CI build
#        android/sign-apk.sh path/to/unsigned.apk  # or sign a local file
set -euo pipefail
IN=${1:+$(realpath "$1")}
cd "$(dirname "$0")"
REPO=Shashquatch28/medtech-hackathon
BT=$(ls -d "${ANDROID_HOME:-$HOME/Android/Sdk}"/build-tools/* | sort -V | tail -1)
KS=signing/retinaproof.keystore
PW=signing/keystore-password.txt
[ -f "$KS" ] && [ -f "$PW" ] || { echo "Missing $KS or $PW (the private signing key). Ask whoever holds it."; exit 1; }

if [ -z "$IN" ]; then
  RUN=$(gh run list --repo "$REPO" --workflow android-apk.yml --status success --limit 1 --json databaseId --jq '.[0].databaseId')
  [ -n "$RUN" ] || { echo "No successful CI build yet."; exit 1; }
  rm -rf .ci-apk && mkdir .ci-apk
  gh run download "$RUN" --repo "$REPO" --name retinaproof-apk-unsigned --dir .ci-apk
  IN=$(ls .ci-apk/*.apk | head -1)
fi

"$BT/zipalign" -f -p 4 "$IN" RetinaProof-aligned.apk
# Same password for keystore and key; passed via the environment (apksigner reads one line per use from a file).
RP_KS_PASS=$(cat "$PW") "$BT/apksigner" sign --ks "$KS" --ks-key-alias retinaproof --ks-pass env:RP_KS_PASS --key-pass env:RP_KS_PASS \
  --out RetinaProof.apk RetinaProof-aligned.apk
rm -f RetinaProof-aligned.apk RetinaProof.apk.idsig
"$BT/apksigner" verify --print-certs RetinaProof.apk | grep -E "certificate SHA-256" || true
echo "Signed APK: $(pwd)/RetinaProof.apk"
