import React from 'react';
import { 
  Search, 
  Volume2, 
  Bookmark, 
  Trash2, 
  Sparkles, 
  BookOpen, 
  Info, 
  TrendingUp, 
  Check, 
  ArrowRight,
  BookmarkCheck
} from 'lucide-react';
import { WordExplanation, SavedWord } from '../types';
import { speakText } from '../utils/audio';

interface DictionaryHelperProps {
  onWordSaved: () => void;
  savedWords: SavedWord[];
  voiceGender: 'male' | 'female';
  onSaveWord: (word: SavedWord) => void;
  onRemoveWord: (wordText: string) => void;
}

const RECOMMENDED_WORDS = [
  { word: 'Schedule', hint: 'Cronograma, agenda' },
  { word: 'Gorgeous', hint: 'Deslumbrante' },
  { word: 'Thought', hint: 'Pensamento, pensou' }
];

export default function DictionaryHelper({ 
  onWordSaved, 
  savedWords, 
  voiceGender,
  onSaveWord, 
  onRemoveWord 
}: DictionaryHelperProps) {
  const [query, setQuery] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [result, setResult] = React.useState<WordExplanation | null>(null);
  const [audioSpeed, setAudioSpeed] = React.useState<'normal' | 'slow'>('normal');
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const handleSearch = async (wordToSearch: string) => {
    if (!wordToSearch.trim()) return;
    
    setLoading(true);
    setErrorMsg(null);
    setResult(null);

    try {
      const res = await fetch('/api/explain-word', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ word: wordToSearch.trim() })
      });
      const data = await res.json();
      if (data.success && data.explanation) {
        setResult(data.explanation);
      } else {
        throw new Error('Erro na resposta do dicionário.');
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Não foi possível obter a tradução com IA. Usando modelo de tradução de fallback local.');
    } finally {
      setLoading(false);
    }
  };

  const handlePlayAudio = (text: string, lang: 'en-US' | 'pt-BR' = 'en-US') => {
    speakText(text, lang, voiceGender, audioSpeed);
  };

  const handleSave = () => {
    if (!result) return;
    
    const isAlreadySaved = savedWords.some(w => w.word.toLowerCase() === result.word.toLowerCase());
    if (isAlreadySaved) return;

    const wordToSave: SavedWord = {
      ...result,
      savedAt: new Date().toLocaleDateString('pt-BR')
    };

    onSaveWord(wordToSave);
    onWordSaved();
  };

  const isCurrentSaved = result ? savedWords.some(w => w.word.toLowerCase() === result.word.toLowerCase()) : false;

  return (
    <div className="space-y-8 animate-fade-in">
      
      {/* Intro Header */}
      <div className="space-y-2">
        <h1 className="font-sans text-2xl md:text-3xl font-bold tracking-tight text-slate-800 flex items-center gap-2">
          <BookOpen className="h-7 w-7 text-indigo-600" /> Dicionário Inteligente & Vocabulário
        </h1>
        <p className="text-sm text-slate-500 max-w-xl">
          Consulte qualquer palavra difícil em inglês para receber um guia completo da IA: pronúncia recomendada, dicas de articulação e truques de memória.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left/Middle Column: Query Panel */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-3xl border border-slate-100 p-6 md:p-8 shadow-xs space-y-6">
            
            {/* Search Input Box */}
            <form 
              onSubmit={(e) => { e.preventDefault(); handleSearch(query); }}
              className="relative"
            >
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Digite qualquer palavra em inglês (ex: Gorgeous, Thought, Schedule)..."
                className="w-full pl-12 pr-28 py-4 rounded-2xl border border-slate-200 focus:border-indigo-500 focus:outline-hidden text-sm bg-slate-50/50 font-medium"
              />
              <Search className="absolute left-4 top-4.5 h-5 w-5 text-slate-400" />
              
              <button
                type="submit"
                disabled={loading || !query.trim()}
                className="absolute right-2 top-2 bottom-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-100 disabled:text-slate-400 text-white font-semibold text-xs px-5 rounded-xl transition cursor-pointer"
              >
                {loading ? 'Pesquisando...' : 'Traduzir'}
              </button>
            </form>

            {/* Quick seeds recommendations */}
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Palavras recomendadas:</span>
              {RECOMMENDED_WORDS.map((w) => (
                <button
                  key={w.word}
                  onClick={() => { setQuery(w.word); handleSearch(w.word); }}
                  className="px-3 py-1.5 bg-slate-50 hover:bg-indigo-50 border border-slate-100 rounded-xl text-xs font-semibold text-indigo-600 transition cursor-pointer flex items-center gap-1"
                >
                  {w.word} <span className="text-[10px] text-slate-400 font-normal">({w.hint})</span>
                </button>
              ))}
            </div>

            {/* Translation Loading State */}
            {loading && (
              <div className="space-y-4 animate-pulse pt-6 border-t border-slate-50">
                <div className="h-6 w-1/3 bg-slate-200 rounded-md"></div>
                <div className="h-4 w-1/2 bg-slate-100 rounded-md"></div>
                <div className="space-y-2 pt-2">
                  <div className="h-4 bg-slate-100 rounded-md"></div>
                  <div className="h-4 bg-slate-100 rounded-md"></div>
                  <div className="h-4 bg-slate-100 rounded-md"></div>
                </div>
              </div>
            )}

            {/* Error Message */}
            {errorMsg && (
              <div className="p-4 bg-amber-50 border border-amber-200 text-amber-900 rounded-xl text-xs">
                {errorMsg}
              </div>
            )}

            {/* Translation Result Panel */}
            {result && (
              <div className="space-y-6 pt-6 border-t border-slate-100 animate-fade-in">
                
                {/* Word & Phonetics Header */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1">
                    <h2 className="text-2xl font-extrabold text-slate-800 tracking-tight">
                      {result.word}
                    </h2>
                    <p className="text-xs font-mono text-slate-500 flex items-center gap-1 bg-slate-100 px-2 py-1 rounded-md w-fit">
                      {result.phonetics || '/pronúncia/'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {/* Audio Synthesis play trigger in English */}
                    <button
                      onClick={() => handlePlayAudio(result.word, 'en-US')}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-3.5 py-2 shadow-sm transition-transform hover:scale-[1.02] cursor-pointer"
                      title="Ouvir em Inglês"
                    >
                      <Volume2 className="h-4 w-4" /> Ouvir 🇺🇸
                    </button>

                    {/* Audio Synthesis play trigger in Portuguese */}
                    <button
                      onClick={() => handlePlayAudio(result.translation, 'pt-BR')}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs px-3.5 py-2 border border-slate-200 shadow-xs transition-transform hover:scale-[1.02] cursor-pointer"
                      title="Ouvir Tradução em Português do Brasil"
                    >
                      <Volume2 className="h-4 w-4" /> Ouvir Tradução 🇧🇷
                    </button>

                    {/* Bookmark save trigger */}
                    <button
                      onClick={handleSave}
                      disabled={isCurrentSaved}
                      className={`p-2 rounded-xl border transition cursor-pointer ${
                        isCurrentSaved
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-600'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                      title={isCurrentSaved ? 'Palavra salva no caderno' : 'Salvar palavra'}
                    >
                      {isCurrentSaved ? <BookmarkCheck className="h-5 w-5" /> : <Bookmark className="h-5 w-5" />}
                    </button>
                  </div>
                </div>

                {/* Main Definition & Translation */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-2xl bg-indigo-50/30 border border-indigo-100/50">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-500 mb-1">Tradução</div>
                    <p className="text-sm font-bold text-indigo-950 leading-relaxed">
                      {result.translation}
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-100">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Definição</div>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {result.definition}
                    </p>
                  </div>
                </div>

                {/* Pronunciation Tips Section (Visual feedback help) */}
                {result.pronunciationTips && (
                  <div className="p-5 rounded-2xl bg-teal-50/40 border border-teal-200/60 text-teal-950 space-y-2">
                    <h3 className="font-sans font-bold text-xs text-teal-900 flex items-center gap-1.5">
                      <Sparkles className="h-4 w-4 text-teal-600" /> Dica de Pronúncia da IA:
                    </h3>
                    <p className="text-xs text-teal-800 leading-relaxed">
                      {result.pronunciationTips}
                    </p>
                  </div>
                )}

                {/* Mnemonic Memory Trick */}
                {result.mnemonic && (
                  <div className="p-5 rounded-2xl bg-amber-50/40 border border-amber-200/60 text-amber-950 space-y-2">
                    <h3 className="font-sans font-bold text-xs text-amber-900 flex items-center gap-1.5">
                      <Info className="h-4 w-4 text-amber-600" /> Truque de Memória (Associação Mnemônica):
                    </h3>
                    <p className="text-xs text-amber-800 italic leading-relaxed">
                      {result.mnemonic}
                    </p>
                  </div>
                )}

                {/* Context Examples */}
                {result.examples && result.examples.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="font-sans text-xs font-bold text-slate-400 uppercase tracking-wider">
                      Frases Realistas de Exemplo:
                    </h3>
                    
                    <div className="space-y-2">
                      {result.examples.map((ex, idx) => (
                        <div key={idx} className="p-3 bg-slate-50/80 rounded-xl border border-slate-100/80 flex items-center justify-between gap-3 text-xs">
                          <div className="space-y-1">
                            <p className="font-semibold text-slate-800 select-all">{ex.english}</p>
                            <p className="text-slate-500 italic">{ex.portuguese}</p>
                          </div>
                          
                          <div className="flex gap-1">
                            <button
                              onClick={() => handlePlayAudio(ex.english, 'en-US')}
                              className="p-1.5 hover:bg-indigo-50 hover:text-indigo-600 rounded-lg text-slate-400 transition cursor-pointer"
                              title="Ouvir em Inglês 🇺🇸"
                            >
                              <span className="text-[10px] mr-0.5 font-bold">🇺🇸</span> <Volume2 className="h-3.5 w-3.5 inline" />
                            </button>
                            <button
                              onClick={() => handlePlayAudio(ex.portuguese, 'pt-BR')}
                              className="p-1.5 hover:bg-slate-200 hover:text-slate-800 rounded-lg text-slate-400 transition cursor-pointer"
                              title="Ouvir Tradução (PT-BR) 🇧🇷"
                            >
                              <span className="text-[10px] mr-0.5 font-bold">🇧🇷</span> <Volume2 className="h-3.5 w-3.5 inline" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              </div>
            )}

          </div>
        </div>

        {/* Right Column: Saved Words (Meu Vocabulário Notebook) */}
        <div className="space-y-6">
          <div className="bg-white rounded-3xl border border-slate-100 p-6 shadow-xs space-y-4">
            
            <div className="flex items-center justify-between border-b border-slate-50 pb-3">
              <h2 className="font-sans text-sm font-bold text-slate-800 flex items-center gap-2">
                <Bookmark className="h-4 w-4 text-indigo-600" /> Meu Caderno de Vocabulário
              </h2>
              <span className="text-[10px] bg-indigo-50 font-bold text-indigo-700 px-2 py-0.5 rounded-full">
                {savedWords.length} salvas
              </span>
            </div>

            <p className="text-xs text-slate-400">
              Palavras salvas para revisão e fixação. Você pode escutar a pronúncia a qualquer momento.
            </p>

            {savedWords.length === 0 ? (
              <div className="py-8 text-center text-slate-400 text-xs">
                Nenhuma palavra salva ainda. Traduza e salve palavras acima para adicioná-las aqui!
              </div>
            ) : (
              <div className="space-y-3 max-h-[480px] overflow-y-auto pr-1">
                {savedWords.map((item) => (
                  <div 
                    key={item.word}
                    className="p-3 bg-slate-50/60 rounded-xl border border-slate-100 flex items-start justify-between gap-2.5 text-xs hover:bg-slate-50 hover:border-indigo-100 transition-all duration-200"
                  >
                    <div className="space-y-1 flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-slate-800 truncate select-all">{item.word}</span>
                        <span className="text-[9px] font-mono text-indigo-600 bg-indigo-50 px-1 rounded truncate">
                          {item.phonetics}
                        </span>
                      </div>
                      <div className="text-slate-500 font-medium truncate">
                        {item.translation}
                      </div>
                      <div className="text-[10px] text-amber-700 font-medium truncate pt-0.5" title={item.mnemonic}>
                        💡 {item.mnemonic}
                      </div>
                    </div>

                    <div className="flex gap-1 shrink-0 items-center">
                      <button
                        onClick={() => handlePlayAudio(item.word, 'en-US')}
                        className="p-1.5 hover:bg-indigo-50 text-slate-500 hover:text-indigo-600 rounded-lg transition cursor-pointer"
                        title="Ouvir em Inglês 🇺🇸"
                      >
                        <Volume2 className="h-4 w-4" /> <span className="text-[10px] font-bold">🇺🇸</span>
                      </button>
                      <button
                        onClick={() => handlePlayAudio(item.translation, 'pt-BR')}
                        className="p-1.5 hover:bg-slate-100 text-slate-500 hover:text-slate-700 rounded-lg transition cursor-pointer"
                        title="Ouvir Tradução 🇧🇷"
                      >
                        <Volume2 className="h-4 w-4" /> <span className="text-[10px] font-bold">🇧🇷</span>
                      </button>
                      <button
                        onClick={() => onRemoveWord(item.word)}
                        className="p-1.5 hover:bg-red-50 text-slate-400 hover:text-red-500 rounded-lg transition cursor-pointer"
                        title="Excluir"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

          </div>
        </div>

      </div>

    </div>
  );
}
