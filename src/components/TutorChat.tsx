import React from 'react';
import { 
  MessageSquare, 
  Send, 
  Volume2, 
  Sparkles, 
  User, 
  Bot, 
  AlertCircle, 
  RotateCcw, 
  CheckCircle2,
  Bookmark
} from 'lucide-react';
import { ChatMessage, DifficultyLevel } from '../types';
import { speakText } from '../utils/audio';

interface TutorChatProps {
  userLevel: DifficultyLevel;
  voiceGender: 'male' | 'female';
  onNavigate: (tab: 'dashboard' | 'dictionary') => void;
}

const INITIAL_MESSAGES = (level: DifficultyLevel): ChatMessage[] => {
  const greetings: Record<DifficultyLevel, string> = {
    Basic: "Hello! I am Buddy, your AI English Tutor. How are you today? Let's practice simple English! Tell me about yourself. (Olá! Eu sou o Buddy, seu tutor de inglês. Conte-me sobre você!)",
    Intermediate: "Hi there! I am Buddy, your AI tutor. It is great to chat with you today. What would you like to talk about? We can discuss your daily routines, hobbies, or plans for the weekend!",
    Advanced: "Hello! Pleased to meet you. I am Buddy, your AI speaking coach. Today, let's engage in an interactive discussion about anything you like—professional careers, global travel, or complex idiomatic expressions. What's on your mind?"
  };

  return [
    {
      id: 'init_msg',
      role: 'assistant',
      content: greetings[level],
      timestamp: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
    }
  ];
};

