#!/bin/zsh
set -euo pipefail
cd "${0:A:h}/.."
export PATH="$(dirname "$(command -v node)"):$PATH"
mode="${1:-}"
expected='FE:72:9E:69:D8:AC:C9:76:DB:BD:26:BC:15:70:89:54:BF:6B:DB:DA'
case "$mode" in
  apk)
    unset GNQ_KEYSTORE GNQ_STORE_PASSWORD GNQ_KEY_ALIAS GNQ_KEY_PASSWORD
    pnpm android:prepare
    cd android
    ./gradlew :app:assembleRelease
    print "$PWD/app/build/outputs/apk/release/app-release.apk"
    ;;
  aab)
    export GNQ_KEYSTORE="${GNQ_KEYSTORE:-$HOME/Documents/key/GuitarNoteQ.jks}"
    [[ -r "$GNQ_KEYSTORE" ]] || { print -u2 "Cannot read upload key: $GNQ_KEYSTORE"; exit 1; }
    unset GNQ_STORE_PASSWORD GNQ_KEY_PASSWORD GNQ_KEY_ALIAS
    read -r 'GNQ_KEY_ALIAS?Upload key alias: '
    read -rs 'GNQ_STORE_PASSWORD?Keystore password: '; print
    read -rs 'GNQ_KEY_PASSWORD?Key password (Enter = same as keystore): '; print
    GNQ_KEY_PASSWORD="${GNQ_KEY_PASSWORD:-$GNQ_STORE_PASSWORD}"
    export GNQ_KEY_ALIAS GNQ_STORE_PASSWORD GNQ_KEY_PASSWORD
    trap 'unset GNQ_STORE_PASSWORD GNQ_KEY_PASSWORD' EXIT
    cert="$(keytool -J-Duser.language=en -list -v -keystore "$GNQ_KEYSTORE" -alias "$GNQ_KEY_ALIAS" -storepass:env GNQ_STORE_PASSWORD)"
    print -r -- "$cert" | grep -F "SHA1: $expected" >/dev/null || { print -u2 "Upload certificate SHA1 does not match Google Play."; exit 1; }
    print "Upload certificate verified."
    pnpm android:prepare
    cd android
    ./gradlew --no-daemon :app:bundleRelease
    bundle="$PWD/app/build/outputs/bundle/release/app-release.aab"
    jarsigner -verify "$bundle" >/dev/null
    cert="$(keytool -J-Duser.language=en -printcert -jarfile "$bundle")"
    print -r -- "$cert" | grep -F "SHA1: $expected" >/dev/null || { print -u2 "AAB signature mismatch. Do not upload."; exit 1; }
    print "Verified AAB: $bundle"
    ;;
  *) print -u2 "Usage: $0 apk|aab"; exit 1;;
esac
