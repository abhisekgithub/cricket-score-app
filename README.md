# Cricket Tournament Scoring Mobile App

A complete, offline-first React Native mobile application for scoring cricket tournaments. Built with Expo (Classic Mode), TypeScript, and SQLite for local storage.

## Features

### 🏆 Tournament Management
- Create tournaments with name, date, and location
- View all tournaments in a list
- Navigate to tournament details

### 👥 Team & Player Management
- Create multiple teams per tournament
- Add players to teams
- Manage team rosters

### 🏏 Match Management
- Create match fixtures between teams
- Set number of overs per match
- Track match status (scheduled, live, completed)

### 📊 Live Ball-by-Ball Scoring
- Record scores for each delivery
- Support for:
  - Runs: 0, 1, 2, 3, 4, 6
  - Wide
  - No Ball
  - Bye
  - Leg Bye
  - Wicket
  - Undo last ball
- Automatic calculation of:
  - Total runs
  - Wickets fallen
  - Overs and balls
  - Extras
  - Current run rate
  - Required run rate (for second innings)

### 🎯 Innings & Target
- Automatic target calculation after first innings
- Second innings scoring with target tracking
- Win/loss/tie detection

### 🏅 Match Results
- View complete match results
- Select Man of the Match
- Display winner and margin

## Tech Stack

- **Framework**: React Native with Expo (Classic Mode)
- **Language**: TypeScript
- **Navigation**: @react-navigation/native-stack
- **Database**: expo-sqlite (offline-first)
- **Node.js**: v22.18.0

## Prerequisites

Before you begin, ensure you have the following installed:

1. **Node.js** (v22.18.0 or compatible)
   ```bash
   node --version
   ```

2. **npm** or **yarn**
   ```bash
   npm --version
   ```

3. **Expo CLI** (optional, for development)
   ```bash
   npm install -g expo-cli
   ```

4. **Android Studio** (for Android development and APK generation)
   - Download from: https://developer.android.com/studio
   - Install Android SDK and build tools

5. **Java Development Kit (JDK)** (for Android builds)
   - JDK 17 or later recommended

## Installation & Setup

### Step 1: Clone or Navigate to Project

```bash
cd cricket-score-app
```

### Step 2: Install Dependencies

```bash
npm install
```

This will install all required packages including:
- React Native
- Expo
- React Navigation
- Expo SQLite
- TypeScript

### Step 3: Start Development Server

```bash
npm start
```

Or use Expo CLI:

```bash
npx expo start
```

This will:
- Start the Metro bundler
- Display a QR code for Expo Go app
- Open options for iOS/Android simulators

### Step 4: Run on Device/Emulator

**Option A: Using Expo Go (Recommended for Development)**
1. Install Expo Go app on your phone (iOS/Android)
2. Scan the QR code from the terminal
3. App will load on your device

**Option B: Using Android Emulator**
1. Open Android Studio
2. Start an Android Virtual Device (AVD)
3. Press `a` in the Expo terminal to open on Android

**Option C: Using iOS Simulator (Mac only)**
1. Install Xcode
2. Press `i` in the Expo terminal to open on iOS simulator

## Project Structure

```
cricket-score-app/
├── App.tsx                 # Main entry point with navigation
├── index.ts               # Expo entry point
├── package.json           # Dependencies and scripts
├── tsconfig.json          # TypeScript configuration
├── babel.config.js        # Babel configuration
├── app.json              # Expo configuration
├── assets/               # Images and icons
└── src/
    ├── db/
    │   └── database.ts    # SQLite schema and database operations
    └── screens/
        ├── HomeScreen.tsx
        ├── TournamentDetailScreen.tsx
        ├── TeamManagementScreen.tsx
        ├── MatchSetupScreen.tsx
        ├── MatchScoringScreen.tsx
        └── MatchResultScreen.tsx
```

## Database Schema

The app uses SQLite with the following tables:

- **tournaments**: Tournament information
- **teams**: Teams belonging to tournaments
- **players**: Players belonging to teams
- **matches**: Match fixtures
- **innings**: Innings data for each match
- **balls**: Individual ball/delivery records

All relationships are properly maintained with foreign keys.

## Cricket Scoring Logic

### Legal Deliveries
- Only balls that are NOT wide or no-ball count as legal deliveries
- Each over consists of 6 legal deliveries
- Wide and no-ball are re-bowled and add 1 run to extras

