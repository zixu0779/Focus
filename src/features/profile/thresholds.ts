// src/features/profile/thresholds.ts

export const BADGES = [
  { id: "reader", name: "Reader", threshold: 0, icon: require("../../../assets/icon/User.png") },
  { id: "night_owl", name: "Night Owl", threshold: 30, icon: require("../../../assets/icon/Home.png") },
  { id: "early_bird", name: "Early Bird", threshold: 60, icon: require("../../../assets/icon/Clock.png") },
  { id: "lion_1", name: "Focus Lion I", threshold: 120, icon: require("../../../assets/icon/Clock.png") },
//   { id: "lion_2", name: "Focus Lion II", threshold: 240, icon: require("./assets/badge_lion2.png") },
//   { id: "lion_3", name: "Focus Lion III", threshold: 480, icon: require("./assets/badge_lion3.png") },
];

export const TITLES = [
  { id: "new_learner", name: "New Learner", threshold: 0 },
  { id: "focus_master", name: "Focus Master", threshold: 100 },
  { id: "study_sprinter", name: "Study Sprinter", threshold: 240 },
//   { id: "marathon_scholar", name: "Marathon Scholar", threshold: 480 },
];
