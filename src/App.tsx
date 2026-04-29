import React, { useState, useEffect } from 'react';
import { 
  User, Skull, Zap, Coffee, Palette, CheckCircle2,
  Target, ChevronRight, Search, Command, Clock,
  BookOpen, Activity, Terminal, RotateCcw, Plus,
  Edit2, Trash2, AlertTriangle, X, Lock, Menu
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { differenceInDays, differenceInSeconds, parseISO, format } from 'date-fns';
import { Chart as ChartJS, registerables } from 'chart.js';
import { Radar } from 'react-chartjs-2';
import { v4 as uuidv4 } from 'uuid';
import trackerData from './data/tracker.json';
import { loadProgress, saveProgress, clearProgress } from './lib/storage';
import type { ProgressState } from './lib/storage';
import './index.css';

ChartJS.register(...registerables);

const EXAM_DATE = parseISO("2026-05-02T00:00:00");
const START_DATE = parseISO("2026-01-01T00:00:00");

const MOTIVATIONAL_QUOTES = [
  "Arise, Monarch. The void awaits your conquest.",
  "Discipline is the bridge between the void and reality.",
  "Pain is temporary. The system is eternal.",
  "Your potential is infinite, but time is not.",
  "A true monarch rules their mind first."
];

const RANKS = ['E', 'D', 'C', 'B', 'A', 'S', 'SS', 'SSS'];

export type QuestRank = 'E' | 'D' | 'C' | 'B' | 'A' | 'S';
export interface Quest {
  id: string;
  title: string;
  description: string;
  rank: QuestRank;
  xpReward: number;
  deadline?: string;
  status: 'ACTIVE' | 'COMPLETED' | 'FAILED';
}

const rankColors: Record<QuestRank, string> = {
  'E': 'var(--system-text-dim)',
  'D': 'var(--system-cyan)',
  'C': '#3b82f6',
  'B': 'var(--system-purple)',
  'A': 'var(--system-gold)',
  'S': 'var(--system-red)'
};

// --- ATOMIC COMPONENTS ---

const SpectrumBar = ({ progress, isRed = false }: { progress: number, isRed?: boolean }) => {
  let colorClass = 'bar-90';
  if (isRed) {
    colorClass = 'bar-20'; // Red
  } else {
    if (progress >= 100) colorClass = 'bar-100';
    else if (progress <= 20) colorClass = 'bar-20';
    else if (progress <= 60) colorClass = 'bar-60';
  }

  return (
    <div className="spectrum-bar-container">
      <motion.div 
        initial={{ width: 0 }} 
        animate={{ width: `${Math.min(100, Math.max(0, progress))}%` }} 
        className={`spectrum-fill ${colorClass}`} 
      />
    </div>
  );
};

const GlassPanel = ({ children, className = "", style = {}, onClick }: { children: React.ReactNode, className?: string, style?: any, onClick?: () => void }) => (
  <motion.div 
    initial={{ opacity: 0, y: 20 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, margin: "-50px" }}
    onClick={onClick}
    className={`glass-panel ${className}`}
    style={style}
  >
    {children}
  </motion.div>
);

const Floor = ({ id, number, title, children }: { id: string, number: string, title: string, children: React.ReactNode }) => (
  <section id={id} className="floor">
    <motion.div 
      initial={{ opacity: 0, x: -20 }}
      whileInView={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.5 }}
      style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', opacity: 0.6 }}
    >
      <div className="system-font" style={{ fontSize: '0.85rem', color: 'var(--accent-primary)', letterSpacing: '4px' }}>// SEC.0{number} :: {title}</div>
      <div className="system-font" style={{ fontSize: '0.65rem' }}>STABLE_SYNC</div>
    </motion.div>
    {children}
  </section>
);

// --- MAIN SYSTEM ---

