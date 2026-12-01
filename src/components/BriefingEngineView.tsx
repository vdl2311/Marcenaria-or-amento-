import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileAudio,
  ImagePlus,
  Loader2,
  Mic,
  Send,
  Square,
  Trash2,
  Upload,
} from 'lucide-react';
import { BriefingInterpretation, MaterialCatalog } from '../types/carpentry';

interface UploadedImage {
  id: string;
  name: string;
  mimeType: string;
  data: string;
  previewUrl: string;
}

interface UploadedAudio {
  name: string;
  mimeType: string;
  data: string;
}

interface BriefingEngineViewProps {
  briefingText: string;
  onChangeBriefingText: (text: string) => void;
  interpretation: BriefingInterpretation | null;
  lastTranscription: string | null;
  catalog: MaterialCatalog;
  isInterpreting: boolean;
  interpretError: string | null;
  onInterpret: (payload: {
    briefingText: string;
    clarificationText?: string;
    images: { mimeType: string; data: string; name?: string }[];
    audio: { mimeType: string; data: string; name?: string } | null;
  }) => Promise<void>;
  onGoToBom: () => void;
}

const SAMPLE_BRIEFING = `Visita técnica: Cozinha planejada em apartamento (parede única reta de 3,20 m de comprimento por 2,60 m de pé-direito).
Módulos informados pelo cliente:
1. Balcão inferior pia/cooktop: largura 2000 mm, altura 720 mm (mais rodapé de 150 mm), profundidade 580 mm. Caixa interna em MDF Branco TX 15 mm, frentes externas em MDF Amadeirado 18 mm, fundo em MDF 6 mm. Contém 2 portas de giro (dobradiças retas com amortecedor) e 3 gavetas (corrediças telescópicas 500 mm) com 5 puxadores no total.
2. Módulo torre forno/micro-ondas: largura 700 mm, altura 2200 mm, profundidade 580 mm. Caixa em MDF Branco TX 15 mm, portas e frentes em MDF Amadeirado 18 mm, fundo 6 mm. Contém 2 portas de giro inferiores, 1 porta basculante superior, 2 prateleiras internas e 3 puxadores.
3. Armário aéreo superior: largura 2000 mm, altura 700 mm, profundidade 350 mm. Caixa em MDF Branco TX 15 mm, 2 portas basculantes em MDF Amadeirado 18 mm, fundo 6 mm, 2 prateleiras internas, 2 puxadores.`;

function fileToBase64(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const res = reader.result as string;
      const base64 = res.split(',')[1] || '';
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('Falha ao ler arquivo.'));
    reader.readAsDataURL(file);
  });
}

