# COMP5216 Tutorial 01 Group 03

## Group Study and Health Interaction Platform
**Objective:** Promote collaborative study while promoting good physical and mental health. We want to give users motivation to study, while emphasising a helpful approach which is productive, engaging, and rewarding.

**UN Goals:** Good Health and Wellbeing (3) and Quality Education (4)

**Group Members:**
- Siyuan Tan (530055338)
- Chi Tik Denis Leung (520008197)
- Nathan Yuen (510432775)
- Ziqi Xu (540393363)

### Features
- Study timer, breaks and health challenges spaced between study sessions
- Randomised group health challenges varying in type and target
- Points rewarded for completing study sessions and challenges, able to be used to purchase badges and titles
- Personal study diary to view past session logs
- Groups to study together and view each other's study logs
- Leaderboard to view group rankings based on points
- User profile to view details, change password and see collected badges/titles
- Home page with snippets of information and stats such as total time studied, challenges completed

### Mobile Technologies
- **Real-Time Network Sync:** synchronised group study sessions, show points leaderboard with group members, view friend profiles and study logs
- **Push Notifications & Haptics:** alert the user to complete a challenge, or reminder that a break is over and the session continues
- **Camera:** take a picture of your completed work after the study session, keeping a diary of the work you've done
- **External APIs:** integration with services such as sharing to social media platforms, or scheduling sessions on the calendar app

### Current Functions
- App skeleton established
- Login and registration functionality with email verification
- Basic challenge generator (randomised)
- Session timer control functionality implemented with notifications/haptics
- Basic break option implemented
- Basic leaderboard view
- Group creation and management

### TODO Items
- Start styling according to hi-fi prototypes
- Extend Firestore to store study session data such as picture, challenges completed, caption
- Design and initialise challenges
- Configure default session and challenge settings
- Add profile page with diary of study logs
- Users on leaderboard display badges/titles next to their name
- Rewards page to purchase items with points
- Integrate challenges into study session
- Post study session options such as uploading picture and sharing to social media
- Structuring home page into widgets for easy viewing and accesible overview
- Implementing group view page and browsing user study logs
- Integrate APIs (social media, weather...)

### Current Challenges
- Figuring out mobile network integration and the scope of what we can achieve with that
- Developing a consistent and uniform UI style across the app
- Generally managing the app functionality scope
