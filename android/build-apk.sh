#!/usr/bin/env bash
# Builds and signs the APK without Gradle or Google downloads, on Ubuntu/Debian. Needs:
#   sudo apt install default-jdk-headless aapt apksigner zipalign dalvik-exchange libandroid-23-java
set -euo pipefail
cd "$(dirname "$0")"
VERSION_CODE=21 VERSION_NAME=0.17 PKG=com.garbagetron.packlab  # keep in step with app/build.gradle
JAR=/usr/lib/android-sdk/platforms/android-23/android.jar
SRC=app/src/main OUT=build/plain
rm -rf $OUT; mkdir -p $OUT/classes ../dist
sed "s/<manifest /<manifest package=\"$PKG\" /" $SRC/AndroidManifest.xml > $OUT/AndroidManifest.xml
javac -nowarn -source 8 -target 8 -bootclasspath $JAR -d $OUT/classes $(find $SRC/java -name '*.java')
dalvik-exchange --dex --min-sdk-version=24 --output=$OUT/classes.dex $OUT/classes
aapt package -f -M $OUT/AndroidManifest.xml -S $SRC/res -A ../web -I $JAR -0 arsc \
  --min-sdk-version 24 --target-sdk-version 34 --version-code $VERSION_CODE --version-name $VERSION_NAME -F $OUT/u.apk
(cd $OUT && aapt add u.apk classes.dex >/dev/null)
zipalign -f -p 4 $OUT/u.apk $OUT/a.apk
apksigner sign --ks test-key.jks --ks-pass pass:android --min-sdk-version 24 --out ../dist/Garbagetron-prototype.apk $OUT/a.apk
echo "Built dist/Garbagetron-prototype.apk"
