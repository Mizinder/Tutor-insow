import React from 'react';
import { 
  Award, 
  BookOpen, 
  Flame, 
  MessageSquare, 
  Sparkles, 
  Volume2, 
  Bookmark, 
  CheckCircle2, 
  Trophy, 
  Languages, 
  ChevronRight,
  RefreshCw,
  Home,
  Sun,
  Moon
} from 'lucide-react';
import { DifficultyLevel, SavedWord, UserProgress } from './types';
import Dashboard, { ACHIEVEMENTS } from './components/Dashboard';
import ExerciseSession from './components/ExerciseSession';
import DictionaryHelper from './components/DictionaryHelper';
import TutorChat from './components/TutorChat';

const DEFAULT_PROGRESS: UserProgress = {
  level: 'Basic',
  xp: 0,
  streak: 1,
  lastStudyDate: null,
  completedSessions: 0,
  savedWordsCount: 0,
  unlockedAchievements: []
};

export default function App() {
  const [activeTab, setActiveTab] = React.useState<'dashboard' | 'dictionary' | 'chat' | 'exercise_session'>('dashboard');
  const [sessionConfig, setSessionConfig] = React.useState<{ theme: string; level: DifficultyLevel } | null>(null);
  
  // Dark Mode state
  const [darkMode, setDarkMode] = React.useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('english_learner_dark_mode');
      if (saved) return saved === 'true';
    } catch (e) {
      console.error('Error loading dark mode:', e);
    }
    return false;
  });

  // Sync dark mode state to HTML/body tag
  React.useEffect(() => {
    localStorage.setItem('english_learner_dark_mode', String(darkMode));
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  // Voice selection state (male or female)
  const [voiceGender, setVoiceGender] = React.useState<'female' | 'male'>(() => {
    try {
      const saved = localStorage.getItem('english_learner_voice_gender');
      if (saved === 'male' || saved === 'female') {
        return saved;
      }
    } catch (e) {
      console.error('Error loading voice gender:', e);
    }
    return 'female';
  });

  // Sync voice gender to localStorage
  React.useEffect(() => {
    localStorage.setItem('english_learner_voice_gender', voiceGender);
  }, [voiceGender]);

  // Student progress state
  const [progress, setProgress] = React.useState<UserProgress>(() => {
    try {
      const saved = localStorage.getItem('english_learner_progress');
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.error('Error loading progress:', e);
    }
    return DEFAULT_PROGRESS;
  });

  // Saved vocabulary state
  const [savedWords, setSavedWords] = React.useState<SavedWord[]>(() => {
    try {
      const saved = localStorage.getItem('english_learner_saved_words');
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.error('Error loading saved words:', e);
    }
    return [];
  });

  // Achievements & Level Up toast states
  const [newAchievementsUnlocked, setNewAchievementsUnlocked] = React.useState<string[]>([]);
  const [showLevelUpScreen, setShowLevelUpScreen] = React.useState<{ oldLevel: number; newLevel: number } | null>(null);

  // Sync state changes to localStorage
  React.useEffect(() => {
    localStorage.setItem('english_learner_progress', JSON.stringify(progress));
  }, [progress]);

  React.useEffect(() => {
    localStorage.setItem('english_learner_saved_words', JSON.stringify(savedWords));
  }, [savedWords]);

  // Handle continuous streaks on mount
  React.useEffect(() => {
    const todayStr = new Date().toLocaleDateString('en-US');
    if (progress.lastStudyDate) {
      const lastDate = new Date(progress.lastStudyDate);
      const today = new Date();
      const diffTime = Math.abs(today.getTime() - lastDate.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      if (diffDays === 1) {
        // Increment streak!
        setProgress(prev => ({
          ...prev,
          streak: prev.streak + 1,
          lastStudyDate: todayStr
        }));
      } else if (diffDays > 1) {
        // Reset streak to 1
        setProgress(prev => ({
          ...prev,
          streak: 1,
          lastStudyDate: todayStr
        }));
      }
    } else {
      // First study action
      setProgress(prev => ({
        ...prev,
        lastStudyDate: todayStr
      }));
    }
  }, []);

  // Utility to determine Level Number from XP
  const getLevelNumber = (xp: number) => {
    if (xp < 100) return 1;
    if (xp < 250) return 2;
    if (xp < 500) return 3;
    if (xp < 1000) return 4;
    return 5;
  };

  // Central Gamification checker (runs after user updates state)
  const checkAchievementsAndLevels = (updatedProgress: UserProgress, updatedWords: SavedWord[]) => {
    const unlocked = [...updatedProgress.unlockedAchievements];
    const newUnlockedList: string[] = [];
    let xpBonusEarned = 0;

    // 1. "first_steps" - Concluir 1 sessão
    if (!unlocked.includes('first_steps') && updatedProgress.completedSessions >= 1) {
      unlocked.push('first_steps');
      newUnlockedList.push('first_steps');
      xpBonusEarned += 20;
    }

    // 2. "vocabulary_builder" - Salvar 5 palavras
    if (!unlocked.includes('vocabulary_builder') && updatedWords.length >= 5) {
      unlocked.push('vocabulary_builder');
      newUnlockedList.push('vocabulary_builder');
      xpBonusEarned += 30;
    }

    // 3. "streak_3" - Ofensiva de 3 dias
    if (!unlocked.includes('streak_3') && updatedProgress.streak >= 3) {
      unlocked.push('streak_3');
      newUnlockedList.push('streak_3');
      xpBonusEarned += 50;
    }

    // 4. "xp_champion" - Acumular 300 XP
    if (!unlocked.includes('xp_champion') && updatedProgress.xp >= 300) {
      unlocked.push('xp_champion');
      newUnlockedList.push('xp_champion');
      xpBonusEarned += 100;
    }

    // Check level-up threshold
    const oldLevelNum = getLevelNumber(updatedProgress.xp);
    const newLevelNum = getLevelNumber(updatedProgress.xp + xpBonusEarned);

    if (newLevelNum > oldLevelNum) {
      setShowLevelUpScreen({ oldLevel: oldLevelNum, newLevel: newLevelNum });
    }

    if (newUnlockedList.length > 0 || xpBonusEarned > 0) {
      setNewAchievementsUnlocked(newUnlockedList);
      setProgress(prev => ({
        ...prev,
        xp: prev.xp + xpBonusEarned,
        unlockedAchievements: unlocked
      }));
    }
  };

  const handleStartSession = (theme: string, level: DifficultyLevel) => {
    setSessionConfig({ theme, level });
    setActiveTab('exercise_session');
  };

  const handleSessionComplete = (xpEarned: number) => {
    const oldLevelNum = getLevelNumber(progress.xp);
    const updatedXp = progress.xp + xpEarned;
    const newLevelNum = getLevelNumber(updatedXp);

    if (newLevelNum > oldLevelNum) {
      setShowLevelUpScreen({ oldLevel: oldLevelNum, newLevel: newLevelNum });
    }

    const updatedProgress: UserProgress = {
      ...progress,
      xp: updatedXp,
      completedSessions: progress.completedSessions + 1,
      lastStudyDate: new Date().toLocaleDateString('en-US')
    };

    setProgress(updatedProgress);
    setActiveTab('dashboard');
    setSessionConfig(null);

    // Run gamification audit
    checkAchievementsAndLevels(updatedProgress, savedWords);
  };

  const handleSaveWord = (word: SavedWord) => {
    const updatedWords = [...savedWords, word];
    setSavedWords(updatedWords);

    const updatedProgress = {
      ...progress,
      savedWordsCount: updatedWords.length
    };
    setProgress(updatedProgress);

    // Run gamification audit
    checkAchievementsAndLevels(updatedProgress, updatedWords);
  };

  const handleRemoveWord = (wordText: string) => {
    const updatedWords = savedWords.filter(w => w.word.toLowerCase() !== wordText.toLowerCase());
    setSavedWords(updatedWords);
    setProgress(prev => ({
      ...prev,
      savedWordsCount: updatedWords.length
    }));
  };

  const handleAwardXp = (xpEarned: number) => {
    const oldLevelNum = getLevelNumber(progress.xp);
    const updatedXp = progress.xp + xpEarned;
    const newLevelNum = getLevelNumber(updatedXp);

    if (newLevelNum > oldLevelNum) {
      setShowLevelUpScreen({ oldLevel: oldLevelNum, newLevel: newLevelNum });
    }

    const updatedProgress: UserProgress = {
      ...progress,
      xp: updatedXp,
      lastStudyDate: new Date().toLocaleDateString('en-US')
    };

    setProgress(updatedProgress);

    // Run gamification audit
    checkAchievementsAndLevels(updatedProgress, savedWords);
  };

  const handleResetProgress = () => {
    setProgress(DEFAULT_PROGRESS);
    setSavedWords([]);
    localStorage.removeItem('english_learner_progress');
    localStorage.removeItem('english_learner_saved_words');
    setActiveTab('dashboard');
    setSessionConfig(null);
  };

  const handleCloseToast = () => {
    setNewAchievementsUnlocked([]);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 dark:bg-slate-950 dark:text-slate-100 flex flex-col font-sans selection:bg-indigo-500 selection:text-white transition-colors duration-200">
      
      {/* Top Header Navigation */}
      <header className="sticky top-0 z-40 bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 shadow-xs transition-colors duration-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          
          <div className="flex items-center gap-2">
            <div className="h-9 w-9 bg-linear-to-br from-indigo-600 to-indigo-800 rounded-xl flex items-center justify-center text-white font-extrabold shadow-md transform rotate-3">
              🇬🇧
            </div>
            <div>
              <span className="font-sans text-sm font-extrabold tracking-tight bg-clip-text text-linear-to-r from-indigo-900 to-slate-900 dark:from-indigo-300 dark:to-slate-100">
                Aprenda Inglês IA
              </span>
              <div className="text-[10px] text-indigo-600 dark:text-indigo-400 font-bold -mt-1 flex items-center gap-0.5">
                <Sparkles className="h-2.5 w-2.5 animate-pulse" /> Tutor Inteligente
              </div>
            </div>
          </div>

          {/* Desktop Tab Selector */}
          <nav className="hidden md:flex items-center gap-1.5 bg-slate-100/80 dark:bg-slate-800/80 p-1 rounded-xl transition-colors duration-200">
            <button
              id="tab-btn-dashboard"
              onClick={() => { setActiveTab('dashboard'); setSessionConfig(null); }}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${activeTab === 'dashboard' || activeTab === 'exercise_session' ? 'bg-white dark:bg-slate-700 shadow-xs text-indigo-600 dark:text-indigo-400' : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'}`}
            >
              <Home className="h-3.5 w-3.5" /> Praticar
            </button>
            <button
              id="tab-btn-dictionary"
              onClick={() => { setActiveTab('dictionary'); setSessionConfig(null); }}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${activeTab === 'dictionary' ? 'bg-white dark:bg-slate-700 shadow-xs text-indigo-600 dark:text-indigo-400' : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'}`}
            >
              <Bookmark className="h-3.5 w-3.5" /> Dicionário IA
            </button>
            <button
              id="tab-btn-chat"
              onClick={() => { setActiveTab('chat'); setSessionConfig(null); }}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${activeTab === 'chat' ? 'bg-white dark:bg-slate-700 shadow-xs text-indigo-600 dark:text-indigo-400' : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'}`}
            >
              <MessageSquare className="h-3.5 w-3.5" /> Conversar com Buddy
            </button>
          </nav>

          {/* Quick Level Tracker (Header representation) */}
          <div className="flex items-center gap-3">
            {/* Theme Toggle Button */}
            <button
              onClick={() => setDarkMode(!darkMode)}
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer border border-transparent dark:border-slate-700/50"
              title={darkMode ? "Ativar Modo Claro" : "Ativar Modo Escuro"}
            >
              {darkMode ? <Sun className="h-4 w-4 text-amber-500" /> : <Moon className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />}
            </button>

            {/* Voice Selection Widget */}
            <div className="flex items-center bg-slate-100/90 dark:bg-slate-800/90 border border-slate-200/50 dark:border-slate-700/50 p-1 rounded-xl text-xs font-semibold gap-1 shrink-0 transition-colors duration-200">
              <button
                onClick={() => setVoiceGender('female')}
                className={`px-2 py-1 rounded-lg cursor-pointer transition-all flex items-center gap-1 text-[11px] font-bold ${voiceGender === 'female' ? 'bg-white dark:bg-slate-700 shadow-xs text-indigo-600 dark:text-indigo-400' : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'}`}
                title="Usar Voz Feminina"
              >
                👩 <span className="hidden sm:inline">Voz Feminina</span>
              </button>
              <button
                onClick={() => setVoiceGender('male')}
                className={`px-2 py-1 rounded-lg cursor-pointer transition-all flex items-center gap-1 text-[11px] font-bold ${voiceGender === 'male' ? 'bg-white dark:bg-slate-700 shadow-xs text-indigo-600 dark:text-indigo-400' : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'}`}
                title="Usar Voz Masculina"
              >
                🧑 <span className="hidden sm:inline">Voz Masculina</span>
              </button>
            </div>

            <div className="hidden sm:flex flex-col text-right">
              <span className="text-[10px] text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider">Seu Score</span>
              <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">{progress.xp} XP acumulado</span>
            </div>
            
            <div className="flex items-center gap-1 bg-amber-500/10 dark:bg-amber-500/20 border border-amber-500/20 dark:border-amber-500/30 rounded-xl px-2.5 py-1 text-xs font-bold text-amber-700 dark:text-amber-400 transition-colors duration-200">
              <Flame className="h-4 w-4 fill-amber-500 text-amber-500" />
              <span>{progress.streak}</span>
            </div>
          </div>

        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        
        {activeTab === 'dashboard' && (
          <Dashboard
            progress={progress}
            savedWords={savedWords}
            voiceGender={voiceGender}
            onStartSession={handleStartSession}
            onNavigate={(tab) => { setActiveTab(tab); setSessionConfig(null); }}
            onResetProgress={handleResetProgress}
            onAwardXp={handleAwardXp}
          />
        )}

        {activeTab === 'exercise_session' && sessionConfig && (
          <ExerciseSession
            theme={sessionConfig.theme}
            level={sessionConfig.level}
            voiceGender={voiceGender}
            onClose={() => { setActiveTab('dashboard'); setSessionConfig(null); }}
            onSessionComplete={handleSessionComplete}
            onExplainWord={(w) => {
              // Direct lookup
              setActiveTab('dictionary');
            }}
          />
        )}

        {activeTab === 'dictionary' && (
          <DictionaryHelper
            onWordSaved={() => {}}
            savedWords={savedWords}
            voiceGender={voiceGender}
            onSaveWord={handleSaveWord}
            onRemoveWord={handleRemoveWord}
          />
        )}

        {activeTab === 'chat' && (
          <TutorChat
            userLevel={progress.level}
            voiceGender={voiceGender}
            onNavigate={(tab) => { setActiveTab(tab); setSessionConfig(null); }}
          />
        )}

      </main>

      {/* Bottom responsive mobile bar */}
      <div className="md:hidden sticky bottom-0 z-40 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 p-2 grid grid-cols-3 gap-1 shadow-lg transition-colors duration-200">
        <button
          onClick={() => { setActiveTab('dashboard'); setSessionConfig(null); }}
          className={`flex flex-col items-center justify-center p-2 rounded-xl transition ${activeTab === 'dashboard' || activeTab === 'exercise_session' ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400' : 'text-slate-500 dark:text-slate-400'}`}
        >
          <Home className="h-5 w-5" />
          <span className="text-[10px] font-bold mt-1">Praticar</span>
        </button>
        <button
          onClick={() => { setActiveTab('dictionary'); setSessionConfig(null); }}
          className={`flex flex-col items-center justify-center p-2 rounded-xl transition ${activeTab === 'dictionary' ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400' : 'text-slate-500 dark:text-slate-400'}`}
        >
          <Bookmark className="h-5 w-5" />
          <span className="text-[10px] font-bold mt-1">Dicionário</span>
        </button>
        <button
          onClick={() => { setActiveTab('chat'); setSessionConfig(null); }}
          className={`flex flex-col items-center justify-center p-2 rounded-xl transition ${activeTab === 'chat' ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400' : 'text-slate-500 dark:text-slate-400'}`}
        >
          <MessageSquare className="h-5 w-5" />
          <span className="text-[10px] font-bold mt-1">Buddy AI</span>
        </button>
      </div>

      {/* Gamification achievement unlock toast notification overlay */}
      {newAchievementsUnlocked.length > 0 && (
        <div className="fixed bottom-6 right-6 z-50 max-w-sm bg-slate-900 text-white rounded-2xl p-4 shadow-2xl border border-slate-800 animate-slide-up space-y-3">
          {newAchievementsUnlocked.map((achId) => {
            const achObj = ACHIEVEMENTS.find(a => a.id === achId);
            if (!achObj) return null;
            return (
              <div key={achId} className="flex gap-3 items-start">
                <div className="text-3xl bg-slate-800 p-2 rounded-xl">
                  {achObj.badgeIcon}
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400">Nova Conquista Desbloqueada!</span>
                  <h4 className="text-sm font-bold text-white">{achObj.title}</h4>
                  <p className="text-xs text-slate-400 leading-snug">{achObj.description}</p>
                  <div className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-400">
                    +{achObj.xpBonus} XP Bônus creditado!
                  </div>
                </div>
              </div>
            );
          })}
          <button
            onClick={handleCloseToast}
            className="w-full text-center py-1.5 bg-slate-800 hover:bg-slate-700 rounded-lg text-xs font-semibold text-slate-300 transition cursor-pointer"
          >
            Excelente! Continuar Estudando
          </button>
        </div>
      )}

      {/* Celebration Level-Up Overlay Panel */}
      {showLevelUpScreen && (
        <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-3xl max-w-md w-full p-6 md:p-8 text-center space-y-5 shadow-2xl border border-slate-100 dark:border-slate-800 animate-scale-up">
            <div className="text-5xl animate-bounce">
              🎉🏆⚡
            </div>
            <div className="space-y-2">
              <span className="text-xs font-extrabold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">Subiu de Nível!</span>
              <h2 className="font-sans text-2xl font-extrabold tracking-tight">
                Parabéns! Sua Fluência Evoluiu!
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                Você provou dedicação exemplar nos exercícios de audição e escrita. Seu nível de fluência no idioma passou de:
              </p>
            </div>

            <div className="flex items-center justify-center gap-4 bg-slate-50 dark:bg-slate-850 border border-slate-100 dark:border-slate-800 p-4 rounded-2xl font-bold">
              <span className="text-slate-400 dark:text-slate-500 text-sm">Nível {showLevelUpScreen.oldLevel}</span>
              <ChevronRight className="h-5 w-5 text-indigo-500 animate-pulse" />
              <span className="text-indigo-600 dark:text-indigo-400 text-lg">Nível {showLevelUpScreen.newLevel}</span>
            </div>

            <p className="text-xs text-slate-400 dark:text-slate-500 italic">
              "Every day is a step closer to fluency. Keep speaking, keep practicing!"
            </p>

            <button
              onClick={() => setShowLevelUpScreen(null)}
              className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm rounded-xl shadow-md transition cursor-pointer"
            >
              Vamos Avançar mais! 🚀
            </button>
          </div>
        </div>
      )}

      {/* Footer credits & security seal */}
      <footer className="bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 py-6 text-center text-xs text-slate-400 dark:text-slate-500 space-y-2 transition-colors duration-200">
        <div className="flex items-center justify-center gap-1">
          <span>Aprenda Inglês com IA</span>
          <span>•</span>
          <span className="text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-0.5">
            🔒 Ambiente Seguro Local (Sem vazamento de dados)
          </span>
        </div>
        <p className="max-w-md mx-auto text-[10px] text-slate-400 dark:text-slate-500">
          Toda a sua evolução e caderno de vocabulário permanecem salvos localmente de forma privada no seu próprio navegador de internet.
        </p>
      </footer>

    </div>
  );
}
