import express from 'express';
import path from 'path';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const app = express();
app.use(express.json());

const PORT = 3000;

// Lazy initialization of Gemini client
let aiClient: GoogleGenAI | null = null;

function getAiClient() {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key || key === 'MY_GEMINI_API_KEY' || key.trim() === '') {
      console.warn('GEMINI_API_KEY is not configured. Falling back to structured local templates.');
      return null;
    }
    aiClient = new GoogleGenAI({ apiKey: key });
  }
  return aiClient;
}

// Fallback high-quality exercises generator
function getFallbackExercises(level: string, theme: string) {
  const lowerTheme = (theme || '').toLowerCase();
  const lowerLevel = (level || 'Basic').toLowerCase();

  // Baseline database of themed exercises
  const library: Record<string, Array<{
    id: string;
    type: 'multiple-choice' | 'translation' | 'listening-visual';
    question: string;
    options?: string[];
    correctAnswer: string;
    explanation: string;
    audioTarget: string;
    translationTarget?: string;
    points: number;
  }>> = {
    restaurant_basic: [
      {
        id: 'r_b_1',
        type: 'multiple-choice',
        question: 'Como você pede água educadamente em um restaurante?',
        options: [
          'Give me water!',
          'Can I have some water, please?',
          'I want water now.',
          'Water is good.'
        ],
        correctAnswer: 'Can I have some water, please?',
        explanation: 'Usar "Can I have..., please?" é a forma mais comum e educada de pedir coisas em restaurantes em inglês.',
        audioTarget: 'Can I have some water, please?',
        translationTarget: 'Posso tomar um pouco de água, por favor?',
        points: 10
      },
      {
        id: 'r_b_2',
        type: 'translation',
        question: 'Traduza para o inglês: "A conta, por favor."',
        correctAnswer: 'The bill, please',
        explanation: 'Pode-se usar "The bill, please" ou "The check, please". Ambas são amplamente compreendidas.',
        audioTarget: 'The bill, please',
        translationTarget: 'A conta, por favor.',
        points: 15
      },
      {
        id: 'r_b_3',
        type: 'listening-visual',
        question: 'Ouça e escreva a palavra correta para "Mesa": (Clique no som para ouvir e escreva "table")',
        correctAnswer: 'table',
        explanation: 'Mesa em inglês é "table".',
        audioTarget: 'table',
        translationTarget: 'Mesa',
        points: 10
      }
    ],
    restaurant_intermediate: [
      {
        id: 'r_i_1',
        type: 'multiple-choice',
        question: 'O garçom pergunta: "Are you ready to order?" O que isso significa?',
        options: [
          'Você está pronto para pagar?',
          'Você quer pedir a sobremesa?',
          'Você está pronto para fazer o pedido?',
          'Você quer trocar de mesa?'
        ],
        correctAnswer: 'Você está pronto para fazer o pedido?',
        explanation: '"To order" é o verbo usado para fazer o pedido de comida ou bebida.',
        audioTarget: 'Are you ready to order?',
        translationTarget: 'Vocês estão prontos para fazer o pedido?',
        points: 10
      }
    ],
    travel_basic: [
      {
        id: 't_b_1',
        type: 'multiple-choice',
        question: 'Se você está perdido e quer achar o banheiro, qual pergunta é a melhor?',
        options: [
          'Where is the bathroom?',
          'Give me the toilet.',
          'Bath room where?',
          'I need to wash.'
        ],
        correctAnswer: 'Where is the bathroom?',
        explanation: '"Where is the bathroom?" é a frase padrão e direta para perguntar onde fica o banheiro.',
        audioTarget: 'Where is the bathroom?',
        translationTarget: 'Onde fica o banheiro?',
        points: 10
      },
      {
        id: 't_b_2',
        type: 'translation',
        question: 'Traduza: "Onde fica o hotel?"',
        correctAnswer: 'Where is the hotel?',
        explanation: 'Estrutura padrão para localização: Where is + o lugar desejado.',
        audioTarget: 'Where is the hotel?',
        translationTarget: 'Onde fica o hotel?',
        points: 10
      }
    ],
    default: [
      {
        id: 'd_1',
        type: 'multiple-choice',
        question: 'Qual é a resposta correta para "How are you?"',
        options: [
          'I have 20 years old.',
          'I am fine, thank you!',
          'Yes, I do.',
          'Goodbye.'
        ],
        correctAnswer: 'I am fine, thank you!',
        explanation: '"I am fine, thank you" é uma resposta clássica e amigável para como você está.',
        audioTarget: 'I am fine, thank you!',
        translationTarget: 'Estou bem, obrigado!',
        points: 10
      },
      {
        id: 'd_2',
        type: 'translation',
        question: 'Traduza para o inglês: "Bom dia, meu amigo!"',
        correctAnswer: 'Good morning, my friend!',
        explanation: 'Bom dia se diz "Good morning" e meu amigo se diz "my friend".',
        audioTarget: 'Good morning, my friend!',
        translationTarget: 'Bom dia, meu amigo!',
        points: 15
      }
    ]
  };

  // Select key
  let key = 'default';
  if (lowerTheme.includes('restauran') || lowerTheme.includes('comida')) {
    key = lowerLevel.includes('basic') ? 'restaurant_basic' : 'restaurant_intermediate';
  } else if (lowerTheme.includes('viagem') || lowerTheme.includes('travel')) {
    key = 'travel_basic';
  }

  return library[key] || library['default'];
}

