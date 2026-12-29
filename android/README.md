# Strata for Android

The app shows the website in the folder above inside a WebView and adds what a web page can't do: Health Connect, the live workout notification, reminders, voice typing, widgets and saving files.

Build: put `keystore.properties` in this folder (`storeFile`, `storePassword`, `keyAlias`, `keyPassword`), then run `gradle assembleRelease`. The APK lands in `app/build/outputs/apk/release`. Tests: `gradle testReleaseUnitTest`.

Never commit the keystore. Updates only install over an APK signed with the same key.