export const BriefingEngineView: React.FC<BriefingEngineViewProps> = ({
  briefingText,
  onChangeBriefingText,
  interpretation,
  lastTranscription,
  isInterpreting,
  interpretError,
  onInterpret,
  onGoToBom,
}) => {
  const [images, setImages] = useState<UploadedImage[]>([]);
  const [audio, setAudio] = useState<UploadedAudio | null>(null);
  const [clarificationText, setClarificationText] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [mediaError, setMediaError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const audioInputRef = useRef<HTMLInputElement | null>(null);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setMediaError(null);
    const added: UploadedImage[] = [];
    for (const file of files) {
      if (!file.type.startsWith('image/')) continue;
      const base64 = await fileToBase64(file);
      added.push({
        id: crypto.randomUUID(),
        name: file.name,
        mimeType: file.type,
        data: base64,
        previewUrl: URL.createObjectURL(file),
      });
    }
    setImages((prev) => [...prev, ...added]);
    if (imageInputRef.current) imageInputRef.current.value = '';
  };

  const handleAudioFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setMediaError(null);
    if (!file) return;
    const base64 = await fileToBase64(file);
    setAudio({
      name: file.name,
      mimeType: file.type || 'audio/mp3',
      data: base64,
    });
    if (audioInputRef.current) audioInputRef.current.value = '';
  };

  const startRecording = async () => {
    setMediaError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(audioChunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        });
        const base64 = await fileToBase64(blob);
        setAudio({
          name: `gravacao-visita-${new Date().toLocaleTimeString('pt-BR').replace(/:/g, '-')}.webm`,
          mimeType: blob.type || 'audio/webm',
          data: base64,
        });
      };

      recorder.start();
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
      setRecordSeconds(0);
      timerRef.current = window.setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);
    } catch {
      setMediaError(
        'Não foi possível acessar o microfone. Verifique as permissões do navegador ou envie um arquivo de áudio.'
      );
    }
  };

  const stopRecording = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    mediaRecorderRef.current?.stop();
    setIsRecording(false);
  };

  const handleSubmitInterpretation = async () => {
    await onInterpret({
      briefingText,
      images: images.map((i) => ({ mimeType: i.mimeType, data: i.data, name: i.name })),
      audio,
    });
  };

  const handleSubmitClarification = async () => {
    if (!clarificationText.trim()) return;
    await onInterpret({
      briefingText,
      clarificationText,
      images: images.map((i) => ({ mimeType: i.mimeType, data: i.data, name: i.name })),
      audio,
    });
    setClarificationText('');
  };

  const briefingFields = interpretation
    ? [
        { label: '1. Tipo de ambiente', value: interpretation.tipoAmbiente },
        { label: '2. Dimensões do ambiente', value: interpretation.dimensoesAmbiente },
        { label: '3. Paredes envolvidas', value: interpretation.quantidadeParedes },
        { label: '4. Dimensões dos móveis', value: interpretation.dimensoesMoveis },
        { label: '5. Quantidade de módulos', value: interpretation.quantidadeModulos },
        { label: '6. Portas de giro', value: interpretation.portasGiro },
        { label: '7. Portas basculantes', value: interpretation.portasBasculantes },
        { label: '8. Gavetas', value: interpretation.gavetas },
        { label: '9. Prateleiras', value: interpretation.prateleiras },
        { label: '10. Nichos', value: interpretation.nichos },
        { label: '11. Painéis', value: interpretation.paineis },
        { label: '12. Divisórias', value: interpretation.divisorias },
        { label: '13. Rodapés', value: interpretation.rodapes },
        { label: '14. Tampos', value: interpretation.tampos },
        { label: '15. Acabamentos', value: interpretation.acabamentos },
        { label: '16. MDF por componente', value: interpretation.tipoMdfPorComponente },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Coluna de Entrada Multimodal */}
        <section className="xl:col-span-5 bg-white border border-slate-200 rounded-lg p-6 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                01. Entrada da Visita Técnica
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Informe o briefing em texto, grave ou envie áudio e anexe fotos de rascunhos ou referências. A IA nunca inventa medidas ausentes.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onChangeBriefingText(SAMPLE_BRIEFING)}
              className="text-xs font-medium text-amber-700 hover:text-amber-800 underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Carregar exemplo
            </button>
          </div>

          <div>
            <label
              htmlFor="briefing-textarea"
              className="block text-sm font-medium text-slate-800 mb-2"
            >
              Briefing digitado / medidas informadas / observações
            </label>
            <textarea
              id="briefing-textarea"
              rows={9}
              value={briefingText}
              onChange={(e) => onChangeBriefingText(e.target.value)}
              placeholder="Ex.: Cozinha em L com parede A de 2,80m e parede B de 1,90m, pé-direito 2,65m. Balcão inferior de 1,80m x 0,72m x 0,58m com 3 gavetas e 2 portas de giro em MDF Amadeirado 18mm..."
              className="w-full rounded-md border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
            />
          </div>

          {/* Controles de Áudio e Imagens */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="border border-slate-200 rounded-md p-3.5 space-y-2.5 bg-slate-50/50">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-700">
                  Áudio da visita técnica
                </span>
                {audio && (
                  <button
                    type="button"
                    onClick={() => setAudio(null)}
                    className="text-xs text-red-600 hover:text-red-700 cursor-pointer"
                  >
                    Remover
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                {!isRecording ? (
                  <button
                    type="button"
                    onClick={startRecording}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 bg-white text-slate-800 hover:bg-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Mic className="w-3.5 h-3.5" />
                    Gravar áudio
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopRecording}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-red-600 text-white hover:bg-red-700 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Square className="w-3.5 h-3.5" />
                    Parar ({recordSeconds}s)
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => audioInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 bg-white text-slate-800 hover:bg-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Enviar arquivo
                </button>
                <input
                  ref={audioInputRef}
                  type="file"
                  accept="audio/*"
                  onChange={handleAudioFileUpload}
                  className="hidden"
                />
              </div>

              {audio && (
                <div className="flex items-center gap-2 text-xs text-slate-700 pt-1">
                  <FileAudio className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                  <span className="truncate">{audio.name}</span>
                </div>
              )}
            </div>

            <div className="border border-slate-200 rounded-md p-3.5 space-y-2.5 bg-slate-50/50">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-700">
                  Rascunhos e referências
                </span>
                <span className="text-xs text-slate-500 tabular-nums">
                  {images.length} anexo(s)
                </span>
              </div>

              <button
                type="button"
                onClick={() => imageInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 bg-white text-slate-800 hover:bg-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ImagePlus className="w-3.5 h-3.5" />
                Adicionar fotos / desenhos
              </button>
              <input
                ref={imageInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handleImageUpload}
                className="hidden"
              />

              {images.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {images.map((img) => (
                    <div
                      key={img.id}
                      className="relative group w-12 h-12 rounded border border-slate-300 overflow-hidden bg-white"
                    >
                      <img
                        src={img.previewUrl}
                        alt={img.name}
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setImages((prev) => prev.filter((i) => i.id !== img.id))
                        }
                        title="Remover imagem"
                        className="absolute inset-0 bg-slate-900/60 text-white opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {mediaError && (
            <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2">
              {mediaError}
            </div>
          )}

          {interpretError && (
            <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-md px-3.5 py-2.5 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{interpretError}</span>
            </div>
          )}

          <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-100">
            <span className="text-xs text-slate-500">
              A IA extrai módulos e pendências · o motor matemático calcula depois.
            </span>
            <button
              type="button"
              onClick={handleSubmitInterpretation}
              disabled={isInterpreting}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isInterpreting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Interpretando...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  Interpretar Briefing
                </>
              )}
            </button>
          </div>
        </section>

        {/* Coluna de Resultado Estruturado dos 16 Pontos + Esclarecimentos */}
        <section className="xl:col-span-7 bg-white border border-slate-200 rounded-lg p-6 space-y-6">
          {!interpretation ? (
            <div className="py-16 text-center space-y-3">
              <h3 className="text-base font-semibold text-slate-900">
                Aguardando interpretação do projeto
              </h3>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                Digite as informações da visita técnica, grave um áudio ou envie fotos de rascunhos ao lado e clique em <strong className="font-medium text-slate-900">Interpretar Briefing</strong>.
              </p>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
                <div className="space-y-1">
                  <h2 className="text-lg font-semibold text-slate-900">
                    Leitura Técnica do Briefing
                  </h2>
                  <p className="text-sm text-slate-600">
                    {interpretation.resumoProjeto}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onGoToBom}
                  className="px-3.5 py-2 text-xs font-medium rounded-md bg-amber-700 text-white hover:bg-amber-800 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Avançar para Módulos & BOM
                </button>
              </div>

              {lastTranscription && (
                <div className="bg-slate-50 border border-slate-200 rounded-md p-3.5">
                  <div className="text-xs font-semibold text-slate-700 mb-1">
                    Transcrição fiel do áudio enviado
                  </div>
                  <p className="text-sm text-slate-700 whitespace-pre-line">
                    {lastTranscription}
                  </p>
                </div>
              )}

              {/* Contradições e Pendências */}
              {(interpretation.contradicoes.length > 0 ||
                interpretation.pendencias.length > 0 ||
                interpretation.perguntasEsclarecimento.length > 0) && (
                <div className="space-y-4">
                  {interpretation.contradicoes.length > 0 && (
                    <div className="border border-red-200 bg-red-50/70 rounded-md p-4 space-y-1.5">
                      <div className="flex items-center gap-2 text-sm font-semibold text-red-800">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        Contradições detectadas entre medidas
                      </div>
                      <ul className="list-disc pl-5 text-sm text-red-800 space-y-1">
                        {interpretation.contradicoes.map((c, idx) => (
                          <li key={idx}>{c}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {interpretation.pendencias.length > 0 && (
                    <div className="border border-amber-200 bg-amber-50/60 rounded-md p-4 space-y-1.5">
                      <div className="flex items-center gap-2 text-sm font-semibold text-amber-900">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        Informações ausentes (PENDENTE)
                      </div>
                      <ul className="list-disc pl-5 text-sm text-amber-900 space-y-1">
                        {interpretation.pendencias.map((p, idx) => (
                          <li key={idx}>{p}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {interpretation.perguntasEsclarecimento.length > 0 && (
                    <div className="border border-slate-200 bg-slate-50 rounded-md p-4 space-y-3">
                      <div className="text-sm font-semibold text-slate-900">
                        Perguntas essenciais para fechar o levantamento
                      </div>
                      <ul className="list-disc pl-5 text-sm text-slate-700 space-y-1">
                        {interpretation.perguntasEsclarecimento.map((q, idx) => (
                          <li key={idx}>{q}</li>
                        ))}
                      </ul>

                      <div className="flex flex-col sm:flex-row gap-2 pt-2">
                        <input
                          type="text"
                          value={clarificationText}
                          onChange={(e) => setClarificationText(e.target.value)}
                          placeholder="Responda aqui as medidas ou confirmações solicitadas..."
                          className="flex-1 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={handleSubmitClarification}
                          disabled={isInterpreting || !clarificationText.trim()}
                          className="px-3.5 py-2 text-xs font-medium rounded-md bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Atualizar interpretação
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {interpretation.pendencias.length === 0 &&
                interpretation.contradicoes.length === 0 && (
                  <div className="flex items-center gap-2 text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-md px-4 py-2.5">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    Todas as informações essenciais do briefing foram identificadas sem contradições.
                  </div>
                )}

              {/* Os 16 pontos estruturados da Seção 3 */}
              <div>
                <h3 className="text-sm font-semibold text-slate-900 mb-3">
                  Checklist dos 16 Elementos do Projeto
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 border-t border-slate-200 pt-3">
                  {briefingFields.map((field) => {
                    const isPending =
                      !field.value ||
                      field.value.toUpperCase().includes('PENDENTE');
                    return (
                      <div
                        key={field.label}
                        className="py-1.5 border-b border-slate-100 flex flex-col gap-0.5"
                      >
                        <span className="text-xs font-medium text-slate-500">
                          {field.label}
                        </span>
                        <span
                          className={`text-sm ${
                            isPending
                              ? 'text-amber-800 font-medium'
                              : 'text-slate-900'
                          }`}
                        >
                          {field.value || 'PENDENTE'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
};