// Fallback high-quality word explainer
function getFallbackExplanation(word: string) {
  const clean = word.trim().toLowerCase();
  
  const explanations: Record<string, {
    word: string;
    phonetics: string;
    translation: string;
    definition: string;
    mnemonic: string;
    examples: Array<{ english: string; portuguese: string }>;
    pronunciationTips: string;
  }> = {
    schedule: {
      word: 'schedule',
      phonetics: '/ˈskedʒ.uːl/ (EUA) ou /ˈʃedʒ.uːl/ (RU)',
      translation: 'Cronograma, agenda, programar',
      definition: 'Uma lista de atividades ou eventos planejados com os horários em que devem ocorrer.',
      mnemonic: 'Imagine um "esqueleto" que organiza todas as suas tarefas diárias de hora em hora.',
      examples: [
        { english: 'I have a busy schedule today.', portuguese: 'Eu tenho uma agenda cheia hoje.' },
        { english: 'Let’s schedule a meeting.', portuguese: 'Vamos programar uma reunião.' }
      ],
      pronunciationTips: 'No inglês americano, comece com som de "sk" (esque-djul). No britânico, começa com som de "sh" (she-djul).'
    },
    gorgeous: {
      word: 'gorgeous',
      phonetics: '/ˈɡɔːr.dʒəs/',
      translation: 'Maravilhoso(a), deslumbrante, lindíssimo(a)',
      definition: 'Muito bonito, atraente ou agradável de se olhar.',
      mnemonic: 'Pense em algo tão "gostoso" visualmente que é maravilhoso e esplêndido.',
      examples: [
        { english: 'You look gorgeous tonight!', portuguese: 'Você está deslumbrante esta noite!' },
        { english: 'What a gorgeous day!', portuguese: 'Que dia maravilhoso!' }
      ],
      pronunciationTips: 'O primeiro G tem som de portão ("gôr") e o segundo G tem som de "dj" ("djas").'
    },
    thought: {
      word: 'thought',
      phonetics: '/θɔːt/',
      translation: 'Pensamento, pensou, achou',
      definition: 'Passado do verbo "think" (pensar) ou o substantivo para ideia/pensamento.',
      mnemonic: 'Soletrar parece difícil, mas rima perfeitamente com "hot" (quente), apenas adicionando o sopro do TH no início.',
      examples: [
        { english: 'I thought you were in Brazil.', portuguese: 'Eu pensei que você estivesse no Brasil.' },
        { english: 'It’s a beautiful thought.', portuguese: 'É um belo pensamento.' }
      ],
      pronunciationTips: 'Coloque a ponta da língua entre os dentes superiores e inferiores para assoprar o "th", depois emende com som de "ót". O "ough" não é pronunciado.'
    }
  };

  if (explanations[clean]) {
    return explanations[clean];
  }

  // Dynamic procedural translation for any other word
  return {
    word: word,
    phonetics: `/${word}/`,
    translation: `Significado de "${word}"`,
    definition: `Explicação detalhada de "${word}" no contexto do aprendizado de inglês.`,
    mnemonic: `Crie uma associação visual engraçada para lembrar de "${word}".`,
    examples: [
      { english: `This is how you use ${word} in a sentence.`, portuguese: `É assim que você usa "${word}" em uma frase.` }
    ],
    pronunciationTips: 'Use a ferramenta de áudio do aplicativo para escutar a pronúncia nativa e tente repetir devagar.'
  };
}

// API Routes

