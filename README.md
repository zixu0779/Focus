# COMP5216 Tutorial 01 Group 03

## FOCUS - Group Study and Health Interaction Platform
**Objective:** Promote collaborative study while promoting good physical and mental health. We want to give users motivation to study, while emphasising a helpful approach which is productive, engaging, and rewarding.

**UN Goals:** Good Health and Wellbeing (3) and Quality Education (4)

**Group Members:**
- Siyuan Tan (530055338)
- Chi Tik Denis Leung (520008197)
- Nathan Yuen (510432775)
- Ziqi Xu (540393363)

## Key Features
- Study timer with breaks and health challenges spaced throughout study sessions
- Selection menu of health challenges, varying in type and target
- Points rewarded for completing challenges, used to unlock new badges and titles
- Finish a study session by uploading a photo of completed work and adding a caption
- Personal study diary to view a log of past sessions, attached media and statistics
- Groups to study together in synchronised sessions and view each other's study diaries
- Leaderboard to view group member rankings based on points
- User profile to view personal details and see collected badges/titles

## Step-by-Step Guide
**Prerequisites**: NPM, Expo CLI, iOS/Android simulator or device. Install Expo Go if you are not building a Dev Client.

1. Clone the repository:
    ```bash
   git clone git@github.sydney.edu.au:COMP5216-2025-S2/COMP5216-2025-GA-T01-G03.git
   cd COMP5216-2025-GA-T01-G03
    ```
2. Install dependencies:
    ```bash
    npm install
    ```
3. Start development:
    - For Expo Go:
        ```bash
        npx expo start
        ```
    - For IOS Dev Client (optional):
        ```bash
        npx expo run:ios
        ```

### Required Configuration
- **Firebase Web config**: Fill your firebase config (apiKey, projectId, etc.) in `.env`.

- **Cloudinary** (optional, used by Session Review for photo upload): Set CLOUDINARY_CLOUD and CLOUDINARY_PRESET in `.env`. 
If not configured, you cannot upload photos, but other features will work normally.

**Security note** - `.env` not committed.

To meet sensitive data requirements, `.env` is included in `.gitignore` and not committed to the repo.

However, for grading convenience, below is the exact structure of our .env file. 
Create a .env in the project root and paste the values. 
```text
EXPO_PUBLIC_FIREBASE_API_KEY="AIzaSyB8-PeOy4g5lNuFab8Mm5AdQsRoKyRXiPM"
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN="group-study-timer.firebaseapp.com"
EXPO_PUBLIC_FIREBASE_PROJECT_ID="group-study-timer"
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET="group-study-timer.firebasestorage.app"
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID="295369419552"
EXPO_PUBLIC_FIREBASE_APP_ID="1:295369419552:web:b269337bf5bde70e484545"
EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID="G-0CTFQ66DCB"
EXPO_PUBLIC_IOS_BUNDLE_ID="com.comp5216.t01g03"
EXPO_PUBLIC_ANDROID_PACKAGE="com.comp5216.t01g03"
CLOUDINARY_CLOUD="dm5pjdl6s"
CLOUDINARY_PRESET="comp5216"
```

## Demo Account
Use the two accounts for grading. If you switch to your own Firebase project, update it accordingly.

```text
Owner Account:
Email: owner@comp5216.test
Password: owner123

Member Account:
Email: member@comp516.test
Password: member123
```

## Source Code - Key Components
### File Structure
#### /src/app
App entry and top‑level providers. Boots the app shell 
and mounts the NavigationContainer and global contexts.
#### /src/features
This is where the the bulk of the application lies, in the frontend React Native pages. 
They are separated into directories by feature.
#### /src/navigation
React Navigation setup. Contains the root navigator and feature stacks/tabs; 
wires the screens and controls app‑level flow between Auth and Main areas.
#### /src/services
Thin service layer for data access and business logic (mostly Firestore interactions). 
Encapsulates basic user/group APIs so UI stays declarative.
#### /src/shared
Cross‑cutting shared modules: reusable UI components, styles/themes, Firebase initialization helpers, 
notifications, constants, types, and small utilities.
### Libraries and Services
#### Firebase
Firestore was used as the database...

#### React Navigation
React Navigation was used to control routing...

