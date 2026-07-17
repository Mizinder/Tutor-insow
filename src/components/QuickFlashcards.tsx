import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Volume2, 
  RotateCw, 
  CheckCircle2, 
  XCircle, 
  ArrowRight, 
  Award, 
  Undo2, 
  Sparkles,
  BookmarkCheck,
  ChevronRight
} from 'lucide-react';
import { SavedWord } from '../types';
import { speakText } from '../utils/audio';

interface QuickFlashcardsProps {
  savedWords: SavedWord[];
  voiceGender: 'male' | 'female';
  onClose: () => void;
  onAwardXp: (xp: number) => void;
}

export default function QuickFlashcards({ 
  savedWords, 
  voiceGender, 
  onClose, 
  onAwardXp 
}: QuickFlashcardsProps) {
  const [deck, setDeck] = React.useState<SavedWord[]>([]);
  const [currentIndex, setCurrentIndex] = React.useState(0);
  const [isFlipped, setIsFlipped] = React.useState(false);
  const [audioSpeed, setAudioSpeed] = React.useState<'normal' | 'slow'>('normal');
  const [results, setResults] = React.useState<Record<string, 'remembered' | 'forgotten'>>({});
  const [showSummary, setShowSummary] = React.useState(false);

  // Initialize and shuffle deck on mount
  React.useEffect(() => {
    if (savedWords.length > 0) {
      // Fisher-Yates Shuffle
      const shuffled = [...savedWords];
      for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
      }
      setDeck(shuffled);
    }
  }, [savedWords]);

  // Keyboard shortcut listener
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (showSummary) return;

      if (e.code === 'Space') {
        e.preventDefault();
        setIsFlipped(prev => !prev);
      } else if (isFlipped) {
        if (e.key === '1' || e.code === 'ArrowLeft') {
          handleResponse('forgotten');
        } else if (e.key === '2' || e.code === 'ArrowRight') {
          handleResponse('remembered');
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentIndex, isFlipped, deck, showSummary]);

  if (savedWords.length === 0) {
    return (
      <div className="max-w-xl mx-auto bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800 p-8 text-center space-y-6 shadow-md">
        <div className="text-4xl">📚🔍</div>
        <h3 className="text-xl font-bold text-slate-800 dark:text-slate-100">Dicionário Vazio</h3>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Você precisa de pelo menos uma palavra salva no seu dicionário personalizado para poder gerar flashcards rápidos de fixação!
        </p>
        <button
          onClick={onClose}
          className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition cursor-pointer"
        >
          Voltar ao Painel
        </button>
      </div>
    );
  }

  const currentWord = deck[currentIndex];

  const handlePlayAudio = (text: string, lang: 'en-US' | 'pt-BR' = 'en-US') => {
    speakText(text, lang, voiceGender, audioSpeed);
  };

  // Play audio automatically on card presentation (optional premium feel)
  React.useEffect(() => {
    if (currentWord && !isFlipped && !showSummary) {
      // Small timeout to give user's brain a fraction of a second to settle
      const t = setTimeout(() => {
        handlePlayAudio(currentWord.word, 'en-US');
      }, 350);
      return () => clearTimeout(t);
    }
  }, [currentIndex, currentWord, showSummary]);

  const handleResponse = (status: 'remembered' | 'forgotten') => {
    if (!currentWord) return;

    setResults(prev => ({
      ...prev,
      [currentWord.word]: status
    }));

    // Fade card flip back before next
    setIsFlipped(false);

    // Give a brief delay for flip transition back to finish
    setTimeout(() => {
      if (currentIndex + 1 < deck.length) {
        setCurrentIndex(prev => prev + 1);
      } else {
        setShowSummary(true);
      }
    }, 200);
  };

  const totalRemembered = Object.values(results).filter(v => v === 'remembered').length;
  const rememberedPercentage = deck.length > 0 ? Math.round((totalRemembered / deck.length) * 100) : 0;
  
  // Dynamic XP: +5 XP per remembered word, +10 XP completion bonus!
  const xpEarned = (totalRemembered * 5) + 10;

  const handleCompleteAndClaimXp = () => {
    onAwardXp(xpEarned);
    onClose();
  };

  const handleRestart = () => {
    // Reshuffle and reset
    const shuffled = [...savedWords];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    setDeck(shuffled);
    setCurrentIndex(0);
    setIsFlipped(false);
    setResults({});
    setShowSummary(false);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Session Top Bar */}
      <div className="flex items-center justify-between">
        <button
          onClick={onClose}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 shadow-xs hover:shadow-sm transition cursor-pointer"
        >
          <Undo2 className="h-4 w-4" />
          <span>Sair dos Flashcards</span>
        </button>

        {!showSummary && deck.length > 0 && (
          <div className="flex items-center gap-3">
            {/* Speed selection */}
            <div className="flex items-center bg-slate-100/90 dark:bg-slate-800/90 border border-slate-200/50 dark:border-slate-700/50 p-0.5 rounded-lg text-[10px] font-bold">
              <button
                onClick={() => setAudioSpeed('normal')}
                className={`px-2 py-1 rounded-md cursor-pointer transition-all ${audioSpeed === 'normal' ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-xs' : 'text-slate-500'}`}
              >
                Voz Normal
              </button>
              <button
                onClick={() => setAudioSpeed('slow')}
                className={`px-2 py-1 rounded-md cursor-pointer transition-all ${audioSpeed === 'slow' ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-xs' : 'text-slate-500'}`}
              >
                Voz Lenta
              </button>
            </div>

            <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 px-3 py-1.5 rounded-xl border border-indigo-100/30 dark:border-indigo-900/30">
              Card {currentIndex + 1} de {deck.length}
            </span>
          </div>
        )}
      </div>

      {/* Progress Line */}
      {!showSummary && deck.length > 0 && (
        <div className="h-2 w-full bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
          <div 
            className="h-full bg-linear-to-r from-teal-400 to-indigo-600 transition-all duration-300"
            style={{ width: `${((currentIndex) / deck.length) * 100}%` }}
          ></div>
        </div>
      )}

      {/* Summary View */}
      {showSummary ? (
        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800 p-8 shadow-md text-center space-y-6"
        >
          <div className="inline-flex items-center justify-center h-16 w-16 bg-amber-100 dark:bg-amber-950/40 text-amber-500 rounded-full text-3xl animate-bounce shadow-inner">
            🏆
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-800 dark:text-slate-100">
              Sessão Concluída!
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
              Excelente! Você praticou sua escuta e capacidade de recordar as palavras que salvou anteriormente no seu dicionário.
            </p>
          </div>

          {/* Statistics layout */}
          <div className="grid grid-cols-2 gap-4 max-w-sm mx-auto">
            <div className="bg-slate-50/50 dark:bg-slate-850/50 border border-slate-100 dark:border-slate-800 p-4 rounded-2xl">
              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Aproveitamento</span>
              <div className="text-2xl font-extrabold text-indigo-600 dark:text-indigo-400 mt-1">
                {rememberedPercentage}%
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">
                {totalRemembered} de {deck.length} acertos
              </div>
            </div>

            <div className="bg-slate-50/50 dark:bg-slate-850/50 border border-slate-100 dark:border-slate-800 p-4 rounded-2xl flex flex-col justify-center items-center">
              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Pontos Ganhos</span>
              <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1 flex items-center gap-1">
                <Sparkles className="h-5 w-5 fill-emerald-500 text-emerald-500" />
                <span>+{xpEarned} XP</span>
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">
                Creditado ao seu nível
              </div>
            </div>
          </div>

          <p className="text-xs italic text-slate-400 max-w-xs mx-auto">
            {rememberedPercentage >= 80 
              ? 'Incrível! Sua memória de longo prazo para inglês está afiadíssima! 🔥'
              : rememberedPercentage >= 50 
              ? 'Bom trabalho! Continue revisando para consolidar seu vocabulário.' 
              : 'Não desanime! Relembrar exige repetição constante. Pratique mais vezes!'}
          </p>

          <div className="flex flex-col sm:flex-row gap-3 pt-4 justify-center">
            <button
              onClick={handleRestart}
              className="px-6 py-3 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl font-bold text-xs text-slate-700 dark:text-slate-300 transition cursor-pointer"
            >
              Praticar Novamente
            </button>
            <button
              onClick={handleCompleteAndClaimXp}
              className="px-8 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-md transition cursor-pointer flex items-center justify-center gap-1.5"
            >
              <span>Resgatar XP & Fechar</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </motion.div>
      ) : (
        currentWord && (
          <div className="space-y-6">
            {/* Perspective container for flipping card */}
            <div className="h-[340px] md:h-[300px] w-full [perspective:1000px] relative select-none">
              <motion.div
                animate={{ rotateY: isFlipped ? 180 : 0 }}
                transition={{ duration: 0.4, ease: 'easeInOut' }}
                style={{ transformStyle: 'preserve-3d' }}
                onClick={() => setIsFlipped(prev => !prev)}
                className="w-full h-full cursor-pointer relative"
              >
                {/* CARD FRONT */}
                <div 
                  className="absolute inset-0 w-full h-full bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-3xl p-6 shadow-md flex flex-col justify-between [backface-visibility:hidden]"
                >
                  <div className="flex justify-between items-center text-[10px] uppercase font-bold tracking-wider text-indigo-600 dark:text-indigo-400">
                    <span>Card de Vocabulário</span>
                    <span className="text-slate-400">Clique para revelar</span>
                  </div>

                  <div className="text-center space-y-4 my-auto">
                    <h1 className="text-3xl md:text-4xl font-extrabold text-slate-800 dark:text-slate-100 font-sans tracking-tight leading-snug">
                      {currentWord.word}
                    </h1>
                    <span className="inline-block text-xs font-mono text-slate-400 dark:text-slate-500 bg-slate-50 dark:bg-slate-850 px-2.5 py-1 rounded-full">
                      {currentWord.phonetics}
                    </span>
                  </div>

                  <div className="flex justify-center items-center gap-4">
                    <button
                      onClick={(e) => {
                        e.stopPropagation(); // prevent flipping the card
                        handlePlayAudio(currentWord.word, 'en-US');
                      }}
                      className="p-3 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 rounded-full transition cursor-pointer"
                      title="Ouvir em Inglês"
                    >
                      <Volume2 className="h-5 w-5" />
                    </button>
                    <span className="text-[11px] text-slate-400 font-medium">Toque para ouvir a pronúncia</span>
                  </div>
                </div>

                {/* CARD BACK */}
                <div 
                  className="absolute inset-0 w-full h-full bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-3xl p-6 shadow-md flex flex-col justify-between [backface-visibility:hidden] [transform:rotateY(180deg)]"
                >
                  <div className="flex justify-between items-center text-[10px] uppercase font-bold tracking-wider text-emerald-600 dark:text-emerald-400">
                    <span>Definição & Tradução</span>
                    <span className="text-slate-400">Frente {currentIndex + 1}</span>
                  </div>

                  <div className="space-y-3 my-auto overflow-y-auto max-h-[190px] pr-1">
                    <div className="text-center">
                      <h2 className="text-2xl font-extrabold text-slate-800 dark:text-slate-100">
                        {currentWord.translation}
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-1">
                        {currentWord.definition}
                      </p>
                    </div>

                    {currentWord.mnemonic && (
                      <div className="bg-amber-50/70 dark:bg-amber-950/20 border border-amber-100/50 dark:border-amber-900/30 p-2.5 rounded-xl text-xs text-left text-amber-900 dark:text-amber-300 leading-normal flex gap-2">
                        <span className="text-base select-none shrink-0">💡</span>
                        <p className="font-medium">{currentWord.mnemonic}</p>
                      </div>
                    )}

                    {currentWord.examples && currentWord.examples.length > 0 && (
                      <div className="bg-slate-50 dark:bg-slate-850 p-2.5 rounded-xl text-[11px] text-left border border-slate-100 dark:border-slate-800">
                        <p className="font-bold text-indigo-600 dark:text-indigo-400 mb-0.5">Exemplo:</p>
                        <p className="text-slate-800 dark:text-slate-200 italic font-medium">"{currentWord.examples[0].english}"</p>
                        <p className="text-slate-500 dark:text-slate-400 mt-0.5">"{currentWord.examples[0].portuguese}"</p>
                      </div>
                    )}
                  </div>

                  {/* Audio Controls for Back */}
                  <div className="flex justify-center items-center gap-2 pt-1">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handlePlayAudio(currentWord.word, 'en-US');
                      }}
                      className="px-3 py-1.5 bg-indigo-50 dark:bg-indigo-950/40 hover:bg-indigo-100 dark:hover:bg-indigo-900 text-indigo-600 dark:text-indigo-400 text-[10px] font-bold rounded-lg transition cursor-pointer flex items-center gap-1"
                      title="Ouvir em Inglês"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      <span>Inglês 🇺🇸</span>
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handlePlayAudio(currentWord.translation, 'pt-BR');
                      }}
                      className="px-3 py-1.5 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 text-[10px] font-bold rounded-lg transition cursor-pointer flex items-center gap-1"
                      title="Ouvir Tradução"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      <span>Português 🇧🇷</span>
                    </button>
                  </div>
                </div>
              </motion.div>
            </div>

            {/* Instruction on flipping */}
            <div className="text-center text-xs text-slate-400">
              {isFlipped ? (
                <span>Você lembrou desta palavra? Avalie abaixo:</span>
              ) : (
                <div className="flex items-center justify-center gap-1.5 text-[11px] bg-slate-100 dark:bg-slate-800/50 py-1.5 px-3 rounded-xl max-w-fit mx-auto">
                  <RotateCw className="h-3 w-3 animate-spin" style={{ animationDuration: '4s' }} />
                  <span>Toque no cartão para girar e ver a resposta</span>
                </div>
              )}
            </div>

            {/* Control evaluation buttons below */}
            <div className="h-16 flex items-center justify-center">
              <AnimatePresence mode="wait">
                {isFlipped ? (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="flex gap-4 w-full max-w-md"
                  >
                    <button
                      onClick={() => handleResponse('forgotten')}
                      className="flex-1 py-3 bg-red-500 hover:bg-red-600 text-white font-bold text-xs rounded-xl shadow-md hover:shadow-lg transition cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <XCircle className="h-4 w-4" />
                      <span>Ainda não sei [←]</span>
                    </button>
                    <button
                      onClick={() => handleResponse('remembered')}
                      className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-md hover:shadow-lg transition cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Lembro bem! [→]</span>
                    </button>
                  </motion.div>
                ) : (
                  <motion.button
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    onClick={() => setIsFlipped(true)}
                    className="w-full max-w-xs py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-md hover:shadow-lg transition cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <span>Mostrar Tradução [Espaço]</span>
                    <ArrowRight className="h-4 w-4" />
                  </motion.button>
                )}
              </AnimatePresence>
            </div>

            {/* Hint for keyboard shortcuts */}
            <div className="hidden sm:flex justify-center items-center gap-4 text-[10px] text-slate-400 dark:text-slate-500 font-semibold select-none pt-2">
              <span>⌨️ Atalhos:</span>
              <span><kbd className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 rounded">Espaço</kbd> Gira o Cartão</span>
              {isFlipped && (
                <>
                  <span><kbd className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 rounded">←</kbd> ou <kbd className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 rounded">1</kbd> Não Lembro</span>
                  <span><kbd className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 rounded">→</kbd> ou <kbd className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 rounded">2</kbd> Lembro Bem</span>
                </>
              )}
            </div>
          </div>
        )
      )}
    </div>
  );
}
