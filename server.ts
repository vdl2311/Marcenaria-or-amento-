import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY não configurada no ambiente do servidor.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const INTERPRETATION_SYSTEM_INSTRUCTION = `Você é o motor de interpretação do Marcenaria Inteligente AI, especialista em engenharia de produção e detalhamento técnico de móveis planejados sob medida no Brasil.

REGRAS CRÍTICAS E INVIOLÁVEIS:
1. Você APENAS interpreta briefings digitados, áudios (transcrições ou arquivos de áudio), descrições de ambientes, medidas informadas, fotos de rascunhos/desenhos técnicos e imagens de referência.
2. NUNCA invente medidas, ferragens ou características não informadas pelo usuário.
3. Se uma dimensão estiver ausente ou ilegível em uma foto de rascunho, preencha o campo numérico correspondente como null (e no texto marque explicitamente como "PENDENTE") e liste em "pendencias" e "perguntasEsclarecimento".
4. Se houver contradição entre duas medidas (ex.: texto diz 2400mm e rascunho diz 2200mm), NÃO escolha uma arbitrariamente: registre em "contradicoes" e pergunte ao marceneiro em "perguntasEsclarecimento".
5. NUNCA utilize dimensões padrão como se fossem medidas confirmadas pelo cliente.
6. Converta ou normalize medidas confirmadas para milímetros (mm) nos campos numéricos dos módulos (ex: 2,40 m -> 2400; 60 cm -> 600). Se a unidade estiver ambígua ou ausente, trate como PENDENTE ou solicite confirmação.
7. Identifique os 16 tópicos do briefing: tipo de ambiente, dimensões do ambiente, quantidade de paredes, dimensões dos móveis, quantidade de módulos, portas de giro, portas basculantes, gavetas, prateleiras, nichos, painéis, divisórias, rodapés, tampos, acabamentos e tipo de MDF utilizado em cada componente.
8. Para cada módulo identificado, associe o material usando exatamente um dos IDs do catálogo fornecido no prompt (ou o mais próximo correspondente ao informado, sem inventar).
9. Se o usuário enviou esclarecimentos adicionais respondendo a perguntas anteriores, combine com o contexto anterior mantendo todas as informações já confirmadas e atualizando apenas o que foi esclarecido.
10. Seja objetivo, técnico e fiel às informações recebidas.`;

