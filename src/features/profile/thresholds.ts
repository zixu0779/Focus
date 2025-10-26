// src/features/profile/thresholds.ts

export const BADGES = [
  { id: "smile_lion", name: "Smile Lion", threshold: 0, icon: require("../../../assets/badge/lion1.png") },
  { id: "confuse_lion", name: "Confuse Lion", threshold: 30, icon: require("../../../assets/badge/lion2.png") },
  { id: "sad_lion", name: "Sad Lion", threshold: 60, icon: require("../../../assets/badge/lion3.png") },
  { id: "Angry_lion", name: "Angry Lion", threshold: 120, icon: require("../../../assets/badge/lion4.png") },
//   { id: "lion_2", name: "Focus Lion II", threshold: 240, icon: require("./assets/badge_lion2.png") },
//   { id: "lion_3", name: "Focus Lion III", threshold: 480, icon: require("./assets/badge_lion3.png") },
];

export const TITLES = [
  { id: "new_learner", name: "New Learner", threshold: 0 },
  { id: "focus_master", name: "Focus Master", threshold: 100 },
  { id: "study_sprinter", name: "Study Sprinter", threshold: 240 },
//   { id: "marathon_scholar", name: "Marathon Scholar", threshold: 480 },
];