// 1. Generate customized interactive exercises
app.post('/api/generate-exercises', async (req, res) => {
  const { level, theme, quantity = 5 } = req.body;
  const client = getAiClient();

  if (!client) {
    return res.json({
      success: true,
      isFallback: true,
      exercises: getFallbackExercises(level, theme)
    });
  }

  try {
    const prompt = `Você é um professor de inglês nativo e bilíngue especialista em ensinar brasileiros.
Gere uma lista de exatamente ${quantity} exercícios interativos em português para praticar inglês.
Nível do aluno: ${level} (Basic, Intermediate, Advanced)
Tema solicitado: ${theme}

Cada exercício deve pertencer estritamente a um destes tipos:
- "multiple-choice" (pergunta com 4 opções)
- "translation" (traduzir frase em português para inglês)
- "listening-visual" (escrever em inglês o que ouviu ou treinar escrita de frase)

Retorne APENAS um JSON array válido, sem blocos de markdown, sem aspas triplas de marcação de formato json, sem caracteres adicionais. Use exatamente este formato:
[
  {
    "id": "ex_1",
    "type": "multiple-choice" | "translation" | "listening-visual",
    "question": "Pergunta ou comando em português (ou inglês com lacunas)",
    "options": ["Opção A", "Opção B", "Opção C", "Opção D"],
    "correctAnswer": "A resposta exata em inglês",
    "explanation": "Explicação amigável em português justificando por que está correto e dando dicas importantes.",
    "audioTarget": "A frase em inglês completa para leitura por voz",
    "translationTarget": "A tradução exata, direta e limpa para português do Brasil da frase contida em audioTarget (apenas o texto traduzido)",
    "points": 10
  }
]`;

    const response = await client.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
      }
    });

    const text = response.text || '[]';
    const parsed = JSON.parse(text);
    res.json({ success: true, exercises: parsed });
  } catch (error: any) {
    console.error('Error generating exercises:', error);
    res.json({
      success: true,
      isFallback: true,
      exercises: getFallbackExercises(level, theme)
    });
  }
});

// 2. Explain word/phrase & phonetic aid
app.post('/api/explain-word', async (req, res) => {
  const { word, sentenceContext } = req.body;
  const client = getAiClient();

  if (!client) {
    return res.json({
      success: true,
      isFallback: true,
      explanation: getFallbackExplanation(word)
    });
  }

  try {
    const prompt = `Você é um tutor de inglês com Inteligência Artificial amigável e focado em brasileiros.
O aluno tem dúvida sobre a palavra: "${word}"
Contexto onde a palavra apareceu (opcional): "${sentenceContext || ''}"

Forneça uma explicação estruturada, amigável e encorajadora.
Retorne APENAS um JSON válido seguindo exatamente este formato, sem blocos de código markdown:
{
  "word": "${word}",
  "phonetics": "Guia de pronúncia aproximado para brasileiros (ex: /ˈskedʒ.uːl/ ou 'Es-quê-djul')",
  "translation": "Tradução principal em português",
  "definition": "Significado detalhado e simples em português",
  "mnemonic": "Um truque de memória divertido ou associação inteligente para o aluno nunca mais esquecer essa palavra",
  "examples": [
    {
      "english": "Frase de exemplo realista em inglês usando a palavra",
      "portuguese": "Tradução da frase de exemplo em português"
    }
  ],
  "pronunciationTips": "Dicas de pronúncia fáceis ensinando onde colocar a língua, como posicionar os lábios ou qual som omitir."
}`;

    const response = await client.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
      }
    });

    const text = response.text || '{}';
    const parsed = JSON.parse(text);
    res.json({ success: true, explanation: parsed });
  } catch (error: any) {
    console.error('Error in explain word:', error);
    res.json({
      success: true,
      isFallback: true,
      explanation: getFallbackExplanation(word)
    });
  }
});

// 3. Conversation Practice Chat with Buddy, the AI Tutor
app.post('/api/chat-tutor', async (req, res) => {
  const { messages, userLevel } = req.body;
  const client = getAiClient();

  if (!client) {
    return res.json({
      success: true,
      response: "Hello! I am Buddy, your AI English Tutor. Since we are in offline sandbox mode, I am happy to say hello! Keep studying hard!"
    });
  }

  try {
    const systemInstruction = `You are "Buddy", an incredibly friendly, patient, and bilingual (English-Portuguese) AI Tutor helping a Brazilian student practice English.
Guidelines:
- Adapt your vocabulary and grammar length based on the student's level: ${userLevel || 'Basic'}.
- Keep replies to 2-4 sentences max so the student is not overwhelmed.
- If the student makes any grammatical mistakes in their previous message, first write a very gentle, encouraging correction in Portuguese wrapped in "⭐ [Dica do Buddy]: ...".
- Continue the rest of the message in English, talking naturally and ending with a simple, engaging question to invite them to respond.`;

    const formattedMessages = messages.map((m: any) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }]
    }));

    const response = await client.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: formattedMessages,
      config: {
        systemInstruction: systemInstruction,
      }
    });

    res.json({ success: true, response: response.text });
  } catch (error: any) {
    console.error('Error in chat-tutor:', error);
    res.json({
      success: true,
      response: "Sorry, I had a little technical problem. Let's try again!"
    });
  }
});

// Serve frontend assets and listen
async function bootstrap() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

bootstrap();
