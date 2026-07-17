import React from 'react';
import { 
  Volume2, 
  ArrowLeft, 
  Check, 
  X, 
  HelpCircle, 
  Sparkles, 
  Award, 
  Bookmark, 
  ChevronRight, 
  BookOpen, 
  RotateCcw, 
  CheckCircle,
  Lightbulb
} from 'lucide-react';
import { DifficultyLevel, Exercise, WordExplanation } from '../types';
import { speakText } from '../utils/audio';

interface ExerciseSessionProps {
  theme: string;
  level: DifficultyLevel;
  voiceGender: 'male' | 'female';
  onClose: () => void;
  onSessionComplete: (xpEarned: number) => void;
  onExplainWord: (word: string) => void;
}

export default function ExerciseSession({ 
  theme, 
  level, 
  voiceGender,
  onClose, 
  onSessionComplete,
  onExplainWord
}: ExerciseSessionProps) {
  const [loading, setLoading] = React.useState(true);
  const [exercises, setExercises] = React.useState<Exercise[]>([]);
  const [currentIndex, setCurrentIndex] = React.useState(0);
  const [selectedOption, setSelectedOption] = React.useState<string | null>(null);
  const [typedAnswer, setTypedAnswer] = React.useState('');
  const [isAnswered, setIsAnswered] = React.useState(false);
  const [isCorrect, setIsCorrect] = React.useState(false);
  const [sessionScore, setSessionScore] = React.useState(0);
  const [audioSpeed, setAudioSpeed] = React.useState<'normal' | 'slow'>('normal');
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  // Fetch exercises from API
  React.useEffect(() => {
    async function fetchExercises() {
      try {
        setLoading(true);
        setErrorMsg(null);
        const res = await fetch('/api/generate-exercises', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ level, theme })
        });
        const data = await res.json();
        if (data.success && data.exercises && data.exercises.length > 0) {
          setExercises(data.exercises);
        } else {
          throw new Error('Falha ao receber os exercícios válidos.');
        }
      } catch (err) {
        console.error(err);
        setErrorMsg('Não foi possível se conectar à Inteligência Artificial. Usando exercícios locais seguros offline.');
      } finally {
        setLoading(false);
      }
    }

    fetchExercises();
  }, [theme, level]);

  // Read the active sentence target out loud
  const handlePlayAudio = (text: string, lang: 'en-US' | 'pt-BR' = 'en-US', speedOverride?: 'normal' | 'slow') => {
    speakText(text, lang, voiceGender, speedOverride || audioSpeed);
  };

  const currentExercise = exercises[currentIndex];

  const handleCheckAnswer = () => {
    if (!currentExercise || isAnswered) return;

    let correct = false;
    const answerClean = currentExercise.correctAnswer.trim().toLowerCase().replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?]/g,"");
    
    if (currentExercise.type === 'multiple-choice') {
      correct = selectedOption === currentExercise.correctAnswer;
    } else {
      // Translation or listening
      const userClean = typedAnswer.trim().toLowerCase().replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?]/g,"");
      correct = userClean === answerClean || answerClean.includes(userClean) && userClean.length > 3;
    }

    setIsCorrect(correct);
    setIsAnswered(true);
    if (correct) {
      setSessionScore(prev => prev + currentExercise.points);
      // Play brief pleasant speech of the answer immediately to reinforce learning
      handlePlayAudio(currentExercise.audioTarget, 'en-US', 'normal');
    }
  };

  const handleNext = () => {
    setSelectedOption(null);
    setTypedAnswer('');
    setIsAnswered(false);
    
    if (currentIndex < exercises.length - 1) {
      setCurrentIndex(prev => prev + 1);
    } else {
      // Completed session! Earn XP
      onSessionComplete(sessionScore);
    }
  };

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto bg-white rounded-3xl border border-slate-100 p-8 shadow-md text-center space-y-6 animate-pulse">
        <div className="h-6 w-1/3 bg-slate-200 mx-auto rounded-full"></div>
        <div className="h-24 bg-slate-100 rounded-2xl"></div>
        <div className="space-y-3">
          <div className="h-12 bg-slate-100 rounded-xl"></div>
          <div className="h-12 bg-slate-100 rounded-xl"></div>
          <div className="h-12 bg-slate-100 rounded-xl"></div>
        </div>
        <p className="text-sm text-slate-400">Preparando exercícios personalizados com IA...</p>
      </div>
    );
  }

  if (exercises.length === 0) {
    return (
      <div className="max-w-xl mx-auto bg-white rounded-3xl border border-slate-100 p-8 shadow-md text-center space-y-6">
        <div className="rounded-full bg-red-100 p-3 w-12 h-12 mx-auto flex items-center justify-center text-red-600">
          <X className="h-6 w-6" />
        </div>
        <h3 className="font-sans text-xl font-bold text-slate-800">Ops! Sem exercícios</h3>
        <p className="text-sm text-slate-500">
          Não conseguimos gerar exercícios para este tema no momento. Por favor, volte e tente outra categoria.
        </p>
        <button
          onClick={onClose}
          className="px-6 py-2.5 bg-indigo-600 text-white font-semibold rounded-xl text-xs hover:bg-indigo-700 transition"
        >
          Voltar para Início
        </button>
      </div>
    );
  }

  const progressPercent = Math.round(((currentIndex + 1) / exercises.length) * 100);

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
      {/* Session Header */}
      <div className="flex items-center justify-between">
        <button
          onClick={onClose}
          className="inline-flex items-center gap-2 text-slate-500 hover:text-slate-800 text-sm font-medium cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" /> Abandonar Sessão
        </button>

        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold bg-indigo-50 text-indigo-700 px-3 py-1 rounded-full border border-indigo-100">
            Tema: {theme}
          </span>
          <span className="text-xs font-semibold bg-amber-50 text-amber-700 px-3 py-1 rounded-full border border-amber-100">
            Nível: {level === 'Basic' ? 'Básico' : level === 'Intermediate' ? 'Intermediário' : 'Avançado'}
          </span>
        </div>
      </div>

      {/* Progress Indicators */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs">
        <div className="flex justify-between items-center text-xs font-semibold text-slate-500 mb-2">
          <span>Exercício {currentIndex + 1} de {exercises.length}</span>
          <span className="text-indigo-600">XP Acumulado: {sessionScore} XP</span>
        </div>
        <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
          <div 
            className="h-full bg-indigo-600 rounded-full transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          ></div>
        </div>
      </div>

      {/* Active Exercise Card */}
      <div className="bg-white rounded-3xl border border-slate-100 p-6 md:p-8 shadow-md space-y-6">
        
        {/* Help banner for Double click word help */}
        <div className="flex items-center justify-between p-3 rounded-xl bg-indigo-50/50 border border-indigo-100 text-indigo-900 text-xs">
          <div className="flex items-center gap-2">
            <Lightbulb className="h-4 w-4 text-amber-500 shrink-0" />
            <span><strong>Dica:</strong> Dúvida sobre alguma palavra da questão? Digite-a no <strong>Dicionário com IA</strong> na barra de ferramentas!</span>
          </div>
        </div>

        {/* Question Type Header */}
        <div className="flex justify-between items-center">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
            {currentExercise.type === 'multiple-choice' ? 'Múltipla Escolha' : currentExercise.type === 'translation' ? 'Tradução escrita' : 'Compreensão de áudio'}
          </span>
          
          {/* Audio speed controls */}
          <div className="flex items-center bg-slate-100 rounded-lg p-0.5 text-xs">
            <button
              onClick={() => setAudioSpeed('normal')}
              className={`px-2 py-1 rounded-md font-medium transition cursor-pointer ${audioSpeed === 'normal' ? 'bg-white shadow-xs text-indigo-600' : 'text-slate-500'}`}
            >
              Velocidade Normal
            </button>
            <button
              onClick={() => setAudioSpeed('slow')}
              className={`px-2 py-1 rounded-md font-medium transition cursor-pointer ${audioSpeed === 'slow' ? 'bg-white shadow-xs text-indigo-600' : 'text-slate-500'}`}
            >
              Devagar 🐢
            </button>
          </div>
        </div>

        {/* Question Body */}
        <div className="space-y-4">
          <h2 className="text-lg md:text-xl font-bold text-slate-800 leading-snug">
            {currentExercise.question}
          </h2>

          {/* Pronunciation tool with dual language and voice info */}
          {currentExercise.audioTarget && (
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-[10px] uppercase font-extrabold text-slate-400">Áudio Ajuda Interativo</div>
                  <div className="text-xs font-bold text-slate-700">Escolha o idioma para escutar a pronúncia:</div>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-indigo-50 border border-indigo-100 text-indigo-700 flex items-center gap-1">
                  Voz Ativa: {voiceGender === 'female' ? '👩 Feminina' : '🧑 Masculina'}
                </span>
              </div>
              
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => handlePlayAudio(currentExercise.audioTarget, 'en-US')}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-4 py-2.5 shadow-sm transition-transform hover:scale-[1.02] cursor-pointer"
                  title="Ouvir frase em Inglês"
                >
                  <Volume2 className="h-4 w-4" /> Ouvir em Inglês 🇺🇸
                </button>
                
                <button
                  onClick={() => handlePlayAudio(currentExercise.translationTarget || currentExercise.question, 'pt-BR')}
                  className="inline-flex items-center gap-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs px-4 py-2.5 shadow-xs transition-transform hover:scale-[1.02] cursor-pointer"
                  title="Ouvir tradução em Português do Brasil"
                >
                  <Volume2 className="h-4 w-4" /> Ouvir Tradução (PT-BR) 🇧🇷
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Input Interface */}
        <div className="pt-4">
          {currentExercise.type === 'multiple-choice' ? (
            <div className="grid grid-cols-1 gap-3">
              {currentExercise.options?.map((option, idx) => {
                const isSelected = selectedOption === option;
                let btnStyle = 'border-slate-200 hover:bg-slate-50 text-slate-700';
                
                if (isAnswered) {
                  if (option === currentExercise.correctAnswer) {
                    btnStyle = 'border-emerald-500 bg-emerald-50 text-emerald-800 font-semibold';
                  } else if (isSelected) {
                    btnStyle = 'border-red-500 bg-red-50 text-red-800';
                  } else {
                    btnStyle = 'border-slate-100 bg-slate-50/50 text-slate-400 cursor-not-allowed';
                  }
                } else if (isSelected) {
                  btnStyle = 'border-indigo-600 bg-indigo-50/50 text-indigo-900 font-semibold shadow-xs';
                }

                return (
                  <button
                    key={idx}
                    id={`option-${idx}`}
                    onClick={() => !isAnswered && setSelectedOption(option)}
                    disabled={isAnswered}
                    className={`p-4 rounded-xl border text-left text-sm transition-all flex items-center justify-between cursor-pointer ${btnStyle}`}
                  >
                    <span>{option}</span>
                    {isAnswered && option === currentExercise.correctAnswer && <Check className="h-4 w-4 text-emerald-600" />}
                    {isAnswered && isSelected && option !== currentExercise.correctAnswer && <X className="h-4 w-4 text-red-600" />}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="space-y-4">
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider">
                Sua tradução ou escrita em Inglês:
              </label>
              <input
                type="text"
                value={typedAnswer}
                onChange={(e) => setTypedAnswer(e.target.value)}
                disabled={isAnswered}
                placeholder="Escreva a resposta aqui..."
                className="w-full p-4 rounded-xl border border-slate-200 focus:border-indigo-500 focus:outline-hidden text-sm bg-slate-50/50 disabled:bg-slate-100 disabled:text-slate-500 font-medium"
              />
            </div>
          )}
        </div>

        {/* Action Check button */}
        {!isAnswered ? (
          <button
            onClick={handleCheckAnswer}
            disabled={currentExercise.type === 'multiple-choice' ? !selectedOption : !typedAnswer.trim()}
            className="w-full py-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-100 disabled:text-slate-400 text-white font-bold text-sm shadow-md transition-all cursor-pointer"
          >
            Confirmar Resposta
          </button>
        ) : (
          <div className="space-y-4">
            {/* Feedback box */}
            <div className={`p-5 rounded-2xl border flex gap-4 ${isCorrect ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900' : 'bg-red-50/70 border-red-200 text-red-900'}`}>
              <div className="shrink-0">
                {isCorrect ? (
                  <div className="rounded-full bg-emerald-500 text-white p-2">
                    <Check className="h-5 w-5" />
                  </div>
                ) : (
                  <div className="rounded-full bg-red-500 text-white p-2">
                    <X className="h-5 w-5" />
                  </div>
                )}
              </div>
              
              <div className="space-y-2 flex-1">
                <h4 className="font-sans font-bold text-sm">
                  {isCorrect ? 'Excelente! Resposta Correta' : 'A resposta correta era:'}
                </h4>
                
                {!isCorrect && (
                  <p className="font-mono text-sm font-semibold text-slate-800 bg-white/80 px-3 py-1.5 rounded-lg border border-red-100 inline-block">
                    {currentExercise.correctAnswer}
                  </p>
                )}

                <div className="text-xs text-slate-600 space-y-1.5 pt-1">
                  <div className="font-semibold flex items-center gap-1 text-slate-700">
                    <BookOpen className="h-3.5 w-3.5" /> Dica de Aprendizado:
                  </div>
                  <p className="leading-relaxed text-slate-600">{currentExercise.explanation}</p>
                </div>
              </div>
            </div>

            {/* Next question or Finish button */}
            <button
              onClick={handleNext}
              className="w-full py-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              {currentIndex < exercises.length - 1 ? 'Avançar para o Próximo' : 'Concluir Prática e Ganhar XP'} <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      {/* Floating help triggers */}
      <div className="text-center">
        <p className="text-xs text-slate-400">
          Gostaria de ver dicas detalhadas e truques de memória para alguma palavra?
        </p>
      </div>
    </div>
  );
}
