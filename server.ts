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
      },
      {
        id: 'r_i_2',
        type: 'translation',
        question: 'Traduza para o inglês: "Gostaria de fazer uma reserva para duas pessoas."',
        correctAnswer: 'I would like to make a reservation for two people',
        explanation: '"I would like to..." é a forma polida de "Eu gostaria de...". "Reservation" significa reserva.',
        audioTarget: 'I would like to make a reservation for two people',
        translationTarget: 'Eu gostaria de fazer uma reserva para duas pessoas',
        points: 15
      },
      {
        id: 'r_i_3',
        type: 'listening-visual',
        question: 'Ouça e digite a palavra correspondente a "Cardápio":',
        correctAnswer: 'menu',
        explanation: '"Menu" é a palavra em inglês para cardápio.',
        audioTarget: 'menu',
        translationTarget: 'Cardápio / Menu',
        points: 10
      }
    ],
    restaurant_advanced: [
      {
        id: 'r_a_1',
        type: 'multiple-choice',
        question: 'Como solicitar educadamente que o molho de uma salada venha separado?',
        options: [
          'Bring the dressing away.',
          'Could we get the dressing on the side?',
          'Put the sauce outside.',
          'I don’t want wet salad.'
        ],
        correctAnswer: 'Could we get the dressing on the side?',
        explanation: '"On the side" é a expressão culinária ideal para pedir molhos ou acompanhamentos servidos à parte.',
        audioTarget: 'Could we get the dressing on the side?',
        translationTarget: 'Poderíamos receber o molho à parte?',
        points: 15
      },
      {
        id: 'r_a_2',
        type: 'translation',
        question: 'Traduza para o inglês: "Eu gostaria do meu bife ao ponto."',
        correctAnswer: 'I would like my steak medium',
        explanation: 'O ponto da carne é classificado como: "rare" (malpassado), "medium" (ao ponto) e "well-done" (bem passado).',
        audioTarget: 'I would like my steak medium',
        translationTarget: 'Eu gostaria do meu bife ao ponto.',
        points: 15
      },
      {
        id: 'r_a_3',
        type: 'listening-visual',
        question: 'Ouça e digite a palavra que significa "cortesia da casa" / "grátis":',
        correctAnswer: 'complimentary',
        explanation: '"Complimentary" refere-se a algo oferecido gratuitamente por cortesia do estabelecimento.',
        audioTarget: 'complimentary',
        translationTarget: 'Cortesia / Gratuito',
        points: 20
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
      },
      {
        id: 't_b_3',
        type: 'listening-visual',
        question: 'Ouça e digite a palavra correspondente a "Passaporte":',
        correctAnswer: 'passport',
        explanation: 'A grafia de passaporte em inglês é "passport" com dois "s" e apenas um "o".',
        audioTarget: 'passport',
        translationTarget: 'Passaporte',
        points: 10
      }
    ],
    travel_intermediate: [
      {
        id: 't_i_1',
        type: 'multiple-choice',
        question: 'Você ouve no aeroporto: "What time does the flight board?" O que estão perguntando?',
        options: [
          'A que horas o voo decola?',
          'A que horas o avião pousa?',
          'A que horas começa o embarque do voo?',
          'Qual é o preço do bilhete?'
        ],
        correctAnswer: 'A que horas começa o embarque do voo?',
        explanation: 'O verbo "to board" significa embarcar.',
        audioTarget: 'What time does the flight board?',
        translationTarget: 'A que horas o voo embarca?',
        points: 10
      },
      {
        id: 't_i_2',
        type: 'translation',
        question: 'Traduza para o inglês: "Eu gostaria de despachar duas malas."',
        correctAnswer: 'I would like to check in two bags',
        explanation: 'Despachar bagagem no aeroporto utiliza-se a expressão "check in" ou "check" bags/luggage.',
        audioTarget: 'I would like to check in two bags',
        translationTarget: 'Eu gostaria de despachar duas malas.',
        points: 15
      },
      {
        id: 't_i_3',
        type: 'listening-visual',
        question: 'Ouça e digite a expressão para "Cartão de embarque":',
        correctAnswer: 'boarding pass',
        explanation: 'O cartão que concede permissão para entrar na aeronave chama-se "boarding pass".',
        audioTarget: 'boarding pass',
        translationTarget: 'Cartão de embarque',
        points: 15
      }
    ],
    travel_advanced: [
      {
        id: 't_a_1',
        type: 'multiple-choice',
        question: 'Se seu voo é cancelado, qual frase expressa melhor o pedido de reacomodação?',
        options: [
          'Give me another flight right now.',
          'My flight was cancelled, can you put me on the next available flight?',
          'I want a new seat in the sky.',
          'Where is my airplane?'
        ],
        correctAnswer: 'My flight was cancelled, can you put me on the next available flight?',
        explanation: 'Frase formal, assertiva e extremamente educada para pedir reacomodação em aeroportos.',
        audioTarget: 'My flight was cancelled, can you put me on the next available flight?',
        translationTarget: 'Meu voo foi cancelado, você pode me colocar no próximo voo disponível?',
        points: 20
      },
      {
        id: 't_a_2',
        type: 'translation',
        question: 'Traduza para o inglês: "Eu preciso declarar alguma coisa na alfândega?"',
        correctAnswer: 'Do I need to declare anything at customs?',
        explanation: 'Alfândega em inglês diz-se "customs" e "declarar algo" diz-se "declare anything".',
        audioTarget: 'Do I need to declare anything at customs?',
        translationTarget: 'Eu preciso declarar alguma coisa na alfândega?',
        points: 20
      },
      {
        id: 't_a_3',
        type: 'listening-visual',
        question: 'Ouça e digite o termo para "Conexão/Escala de viagem":',
        correctAnswer: 'layover',
        explanation: 'Uma parada intermediária entre voos em um aeroporto é chamada de "layover" ou "stopover".',
        audioTarget: 'layover',
        translationTarget: 'Escala / Conexão',
        points: 20
      }
    ],
    cotidiano_basic: [
      {
        id: 'c_b_1',
        type: 'multiple-choice',
        question: 'Qual é o cumprimento matinal mais comum e amigável em inglês?',
        options: [
          'Good night',
          'Good afternoon',
          'Good morning',
          'Goodbye'
        ],
        correctAnswer: 'Good morning',
        explanation: 'Dizemos "Good morning" para desejar bom dia até o meio-dia.',
        audioTarget: 'Good morning',
        translationTarget: 'Bom dia',
        points: 10
      },
      {
        id: 'c_b_2',
        type: 'translation',
        question: 'Traduza para o inglês: "Eu tomo café da manhã às sete horas."',
        correctAnswer: 'I eat breakfast at seven o\'clock',
        explanation: 'Tomar café da manhã expressa-se como "eat breakfast" ou "have breakfast". Horas exatas usam "o\'clock".',
        audioTarget: 'I eat breakfast at seven o\'clock',
        translationTarget: 'Eu tomo café da manhã às sete horas.',
        points: 15
      },
      {
        id: 'c_b_3',
        type: 'listening-visual',
        question: 'Ouça e digite a palavra correspondente a "Banho" (chuveiro):',
        correctAnswer: 'shower',
        explanation: '"Shower" é o termo usado para o banho de chuveiro ou a própria ducha.',
        audioTarget: 'shower',
        translationTarget: 'Chuveiro / Banho',
        points: 10
      }
    ],
    cotidiano_intermediate: [
      {
        id: 'c_i_1',
        type: 'multiple-choice',
        question: 'O que significa a frase: "I usually run errands on Saturdays"?',
        options: [
          'Eu costumo correr maratonas aos sábados.',
          'Eu costumo resolver pendências e tarefas cotidianas aos sábados.',
          'Eu costumo receber visitas aos sábados.',
          'Eu costumo dormir até tarde aos sábados.'
        ],
        correctAnswer: 'Eu costumo resolver pendências e tarefas cotidianas aos sábados.',
        explanation: 'A expressão "to run errands" significa fazer pequenas tarefas diárias fora de casa (ir ao banco, supermercado, etc).',
        audioTarget: 'I usually run errands on Saturdays',
        translationTarget: 'Eu costumo resolver pendências aos sábados.',
        points: 15
      },
      {
        id: 'c_i_2',
        type: 'translation',
        question: 'Traduza para o inglês: "Estou acostumado a acordar cedo."',
        correctAnswer: 'I am used to waking up early',
        explanation: 'A estrutura "to be used to + verbo com ING" indica estar habituado ou acostumado a fazer algo.',
        audioTarget: 'I am used to waking up early',
        translationTarget: 'Estou acostumado a acordar cedo.',
        points: 15
      },
      {
        id: 'c_i_3',
        type: 'listening-visual',
        question: 'Ouça e digite o termo para o trajeto diário de ida e volta ao trabalho:',
        correctAnswer: 'commute',
        explanation: '"Commute" é o termo que define o trajeto de deslocamento diário que uma pessoa faz de casa para o trabalho/escola e vice-versa.',
        audioTarget: 'commute',
        translationTarget: 'Deslocamento diário / Trajeto',
        points: 15
      }
    ],
    cotidiano_advanced: [
      {
        id: 'c_a_1',
        type: 'multiple-choice',
        question: 'Qual é a melhor interpretação para: "We need to tidy up before guests arrive"?',
        options: [
          'Precisamos comprar comida antes dos convidados chegarem.',
          'Precisamos arrumar/organizar o ambiente antes dos convidados chegarem.',
          'Precisamos nos vestir elegantemente para os convidados.',
          'Precisamos lavar a louça depois de comer.'
        ],
        correctAnswer: 'Precisamos arrumar/organizar o ambiente antes dos convidados chegarem.',
        explanation: '"Tidy up" é o phrasal verb comum para dar uma geral, organizar ou arrumar um cômodo.',
        audioTarget: 'We need to tidy up before guests arrive',
        translationTarget: 'Precisamos arrumar antes que os convidados cheguem',
        points: 15
      },
      {
        id: 'c_a_2',
        type: 'translation',
        question: 'Traduza: "Eu costumo procrastinar em tarefas difíceis, mas estou tentando mudar."',
        correctAnswer: 'I tend to procrastinate on difficult tasks but I am trying to change',
        explanation: '"Procrastinate on" é adiar obrigações, e "tend to" expressa uma tendência comum.',
        audioTarget: 'I tend to procrastinate on difficult tasks but I am trying to change',
        translationTarget: 'Eu costumo procrastinar em tarefas difíceis, mas estou tentando mudar.',
        points: 20
      },
      {
        id: 'c_a_3',
        type: 'listening-visual',
        question: 'Ouça e digite o adjetivo para "sobrecarregado" / "exausto emocionalmente":',
        correctAnswer: 'overwhelmed',
        explanation: '"Overwhelmed" significa sentir-se extremamente sobrecarregado por sentimentos, tarefas ou pressão.',
        audioTarget: 'overwhelmed',
        translationTarget: 'Sobrecarregado / Oprimido',
        points: 20
      }
    ],
    trabalho_basic: [
      {
        id: 'w_b_1',
        type: 'multiple-choice',
        question: 'Como iniciar formalmente uma conversa por e-mail profissional com o Sr. Smith?',
        options: [
          'Hey Smith!',
          'Dear Mr. Smith,',
          'What\'s up Smithy?',
          'Yo Mr. Smith'
        ],
        correctAnswer: 'Dear Mr. Smith,',
        explanation: '"Dear Mr. Surname" é o padrão clássico e seguro de saudação formal e respeitosa em e-mails profissionais.',
        audioTarget: 'Dear Mr. Smith',
        translationTarget: 'Prezado Sr. Smith,',
        points: 10
      },
      {
        id: 'w_b_2',
        type: 'translation',
        question: 'Traduza para o inglês comercial: "Prazer em conhecer você."',
        correctAnswer: 'Nice to meet you',
        explanation: '"Nice to meet you" ou "Pleasure to meet you" são as saudações padrão ao conhecer contatos profissionais pela primeira vez.',
        audioTarget: 'Nice to meet you',
        translationTarget: 'Prazer em conhecer você.',
        points: 10
      },
      {
        id: 'w_b_3',
        type: 'listening-visual',
        question: 'Ouça e digite a palavra correspondente ao "Escritório":',
        correctAnswer: 'office',
        explanation: 'Local onde se realizam atividades profissionais administrativas é o "office".',
        audioTarget: 'office',
        translationTarget: 'Escritório',
        points: 10
      }
    ],
    trabalho_intermediate: [
      {
        id: 'w_i_1',
        type: 'multiple-choice',
        question: 'O que significa a expressão "Let\'s touch base next week"?',
        options: [
          'Vamos jogar beisebol na próxima semana.',
          'Vamos viajar para nossa base na próxima semana.',
          'Vamos conversar/entrar em contato brevemente para atualizar o status na próxima semana.',
          'Vamos assinar o contrato final na semana que vem.'
        ],
        correctAnswer: 'Vamos conversar/entrar em contato brevemente para atualizar o status na próxima semana.',
        explanation: '"To touch base" é uma expressão corporativa comum para entrar em contato rápido com alguém para trocar informações.',
        audioTarget: 'Let\'s touch base next week',
        translationTarget: 'Vamos alinhar as coisas na semana que vem.',
        points: 15
      },
      {
        id: 'w_i_2',
        type: 'translation',
        question: 'Traduza: "Eu preciso enviar o relatório até o fim do dia."',
        correctAnswer: 'I need to send the report by the end of the day',
        explanation: 'Utiliza-se "by the end of the day" para expressar o limite de tempo do expediente corporativo.',
        audioTarget: 'I need to send the report by the end of the day',
        translationTarget: 'Eu preciso enviar o relatório até o final do dia.',
        points: 15
      },
      {
        id: 'w_i_3',
        type: 'listening-visual',
        question: 'Ouça e digite a palavra corporativa para "Prazo final" / "Data limite":',
        correctAnswer: 'deadline',
        explanation: '"Deadline" é o termo universal para data ou hora limite para a conclusão de uma tarefa.',
        audioTarget: 'deadline',
        translationTarget: 'Prazo limite',
        points: 15
      }
    ],
    trabalho_advanced: [
      {
        id: 'w_a_1',
        type: 'multiple-choice',
        question: 'Qual é o significado de "streamline" em contextos corporativos como: "We need to streamline the process"?',
        options: [
          'Transmitir o processo ao vivo pela internet.',
          'Simplificar e otimizar o processo eliminando excessos e burocracia.',
          'Desenhar linhas coloridas nos gráficos do processo.',
          'Ignorar o processo inteiramente para poupar tempo.'
        ],
        correctAnswer: 'Simplificar e otimizar o processo eliminando excessos e burocracia.',
        explanation: '"Streamline" significa tornar um processo, fluxo ou sistema mais eficiente, limpo e rápido.',
        audioTarget: 'We need to streamline the process',
        translationTarget: 'Nós precisamos otimizar o processo.',
        points: 15
      },
      {
        id: 'w_a_2',
        type: 'translation',
        question: 'Traduza: "Infelizmente teremos que adiar a apresentação devido a imprevistos."',
        correctAnswer: 'Unfortunately we will have to postpone the presentation due to unforeseen circumstances',
        explanation: '"Postpone" é adiar, e "unforeseen circumstances" é o jargão ideal para imprevistos.',
        audioTarget: 'Unfortunately we will have to postpone the presentation due to unforeseen circumstances',
        translationTarget: 'Infelizmente teremos que adiar a apresentação devido a imprevistos.',
        points: 20
      },
      {
        id: 'w_a_3',
        type: 'listening-visual',
        question: 'Ouça e digite o jargão que significa "colaboração/trabalho em conjunto eficiente":',
        correctAnswer: 'synergy',
        explanation: '"Synergy" é o termo empresarial para a união de forças que resulta em um efeito superior à soma dos esforços individuais.',
        audioTarget: 'synergy',
        translationTarget: 'Sinergia',
        points: 20
      }
    ],
    girias_basic: [
      {
        id: 's_b_1',
        type: 'multiple-choice',
        question: 'O que a gíria super popular "cool" costuma expressar?',
        options: [
          'Que algo está extremamente congelado.',
          'Que algo é legal, interessante ou bacana.',
          'Que alguém está zangado.',
          'Que o dia está chuvoso.'
        ],
        correctAnswer: 'Que algo é legal, interessante ou bacana.',
        explanation: '"Cool" é a gíria mais clássica do inglês para algo excelente, calmo ou maneiro.',
        audioTarget: 'That is really cool',
        translationTarget: 'Isso é muito legal.',
        points: 10
      },
      {
        id: 's_b_2',
        type: 'translation',
        question: 'Traduza a gíria de negação enfática: "De jeito nenhum!"',
        correctAnswer: 'No way',
        explanation: '"No way!" é uma gíria comum de surpresa ou negação extrema, equivalente a "de jeito nenhum".',
        audioTarget: 'No way',
        translationTarget: 'De jeito nenhum!',
        points: 10
      },
      {
        id: 's_b_3',
        type: 'listening-visual',
        question: 'Ouça e digite a gíria coloquial para "Amigo" ou "Parceiro":',
        correctAnswer: 'buddy',
        explanation: '"Buddy" é um jeito informal e carinhoso de chamar um amigo (pense no mascote Buddy!).',
        audioTarget: 'buddy',
        translationTarget: 'Amigo / Companheiro',
        points: 10
      }
    ],
    girias_intermediate: [
      {
        id: 's_i_1',
        type: 'multiple-choice',
        question: 'Se um amigo diz: "I\'m feeling under the weather today", o que ele quer dizer?',
        options: [
          'Ele está monitorando o clima de hoje.',
          'Ele está se sentindo um pouco indisposto ou doentio.',
          'Ele quer caminhar na chuva.',
          'Ele está muito feliz e ensolarado.'
        ],
        correctAnswer: 'Ele está se sentindo um pouco indisposto ou doentio.',
        explanation: '"Under the weather" é uma expressão idiomática clássica para descrever indisposição de saúde leve.',
        audioTarget: 'I am feeling under the weather today',
        translationTarget: 'Estou me sentindo meio indisposto hoje.',
        points: 15
      },
      {
        id: 's_i_2',
        type: 'translation',
        question: 'Traduza usando a gíria para: "Isso é moleza!" (referindo-se a algo fácil)',
        correctAnswer: 'It is a piece of cake',
        explanation: '"A piece of cake" é a expressão idiomática equivalente à nossa "moleza" ou "mamão com açúcar".',
        audioTarget: 'It is a piece of cake',
        translationTarget: 'É um pedaço de bolo (É moleza!).',
        points: 15
      },
      {
        id: 's_i_3',
        type: 'listening-visual',
        question: 'Ouça e digite o termo informal para "intuição" / "sentimento visceral":',
        correctAnswer: 'gut feeling',
        explanation: '"Gut feeling" descreve aquele sentimento interno ou intuição forte sobre algo antes de pensar logicamente.',
        audioTarget: 'gut feeling',
        translationTarget: 'Intuição / Pressentimento',
        points: 15
      }
    ],
    girias_advanced: [
      {
        id: 's_a_1',
        type: 'multiple-choice',
        question: 'O que significa a expressão idiomática: "Don\'t beat around the bush"?',
        options: [
          'Não bata nas plantas do jardim.',
          'Não fique enrolando, vá direto ao assunto principal.',
          'Não corra perto da floresta à noite.',
          'Não fale alto com outras pessoas.'
        ],
        correctAnswer: 'Não fique enrolando, vá direto ao assunto principal.',
        explanation: '"To beat around the bush" é o equivalente perfeito a "ficar rodeando o assunto" ou "enrolar".',
        audioTarget: 'Don\'t beat around the bush',
        translationTarget: 'Não fique rodeando o assunto.',
        points: 15
      },
      {
        id: 's_a_2',
        type: 'translation',
        question: 'Traduza usando a gíria idiomática de aceitar uma situação dolorosa: "encarar a realidade / engolir o sapo":',
        correctAnswer: 'bite the bullet',
        explanation: '"To bite the bullet" significa tomar coragem e fazer algo difícil ou doloroso que é inevitável.',
        audioTarget: 'bite the bullet',
        translationTarget: 'Engolir o sapo / Encarar a realidade',
        points: 20
      },
      {
        id: 's_a_3',
        type: 'listening-visual',
        question: 'Ouça e digite o phrasal verb para "desistir de um plano" ou "dar para trás":',
        correctAnswer: 'chicken out',
        explanation: '"Chicken out" é a gíria para se acovardar ou desistir de fazer algo de última hora devido ao medo.',
        audioTarget: 'chicken out',
        translationTarget: 'Acovardar-se / Amarelar',
        points: 20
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

  // Select key dynamically based on input parameters
  let themeKey = 'default';
  if (lowerTheme.includes('restauran') || lowerTheme.includes('comida')) {
    themeKey = 'restaurant';
  } else if (lowerTheme.includes('viagem') || lowerTheme.includes('travel') || lowerTheme.includes('aeroport')) {
    themeKey = 'travel';
  } else if (lowerTheme.includes('cotidiano') || lowerTheme.includes('rotina') || lowerTheme.includes('dia a dia') || lowerTheme.includes('routine')) {
    themeKey = 'cotidiano';
  } else if (lowerTheme.includes('trabalho') || lowerTheme.includes('negocio') || lowerTheme.includes('business') || lowerTheme.includes('work')) {
    themeKey = 'trabalho';
  } else if (lowerTheme.includes('gira') || lowerTheme.includes('slang') || lowerTheme.includes('express')) {
    themeKey = 'girias';
  }

  let levelKey = 'basic';
  if (lowerLevel.includes('intermediate') || lowerLevel.includes('intermedi')) {
    levelKey = 'intermediate';
  } else if (lowerLevel.includes('advanced') || lowerLevel.includes('avanc')) {
    levelKey = 'advanced';
  }

  const key = `${themeKey}_${levelKey}`;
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