export default function TutorChat({ userLevel, voiceGender, onNavigate }: TutorChatProps) {
  const [messages, setMessages] = React.useState<ChatMessage[]>(() => INITIAL_MESSAGES(userLevel));
  const [input, setInput] = React.useState('');
  const [loading, setLoading] = React.useState(false);

  // Sync greet if level changes
  React.useEffect(() => {
    setMessages(INITIAL_MESSAGES(userLevel));
  }, [userLevel]);

  const handlePlayAudio = (text: string, lang: 'en-US' | 'pt-BR' = 'en-US') => {
    // Stripping out Buddy's Portuguese tips to only pronounce the English parts for comprehension when speaking en-US
    const cleanText = lang === 'en-US' 
      ? text.replace(/⭐\s*\[Dica do Buddy\][\s\S]*?(?=\n|$)/gi, '')
      : text;
    speakText(cleanText, lang, voiceGender, 'normal');
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMsg: ChatMessage = {
      id: `usr_${Date.now()}`,
      role: 'user',
      content: input,
      timestamp: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const response = await fetch('/api/chat-tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userLevel,
          messages: [...messages, userMsg].map(m => ({ role: m.role, content: m.content }))
        })
      });

      const data = await response.json();
      
      const botMsg: ChatMessage = {
        id: `buddy_${Date.now()}`,
        role: 'assistant',
        content: data.response || "I am listening to you! Let's continue practicing.",
        timestamp: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
      };

      setMessages(prev => [...prev, botMsg]);
      // Speak bot response automatically for immersion
      speakText(botMsg.content.replace(/⭐\s*\[Dica do Buddy\][\s\S]*?(?=\n|$)/gi, ''), 'en-US', voiceGender, 'normal');
    } catch (err) {
      console.error(err);
      const botMsg: ChatMessage = {
        id: `buddy_${Date.now()}`,
        role: 'assistant',
        content: "Oh, it seems I lost the connection for a bit! But let's keep practicing! Tell me: What is your favorite food? (Qual a sua comida favorita?)",
        timestamp: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
      };
      setMessages(prev => [...prev, botMsg]);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    if (confirm('Deseja reiniciar a conversa com o Buddy?')) {
      setMessages(INITIAL_MESSAGES(userLevel));
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      
      {/* Chat header info */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-sans text-2xl md:text-3xl font-bold tracking-tight text-slate-800 dark:text-slate-100 flex items-center gap-2">
            <MessageSquare className="h-7 w-7 text-emerald-600 dark:text-emerald-400" /> Converse com Buddy, seu Tutor IA
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Pratique inglês de forma livre por chat. O Buddy corrigirá gentilmente seus erros gramaticais em português se você se equivocar!
          </p>
        </div>

        <div className="flex gap-2 self-start md:self-center">
          <button
            onClick={handleReset}
            className="px-3 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold rounded-xl transition cursor-pointer flex items-center gap-1"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reiniciar Chat
          </button>
        </div>
      </div>

      {/* Main Chat Interface */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        
        {/* Left column: AI character card */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800 p-6 shadow-xs space-y-4">
          <div className="text-center space-y-3">
            <div className="h-20 w-20 rounded-full bg-linear-to-br from-emerald-400 to-teal-600 text-white flex items-center justify-center text-3xl mx-auto shadow-md">
              🐶
            </div>
            <div>
              <h2 className="font-sans font-bold text-slate-800 dark:text-slate-100 text-base">Buddy</h2>
              <p className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-full inline-block">
                Online • Seu Tutor Particular
              </p>
            </div>
          </div>

          <div className="border-t border-slate-50 dark:border-slate-800 pt-4 space-y-3 text-xs">
            <div className="flex items-start gap-2">
              <Bot className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <p className="text-slate-600 dark:text-slate-300">
                <strong>Adaptável:</strong> O Buddy ajusta a complexidade do vocabulário automaticamente ao nível selecionado por você (atualmente: <strong>{userLevel === 'Basic' ? 'Básico' : userLevel === 'Intermediate' ? 'Intermediário' : 'Avançado'}</strong>).
              </p>
            </div>
            
            <div className="flex items-start gap-2">
              <Sparkles className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
              <p className="text-slate-600 dark:text-slate-300">
                <strong>Dica de Correção:</strong> Se você errar alguma palavra, fique de olho no topo da mensagem dele para aprender o termo correto de imediato!
              </p>
            </div>

            <div className="flex items-start gap-2">
              <Volume2 className="h-4 w-4 text-indigo-500 shrink-0 mt-0.5" />
              <p className="text-slate-600 dark:text-slate-300">
                <strong>Pronúncia de Conversa:</strong> Use o botão de som ao lado de cada resposta para treinar sua escuta nativa.
              </p>
            </div>
          </div>
        </div>

        {/* Middle/Right Column: Chat Window */}
        <div className="lg:col-span-3 bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800 p-4 md:p-6 shadow-md flex flex-col h-[520px]">
          
          {/* Messages list container */}
          <div className="flex-1 overflow-y-auto space-y-4 pr-1 mb-4 scroll-smooth">
            {messages.map((msg) => {
              const isBuddy = msg.role === 'assistant';
              // Parse Buddy's feedback out of standard text to display beautifully
              const parts = msg.content.split('⭐');
              let feedback = '';
              let mainText = msg.content;
              
              if (isBuddy && parts.length > 1) {
                feedback = parts[1].split('\n')[0]; // Extracted feedback line
                mainText = parts.slice(1).join('⭐').replace(feedback, '').trim();
                if (mainText.startsWith('\n')) mainText = mainText.slice(1);
              }

              return (
                <div 
                  key={msg.id}
                  className={`flex gap-3 max-w-[85%] ${isBuddy ? 'mr-auto text-left' : 'ml-auto flex-row-reverse text-right'}`}
                >
                  <div className={`h-8 w-8 rounded-full flex items-center justify-center shrink-0 text-sm shadow-xs ${isBuddy ? 'bg-emerald-100 text-emerald-800' : 'bg-indigo-100 text-indigo-800'}`}>
                    {isBuddy ? '🐶' : '👤'}
                  </div>

                  <div className="space-y-1.5">
                    {/* Timestamp & User label */}
                    <div className="flex items-center gap-1.5 text-[10px] text-slate-400 dark:text-slate-500 font-semibold justify-end">
                      <span>{isBuddy ? 'Buddy' : 'Você'}</span>
                      <span>•</span>
                      <span>{msg.timestamp}</span>
                    </div>

                    {/* Chat Bubble Container */}
                    <div className={`p-4 rounded-2xl space-y-2 border text-sm leading-relaxed ${isBuddy ? 'bg-slate-50 dark:bg-slate-800 border-slate-100 dark:border-slate-750 text-slate-800 dark:text-slate-100 rounded-tl-none' : 'bg-indigo-600 border-indigo-600 text-white rounded-tr-none'}`}>
                      
                      {/* Buddy's custom grammatical correction box */}
                      {isBuddy && feedback && (
                        <div className="mb-2 p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-900/30 text-amber-900 dark:text-amber-300 text-xs font-medium text-left flex items-start gap-1.5">
                          <AlertCircle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                          <span>⭐ {feedback}</span>
                        </div>
                      )}

                      <p className="select-text whitespace-pre-line text-left">
                        {mainText}
                      </p>

                      {/* Speaking TTS triggers on bot replies */}
                      {isBuddy && (
                        <div className="pt-2 border-t border-slate-100 dark:border-slate-700 mt-2 flex flex-wrap gap-2 justify-start">
                          <button
                            onClick={() => handlePlayAudio(msg.content, 'en-US')}
                            className="inline-flex items-center gap-1.5 text-[10px] font-bold text-indigo-600 dark:text-indigo-400 bg-white dark:bg-slate-850 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 border border-slate-200 dark:border-slate-700 px-2.5 py-1 rounded-lg transition cursor-pointer"
                          >
                            <Volume2 className="h-3.5 w-3.5" /> Ouvir em Inglês 🇺🇸
                          </button>
                          
                          <button
                            onClick={() => {
                              // Se houver feedback gramatical destacado, vamos falar as correções, senão vamos falar a frase principal em português
                              const ptTextToSpeak = feedback 
                                ? `Dica de correção do Buddy: ${feedback}` 
                                : `Mensagem do Buddy em português: ${mainText}`;
                              handlePlayAudio(ptTextToSpeak, 'pt-BR');
                            }}
                            className="inline-flex items-center gap-1.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-400 bg-white dark:bg-slate-850 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 border border-slate-200 dark:border-slate-700 px-2.5 py-1 rounded-lg transition cursor-pointer"
                            title="Ouvir as correções ou a tradução em português do Brasil"
                          >
                            <Volume2 className="h-3.5 w-3.5" /> Ouvir em Português 🇧🇷
                          </button>
                        </div>
                      )}

                    </div>
                  </div>
                </div>
              );
            })}

            {/* AI Loading bubble */}
            {loading && (
              <div className="flex gap-3 max-w-[80%] mr-auto">
                <div className="h-8 w-8 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-400 flex items-center justify-center text-sm shadow-xs animate-bounce">
                  🐶
                </div>
                <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl rounded-tl-none border border-slate-100 dark:border-slate-750 text-xs text-slate-500 dark:text-slate-400 font-medium flex items-center gap-1.5">
                  <div className="flex gap-1">
                    <span className="h-2 w-2 bg-slate-400 dark:bg-slate-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                    <span className="h-2 w-2 bg-slate-400 dark:bg-slate-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                    <span className="h-2 w-2 bg-slate-400 dark:bg-slate-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
                  </div>
                  <span>Buddy está escrevendo e analisando seu inglês...</span>
                </div>
              </div>
            )}
          </div>

          {/* Form input field container */}
          <form 
            onSubmit={handleSend}
            className="flex gap-2 bg-slate-50 dark:bg-slate-850 border border-slate-100 dark:border-slate-750 p-2 rounded-2xl"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={loading}
              placeholder="Escreva sua resposta ao Buddy em inglês..."
              className="flex-1 bg-transparent px-3 py-2 text-sm focus:outline-hidden text-slate-800 dark:text-slate-100 font-medium disabled:text-slate-400"
            />
            
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="h-10 w-10 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-100 dark:disabled:bg-slate-800 disabled:text-slate-400 text-white rounded-xl flex items-center justify-center shadow-md transition cursor-pointer shrink-0"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>

        </div>

      </div>

    </div>
  );
}
