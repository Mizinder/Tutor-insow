import React from 'react';
import { 
  Award, 
  BookOpen, 
  Flame, 
  Globe, 
  MapPin, 
  MessageSquare, 
  Play, 
  Plus, 
  Search, 
  Sparkles, 
  TrendingUp, 
  UtensilsCrossed, 
  Volume2, 
  CheckCircle2, 
  Bookmark, 
  Languages
} from 'lucide-react';
import { UserProgress, DifficultyLevel, Achievement, SavedWord } from '../types';
import QuickFlashcards from './QuickFlashcards';

interface DashboardProps {
  progress: UserProgress;
  savedWords: SavedWord[];
  voiceGender: 'male' | 'female';
  onStartSession: (theme: string, level: DifficultyLevel) => void;
  onNavigate: (tab: 'dashboard' | 'dictionary' | 'chat') => void;
  onResetProgress?: () => void;
  onAwardXp: (xp: number) => void;
}

export const ACHIEVEMENTS: Achievement[] = [
  {
    id: 'first_steps',
    title: 'Primeiros Passos',
    description: 'Concluiu a sua primeira sessão de estudos.',
    requirement: 'Concluir 1 sessão',
    badgeIcon: '🚀',
    xpBonus: 20
  },
  {
    id: 'vocabulary_builder',
    title: 'Colecionador de Palavras',
    description: 'Salvou 5 palavras difíceis no seu dicionário personalizado.',
    requirement: 'Salvar 5 palavras',
    badgeIcon: '📚',
    xpBonus: 30
  },
  {
    id: 'streak_3',
    title: 'Dedicação de Ferro',
    description: 'Estudou por 3 dias consecutivos para fixar o aprendizado.',
    requirement: 'Ofensiva de 3 dias',
    badgeIcon: '🔥',
    xpBonus: 50
  },
  {
    id: 'xp_champion',
    title: 'Mestre da Fluência',
    description: 'Ultrapassou a marca histórica de 300 pontos de experiência (XP).',
    requirement: 'Acumular 300 XP',
    badgeIcon: '👑',
    xpBonus: 100
  }
];

const THEMES = [
  {
    id: 'restaurante',
    title: 'No Restaurante',
    desc: 'Peça comidas, chame o garçom e faça pedidos como um nativo.',
    icon: UtensilsCrossed,
    color: 'from-amber-500 to-orange-600',
    tag: 'Popular'
  },
  {
    id: 'viagem',
    title: 'Viagem & Aeroporto',
    desc: 'Sobreviva no aeroporto, peça direções e pegue táxis facilmente.',
    icon: MapPin,
    color: 'from-sky-500 to-blue-600',
    tag: 'Essencial'
  },
  {
    id: 'cotidiano',
    title: 'Rotina & Dia a Dia',
    desc: 'Converse sobre seus hábitos diários, passatempos e vida comum.',
    icon: BookOpen,
    color: 'from-emerald-500 to-teal-600',
    tag: 'Diário'
  },
  {
    id: 'trabalho',
    title: 'Inglês para Negócios',
    desc: 'Prepare-se para reuniões, apresentações e entrevistas de emprego.',
    icon: TrendingUp,
    color: 'from-purple-500 to-indigo-600',
    tag: 'Carreira'
  },
  {
    id: 'girias',
    title: 'Gírias & Expressões',
    desc: 'Fale de forma descontraída com expressões coloquiais do dia a dia.',
    icon: Globe,
    color: 'from-pink-500 to-rose-600',
    tag: 'Avançado'
  }
];

