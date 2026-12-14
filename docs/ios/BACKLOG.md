# iOS backlog

Differences between `docs/ios/TECHNICAL-iOS.md` (or the Android rules it ports) and the iOS code,
found while building Track A. Claude Code adds one row per difference; it implements against the
spec unless the difference blocks the phase (then ERROR). Reviewed before Track B.

| Found in | Spec says | Code does | File(s) | Status |
|---|---|---|---|---|
| iOS-01 | §17 lists expo-router but not its required peers | installs `expo-constants` and `expo-linking` (expo-doctor requires them; both are in Expo Go) | package.json | open — add to §17 |
| iOS-01 | §17 has no react-dom | pins `react-dom` 19.3.0 (web peer of expo-router; npm auto-installed 19.3.1, which needs react ^19.3.1 and breaks installs) | package.json | open — add to §17 |
| iOS-01 | §17 dev list has no type packages | adds `@types/jest` (dev); `@types/node` is used transitively for the lint test | package.json, tsconfig.json | open — add to §17 |
