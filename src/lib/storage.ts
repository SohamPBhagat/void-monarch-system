import trackerData from '../data/tracker.json';

const STORAGE_KEY = 'vms_progress';

export interface ProgressState {
  xp: number;
  level: number;
  rank: string;
  streak: number;
  lastCompletedDate: string | null;
  voidCoins: number;
  breakPermits: number;
  shadows: string[];
  themeLevel: number;
  quests: any[];
  syllabus: any[];
}

export const loadProgress = (): ProgressState => {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (data) {
      return JSON.parse(data);
    }
  } catch (err) {
    console.error('Failed to parse local storage', err);
  }
  
  // Default state from trackerData if nothing exists
  // First ensure unit 1 of every subject is unlocked
  const defaultSyllabus = JSON.parse(JSON.stringify(trackerData.syllabus));
  defaultSyllabus.forEach((subject: any) => {
    if (subject.chapters.length > 0) {
      subject.chapters[0].status = 'UNLOCKED';
      for (let i = 1; i < subject.chapters.length; i++) {
        subject.chapters[i].status = 'LOCKED';
      }
    }
  });

  return {
    xp: 0,
    level: 1,
    rank: "E-Rank",
    streak: 0,
    lastCompletedDate: null,
    voidCoins: trackerData.user.voidCoins,
    breakPermits: trackerData.user.breakPermits,
    shadows: trackerData.user.shadows || [],
    themeLevel: trackerData.user.themeLevel,
    quests: [],
    syllabus: defaultSyllabus
  };
};

export const saveProgress = (data: ProgressState) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (err) {
    console.error('Failed to save to local storage', err);
  }
};

export const clearProgress = () => {
  localStorage.removeItem(STORAGE_KEY);
};