export default function Dashboard({ 
  progress, 
  savedWords = [], 
  voiceGender = 'female', 
  onStartSession, 
  onNavigate, 
  onResetProgress,
  onAwardXp 
}: DashboardProps) {
  const [selectedLevel, setSelectedLevel] = React.useState<DifficultyLevel>('Basic');
  const [isFlashcardActive, setIsFlashcardActive] = React.useState(false);

  // Calculate student title and next level percentage
  const getLevelInfo = (xp: number) => {
    if (xp < 100) {
      return { title: 'Pioneiro do Inglês 🚀', nextXp: 100, currentBase: 0, levelNum: 1 };
    } else if (xp < 250) {
      return { title: 'Viajante da Gramática ⛵', nextXp: 250, currentBase: 100, levelNum: 2 };
    } else if (xp < 500) {
      return { title: 'Arquiteto de Frases 🏗️', nextXp: 500, currentBase: 250, levelNum: 3 };
    } else if (xp < 1000) {
      return { title: 'Explorador Fluente 🧭', nextXp: 1000, currentBase: 500, levelNum: 4 };
    } else {
      return { title: 'Mestre da Fluência 👑', nextXp: 2500, currentBase: 1000, levelNum: 5 };
    }
  };

  const levelInfo = getLevelInfo(progress.xp);
  const xpInCurrentLevel = progress.xp - levelInfo.currentBase;
  const xpNeededForNext = levelInfo.nextXp - levelInfo.currentBase;
  const progressPercent = Math.min(Math.round((xpInCurrentLevel / xpNeededForNext) * 100), 100);

  if (isFlashcardActive) {
    return (
      <QuickFlashcards
        savedWords={savedWords}
        voiceGender={voiceGender}
        onClose={() => setIsFlashcardActive(false)}
        onAwardXp={onAwardXp}
      />
    );
  }

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-linear-to-r from-indigo-900 via-slate-900 to-indigo-950 p-6 md:p-8 text-white shadow-xl">
        <div className="absolute top-0 right-0 h-40 w-40 rounded-full bg-indigo-500/10 blur-3xl"></div>
        <div className="absolute bottom-0 left-20 h-32 w-32 rounded-full bg-teal-500/10 blur-3xl"></div>
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full bg-indigo-500/20 px-3 py-1 text-xs font-semibold tracking-wider text-indigo-300">
              <Sparkles className="h-3 w-3" /> Nível {levelInfo.levelNum}: {levelInfo.title}
            </div>
            <h1 className="font-sans text-3xl md:text-4xl font-bold tracking-tight">
              Seu Progresso de Inglês
            </h1>
            <p className="text-slate-300 text-sm md:text-base max-w-xl">
              Pratique exercícios interativos com áudio de IA, salve palavras no dicionário inteligente e desbloqueie conquistas!
            </p>
          </div>
          
          <div className="flex items-center gap-4 bg-white/5 border border-white/10 rounded-2xl p-4 self-start md:self-auto backdrop-blur-xs min-w-[200px]">
            <div className="rounded-full bg-amber-500/20 p-3">
              <Flame className="h-6 w-6 text-amber-400 fill-amber-400" />
            </div>
            <div>
              <div className="text-2xl font-bold">{progress.streak} {progress.streak === 1 ? 'Dia' : 'Dias'}</div>
              <div className="text-xs text-slate-400">Ofensiva consecutiva</div>
            </div>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-8 pt-6 border-t border-white/10">
          <div className="flex justify-between items-center text-xs font-medium text-slate-300 mb-2">
            <span>XP Total: <strong className="text-white text-sm">{progress.xp}</strong></span>
            <span>Próximo Nível: <strong>{levelInfo.nextXp} XP</strong></span>
          </div>
          <div className="h-3 w-full bg-slate-800 rounded-full overflow-hidden">
            <div 
              className="h-full bg-linear-to-r from-teal-400 to-indigo-500 transition-all duration-500 rounded-full"
              style={{ width: `${progressPercent}%` }}
            ></div>
          </div>
          <div className="text-right text-[10px] text-slate-400 mt-1">
            Falta {levelInfo.nextXp - progress.xp} XP para subir de nível!
          </div>
        </div>
      </div>

      {/* Grid containing Quick Stats and Setup */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left column: Study level configuration & custom widgets */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-6 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-sans text-lg font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                <Languages className="h-5 w-5 text-indigo-600 dark:text-indigo-400" /> 1. Escolha a Dificuldade
              </h2>
              <span className="text-xs text-slate-500 dark:text-slate-400">Ajuste seu foco</span>
            </div>
            
            <div className="grid grid-cols-3 gap-3">
              {(['Basic', 'Intermediate', 'Advanced'] as DifficultyLevel[]).map((lvl) => {
                const colors = {
                  Basic: 'border-emerald-200 dark:border-emerald-800/40 bg-emerald-50/50 dark:bg-emerald-950/20 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-900/30',
                  Intermediate: 'border-indigo-200 dark:border-indigo-800/40 bg-indigo-50/50 dark:bg-indigo-950/20 text-indigo-800 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-900/30',
                  Advanced: 'border-rose-200 dark:border-rose-800/40 bg-rose-50/50 dark:bg-rose-950/20 text-rose-800 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-900/30'
                };
                const labels = {
                  Basic: 'Básico (A1-A2)',
                  Intermediate: 'Intermediário (B1-B2)',
                  Advanced: 'Avançado (C1-C2)'
                };
                const isSelected = selectedLevel === lvl;
                
                return (
                  <button
                    key={lvl}
                    id={`btn-difficulty-${lvl.toLowerCase()}`}
                    onClick={() => setSelectedLevel(lvl)}
                    className={`p-3 rounded-xl border text-xs md:text-sm font-semibold transition-all cursor-pointer ${
                      isSelected 
                        ? `${lvl === 'Basic' ? 'bg-emerald-600 text-white border-emerald-600' : lvl === 'Intermediate' ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-rose-600 text-white border-rose-600'} shadow-md transform scale-[1.02]`
                        : `${colors[lvl]} opacity-75 hover:opacity-100`
                    }`}
                  >
                    {labels[lvl]}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Flashcards Rápidos Section */}
          <div className="bg-linear-to-br from-indigo-500 to-indigo-700 dark:from-indigo-950 dark:to-indigo-900 text-white rounded-2xl p-6 shadow-md relative overflow-hidden group border border-transparent dark:border-indigo-800/40">
            <div className="absolute top-0 right-0 h-28 w-28 rounded-full bg-white/10 blur-2xl transform translate-x-4 -translate-y-4"></div>
            <div className="relative space-y-3">
              <div className="flex items-center gap-2">
                <span className="text-xl">⚡</span>
                <h3 className="font-sans font-extrabold text-base md:text-lg">Modo Flashcards Rápidos</h3>
                <span className="ml-auto rounded-full bg-white/20 dark:bg-white/10 px-2.5 py-0.5 text-[10px] font-bold">Vocabulário Pessoal</span>
              </div>
              <p className="text-indigo-100 dark:text-indigo-300 text-xs leading-relaxed">
                Utilize as palavras salvas no seu dicionário inteligente para gerar um deck de memorização rápido. Ótimo para fixar o vocabulário de longo prazo!
              </p>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
                <div className="text-xs text-indigo-200 dark:text-indigo-400">
                  Palavras disponíveis no dicionário: <strong className="text-white text-sm bg-indigo-600/50 dark:bg-indigo-500/30 px-2 py-0.5 rounded-md ml-1">{savedWords.length}</strong>
                </div>
                {savedWords.length > 0 ? (
                  <button
                    onClick={() => setIsFlashcardActive(true)}
                    className="px-4 py-2.5 bg-white hover:bg-indigo-50 dark:bg-slate-100 dark:hover:bg-white text-indigo-700 font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer flex items-center justify-center gap-1.5 shrink-0"
                  >
                    <span>Começar Fixação</span>
                    <Play className="h-3 w-3 fill-current" />
                  </button>
                ) : (
                  <button
                    onClick={() => onNavigate('dictionary')}
                    className="px-4 py-2.5 bg-indigo-600/50 hover:bg-indigo-600 text-white border border-indigo-400/30 font-bold text-xs rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 shrink-0"
                  >
                    <span>Salvar Palavras</span>
                    <Plus className="h-3 w-3" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Theme selections */}
          <div className="space-y-4">
            <h2 className="font-sans text-lg font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-indigo-600 dark:text-indigo-400" /> 2. Escolha o Tema para Estudar
            </h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {THEMES.map((theme) => {
                const IconComp = theme.icon;
                return (
                  <div 
                    key={theme.id}
                    id={`theme-card-${theme.id}`}
                    className="group relative overflow-hidden rounded-2xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs transition-all duration-300 hover:shadow-md hover:border-indigo-100 dark:hover:border-indigo-900 flex flex-col justify-between"
                  >
                    <div className="flex gap-4">
                      <div className={`rounded-xl bg-linear-to-br ${theme.color} p-3 text-white shadow-xs`}>
                        <IconComp className="h-6 w-6" />
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <h3 className="font-sans font-bold text-slate-800 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                            {theme.title}
                          </h3>
                          <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:text-slate-400">
                            {theme.tag}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                          {theme.desc}
                        </p>
                      </div>
                    </div>
                    
                    <button
                      id={`btn-start-${theme.id}`}
                      onClick={() => onStartSession(theme.title, selectedLevel)}
                      className="mt-4 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-slate-50 dark:bg-slate-850 py-2.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-600 hover:text-white dark:hover:bg-indigo-500 dark:hover:text-white transition-all cursor-pointer"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" /> Iniciar Exercícios
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right column: Incentives, Stats and Saved Words */}
        <div className="space-y-6">
          {/* Quick Shortcuts */}
          <div className="bg-linear-to-br from-indigo-50 to-slate-50 dark:from-indigo-950/20 dark:to-slate-900/30 rounded-2xl border border-indigo-100/50 dark:border-indigo-900/30 p-5 space-y-3">
            <h3 className="font-sans font-bold text-slate-800 dark:text-slate-100 text-sm">Acesso Rápido</h3>
            <div className="grid grid-cols-2 gap-2">
              <button
                id="shortcut-dictionary"
                onClick={() => onNavigate('dictionary')}
                className="p-3 bg-white dark:bg-slate-900 hover:bg-indigo-50 dark:hover:bg-indigo-950/30 border border-slate-100 dark:border-slate-800 rounded-xl text-left transition-all cursor-pointer"
              >
                <Bookmark className="h-4 w-4 text-indigo-600 dark:text-indigo-400 mb-1" />
                <div className="text-xs font-bold text-slate-800 dark:text-slate-100">Dicionário</div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400">{progress.savedWordsCount} salvas</div>
              </button>
              <button
                id="shortcut-chat"
                onClick={() => onNavigate('chat')}
                className="p-3 bg-white dark:bg-slate-900 hover:bg-indigo-50 dark:hover:bg-indigo-950/30 border border-slate-100 dark:border-slate-800 rounded-xl text-left transition-all cursor-pointer"
              >
                <MessageSquare className="h-4 w-4 text-emerald-600 dark:text-emerald-400 mb-1" />
                <div className="text-xs font-bold text-slate-800 dark:text-slate-100">Tutor Buddy</div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400">Conversação</div>
              </button>
            </div>
          </div>

          {/* Conquistas e Incentivos (Gamification!) */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-sans text-base font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                <Award className="h-5 w-5 text-amber-500" /> Conquistas e Prêmios
              </h2>
              <span className="text-[10px] font-semibold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50 px-2 py-0.5 rounded-full">
                {progress.unlockedAchievements.length} / {ACHIEVEMENTS.length}
              </span>
            </div>
            
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Complete metas de estudo para desbloquear medalhas e bônus de experiência!
            </p>

            <div className="space-y-3 max-h-[320px] overflow-y-auto pr-1">
              {ACHIEVEMENTS.map((ach) => {
                const isUnlocked = progress.unlockedAchievements.includes(ach.id);
                // Dynamically check if they deserve to unlock but haven't or are complete
                return (
                  <div 
                    key={ach.id}
                    className={`p-3 rounded-xl border flex gap-3 transition-all ${
                      isUnlocked 
                        ? 'bg-amber-50/40 dark:bg-amber-950/20 border-amber-200/60 dark:border-amber-900/30 shadow-xs' 
                        : 'bg-slate-50/50 dark:bg-slate-850/30 border-slate-100 dark:border-slate-800 opacity-70'
                    }`}
                  >
                    <div className="text-2xl self-center bg-white dark:bg-slate-800 rounded-lg p-1.5 shadow-xs flex items-center justify-center min-w-[40px] h-[40px]">
                      {ach.badgeIcon}
                    </div>
                    <div className="space-y-1 flex-1">
                      <div className="flex items-center justify-between">
                        <h4 className={`text-xs font-bold ${isUnlocked ? 'text-amber-900 dark:text-amber-300' : 'text-slate-700 dark:text-slate-300'}`}>
                          {ach.title}
                        </h4>
                        {isUnlocked ? (
                          <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-0.5">
                            <CheckCircle2 className="h-3 w-3 fill-emerald-100 dark:fill-emerald-950" /> +{ach.xpBonus} XP
                          </span>
                        ) : (
                          <span className="text-[10px] font-medium text-slate-400 dark:text-slate-500">
                            +{ach.xpBonus} XP
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                        {ach.description}
                      </p>
                      <div className="text-[10px] font-medium text-slate-400 dark:text-slate-500">
                        Meta: {ach.requirement}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Reset progress trigger */}
          {onResetProgress && (
            <div className="text-center">
              <button 
                id="btn-reset-progress"
                onClick={() => {
                  if (confirm('Tem certeza que deseja redefinir todo o seu progresso? Seus pontos de XP e palavras salvas serão perdidos.')) {
                    onResetProgress();
                  }
                }}
                className="text-[11px] text-slate-400 hover:text-red-500 underline cursor-pointer"
              >
                Redefinir Progresso do Estudante
              </button>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
