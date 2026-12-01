import React, { useEffect, useMemo, useState } from 'react';
import {
  Calculator,
  ClipboardList,
  Database,
  FilePlus2,
  Grid2x2,
  Menu,
  MessageSquareText,
  X,
} from 'lucide-react';
import { DEFAULT_CATALOG } from './data/defaultCatalog';
import {
  calculateEdgeTapeSummary,
  calculateHardwareRequirements,
  calculateMaterialAreaSummaries,
  generatePiecesFromModules,
} from './engines/bomEngine';
import { runCuttingOptimization2D } from './engines/cuttingEngine';
import { calculateFinancialSummary } from './engines/financialEngine';
import {
  buildFinalOutputJson,
  determineBudgetStatus,
  ProductionReviewFlags,
  runValidationChecks,
} from './engines/validationEngine';
import {
  AdditionalCosts,
  BriefingInterpretation,
  EdgeTapeCategory,
  FurnitureModule,
  HingeType,
  ManufacturingPiece,
  MaterialCatalog,
  SlideType,
} from './types/carpentry';
import { BriefingEngineView } from './components/BriefingEngineView';
import { BomEngineView } from './components/BomEngineView';
import { CuttingPlanView } from './components/CuttingPlanView';
import { FinancialValidationView } from './components/FinancialValidationView';
import { CatalogSettingsView } from './components/CatalogSettingsView';

type ActiveTab = 'briefing' | 'bom' | 'corte' | 'financeiro' | 'catalogo';

const CATALOG_STORAGE_KEY = 'marcenaria_inteligente_catalog_v1';

interface ApiInterpretResponse {
  briefing: BriefingInterpretation;
  modulos: {
    nome: string;
    larguraMm: number | null;
    alturaMm: number | null;
    profundidadeMm: number | null;
    espessuraMdfMm: number;
    materialExternoId: string;
    materialInternoId: string;
    materialFundoId: string;
    qtdPortasGiro: number;
    tipoDobradica: string;
    dobradicasPorPorta: number;
    qtdPortasBasculantes: number;
    qtdGavetas: number;
    tipoCorredica: string;
    profundidadeGavetaMm: number | null;
    comprimentoCorredicaMm: number | null;
    qtdPrateleiras: number;
    qtdDivisorias: number;
    tipoFundo: string;
    tipoAbertura: string;
    puxadoresQtd: number;
    ferragensExtras: string[];
    observacoes: string;
  }[];
  pecasExplicitas: {
    identificacao: string;
    moduloNome: string;
    quantidade: number;
    comprimentoMm: number | null;
    larguraMm: number | null;
    espessuraMm: number;
    materialId: string;
    bordasDetalhadas: boolean;
    bordaC1: boolean;
    bordaC2: boolean;
    bordaL1: boolean;
    bordaL2: boolean;
    permiteGirar: boolean;
  }[];
  transcricaoAudio?: string | null;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('briefing');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [catalog, setCatalog] = useState<MaterialCatalog>(() => {
    try {
      const saved = localStorage.getItem(CATALOG_STORAGE_KEY);
      if (saved) return JSON.parse(saved) as MaterialCatalog;
    } catch {
      // ignore storage errors
    }
    return DEFAULT_CATALOG;
  });

  useEffect(() => {
    try {
      localStorage.setItem(CATALOG_STORAGE_KEY, JSON.stringify(catalog));
    } catch {
      // ignore storage errors
    }
  }, [catalog]);

  // Estado do projeto atual
  const [briefingText, setBriefingText] = useState('');
  const [interpretation, setInterpretation] = useState<BriefingInterpretation | null>(null);
  const [lastTranscription, setLastTranscription] = useState<string | null>(null);
  const [isInterpreting, setIsInterpreting] = useState(false);
  const [interpretError, setInterpretError] = useState<string | null>(null);