### Runs Calculation
- **Regular runs**: 0, 1, 2, 3, 4, 6
- **Wide**: +1 run (doesn't count as legal delivery)
- **No Ball**: +1 run (doesn't count as legal delivery)
- **Bye**: Runs scored without bat contact
- **Leg Bye**: Runs scored off the body

### Overs Calculation
- Overs = Total legal balls ÷ 6
- Balls = Remaining legal balls after complete overs
- Example: 23 legal balls = 3.5 overs (3 overs, 5 balls)

### Target Calculation
- Target = First innings total + 1
- Displayed at the start of second innings
- Required run rate calculated based on remaining balls

### Match Completion
- Innings ends when:
  - 10 wickets fall, OR
  - All overs are completed
- Match ends when:
  - Second innings is completed, OR
  - Target is reached in second innings

## Building APK for Android

### Method 1: Using EAS Build (Recommended)

1. **Install EAS CLI**
   ```bash
   npm install -g eas-cli
   ```

2. **Login to Expo**
   ```bash
   eas login
   ```

3. **Configure EAS**
   ```bash
   eas build:configure
   ```

4. **Build APK**
   ```bash
   eas build --platform android --profile preview
   ```

   This will:
   - Build the APK in the cloud
   - Provide a download link
   - No local Android Studio setup needed

### Method 2: Local Build with Expo

1. **Install Android Dependencies**
   - Ensure Android Studio is installed
   - Set ANDROID_HOME environment variable
   - Add Android SDK tools to PATH

2. **Generate Android Project**
   ```bash
   npx expo prebuild --platform android
   ```

3. **Build APK**
   ```bash
   cd android
   ./gradlew assembleRelease
   ```

   APK will be at: `android/app/build/outputs/apk/release/app-release.apk`

### Method 3: Using Android Studio (Full Native)

1. **Generate Native Project**
   ```bash
   npx expo prebuild
   ```

2. **Open in Android Studio**
   - Open `android` folder in Android Studio
   - Wait for Gradle sync

3. **Build APK**
   - Go to: Build → Build Bundle(s) / APK(s) → Build APK(s)
   - Or: Build → Generate Signed Bundle / APK

4. **Sign APK** (for distribution)
   - Create keystore if needed
   - Sign the APK using Android Studio or command line

## Building for iOS

### Prerequisites
- Mac computer
- Xcode installed
- Apple Developer account (for device testing)

### Steps

1. **Generate iOS Project**
   ```bash
   npx expo prebuild --platform ios
   ```

2. **Open in Xcode**
   ```bash
   open ios/cricket-score-app.xcworkspace
   ```

3. **Configure Signing**
   - Select your development team in Xcode
   - Configure bundle identifier

4. **Build**
   - Select device or simulator
   - Press Cmd+R or click Run

## Usage Guide

### Creating a Tournament

1. Open the app
2. Tap "+ Create Tournament"
3. Enter tournament name (required)
4. Optionally add date and location
5. Tap "Create"

### Adding Teams and Players

1. Open a tournament
2. Tap "+ Add Team"
3. Enter team name
4. Select the team
5. Tap "+ Add Player" to add players

### Starting a Match

1. In tournament view, tap "+ New Match"
2. Select Team A and Team B
3. Set number of overs
4. Tap "Start Match"

### Scoring a Match

1. Use number buttons (0-6) for runs
2. Use special buttons for:
   - **Wide**: Ball outside leg/off stump
   - **No Ball**: Illegal delivery (overstepping, etc.)
   - **Bye**: Runs without bat contact
   - **Leg Bye**: Runs off the body
   - **Wicket**: Dismissal
3. Tap "Undo Last Ball" to correct mistakes
4. Tap "End Innings" when innings is complete

### Viewing Results

1. After match completion, navigate to result screen
2. View scores, winner, and margin
3. Select Man of the Match
4. View detailed innings breakdown

## Offline-First Design

- All data is stored locally in SQLite
- App works completely without internet
- No data loss if device goes offline
- Fast and responsive

## Future Enhancements (Optional)

- Firebase Firestore sync (modular, non-blocking)
- Player statistics tracking
- Tournament standings/points table
- Match history and replays
- Export match data

## Troubleshooting

### Metro Bundler Issues
```bash
# Clear cache and restart
npm start -- --clear
```

### Database Issues
- Database is created automatically on first run
- If issues occur, uninstall and reinstall the app

### Build Issues
- Ensure all dependencies are installed: `npm install`
- Check Node.js version: `node --version`
- Clear Expo cache: `expo start -c`

### Android Build Issues
- Ensure ANDROID_HOME is set correctly
- Check Java version (JDK 17+)
- Verify Android SDK is installed

## Development Notes

- Entry point: `App.tsx` (NOT app/ directory)
- Navigation: Stack navigator (NOT expo-router)
- Database: Initialized in `App.tsx` useEffect
- All screens are functional components with TypeScript

## License

This project is provided as-is for educational and personal use.

## Support

For issues or questions:
1. Check the troubleshooting section
2. Review Expo documentation: https://docs.expo.dev
3. Check React Navigation docs: https://reactnavigation.org

---

**Built with ❤️ using React Native and Expo**