const App: React.FC = () => {
  const [activeSubject, setActiveSubject] = useState<number | null>(0);
  const [isExtracting, setIsExtracting] = useState(false);
  const [levelUpFlash, setLevelUpFlash] = useState<number | null>(null);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdInput, setCmdInput] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  
  // Modals
  const [questModalOpen, setQuestModalOpen] = useState(false);
  const [editingQuest, setEditingQuest] = useState<Quest | null>(null);
  const [questFilter, setQuestFilter] = useState<'ALL' | 'ACTIVE' | 'COMPLETED' | 'FAILED'>('ACTIVE');
  const [resetModalOpen, setResetModalOpen] = useState(false);
  
  // Persistent State (Fix 4)
  const [progressState, setProgressState] = useState<ProgressState>(() => loadProgress());

  // Countdown State (Fix 3)
  const [examTimeStr, setExamTimeStr] = useState('');
  const [examProgress, setExamProgress] = useState(0);
  const [examStarted, setExamStarted] = useState(false);

  const { shopItems } = trackerData;
  const quote = MOTIVATIONAL_QUOTES[new Date().getDay() % MOTIVATIONAL_QUOTES.length];

  // Auto-save on any progress state change
  useEffect(() => {
    saveProgress(progressState);
  }, [progressState]);

  useEffect(() => {
    document.body.setAttribute('data-theme', progressState.themeLevel.toString());
  }, [progressState.themeLevel]);

  // Fix 3: Live Countdown Timer
  useEffect(() => {
    const updateCountdown = () => {
      const now = new Date();
      const diffSecs = differenceInSeconds(EXAM_DATE, now);
      
      const totalSecs = differenceInSeconds(EXAM_DATE, START_DATE);
      const passedSecs = differenceInSeconds(now, START_DATE);
      const prog = (passedSecs / totalSecs) * 100;
      setExamProgress(prog);

      if (diffSecs <= 0) {
        setExamStarted(true);
        setExamTimeStr("⚠ EXAM HAS STARTED ⚠");
      } else {
        const d = Math.floor(diffSecs / (3600 * 24));
        const h = Math.floor((diffSecs % (3600 * 24)) / 3600);
        const m = Math.floor((diffSecs % 3600) / 60);
        const s = diffSecs % 60;
        setExamTimeStr(`${d}D ${h.toString().padStart(2, '0')}H ${m.toString().padStart(2, '0')}M ${s.toString().padStart(2, '0')}S`);
      }
    };
    
    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, []);

  // Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setCmdOpen(prev => !prev);
      }
      if (e.key === 'Escape') {
        setCmdOpen(false);
        setQuestModalOpen(false);
        setResetModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Fix 2: Check streak & failed quests
  useEffect(() => {
    const now = new Date();
    const todayStr = format(now, 'yyyy-MM-dd');
    let stateUpdated = false;
    let newQuests = [...progressState.quests];

    // Mark past deadline quests as failed
    newQuests = newQuests.map(q => {
      if (q.status === 'ACTIVE' && q.deadline && new Date(q.deadline) < now) {
        stateUpdated = true;
        return { ...q, status: 'FAILED' as const };
      }
      return q;
    });

    // Check streak
    let newStreak = progressState.streak;
    let newLastCompleted = progressState.lastCompletedDate;

    // Has today been recorded yet?
    if (newLastCompleted !== todayStr) {
      // Check if we missed a day
      if (newLastCompleted) {
        const lastDate = parseISO(newLastCompleted);
        if (differenceInDays(now, lastDate) > 1) {
          // We missed a day entirely, streak resets
          newStreak = 0;
          stateUpdated = true;
        }
      }

      // Check if any failed quests exist that break the streak
      const hasFailedActive = newQuests.some(q => q.status === 'FAILED');
      if (hasFailedActive) {
        newStreak = 0;
        stateUpdated = true;
      }
      
      // Can we increment for today?
      // "Streak only counts days where: at least 1 quest existed AND all of them were completed."

      
      const activeCount = newQuests.filter(q => q.status === 'ACTIVE').length;
      const completedCount = newQuests.filter(q => q.status === 'COMPLETED').length;
      
      if (completedCount > 0 && activeCount === 0 && !hasFailedActive) {
        // We have completed quests and NO active/failed ones left
        newStreak += 1;
        newLastCompleted = todayStr;
        stateUpdated = true;
      }
    }

    if (stateUpdated) {
      setProgressState(prev => ({
        ...prev,
        quests: newQuests,
        streak: newStreak,
        lastCompletedDate: newLastCompleted
      }));
    }
  }, [progressState.quests, progressState.lastCompletedDate, progressState.streak]);

  const handlePurchase = (item: any) => {
    if (progressState.voidCoins >= item.price) {
      if (item.type === 'COSMETIC') {
        setProgressState(prev => ({ ...prev, voidCoins: prev.voidCoins - item.price, themeLevel: item.level || 0 }));
      } else if (item.type === 'AID' && progressState.breakPermits > 0) {
        setProgressState(prev => ({ ...prev, voidCoins: prev.voidCoins - item.price, breakPermits: prev.breakPermits - 1 }));
        alert("Focus Break Activated.");
      } else if (item.type === 'SHADOW') {
        setProgressState(prev => ({ ...prev, voidCoins: prev.voidCoins - item.price, shadows: [...prev.shadows, item.name] }));
        setIsExtracting(true);
      }
    } else {
      alert("INSUFFICIENT_FUNDS");
    }
  };

  // --- PROGRESSION SYSTEM ---
  
  const addXP = (amount: number) => {
    setProgressState(prev => {
      let currentXp = prev.xp + amount;
      let currentLevel = prev.level;
      
      let requiredXp = currentLevel * 100;
      let leveledUp = false;
      
      while (currentXp >= requiredXp) {
        currentXp -= requiredXp;
        currentLevel += 1;
        requiredXp = currentLevel * 100;
        leveledUp = true;
      }

      const rankIndex = Math.min(Math.floor((currentLevel - 1) / 5), RANKS.length - 1);
      const newRank = RANKS[rankIndex] + '-Rank';

      if (leveledUp) {
        setLevelUpFlash(currentLevel);
        setTimeout(() => setLevelUpFlash(null), 3000);
      }

      return {
        ...prev,
        xp: currentXp,
        level: currentLevel,
        rank: newRank,
        voidCoins: prev.voidCoins + 10 // Bonus coins
      };
    });
  };

  // --- FIX 1: UNIT COMPLETION SYSTEM ---

  const handleToggleUnit = (sIdx: number, uIdx: number) => {
    setProgressState(prev => {
      const newSyllabus = JSON.parse(JSON.stringify(prev.syllabus));
      const subject = newSyllabus[sIdx];
      const unit = subject.chapters[uIdx];
      
      if (unit.status === 'LOCKED') return prev;

      const isCompleting = unit.status !== 'COMPLETED';
      unit.status = isCompleting ? 'COMPLETED' : 'UNLOCKED';
      
      // Fix 1: Unlock next unit if completing
      if (isCompleting && uIdx + 1 < subject.chapters.length) {
        subject.chapters[uIdx + 1].status = 'UNLOCKED';
      } else if (!isCompleting && uIdx + 1 < subject.chapters.length) {
        // Optional: lock subsequent units if undoing? The prompt just said 
        // "completing unit 2 unlocks unit 3". We'll keep it simple: 
        // undoing doesn't re-lock instantly to prevent progress loss cascades.
      }
      
      const completedUnits = subject.chapters.filter((c: any) => c.status === 'COMPLETED').length;
      subject.totalProgress = Math.round((completedUnits / subject.chapters.length) * 100);

      // Award XP
      if (isCompleting) {
        setTimeout(() => addXP(50), 0);
      }

      return { ...prev, syllabus: newSyllabus };
    });
  };

  const getGlobalProgress = () => {
    let totalChapters = 0;
    let completedChapters = 0;
    progressState.syllabus.forEach(s => {
      totalChapters += s.chapters.length;
      completedChapters += s.chapters.filter((c:any) => c.status === 'COMPLETED').length;
    });
    return totalChapters === 0 ? 0 : Math.round((completedChapters / totalChapters) * 100);
  };

  // --- FEATURE 2: QUEST SYSTEM ---

  const saveQuest = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const newQuest: Quest = {
      id: editingQuest ? editingQuest.id : uuidv4(),
      title: formData.get('title') as string,
      description: formData.get('description') as string,
      rank: formData.get('rank') as QuestRank,
      xpReward: parseInt(formData.get('xpReward') as string) || 100,
      deadline: formData.get('deadline') as string,
      status: editingQuest ? editingQuest.status : 'ACTIVE'
    };

    setProgressState(prev => {
      let newQuests;
      if (editingQuest) {
        newQuests = prev.quests.map(q => q.id === editingQuest.id ? newQuest : q);
      } else {
        newQuests = [...prev.quests, newQuest];
      }
      return { ...prev, quests: newQuests };
    });

    setQuestModalOpen(false);
    setEditingQuest(null);
  };

  const deleteQuest = (id: string) => {
    setProgressState(prev => ({ ...prev, quests: prev.quests.filter(q => q.id !== id) }));
  };

  const toggleQuestCompletion = (id: string) => {
    const quest = progressState.quests.find(q => q.id === id);
    if (!quest) return;

    setProgressState(prev => {
      const newQuests = prev.quests.map(q => {
        if (q.id === id) {
          if (q.status === 'ACTIVE') return { ...q, status: 'COMPLETED' };
          if (q.status === 'COMPLETED') return { ...q, status: 'ACTIVE' };
        }
        return q;
      });

      if (quest.status === 'ACTIVE') {
        setTimeout(() => addXP(quest.xpReward), 0);
      }

      return { ...prev, quests: newQuests };
    });
  };

  const filteredQuests = progressState.quests.filter(q => questFilter === 'ALL' || q.status === questFilter);

  // --- FIX 4: FULL RESET ---
  
  const handleFullReset = () => {
    clearProgress();
    window.location.reload();
  };

  // --- RENDER HELPERS ---

  const radarData = {
    labels: progressState.syllabus.map(s => s.subject.split(' ')[0]),
    datasets: [{
      label: 'Sync',
      data: progressState.syllabus.map(s => s.totalProgress || 0),
      backgroundColor: 'rgba(0, 242, 255, 0.1)',
      borderColor: '#00f2ff',
      pointBackgroundColor: '#8b5cf6',
      borderWidth: 2,
    }]
  };

  const subjectColors = ['var(--system-cyan)', 'var(--system-purple)', 'var(--system-gold)', 'var(--system-red)'];
  const scrollToFloor = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });

  return (
    <>
      <div className="scroll-container">
        
        {/* --- MODALS --- */}
        <AnimatePresence>
          {isExtracting && (
             <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="arise-overlay">
               <motion.div animate={{ scale: [0.8, 1.1, 1] }} transition={{ duration: 1 }} style={{ textAlign: 'center' }}>
                 <h1 className="system-font" style={{ fontSize: '8rem', color: 'var(--accent-primary)', textShadow: '0 0 50px var(--accent-glow)' }}>ARISE</h1>
                 <button onClick={() => setIsExtracting(false)} style={{ marginTop: '2rem', background: 'transparent', border: '1px solid var(--accent-primary)', color: 'var(--accent-primary)', padding: '1rem 2rem', cursor: 'pointer' }}>RECEIVE_POWER</button>
               </motion.div>
             </motion.div>
          )}

          {levelUpFlash !== null && (
             <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="arise-overlay" style={{ background: 'rgba(0, 242, 255, 0.2)' }}>
               <motion.div animate={{ scale: [0.8, 1.2, 1] }} transition={{ duration: 0.5 }} style={{ textAlign: 'center' }}>
                 <h1 className="system-font" style={{ fontSize: '6rem', color: 'var(--accent-primary)', textShadow: '0 0 50px var(--accent-glow)' }}>LEVEL UP</h1>
                 <h2 className="system-font" style={{ fontSize: '2rem', color: 'white' }}>Rank {progressState.rank} Achieved</h2>
               </motion.div>
             </motion.div>
          )}

          {cmdOpen && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="cmd-palette-overlay" onClick={() => setCmdOpen(false)}>
              <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} className="cmd-palette" onClick={e => e.stopPropagation()}>
                <div style={{ display: 'flex', alignItems: 'center', padding: '0 1rem', borderBottom: '1px solid var(--glass-border)' }}>
                  <Search size={20} color="var(--system-text-dim)" />
                  <input autoFocus className="cmd-input" placeholder="Type a command or search..." value={cmdInput} onChange={e => setCmdInput(e.target.value)} />
                </div>
                <div style={{ padding: '1rem', color: 'var(--system-text-dim)', fontSize: '0.8rem' }}>
                  <div className="nav-item" onClick={() => { scrollToFloor('core'); setCmdOpen(false); }}>Go to Core Bios</div>
                  <div className="nav-item" onClick={() => { scrollToFloor('quests'); setCmdOpen(false); }}>Open Quest Board</div>
                  <div className="nav-item" onClick={() => { scrollToFloor('oracle'); setCmdOpen(false); }}>Go to Oracle Net</div>
                  <div className="nav-item" onClick={() => { scrollToFloor('void'); setCmdOpen(false); }}>Go to Void Chamber</div>
                  <div className="nav-item" onClick={() => { scrollToFloor('shop'); setCmdOpen(false); }}>Open Armory</div>
                  <div className="nav-item" onClick={() => { setResetModalOpen(true); setCmdOpen(false); }} style={{ color: 'var(--system-red)' }}>System Settings / Factory Reset</div>
                </div>
              </motion.div>
            </motion.div>
          )}

          {questModalOpen && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/80 backdrop-blur-md z-[1000] flex items-center justify-center p-0 md:p-4" onClick={() => setQuestModalOpen(false)}>
              <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} className="w-full h-full md:h-auto md:max-w-[600px] bg-[#0a0a0f] md:border border-white/10 md:rounded-xl shadow-2xl p-6 md:p-8 overflow-y-auto flex flex-col justify-center" onClick={e => e.stopPropagation()}>
                <h2 className="system-font text-xl text-[var(--accent-primary)] mb-6">{editingQuest ? 'EDIT QUEST' : 'ISSUE NEW QUEST'}</h2>
                <form onSubmit={saveQuest} className="flex flex-col gap-4">
                  <input name="title" defaultValue={editingQuest?.title} placeholder="Quest Title" required className="w-full p-3 md:p-4 bg-white/5 border border-white/10 text-white rounded" />
                  <textarea name="description" defaultValue={editingQuest?.description} placeholder="Quest Description..." rows={3} className="w-full p-3 md:p-4 bg-white/5 border border-white/10 text-white rounded" />
                  <div className="flex flex-col md:flex-row gap-4 w-full">
                    <select name="rank" defaultValue={editingQuest?.rank || 'D'} className="w-full md:flex-1 p-3 md:p-4 bg-[#1a1a24] border border-white/10 text-white rounded">
                      <option value="E">E-Rank (Trivial)</option>
                      <option value="D">D-Rank (Easy)</option>
                      <option value="C">C-Rank (Normal)</option>
                      <option value="B">B-Rank (Hard)</option>
                      <option value="A">A-Rank (Extreme)</option>
                      <option value="S">S-Rank (Nightmare)</option>
                    </select>
                    <input name="xpReward" type="number" defaultValue={editingQuest?.xpReward || 100} placeholder="XP Reward" required className="w-full md:flex-1 p-3 md:p-4 bg-white/5 border border-white/10 text-white rounded" />
                  </div>
                  <input name="deadline" type="datetime-local" defaultValue={editingQuest?.deadline} className="w-full p-3 md:p-4 bg-white/5 border border-white/10 text-white rounded" />
                  <div className="flex flex-col md:flex-row gap-4 mt-4 w-full">
                    <button type="submit" className="system-font w-full md:flex-1 p-4 bg-[var(--accent-primary)] text-black font-bold rounded cursor-pointer">{editingQuest ? 'UPDATE' : 'MANIFEST'}</button>
                    <button type="button" onClick={() => setQuestModalOpen(false)} className="system-font w-full md:flex-1 p-4 bg-transparent border border-white/20 text-white rounded cursor-pointer">CANCEL</button>
                  </div>
                </form>
              </motion.div>
            </motion.div>
          )}

          {resetModalOpen && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="cmd-palette-overlay" onClick={() => setResetModalOpen(false)}>
              <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} className="glass-panel" style={{ maxWidth: '500px', border: '1px solid var(--system-red)', textAlign: 'center' }} onClick={e => e.stopPropagation()}>
                <AlertTriangle size={48} color="var(--system-red)" style={{ margin: '0 auto 1rem auto' }} />
                <h2 className="system-font" style={{ color: 'var(--system-red)', marginBottom: '1rem' }}>SYSTEM PURGE WARNING</h2>
                <p style={{ color: 'var(--system-text-dim)', marginBottom: '2rem', lineHeight: '1.5' }}>
                  Are you sure? This will wipe ALL quest completions, unit progress, and XP. This cannot be undone. All data will be returned to the void.
                </p>
                <div style={{ display: 'flex', gap: '1rem' }}>
                  <button onClick={handleFullReset} className="system-font" style={{ flex: 1, padding: '1rem', background: 'rgba(255,0,0,0.2)', border: '1px solid var(--system-red)', color: 'var(--system-red)', borderRadius: '4px', cursor: 'pointer' }}>CONFIRM PURGE</button>
                  <button onClick={() => setResetModalOpen(false)} className="system-font" style={{ flex: 1, padding: '1rem', background: 'transparent', border: '1px solid var(--glass-border)', color: 'white', borderRadius: '4px', cursor: 'pointer' }}>ABORT</button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* HEADER */}
        <header className="fixed top-0 left-0 right-0 z-50 bg-gradient-to-b from-black/80 to-transparent backdrop-blur-sm px-4 py-4 md:py-6 md:px-16 flex flex-col md:flex-row md:items-center justify-between border-b border-white/5 md:border-none">
          <div className="flex items-center justify-between w-full md:w-auto">
            <div className="system-font text-sm text-[var(--accent-primary)] flex items-center gap-2">
              <Activity size={16} /> VOID_MONARCH_OS <span className="kbd-hint hidden md:inline-block">v2.1</span>
            </div>
            <button className="md:hidden text-white" onClick={() => setMenuOpen(!menuOpen)}>
              {menuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
          
          <div className={`${menuOpen ? 'flex' : 'hidden'} md:flex flex-col md:flex-row gap-4 mt-4 md:mt-0 items-start md:items-center w-full md:w-auto`}>
            {/* XP Bar in Header (Feature 3) */}
            <div className="flex items-center gap-4 w-full md:w-[200px] mt-2 md:mt-0 order-3 md:order-1">
              <div className="system-font text-xs">LVL {progressState.level}</div>
              <div className="flex-1">
                <SpectrumBar progress={(progressState.xp / (progressState.level * 100)) * 100} />
              </div>
            </div>
            
            <div className="nav-item flex items-center gap-2 order-1 md:order-2 w-full md:w-auto">
              <Zap size={14} color="var(--accent-primary)" />
              <span className="system-font text-sm">{progressState.voidCoins} VC</span>
            </div>
            <div className="nav-item flex items-center gap-2 bg-white/5 rounded-md px-3 py-2 cursor-pointer w-full md:w-auto order-2 md:order-3" onClick={() => { setCmdOpen(true); setMenuOpen(false); }}>
              <Command size={14} /> <span className="text-sm">Cmd <span className="kbd-hint hidden md:inline-block">⌘K</span></span>
            </div>
          </div>
        </header>
        
        <div className="floor-indicator">
          {[
            { id: 'hero', name: 'NEXUS' },
            { id: 'core', name: 'CORE BIOS' },
            { id: 'quests', name: 'QUEST BOARD' },
            { id: 'oracle', name: 'ORACLE NET' },
            { id: 'void', name: 'VOID' },
            { id: 'shop', name: 'SHOP' }
          ].map((f, i) => (
            <div key={f.id} className="floor-dot" onClick={() => scrollToFloor(f.id)}>
              <span style={{ fontSize: '0.5rem' }}>0{i}</span> {f.name}
            </div>
          ))}
        </div>

        {/* HERO SECTION */}
        <section id="hero" className="floor !px-4 md:!px-16" style={{ justifyContent: 'center', alignItems: 'center', textAlign: 'center' }}>
          <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.8 }} className="w-full">
            <h1 className="system-font text-3xl md:text-6xl font-black mb-4 drop-shadow-[0_0_40px_var(--accent-glow)]">
              WELCOME BACK, MONARCH.
            </h1>
            <p className="text-sm md:text-xl text-gray-400 mb-8 italic">
              "{quote}"
            </p>
            <div className="flex flex-col md:flex-row justify-center gap-4 md:gap-8 w-full">
              {/* Fix 3: Exam Countdown Timer */}
              <GlassPanel 
                className={`w-full md:w-auto p-6 md:p-8 ${examStarted ? 'border-red-500 shadow-[0_0_20px_rgba(255,0,0,0.3)] animate-pulse' : ''}`}
              >
                <Clock size={32} color={examStarted ? 'var(--system-red)' : 'var(--accent-primary)'} className="mb-4 mx-auto" />
                <div className={`system-font text-2xl md:text-4xl ${examStarted ? 'text-red-500' : 'text-white'}`}>{examTimeStr}</div>
                <div className={`stat-label mt-1 ${examStarted ? 'text-red-500' : 'text-gray-400'}`}>UNTIL EXAM (MAY 2, 2026)</div>
                <div className="mt-4">
                  <SpectrumBar progress={examProgress} isRed={examStarted} />
                </div>
              </GlassPanel>
              
              <GlassPanel className="w-full md:w-auto p-6 md:p-8">
                <Target size={32} color="var(--accent-secondary)" className="mb-4 mx-auto" />
                <div className="system-font text-2xl md:text-4xl text-[var(--accent-secondary)]">{getGlobalProgress()}%</div>
                <div className="stat-label mt-1">SYSTEM COMPLETION</div>
              </GlassPanel>
            </div>
          </motion.div>
        </section>

        {/* FLOOR 01: CORE BIOS (Unit Completion System) */}
        <Floor id="core" number="01" title="CORE BIOS">
          <div className="grid grid-cols-1 md:grid-cols-[300px_1fr_300px] gap-4 md:gap-8 flex-1 min-h-0 w-full px-4 md:px-0">
            <aside className="flex flex-col gap-4 md:gap-8">
              <GlassPanel className="text-center p-4 md:p-6 w-full">
                <div className="relative inline-block mb-4 md:mb-6">
                  <div className="w-[60px] h-[60px] md:w-[80px] md:h-[80px] rounded-full border-2 border-[var(--accent-primary)] shadow-[0_0_20px_var(--accent-glow)] flex items-center justify-center">
                    <User size={32} className="md:w-10 md:h-10" />
                  </div>
                </div>
                <h2 className="system-font text-lg md:text-xl text-white">{progressState.level > 10 ? 'Awakened' : 'Unawakened'}</h2>
                <div className="stat-label text-[var(--accent-primary)] mt-2">{progressState.rank}</div>
                <div className="mt-6 md:mt-8 text-left">
                   <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginBottom: '0.5rem' }}>
                      <span className="system-font">LVL.{progressState.level}</span>
                      <span className="system-font" style={{ color: 'var(--system-text-dim)' }}>{progressState.xp} / {progressState.level * 100} XP</span>
                   </div>
                   <SpectrumBar progress={(progressState.xp / (progressState.level * 100)) * 100} />
                </div>
              </GlassPanel>
            </aside>

            <main className="internal-scroll w-full order-3 md:order-2">
               <h2 className="system-font text-lg md:text-xl mb-4 md:mb-8 flex items-center gap-3">
                  <BookOpen size={20} color="var(--accent-primary)" />
                  ACTIVE SYLLABUS
               </h2>
               <div className="flex flex-col gap-4 md:gap-6">
                  {progressState.syllabus.map((s, idx) => (
                    <GlassPanel key={s.subject} style={{ padding: '1.5rem', cursor: 'pointer', borderLeft: `4px solid ${subjectColors[idx % subjectColors.length]}` }}>
                      <div onClick={() => setActiveSubject(activeSubject === idx ? null : idx)} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                         <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                            <ChevronRight size={16} style={{ transform: activeSubject === idx ? 'rotate(90deg)' : 'none', transition: '0.2s' }} />
                            <span className="system-font" style={{ fontSize: '1.1rem' }}>{s.subject}</span>
                         </div>
                         <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                           <span className="system-font" style={{ fontSize: '0.85rem', color: 'var(--system-text-dim)' }}>
                             {s.chapters.filter((c:any) => c.status === 'COMPLETED').length} / {s.chapters.length} UNITS
                           </span>
                           <span className="system-font" style={{ fontSize: '1rem', color: 'var(--accent-primary)' }}>{s.totalProgress}%</span>
                         </div>
                      </div>
                      <div style={{ marginTop: '1rem' }}><SpectrumBar progress={s.totalProgress} /></div>
                      
                      <AnimatePresence>
                        {activeSubject === idx && (
                          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} style={{ overflow: 'hidden' }}>
                             <div style={{ marginTop: '1.5rem', paddingLeft: '2rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                               {s.chapters.map((unit:any, uIdx:number) => {
                                 const isCompleted = unit.status === 'COMPLETED';
                                 const isLocked = unit.status === 'LOCKED';
                                 return (
                                   <div key={unit.name} style={{ display: 'flex', alignItems: 'center', gap: '1rem', fontSize: '0.9rem', opacity: isLocked ? 0.3 : (isCompleted ? 0.6 : 1), transition: '0.3s' }}>
                                      <motion.div 
                                        whileTap={!isLocked ? { scale: 0.8 } : undefined}
                                        onClick={(e) => { e.stopPropagation(); if (!isLocked) handleToggleUnit(idx, uIdx); }}
                                        style={{ cursor: isLocked ? 'not-allowed' : 'pointer', position: 'relative' }}
                                      >
                                        {isCompleted ? 
                                          <CheckCircle2 size={20} color="var(--system-cyan)" style={{ filter: 'drop-shadow(0 0 8px var(--system-cyan))' }} /> : 
                                          isLocked ? <Lock size={18} color="var(--system-text-dim)" /> :
                                          <div style={{ width: '20px', height: '20px', borderRadius: '50%', border: '2px solid var(--system-text-dim)' }} />
                                        }
                                      </motion.div>
                                      <span style={{ textDecoration: isCompleted ? 'line-through' : 'none', color: isCompleted ? 'var(--system-text-dim)' : 'white' }}>{unit.name}</span>
                                      
                                      {isCompleted && (
                                        <button onClick={(e) => { e.stopPropagation(); handleToggleUnit(idx, uIdx); }} style={{ marginLeft: 'auto', background: 'transparent', border: 'none', color: 'var(--system-text-dim)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.7rem' }}>
                                          <RotateCcw size={12} /> UNDO
                                        </button>
                                      )}
                                      {isLocked && <span className="stat-label" style={{ marginLeft: 'auto' }}>LOCKED</span>}
                                   </div>
                                 );
                               })}
                             </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </GlassPanel>
                  ))}
               </div>
            </main>

            <aside className="w-full order-2 md:order-3">
               <GlassPanel className="h-full flex flex-col justify-between p-4 md:p-6 w-full">
                  <div>
                     <h3 className="system-font" style={{ fontSize: '0.8rem', color: 'var(--accent-primary)', marginBottom: '1.5rem' }}>RADAR SYNC</h3>
                     <div style={{ height: '220px' }}>
                        <Radar data={radarData} options={{ maintainAspectRatio: false, scales: { r: { grid: { color: 'rgba(255,255,255,0.05)' }, angleLines: { color: 'rgba(255,255,255,0.05)' }, ticks: { display: false }, pointLabels: { font: { family: 'Orbitron', size: 10 }, color: '#8b949e' } } }, plugins: { legend: { display: false } } }} />
                     </div>
                  </div>
               </GlassPanel>
            </aside>
          </div>
        </Floor>

        {/* FLOOR 02: QUEST BOARD */}
        <Floor id="quests" number="02" title="QUEST BOARD">
          <div className="w-full max-w-[1000px] mx-auto px-4 md:px-0">
            <GlassPanel className="p-4 md:p-8 w-full">
              <div className="flex flex-col md:flex-row justify-between md:items-center gap-4 mb-6 md:mb-8">
                <h2 className="system-font text-xl md:text-2xl flex items-center gap-3">
                  <Target size={24} color="var(--accent-primary)" />
                  SYSTEM QUESTS
                </h2>
                <button onClick={() => setQuestModalOpen(true)} className="system-font w-full md:w-auto p-3 md:py-3 md:px-6 bg-[rgba(0,242,255,0.1)] border border-[var(--accent-primary)] text-[var(--accent-primary)] rounded cursor-pointer flex justify-center items-center gap-2">
                  <Plus size={16} /> ADD QUEST
                </button>
              </div>

              <div className="flex overflow-x-auto gap-2 mb-6 md:mb-8 border-b border-white/10 pb-4 scrollbar-hide">
                {['ALL', 'ACTIVE', 'COMPLETED', 'FAILED'].map(filter => (
                  <button key={filter} onClick={() => setQuestFilter(filter as any)} className={`system-font whitespace-nowrap px-4 py-2 rounded cursor-pointer ${questFilter === filter ? 'bg-white/10 text-white' : 'bg-transparent text-gray-500'}`}>
                    {filter}
                  </button>
                ))}
              </div>

              <div className="internal-scroll flex flex-col gap-4 md:gap-6 max-h-[500px]">
                {filteredQuests.length === 0 ? (
                  <div style={{ textAlign: 'center', color: 'var(--system-text-dim)', padding: '3rem 0', fontStyle: 'italic' }}>No quests found in this category.</div>
                ) : filteredQuests.map((q) => {
                  const rankColor = rankColors[q.rank as QuestRank];
                  const isCompleted = q.status === 'COMPLETED';
                  const isFailed = q.status === 'FAILED';
                  
                  return (
                    <div key={q.id} style={{ 
                      display: 'flex', alignItems: 'center', gap: '1.5rem', padding: '1.5rem', 
                      background: isFailed ? 'rgba(255,0,0,0.05)' : 'rgba(255,255,255,0.02)', 
                      borderRadius: '8px', 
                      border: `1px solid ${isFailed ? 'var(--system-red)' : rankColor}`, 
                      boxShadow: `0 0 15px ${isFailed ? 'rgba(255,0,0,0.1)' : rankColor + '20'}`,
                      opacity: isCompleted ? 0.6 : 1, 
                      transition: 'all 0.3s' 
                    }}>
                      <motion.div whileTap={{ scale: 0.8 }} onClick={() => toggleQuestCompletion(q.id)} style={{ cursor: 'pointer' }}>
                        {isCompleted ? 
                          <CheckCircle2 size={28} color="var(--system-cyan)" style={{ filter: 'drop-shadow(0 0 8px var(--system-cyan))' }} /> : 
                          isFailed ? <X size={28} color="var(--system-red)" /> :
                          <div style={{ width: '28px', height: '28px', borderRadius: '50%', border: `2px solid ${rankColor}` }} />
                        }
                      </motion.div>
                      
                      <div className="flex-1 w-full">
                        <div className="flex items-center gap-3 mb-2">
                          <span className={`system-font text-base md:text-xl ${isCompleted || isFailed ? 'line-through' : 'none'} ${isFailed ? 'text-red-500' : 'text-white'}`}>{q.title}</span>
                          <span className="system-font text-[0.65rem] md:text-xs px-2 py-1 rounded border" style={{ background: rankColor + '30', color: rankColor, borderColor: rankColor }}>{q.rank}-RANK</span>
                        </div>
                        <div className="text-sm text-gray-400 mb-3">{q.description}</div>
                        
                        <div className="flex flex-col sm:flex-row gap-2 sm:gap-6 text-xs text-gray-500">
                          <span className="system-font text-[var(--accent-secondary)]">REWARD: {q.xpReward} XP</span>
                          {q.deadline && <span>DEADLINE: {format(new Date(q.deadline), 'MMM dd, HH:mm')}</span>}
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button onClick={() => { setEditingQuest(q); setQuestModalOpen(true); }} style={{ background: 'transparent', border: '1px solid var(--glass-border)', padding: '0.5rem', borderRadius: '4px', cursor: 'pointer', color: 'white' }}>
                          <Edit2 size={16} />
                        </button>
                        <button onClick={() => deleteQuest(q.id)} style={{ background: 'transparent', border: '1px solid var(--system-red)', padding: '0.5rem', borderRadius: '4px', cursor: 'pointer', color: 'var(--system-red)' }}>
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </GlassPanel>
          </div>
        </Floor>

        {/* FLOOR 03: ORACLE NET */}
        <Floor id="oracle" number="03" title="ORACLE NET">
          <div style={{ display: 'flex', justifyContent: 'center', width: '100%' }}>
            <GlassPanel style={{ display: 'flex', flexDirection: 'column', width: '100%', maxWidth: '600px' }}>
              <h3 className="system-font" style={{ fontSize: '1rem', marginBottom: '1.5rem' }}>STREAK TRACKER</h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '0.5rem' }}>
                 {Array.from({ length: 35 }).map((_, i) => (
                   <div key={i} style={{ aspectRatio: '1', borderRadius: '4px', background: i < progressState.streak ? 'var(--accent-primary)' : 'rgba(255,255,255,0.05)', opacity: i < progressState.streak ? 1 : 0.3 }} />
                 ))}
              </div>
              <div style={{ marginTop: '2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div className="system-font" style={{ fontSize: '2rem', color: 'var(--accent-primary)' }}>{progressState.streak}</div>
                  <div className="stat-label">DAY STREAK</div>
                </div>
                <Terminal size={32} color="var(--system-text-dim)" />
              </div>
            </GlassPanel>
          </div>
        </Floor>

        {/* FLOOR 04: VOID CHAMBER */}
        <Floor id="void" number="04" title="VOID CHAMBER">
          <GlassPanel className="min-h-[500px] flex flex-col items-center justify-center w-full bg-[radial-gradient(circle_at_center,rgba(139,92,246,0.1)_0%,transparent_70%)] px-4 md:px-0">
            <Skull size={64} color="var(--accent-secondary)" className="drop-shadow-[0_0_20px_var(--accent-secondary)]" />
            <h2 className="system-font text-2xl md:text-4xl mt-8 tracking-[8px]">SHADOW ARMY</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-8 mt-8 md:mt-16 w-full max-w-[800px]">
              {(!progressState.shadows || progressState.shadows.length === 0) ? [1,2,3,4].map(i => (
                <div key={i} style={{ height: '120px', border: '1px dashed rgba(255,255,255,0.1)', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <span className="system-font" style={{ fontSize: '0.8rem', opacity: 0.3 }}>VACANT</span>
                </div>
              )) : progressState.shadows.map((s: string, idx: number) => (
                <div key={idx} style={{ height: '120px', border: '1px solid var(--accent-primary)', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--accent-dim)', boxShadow: '0 0 20px var(--accent-dim)' }}>
                  <span className="system-font" style={{ fontSize: '1rem', color: 'var(--system-text)' }}>{s}</span>
                </div>
              ))}
            </div>
          </GlassPanel>
        </Floor>

        {/* FLOOR 05: THE ARMORY */}
        <Floor id="shop" number="05" title="THE ARMORY">
           <div className="internal-scroll grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-8 flex-1 w-full px-4 md:px-0 pb-16">
              {shopItems && shopItems.map((item: any) => (
                <GlassPanel key={item.id} className="flex flex-col gap-6 cursor-pointer w-full p-4 md:p-6" onClick={() => handlePurchase(item)}>
                   <div className="flex justify-between items-start">
                      <div className="p-4 bg-black/50 rounded-lg border border-white/10">
                         {item.type === 'SHADOW' && <Skull size={24} color="var(--accent-secondary)" />}
                         {item.type === 'AID' && <Coffee size={24} color="var(--system-gold)" />}
                         {item.type === 'COSMETIC' && <Palette size={24} color="var(--accent-primary)" />}
                      </div>
                      <span className="system-font" style={{ fontSize: '1rem', color: 'var(--accent-primary)', background: 'var(--accent-dim)', padding: '0.4rem 0.8rem', borderRadius: '4px' }}>{item.price} VC</span>
                   </div>
                   <div>
                     <h4 className="system-font" style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>{item.name}</h4>
                     <p style={{ fontSize: '0.85rem', color: 'var(--system-text-dim)', lineHeight: '1.5' }}>{item.desc}</p>
                   </div>
                   <button className="system-font" style={{ marginTop: 'auto', width: '100%', padding: '1rem', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--accent-primary)', color: 'var(--accent-primary)', fontSize: '0.8rem', cursor: 'pointer', borderRadius: '6px', transition: 'all 0.2s' }} onMouseOver={e => e.currentTarget.style.background = 'var(--accent-primary)'} onMouseOut={e => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}>ACQUIRE</button>
                </GlassPanel>
              ))}
           </div>
        </Floor>

      </div>

      <div className="status-bar">
        <div style={{ display: 'flex', gap: '1.5rem' }}>
          <span><span style={{ color: 'var(--accent-primary)' }}>master</span>*</span>
          <span>UTF-8</span>
          <span>Void System Active</span>
        </div>
        <div style={{ display: 'flex', gap: '1.5rem' }}>
          <span>Ln 1, Col 1</span>
          <span>Last Sync: {format(new Date(), 'HH:mm:ss')}</span>
        </div>
      </div>
    </>
  );
};

export default App;