  const [modules, setModules] = useState<FurnitureModule[]>([]);
  const [pieces, setPieces] = useState<ManufacturingPiece[]>([]);
  const [bomWarnings, setBomWarnings] = useState<string[]>([]);

  const [additionalCosts, setAdditionalCosts] = useState<AdditionalCosts>({
    maoDeObra: 0,
    transporte: 0,
    montagem: 0,
    impostos: 0,
    despesasOperacionais: 0,
    terceirizacoes: 0,
  });
  const [markup, setMarkup] = useState<number>(2.5);
  const [reviewFlags, setReviewFlags] = useState<ProductionReviewFlags>({
    detalhamentoTecnicoRevisado: false,
    planoCorteRevisado: false,
  });

  // Execução determinística dos Motores 2, 3 e 4 sempre sincronizada
  const preliminaryAreaSummaries = useMemo(
    () => calculateMaterialAreaSummaries(pieces, catalog, []),
    [pieces, catalog]
  );

  const cuttingPlan = useMemo(
    () => runCuttingOptimization2D(pieces, catalog, preliminaryAreaSummaries),
    [pieces, catalog, preliminaryAreaSummaries]
  );

  const materialSummaries = useMemo(
    () => calculateMaterialAreaSummaries(pieces, catalog, cuttingPlan.porMaterial),
    [pieces, catalog, cuttingPlan.porMaterial]
  );

  const edgeTapeSummary = useMemo(
    () => calculateEdgeTapeSummary(pieces, materialSummaries, catalog),
    [pieces, materialSummaries, catalog]
  );

  const hardwareRequirements = useMemo(
    () => calculateHardwareRequirements(modules, catalog),
    [modules, catalog]
  );

  const financial = useMemo(
    () =>
      calculateFinancialSummary(
        materialSummaries,
        edgeTapeSummary,
        hardwareRequirements,
        additionalCosts,
        markup
      ),
    [materialSummaries, edgeTapeSummary, hardwareRequirements, additionalCosts, markup]
  );

  const validationChecks = useMemo(
    () =>
      runValidationChecks({
        briefing: interpretation,
        modules,
        pieces,
        materialSummaries,
        cuttingPlan,
        edgeTapeSummary,
        hardwareRequirements,
        financial,
        catalog,
      }),
    [
      interpretation,
      modules,
      pieces,
      materialSummaries,
      cuttingPlan,
      edgeTapeSummary,
      hardwareRequirements,
      financial,
      catalog,
    ]
  );

  const statusOrcamento = useMemo(
    () => determineBudgetStatus(validationChecks, reviewFlags),
    [validationChecks, reviewFlags]
  );

  const outputJson = useMemo(
    () =>
      buildFinalOutputJson({
        briefing: interpretation,
        statusOrcamento,
        modules,
        pieces,
        materialSummaries,
        edgeTapeSummary,
        hardwareRequirements,
        cuttingPlan,
        financial,
        catalog,
      }),
    [
      interpretation,
      statusOrcamento,
      modules,
      pieces,
      materialSummaries,
      edgeTapeSummary,
      hardwareRequirements,
      cuttingPlan,
      financial,
      catalog,
    ]
  );

  const handleNewProject = () => {
    setBriefingText('');
    setInterpretation(null);
    setLastTranscription(null);
    setInterpretError(null);
    setModules([]);
    setPieces([]);
    setBomWarnings([]);
    setAdditionalCosts({
      maoDeObra: 0,
      transporte: 0,
      montagem: 0,
      impostos: 0,
      despesasOperacionais: 0,
      terceirizacoes: 0,
    });
    setMarkup(2.5);
    setReviewFlags({
      detalhamentoTecnicoRevisado: false,
      planoCorteRevisado: false,
    });
    setActiveTab('briefing');
  };

  const resolveSheetId = (rawId: string, fallbackCategory: string): string => {
    const exact = catalog.chapas.find((c) => c.id === rawId);
    if (exact) return exact.id;
    const byCat = catalog.chapas.find((c) => c.categoria === fallbackCategory);
    return byCat?.id || catalog.chapas[0]?.id || '';
  };