const responseSchema = {
  type: Type.OBJECT,
  properties: {
    briefing: {
      type: Type.OBJECT,
      properties: {
        resumoProjeto: { type: Type.STRING },
        tipoAmbiente: { type: Type.STRING },
        dimensoesAmbiente: { type: Type.STRING },
        quantidadeParedes: { type: Type.STRING },
        dimensoesMoveis: { type: Type.STRING },
        quantidadeModulos: { type: Type.STRING },
        portasGiro: { type: Type.STRING },
        portasBasculantes: { type: Type.STRING },
        gavetas: { type: Type.STRING },
        prateleiras: { type: Type.STRING },
        nichos: { type: Type.STRING },
        paineis: { type: Type.STRING },
        divisorias: { type: Type.STRING },
        rodapes: { type: Type.STRING },
        tampos: { type: Type.STRING },
        acabamentos: { type: Type.STRING },
        tipoMdfPorComponente: { type: Type.STRING },
        medidasPrincipais: { type: Type.STRING },
        pendencias: { type: Type.ARRAY, items: { type: Type.STRING } },
        contradicoes: { type: Type.ARRAY, items: { type: Type.STRING } },
        perguntasEsclarecimento: { type: Type.ARRAY, items: { type: Type.STRING } },
        alertasTecnicos: { type: Type.ARRAY, items: { type: Type.STRING } },
      },
      required: [
        'resumoProjeto',
        'tipoAmbiente',
        'dimensoesAmbiente',
        'quantidadeParedes',
        'dimensoesMoveis',
        'quantidadeModulos',
        'portasGiro',
        'portasBasculantes',
        'gavetas',
        'prateleiras',
        'nichos',
        'paineis',
        'divisorias',
        'rodapes',
        'tampos',
        'acabamentos',
        'tipoMdfPorComponente',
        'medidasPrincipais',
        'pendencias',
        'contradicoes',
        'perguntasEsclarecimento',
        'alertasTecnicos',
      ],
    },
    modulos: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          nome: { type: Type.STRING },
          larguraMm: { type: Type.NUMBER, nullable: true },
          alturaMm: { type: Type.NUMBER, nullable: true },
          profundidadeMm: { type: Type.NUMBER, nullable: true },
          espessuraMdfMm: { type: Type.NUMBER },
          materialExternoId: { type: Type.STRING },
          materialInternoId: { type: Type.STRING },
          materialFundoId: { type: Type.STRING },
          qtdPortasGiro: { type: Type.INTEGER },
          tipoDobradica: { type: Type.STRING },
          dobradicasPorPorta: { type: Type.INTEGER },
          qtdPortasBasculantes: { type: Type.INTEGER },
          qtdGavetas: { type: Type.INTEGER },
          tipoCorredica: { type: Type.STRING },
          profundidadeGavetaMm: { type: Type.NUMBER, nullable: true },
          comprimentoCorredicaMm: { type: Type.NUMBER, nullable: true },
          qtdPrateleiras: { type: Type.INTEGER },
          qtdDivisorias: { type: Type.INTEGER },
          tipoFundo: { type: Type.STRING },
          tipoAbertura: { type: Type.STRING },
          puxadoresQtd: { type: Type.INTEGER },
          ferragensExtras: { type: Type.ARRAY, items: { type: Type.STRING } },
          observacoes: { type: Type.STRING },
        },
        required: [
          'nome',
          'espessuraMdfMm',
          'materialExternoId',
          'materialInternoId',
          'materialFundoId',
          'qtdPortasGiro',
          'tipoDobradica',
          'dobradicasPorPorta',
          'qtdPortasBasculantes',
          'qtdGavetas',
          'tipoCorredica',
          'qtdPrateleiras',
          'qtdDivisorias',
          'tipoFundo',
          'tipoAbertura',
          'puxadoresQtd',
          'ferragensExtras',
          'observacoes',
        ],
      },
    },
    pecasExplicitas: {
      type: Type.ARRAY,
      description:
        'Apenas peças avulsas (como tampos, painéis ripados, rodapés, prateleiras avulsas) que não pertençam a um módulo caixa ou que tenham medidas explicitamente informadas pelo marceneiro.',
      items: {
        type: Type.OBJECT,
        properties: {
          identificacao: { type: Type.STRING },
          moduloNome: { type: Type.STRING },
          quantidade: { type: Type.INTEGER },
          comprimentoMm: { type: Type.NUMBER, nullable: true },
          larguraMm: { type: Type.NUMBER, nullable: true },
          espessuraMm: { type: Type.NUMBER },
          materialId: { type: Type.STRING },
          bordasDetalhadas: { type: Type.BOOLEAN },
          bordaC1: { type: Type.BOOLEAN },
          bordaC2: { type: Type.BOOLEAN },
          bordaL1: { type: Type.BOOLEAN },
          bordaL2: { type: Type.BOOLEAN },
          permiteGirar: { type: Type.BOOLEAN },
        },
        required: [
          'identificacao',
          'moduloNome',
          'quantidade',
          'espessuraMm',
          'materialId',
          'bordasDetalhadas',
          'bordaC1',
          'bordaC2',
          'bordaL1',
          'bordaL2',
          'permiteGirar',
        ],
      },
    },
    transcricaoAudio: {
      type: Type.STRING,
      nullable: true,
      description: 'Transcrição fiel caso um arquivo de áudio tenha sido enviado.',
    },
  },
  required: ['briefing', 'modulos', 'pecasExplicitas'],
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '25mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'marcenaria-inteligente-ai' });
  });

  app.post('/api/interpret', async (req, res) => {
    try {
      const {
        briefingText,
        clarificationText,
        previousBriefing,
        availableSheets,
        images,
        audio,
      } = req.body as {
        briefingText?: string;
        clarificationText?: string;
        previousBriefing?: unknown;
        availableSheets?: { id: string; nome: string; espessuraMm: number }[];
        images?: { mimeType: string; data: string; name?: string }[];
        audio?: { mimeType: string; data: string; name?: string } | null;
      };

      const hasText = Boolean(briefingText?.trim() || clarificationText?.trim());
      const hasImages = Boolean(images && images.length > 0);
      const hasAudio = Boolean(audio && audio.data);

      if (!hasText && !hasImages && !hasAudio) {
        res.status(400).json({
          error:
            'Envie um briefing em texto, um áudio ou uma imagem de rascunho/referência para interpretação.',
        });
        return;
      }

      const ai = getAiClient();
      const parts: Array<
        | { text: string }
        | { inlineData: { mimeType: string; data: string } }
      > = [];

      const sheetContext = (availableSheets || [])
        .map((s) => `- ID: "${s.id}" | Nome: "${s.nome}" | Espessura: ${s.espessuraMm}mm`)
        .join('\n');

      let promptText = `CATÁLOGO DE CHAPAS DISPONÍVEIS:\n${sheetContext}\n\n`;

      if (briefingText?.trim()) {
        promptText += `BRIEFING / DESCRIÇÃO DA VISITA TÉCNICA:\n${briefingText.trim()}\n\n`;
      }
      if (previousBriefing) {
        promptText += `INTERPRETAÇÃO ANTERIOR (para consolidar com novos esclarecimentos):\n${JSON.stringify(previousBriefing)}\n\n`;
      }
      if (clarificationText?.trim()) {
        promptText += `ESCLARECIMENTOS / RESPOSTAS DO MARCENEIRO:\n${clarificationText.trim()}\n\n`;
      }
      if (hasAudio) {
        promptText += `ÁUDIO ANEXADO: Transcreva o áudio com fidelidade em "transcricaoAudio" e extraia todas as medidas, módulos, materiais e ferragens mencionados sem inventar dados.\n\n`;
      }
      if (hasImages) {
        promptText += `IMAGENS ANEXADAS (${images!.length}): Analise os rascunhos, desenhos técnicos ou fotos de referência. Leia todas as cotas visíveis e aponte qualquer cota ilegível ou ausente como PENDENTE.\n\n`;
      }

      parts.push({ text: promptText });

      if (images && images.length > 0) {
        for (const img of images) {
          parts.push({
            inlineData: {
              mimeType: img.mimeType,
              data: img.data,
            },
          });
        }
      }

      if (audio && audio.data) {
        parts.push({
          inlineData: {
            mimeType: audio.mimeType,
            data: audio.data,
          },
        });
      }

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: { parts },
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction: INTERPRETATION_SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          responseSchema,
        },
      });

      const rawText = response.text?.trim();
      if (!rawText) {
        res.status(502).json({
          error: 'A IA retornou uma resposta vazia. Tente detalhar o briefing novamente.',
        });
        return;
      }

      const parsed = JSON.parse(rawText);
      res.json(parsed);
    } catch (err: unknown) {
      console.error('Erro em /api/interpret:', err);
      const errorObj = err as { status?: number; message?: string };
      const message = errorObj?.message || 'Erro interno ao interpretar briefing com Gemini.';
      const status = errorObj?.status && errorObj.status >= 400 ? errorObj.status : 500;
      res.status(status).json({ error: message });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Marcenaria Inteligente AI server running on http://localhost:${PORT}`);
  });
}

startServer();