  const handleInterpret = async (payload: {
    briefingText: string;
    clarificationText?: string;
    images: { mimeType: string; data: string; name?: string }[];
    audio: { mimeType: string; data: string; name?: string } | null;
  }) => {
    setIsInterpreting(true);
    setInterpretError(null);

    try {
      const response = await fetch('/api/interpret', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          briefingText: payload.briefingText,
          clarificationText: payload.clarificationText,
          previousBriefing: interpretation,
          availableSheets: catalog.chapas.map((c) => ({
            id: c.id,
            nome: c.nome,
            espessuraMm: c.espessuraMm,
          })),
          images: payload.images,
          audio: payload.audio,
        }),
      });

      const rawText = await response.text();
      let data: ApiInterpretResponse & { error?: string };
      try {
        data = JSON.parse(rawText) as ApiInterpretResponse & { error?: string };
      } catch {
        throw new Error(
          `Resposta inválida do servidor (HTTP ${response.status}). Verifique se o backend Express está ativo e tente novamente.`
        );
      }

      if (!response.ok) {
        throw new Error(data.error || 'Falha ao interpretar briefing.');
      }

      const parsed = data as ApiInterpretResponse;
      setInterpretation(parsed.briefing);
      if (parsed.transcricaoAudio) {
        setLastTranscription(parsed.transcricaoAudio);
      }

      const mappedModules: FurnitureModule[] = (parsed.modulos || []).map((m) => {
        const tipoDob = (['reta', 'curva', 'supercurva'].includes(m.tipoDobradica)
          ? m.tipoDobradica
          : 'reta') as HingeType;
        const tipoCorr = (['telescopica', 'oculta', 'outro'].includes(m.tipoCorredica)
          ? m.tipoCorredica
          : 'telescopica') as SlideType;
        return {
          id: crypto.randomUUID(),
          nome: m.nome || 'Módulo',
          larguraMm: m.larguraMm ?? null,
          alturaMm: m.alturaMm ?? null,
          profundidadeMm: m.profundidadeMm ?? null,
          espessuraMdfMm: m.espessuraMdfMm || 15,
          materialExternoId: resolveSheetId(m.materialExternoId, 'amadeirado_18mm'),
          materialInternoId: resolveSheetId(m.materialInternoId, 'branco_15mm'),
          materialFundoId: resolveSheetId(m.materialFundoId, 'fundo_6mm'),
          qtdPortasGiro: m.qtdPortasGiro || 0,
          tipoDobradica: tipoDob,
          dobradicasPorPorta: m.dobradicasPorPorta || 2,
          qtdPortasBasculantes: m.qtdPortasBasculantes || 0,
          qtdGavetas: m.qtdGavetas || 0,
          tipoCorredica: tipoCorr,
          profundidadeGavetaMm: m.profundidadeGavetaMm ?? null,
          comprimentoCorredicaMm: m.comprimentoCorredicaMm ?? null,
          qtdPrateleiras: m.qtdPrateleiras || 0,
          qtdDivisorias: m.qtdDivisorias || 0,
          tipoFundo: m.tipoFundo || 'MDF 6mm',
          tipoAbertura: m.tipoAbertura || 'Puxador',
          puxadoresQtd: m.puxadoresQtd || 0,
          ferragensExtras: m.ferragensExtras || [],
          observacoes: m.observacoes || '',
        };
      });

      setModules(mappedModules);

      // Gera peças determinísticas dos módulos que possuem medidas confirmadas + peças avulsas explícitas
      const { pieces: generatedPieces, warnings } = generatePiecesFromModules(
        mappedModules,
        catalog
      );

      const explicitPieces: ManufacturingPiece[] = (parsed.pecasExplicitas || []).map(
        (ep, idx) => {
          const matId = resolveSheetId(ep.materialId, 'amadeirado_18mm');
          const sheet = catalog.chapas.find((c) => c.id === matId);
          return {
            id: crypto.randomUUID(),
            codigo: `EX-${String(idx + 1).padStart(2, '0')}`,
            moduloId: 'explicito',
            moduloNome: ep.moduloNome || 'Acabamento / Tampo',
            identificacao: ep.identificacao,
            quantidade: Math.max(1, ep.quantidade || 1),
            comprimentoMm: ep.comprimentoMm ?? null,
            larguraMm: ep.larguraMm ?? null,
            espessuraMm: ep.espessuraMm || sheet?.espessuraMm || 18,
            materialId: matId,
            categoriaFita: (sheet?.fitaPadrao || 'amadeirada') as EdgeTapeCategory,
            bordas: {
              c1: Boolean(ep.bordaC1),
              c2: Boolean(ep.bordaC2),
              l1: Boolean(ep.bordaL1),
              l2: Boolean(ep.bordaL2),
            },
            bordasDetalhadas: Boolean(ep.bordasDetalhadas),
            permiteGirar: Boolean(ep.permiteGirar),
            sentidoVeio: ep.permiteGirar ? 'livre' : 'comprimento',
          };
        }
      );

      setPieces([...generatedPieces, ...explicitPieces]);
      setBomWarnings(warnings);
      setReviewFlags({
        detalhamentoTecnicoRevisado: false,
        planoCorteRevisado: false,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao conectar com servidor.';
      setInterpretError(msg);
    } finally {
      setIsInterpreting(false);
    }
  };

  const handleGeneratePiecesFromModules = () => {
    const { pieces: generated, warnings } = generatePiecesFromModules(modules, catalog);
    setPieces(generated);
    setBomWarnings(warnings);
    setReviewFlags({
      detalhamentoTecnicoRevisado: false,
      planoCorteRevisado: false,
    });
  };

  const navItems: {
    id: ActiveTab;
    label: string;
    subtitle: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      id: 'briefing',
      label: '1. Briefing & IA',
      subtitle: 'Texto, áudio e rascunhos',
      icon: MessageSquareText,
    },
    {
      id: 'bom',
      label: '2. Módulos & BOM',
      subtitle: `${modules.length} mód. · ${pieces.length} peças`,
      icon: ClipboardList,
    },
    {
      id: 'corte',
      label: '3. Plano de Corte 2D',
      subtitle: `${cuttingPlan.chapasCalculadasPorCorteTotal} chapa(s) · ${cuttingPlan.percentualAproveitamentoGeral.toFixed(0)}%`,
      icon: Grid2x2,
    },
    {
      id: 'financeiro',
      label: '4. Orçamento & JSON',
      subtitle: statusOrcamento,
      icon: Calculator,
    },
    {
      id: 'catalogo',
      label: '5. Materiais & Preços',
      subtitle: `${catalog.chapas.length} chapas · ${catalog.fornecedores.length} forn.`,
      icon: Database,
    },
  ];

  const activeNav = navItems.find((n) => n.id === activeTab)!;

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Sidebar Desktop (256px) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-white border-r border-slate-200">
        <div className="h-16 px-5 flex items-center border-b border-slate-200">
          <span className="font-display font-bold text-base tracking-tight text-slate-900 whitespace-nowrap">
            Marcenaria Inteligente AI
          </span>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full text-left px-3 py-2.5 rounded-md flex items-start gap-3 transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Icon
                  className={`w-4 h-4 mt-0.5 shrink-0 ${
                    isActive ? 'text-amber-400' : 'text-slate-500'
                  }`}
                />
                <div className="min-w-0">
                  <div className="text-sm font-medium leading-tight whitespace-nowrap">
                    {item.label}
                  </div>
                  <div
                    className={`text-xs mt-0.5 truncate tabular-nums ${
                      isActive ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    {item.subtitle}
                  </div>
                </div>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 text-xs text-slate-600 space-y-1">
          <div className="font-medium text-slate-800">Resumo do Orçamento</div>
          <div className="font-mono tabular-nums">
            Status: <span className="text-slate-900 font-semibold">{statusOrcamento}</span>
          </div>
          <div className="font-mono tabular-nums">
            Chapas (corte): {cuttingPlan.chapasCalculadasPorCorteTotal}
          </div>
          <div className="font-mono tabular-nums">
            Sugerido:{' '}
            {financial.precoSugeridoVenda.toLocaleString('pt-BR', {
              style: 'currency',
              currency: 'BRL',
            })}
          </div>
        </div>
      </aside>

      {/* Drawer Mobile */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-64 bg-white h-full border-r border-slate-200 flex flex-col">
            <div className="h-14 px-4 flex items-center justify-between border-b border-slate-200">
              <span className="font-display font-bold text-sm text-slate-900">
                Marcenaria Inteligente AI
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2.5 rounded-md flex items-center gap-3 ${
                      isActive ? 'bg-slate-900 text-white' : 'text-slate-700'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="text-sm font-medium">{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Área Principal */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract: Breadcrumb à esquerda + Ação primária à direita */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900"
              aria-label="Abrir menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-500 hidden sm:inline whitespace-nowrap">
                Engenharia de Produção
              </span>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
                /
              </span>
              <h1 className="font-semibold text-slate-900 truncate">
                {activeNav.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <div className="hidden md:flex items-center gap-2 text-xs text-slate-600 tabular-nums">
              <span>{statusOrcamento}</span>
              <span aria-hidden="true">·</span>
              <span>{cuttingPlan.chapasCalculadasPorCorteTotal} chapas</span>
            </div>
            <button
              type="button"
              onClick={handleNewProject}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FilePlus2 className="w-3.5 h-3.5" />
              Novo projeto
            </button>
          </div>
        </header>

        {/* Viewport do Motor Ativo */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          {activeTab === 'briefing' && (
            <BriefingEngineView
              briefingText={briefingText}
              onChangeBriefingText={setBriefingText}
              interpretation={interpretation}
              lastTranscription={lastTranscription}
              catalog={catalog}
              isInterpreting={isInterpreting}
              interpretError={interpretError}
              onInterpret={handleInterpret}
              onGoToBom={() => setActiveTab('bom')}
            />
          )}

          {activeTab === 'bom' && (
            <BomEngineView
              modules={modules}
              pieces={pieces}
              catalog={catalog}
              materialSummaries={materialSummaries}
              edgeTapeSummary={edgeTapeSummary}
              hardwareRequirements={hardwareRequirements}
              bomWarnings={bomWarnings}
              onChangeModules={setModules}
              onChangePieces={setPieces}
              onGeneratePiecesFromModules={handleGeneratePiecesFromModules}
              onGoToCutting={() => setActiveTab('corte')}
            />
          )}

          {activeTab === 'corte' && (
            <CuttingPlanView
              cuttingPlan={cuttingPlan}
              catalog={catalog}
              onUpdateKerf={(kerfMm) =>
                setCatalog((prev) => ({ ...prev, espessuraSerraMm: kerfMm }))
              }
              onGoToFinance={() => setActiveTab('financeiro')}
            />
          )}

          {activeTab === 'financeiro' && (
            <FinancialValidationView
              additionalCosts={additionalCosts}
              markup={markup}
              financial={financial}
              checks={validationChecks}
              statusOrcamento={statusOrcamento}
              reviewFlags={reviewFlags}
              outputJson={outputJson}
              onChangeAdditionalCosts={setAdditionalCosts}
              onChangeMarkup={setMarkup}
              onChangeReviewFlags={setReviewFlags}
            />
          )}

          {activeTab === 'catalogo' && (
            <CatalogSettingsView
              catalog={catalog}
              onChangeCatalog={setCatalog}
              onResetDefaults={() => setCatalog(DEFAULT_CATALOG)}
            />
          )}
        </main>
      </div>
    </div>
  );
}
