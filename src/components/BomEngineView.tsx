import React from 'react';
import {
  AlertTriangle,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import {
  EdgeTapeCategory,
  EdgeTapeSummary,
  FurnitureModule,
  HardwareRequirement,
  HingeType,
  ManufacturingPiece,
  MaterialAreaSummary,
  MaterialCatalog,
  SlideType,
} from '../types/carpentry';
import { calculatePieceAreaM2 } from '../engines/bomEngine';

interface BomEngineViewProps {
  modules: FurnitureModule[];
  pieces: ManufacturingPiece[];
  catalog: MaterialCatalog;
  materialSummaries: MaterialAreaSummary[];
  edgeTapeSummary: EdgeTapeSummary;
  hardwareRequirements: HardwareRequirement[];
  bomWarnings: string[];
  onChangeModules: (modules: FurnitureModule[]) => void;
  onChangePieces: (pieces: ManufacturingPiece[]) => void;
  onGeneratePiecesFromModules: () => void;
  onGoToCutting: () => void;
}

export const BomEngineView: React.FC<BomEngineViewProps> = ({
  modules,
  pieces,
  catalog,
  materialSummaries,
  edgeTapeSummary,
  hardwareRequirements,
  bomWarnings,
  onChangeModules,
  onChangePieces,
  onGeneratePiecesFromModules,
  onGoToCutting,
}) => {
  const defaultExt =
    catalog.chapas.find((c) => c.categoria === 'amadeirado_18mm')?.id ||
    catalog.chapas[0]?.id ||
    '';
  const defaultInt =
    catalog.chapas.find((c) => c.categoria === 'branco_15mm')?.id ||
    catalog.chapas[0]?.id ||
    '';
  const defaultBack =
    catalog.chapas.find((c) => c.categoria === 'fundo_6mm')?.id ||
    defaultInt;

  const handleAddModule = () => {
    const newMod: FurnitureModule = {
      id: crypto.randomUUID(),
      nome: `Módulo ${modules.length + 1}`,
      larguraMm: null,
      alturaMm: null,
      profundidadeMm: null,
      espessuraMdfMm: 15,
      materialExternoId: defaultExt,
      materialInternoId: defaultInt,
      materialFundoId: defaultBack,
      qtdPortasGiro: 0,
      tipoDobradica: 'reta',
      dobradicasPorPorta: 2,
      qtdPortasBasculantes: 0,
      qtdGavetas: 0,
      tipoCorredica: 'telescopica',
      profundidadeGavetaMm: null,
      comprimentoCorredicaMm: null,
      qtdPrateleiras: 0,
      qtdDivisorias: 0,
      tipoFundo: 'MDF 6mm encaixado',
      tipoAbertura: 'Puxador',
      puxadoresQtd: 0,
      ferragensExtras: [],
      observacoes: '',
    };
    onChangeModules([...modules, newMod]);
  };

  const updateModule = (id: string, patch: Partial<FurnitureModule>) => {
    onChangeModules(modules.map((m) => (m.id === id ? { ...m, ...patch } : m)));
  };

  const removeModule = (id: string) => {
    onChangeModules(modules.filter((m) => m.id !== id));
  };

  const handleAddPiece = () => {
    const sheet = catalog.chapas[0];
    const newPiece: ManufacturingPiece = {
      id: crypto.randomUUID(),
      codigo: `AV-${String(pieces.length + 1).padStart(2, '0')}`,
      moduloId: 'avulso',
      moduloNome: 'Avulso / Acabamento',
      identificacao: 'Nova peça',
      quantidade: 1,
      comprimentoMm: null,
      larguraMm: null,
      espessuraMm: sheet?.espessuraMm || 15,
      materialId: sheet?.id || '',
      categoriaFita: sheet?.fitaPadrao || 'branca',
      bordas: { c1: true, c2: false, l1: false, l2: false },
      bordasDetalhadas: true,
      permiteGirar: sheet?.permiteGirarPadrao ?? true,
      sentidoVeio: sheet?.permiteGirarPadrao ? 'livre' : 'comprimento',
    };
    onChangePieces([...pieces, newPiece]);
  };

  const updatePiece = (id: string, patch: Partial<ManufacturingPiece>) => {
    onChangePieces(pieces.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  };

  const removePiece = (id: string) => {
    onChangePieces(pieces.filter((p) => p.id !== id));
  };

  return (
    <div className="space-y-8">
      {/* Seção 1: Módulos identificados e editáveis */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              02. Detalhamento Técnico dos Módulos
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Confira ou complete dimensões pendentes antes de gerar a lista de peças. Medidas não informadas permanecem vazias (PENDENTE).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleAddModule}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Adicionar módulo
            </button>
            <button
              type="button"
              onClick={onGeneratePiecesFromModules}
              disabled={modules.length === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Gerar peças dos módulos
            </button>
          </div>
        </div>

        {bomWarnings.length > 0 && (
          <div className="border border-amber-200 bg-amber-50/70 rounded-md p-3.5 space-y-1">
            {bomWarnings.map((w, idx) => (
              <div key={idx} className="flex items-start gap-2 text-xs text-amber-900">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{w}</span>
              </div>
            ))}
          </div>
        )}

        {modules.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500 border border-dashed border-slate-200 rounded-md">
            Nenhum módulo identificado ainda. Interprete um briefing na etapa anterior ou clique em &ldquo;Adicionar módulo&rdquo;.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 font-medium">
                  <th className="py-2.5 pr-3">Módulo</th>
                  <th className="py-2.5 px-2">L (mm)</th>
                  <th className="py-2.5 px-2">A (mm)</th>
                  <th className="py-2.5 px-2">P (mm)</th>
                  <th className="py-2.5 px-2">MDF Externo</th>
                  <th className="py-2.5 px-2">MDF Interno</th>
                  <th className="py-2.5 px-2">P. Giro / Dobr.</th>
                  <th className="py-2.5 px-2">Basc.</th>
                  <th className="py-2.5 px-2">Gavetas / Corred.</th>
                  <th className="py-2.5 px-2">Prat. / Div.</th>
                  <th className="py-2.5 px-2">Pux.</th>
                  <th className="py-2.5 pl-2 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {modules.map((mod) => {
                  const hasPendingDim =
                    !mod.larguraMm || !mod.alturaMm || !mod.profundidadeMm;
                  return (
                    <tr key={mod.id} className="hover:bg-slate-50/80 align-top">
                      <td className="py-2.5 pr-3 min-w-[160px]">
                        <input
                          type="text"
                          value={mod.nome}
                          onChange={(e) => updateModule(mod.id, { nome: e.target.value })}
                          className="w-full font-medium text-slate-900 bg-transparent border border-slate-200 rounded px-2 py-1"
                        />
                        <div className="mt-1 text-[11px] text-slate-500 flex items-center gap-1.5">
                          <span>Fundo: {mod.tipoFundo || '6mm'}</span>
                          {hasPendingDim && (
                            <span className="text-amber-700 font-medium">· PENDENTE</span>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 px-2 w-20">
                        <input
                          type="number"
                          placeholder="PEND."
                          value={mod.larguraMm ?? ''}
                          onChange={(e) =>
                            updateModule(mod.id, {
                              larguraMm: e.target.value ? Number(e.target.value) : null,
                            })
                          }
                          className={`w-20 font-mono tabular-nums border rounded px-2 py-1 ${
                            !mod.larguraMm
                              ? 'border-amber-400 bg-amber-50/40 text-amber-900'
                              : 'border-slate-200'
                          }`}
                        />
                      </td>
                      <td className="py-2.5 px-2 w-20">
                        <input
                          type="number"
                          placeholder="PEND."
                          value={mod.alturaMm ?? ''}
                          onChange={(e) =>
                            updateModule(mod.id, {
                              alturaMm: e.target.value ? Number(e.target.value) : null,
                            })
                          }
                          className={`w-20 font-mono tabular-nums border rounded px-2 py-1 ${
                            !mod.alturaMm
                              ? 'border-amber-400 bg-amber-50/40 text-amber-900'
                              : 'border-slate-200'
                          }`}
                        />
                      </td>
                      <td className="py-2.5 px-2 w-20">
                        <input
                          type="number"
                          placeholder="PEND."
                          value={mod.profundidadeMm ?? ''}
                          onChange={(e) =>
                            updateModule(mod.id, {
                              profundidadeMm: e.target.value ? Number(e.target.value) : null,
                            })
                          }
                          className={`w-20 font-mono tabular-nums border rounded px-2 py-1 ${
                            !mod.profundidadeMm
                              ? 'border-amber-400 bg-amber-50/40 text-amber-900'
                              : 'border-slate-200'
                          }`}
                        />
                      </td>
                      <td className="py-2.5 px-2 min-w-[140px]">
                        <select
                          value={mod.materialExternoId}
                          onChange={(e) =>
                            updateModule(mod.id, { materialExternoId: e.target.value })
                          }
                          className="w-full border border-slate-200 rounded px-2 py-1 bg-white"
                        >
                          {catalog.chapas.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.nome}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-2.5 px-2 min-w-[140px]">
                        <select
                          value={mod.materialInternoId}
                          onChange={(e) => {
                            const sheet = catalog.chapas.find((c) => c.id === e.target.value);
                            updateModule(mod.id, {
                              materialInternoId: e.target.value,
                              espessuraMdfMm: sheet?.espessuraMm || mod.espessuraMdfMm,
                            });
                          }}
                          className="w-full border border-slate-200 rounded px-2 py-1 bg-white"
                        >
                          {catalog.chapas.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.nome}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-2.5 px-2 min-w-[130px] space-y-1">
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            min={0}
                            value={mod.qtdPortasGiro}
                            onChange={(e) =>
                              updateModule(mod.id, { qtdPortasGiro: Number(e.target.value) || 0 })
                            }
                            className="w-12 font-mono tabular-nums border border-slate-200 rounded px-1.5 py-1"
                            title="Quantidade de portas de giro"
                          />
                          <select
                            value={mod.tipoDobradica}
                            onChange={(e) =>
                              updateModule(mod.id, {
                                tipoDobradica: e.target.value as HingeType,
                              })
                            }
                            className="border border-slate-200 rounded px-1.5 py-1 bg-white"
                          >
                            <option value="reta">Reta</option>
                            <option value="curva">Curva</option>
                            <option value="supercurva">Supercurva</option>
                          </select>
                        </div>
                        {mod.qtdPortasGiro > 0 && (
                          <div className="flex items-center gap-1 text-[11px] text-slate-500">
                            <span>Dobr./porta:</span>
                            <input
                              type="number"
                              min={2}
                              value={mod.dobradicasPorPorta}
                              onChange={(e) =>
                                updateModule(mod.id, {
                                  dobradicasPorPorta: Math.max(1, Number(e.target.value) || 2),
                                })
                              }
                              className="w-10 font-mono tabular-nums border border-slate-200 rounded px-1 py-0.5 text-slate-800"
                            />
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-2 w-14">
                        <input
                          type="number"
                          min={0}
                          value={mod.qtdPortasBasculantes}
                          onChange={(e) =>
                            updateModule(mod.id, {
                              qtdPortasBasculantes: Number(e.target.value) || 0,
                            })
                          }
                          className="w-14 font-mono tabular-nums border border-slate-200 rounded px-1.5 py-1"
                        />
                      </td>
                      <td className="py-2.5 px-2 min-w-[140px] space-y-1">
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            min={0}
                            value={mod.qtdGavetas}
                            onChange={(e) =>
                              updateModule(mod.id, { qtdGavetas: Number(e.target.value) || 0 })
                            }
                            className="w-12 font-mono tabular-nums border border-slate-200 rounded px-1.5 py-1"
                          />
                          <select
                            value={mod.tipoCorredica}
                            onChange={(e) =>
                              updateModule(mod.id, {
                                tipoCorredica: e.target.value as SlideType,
                              })
                            }
                            className="border border-slate-200 rounded px-1.5 py-1 bg-white"
                          >
                            <option value="telescopica">Telescópica</option>
                            <option value="oculta">Oculta</option>
                            <option value="outro">Outro</option>
                          </select>
                        </div>
                        {mod.qtdGavetas > 0 && (
                          <div className="flex items-center gap-1 text-[11px] text-slate-500">
                            <span>Comp. mm:</span>
                            <input
                              type="number"
                              placeholder="Ex: 500"
                              value={mod.comprimentoCorredicaMm ?? ''}
                              onChange={(e) =>
                                updateModule(mod.id, {
                                  comprimentoCorredicaMm: e.target.value
                                    ? Number(e.target.value)
                                    : null,
                                })
                              }
                              className="w-14 font-mono tabular-nums border border-slate-200 rounded px-1 py-0.5 text-slate-800"
                            />
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-2 min-w-[95px]">
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            min={0}
                            value={mod.qtdPrateleiras}
                            onChange={(e) =>
                              updateModule(mod.id, {
                                qtdPrateleiras: Number(e.target.value) || 0,
                              })
                            }
                            title="Prateleiras"
                            className="w-11 font-mono tabular-nums border border-slate-200 rounded px-1.5 py-1"
                          />
                          <span className="text-slate-400">/</span>
                          <input
                            type="number"
                            min={0}
                            value={mod.qtdDivisorias}
                            onChange={(e) =>
                              updateModule(mod.id, {
                                qtdDivisorias: Number(e.target.value) || 0,
                              })
                            }
                            title="Divisórias"
                            className="w-11 font-mono tabular-nums border border-slate-200 rounded px-1.5 py-1"
                          />
                        </div>
                      </td>
                      <td className="py-2.5 px-2 w-14">
                        <input
                          type="number"
                          min={0}
                          value={mod.puxadoresQtd}
                          onChange={(e) =>
                            updateModule(mod.id, { puxadoresQtd: Number(e.target.value) || 0 })
                          }
                          className="w-14 font-mono tabular-nums border border-slate-200 rounded px-1.5 py-1"
                        />
                      </td>
                      <td className="py-2.5 pl-2 text-right">
                        <button
                          type="button"
                          onClick={() => removeModule(mod.id)}
                          title="Remover módulo"
                          className="p-1.5 text-slate-400 hover:text-red-600 rounded cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Seção 2: Relação de Peças para Fabricação */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Relação de Peças para Fabricação (BOM)
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Controle exato de medidas em milímetros, material, restrição de rotação (sentido do veio) e fitas de borda por lateral (C1, C2, L1, L2).
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleAddPiece}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Adicionar peça
            </button>
            <button
              type="button"
              onClick={onGoToCutting}
              disabled={pieces.length === 0}
              className="px-3.5 py-2 text-xs font-medium rounded-md bg-amber-700 text-white hover:bg-amber-800 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Ver Plano de Corte 2D
            </button>
          </div>
        </div>

        {pieces.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500 border border-dashed border-slate-200 rounded-md">
            Nenhuma peça listada. Clique em &ldquo;Gerar peças dos módulos&rdquo; acima ou adicione peças manualmente.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 font-medium">
                  <th className="py-2.5 pr-2">Cód.</th>
                  <th className="py-2.5 px-2">Identificação da Peça</th>
                  <th className="py-2.5 px-2 text-right">Qtd</th>
                  <th className="py-2.5 px-2 text-right">Comp. (mm)</th>
                  <th className="py-2.5 px-2 text-right">Larg. (mm)</th>
                  <th className="py-2.5 px-2">Material / Chapa</th>
                  <th className="py-2.5 px-2">Fita</th>
                  <th className="py-2.5 px-2">Bordas (C1·C2·L1·L2)</th>
                  <th className="py-2.5 px-2">Veio / Girar</th>
                  <th className="py-2.5 px-2 text-right">Área (m²)</th>
                  <th className="py-2.5 pl-2 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pieces.map((p) => {
                  const area = calculatePieceAreaM2(p);
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/80">
                      <td className="py-2 pr-2 font-mono text-slate-500 whitespace-nowrap">
                        {p.codigo}
                      </td>
                      <td className="py-2 px-2 min-w-[180px]">
                        <input
                          type="text"
                          value={p.identificacao}
                          onChange={(e) =>
                            updatePiece(p.id, { identificacao: e.target.value })
                          }
                          className="w-full border border-slate-200 rounded px-2 py-1 text-slate-900"
                        />
                      </td>
                      <td className="py-2 px-2 text-right w-16">
                        <input
                          type="number"
                          min={1}
                          value={p.quantidade}
                          onChange={(e) =>
                            updatePiece(p.id, {
                              quantidade: Math.max(1, Number(e.target.value) || 1),
                            })
                          }
                          className="w-14 text-right font-mono tabular-nums border border-slate-200 rounded px-1.5 py-1"
                        />
                      </td>
                      <td className="py-2 px-2 text-right w-22">
                        <input
                          type="number"
                          placeholder="PEND."
                          value={p.comprimentoMm ?? ''}
                          onChange={(e) =>
                            updatePiece(p.id, {
                              comprimentoMm: e.target.value ? Number(e.target.value) : null,
                            })
                          }
                          className={`w-20 text-right font-mono tabular-nums border rounded px-1.5 py-1 ${
                            !p.comprimentoMm
                              ? 'border-amber-400 bg-amber-50/40'
                              : 'border-slate-200'
                          }`}
                        />
                      </td>
                      <td className="py-2 px-2 text-right w-22">
                        <input
                          type="number"
                          placeholder="PEND."
                          value={p.larguraMm ?? ''}
                          onChange={(e) =>
                            updatePiece(p.id, {
                              larguraMm: e.target.value ? Number(e.target.value) : null,
                            })
                          }
                          className={`w-20 text-right font-mono tabular-nums border rounded px-1.5 py-1 ${
                            !p.larguraMm
                              ? 'border-amber-400 bg-amber-50/40'
                              : 'border-slate-200'
                          }`}
                        />
                      </td>
                      <td className="py-2 px-2 min-w-[155px]">
                        <select
                          value={p.materialId}
                          onChange={(e) => {
                            const sheet = catalog.chapas.find((c) => c.id === e.target.value);
                            updatePiece(p.id, {
                              materialId: e.target.value,
                              espessuraMm: sheet?.espessuraMm || p.espessuraMm,
                              categoriaFita: sheet?.fitaPadrao || p.categoriaFita,
                            });
                          }}
                          className="w-full border border-slate-200 rounded px-2 py-1 bg-white"
                        >
                          {catalog.chapas.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.nome}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-2 px-2">
                        <select
                          value={p.categoriaFita}
                          onChange={(e) =>
                            updatePiece(p.id, {
                              categoriaFita: e.target.value as EdgeTapeCategory,
                            })
                          }
                          className="border border-slate-200 rounded px-1.5 py-1 bg-white"
                        >
                          <option value="branca">Branca</option>
                          <option value="amadeirada">Amadeirada</option>
                          <option value="outra">Outra</option>
                          <option value="nenhuma">Nenhuma</option>
                        </select>
                      </td>
                      <td className="py-2 px-2 whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {(['c1', 'c2', 'l1', 'l2'] as const).map((edge) => (
                            <label
                              key={edge}
                              className="inline-flex items-center gap-0.5 text-[11px] text-slate-700 cursor-pointer"
                            >
                              <input
                                type="checkbox"
                                checked={p.bordas[edge]}
                                disabled={p.categoriaFita === 'nenhuma'}
                                onChange={(e) =>
                                  updatePiece(p.id, {
                                    bordasDetalhadas: true,
                                    bordas: { ...p.bordas, [edge]: e.target.checked },
                                  })
                                }
                              />
                              <span className="uppercase">{edge}</span>
                            </label>
                          ))}
                        </div>
                      </td>
                      <td className="py-2 px-2 whitespace-nowrap">
                        <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={p.permiteGirar}
                            onChange={(e) =>
                              updatePiece(p.id, {
                                permiteGirar: e.target.checked,
                                sentidoVeio: e.target.checked ? 'livre' : 'comprimento',
                              })
                            }
                          />
                          <span>{p.permiteGirar ? 'Livre' : 'Veio travado'}</span>
                        </label>
                      </td>
                      <td className="py-2 px-2 text-right font-mono tabular-nums text-slate-900">
                        {area.toFixed(4)}
                      </td>
                      <td className="py-2 pl-2 text-right">
                        <button
                          type="button"
                          onClick={() => removePiece(p.id)}
                          title="Remover peça"
                          className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Seção 3: Motores Determinísticos de MDF, Fita de Borda e Ferragens */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Cálculo de MDF */}
        <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">
              Motor de MDF ({catalog.margemPerdaPercent}% perda)
            </h3>
            <span className="text-xs text-slate-500">Por material e espessura</span>
          </div>
          {materialSummaries.length === 0 ? (
            <p className="text-xs text-slate-500">Sem peças cadastradas.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {materialSummaries.map((mat) => (
                <div key={mat.materialId} className="py-2.5 space-y-1 text-xs">
                  <div className="flex items-center justify-between font-medium text-slate-900">
                    <span>{mat.materialNome}</span>
                    <span className="font-mono tabular-nums">
                      {mat.chapasPlanoCorte} ch. (corte)
                    </span>
                  </div>
                  <div className="text-slate-600 flex flex-wrap gap-x-3 gap-y-0.5 tabular-nums font-mono text-[11px]">
                    <span>Líquida: {mat.areaLiquidaM2.toFixed(3)} m²</span>
                    <span>+{catalog.margemPerdaPercent}%: {mat.areaComPerdaM2.toFixed(3)} m²</span>
                    <span>Est. área: {mat.chapasEstimadasArea} ch.</span>
                  </div>
                  <div className="text-[11px]">
                    {mat.pendenteCotacao ? (
                      <span className="text-amber-700 font-medium">
                        Custo unitário a cadastrar (pendente de cotação)
                      </span>
                    ) : (
                      <span className="text-slate-600 font-mono tabular-nums">
                        R$ {mat.custoChapa?.toFixed(2)}/chapa · Total R$ {mat.custoTotalMdf?.toFixed(2)}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Cálculo de Fita de Borda */}
        <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">
              Fita de Borda
            </h3>
            <span className="text-xs text-slate-500">
              {edgeTapeSummary.usandoEstimativaProvisoria
                ? `Estimativa ${catalog.estimativaFitaPorChapaMetros}m/chapa`
                : 'Medição por borda'}
            </span>
          </div>

          {edgeTapeSummary.metragemTotal === 0 ? (
            <p className="text-xs text-slate-500">Nenhuma borda revestida calculada.</p>
          ) : (
            <div className="space-y-2.5 text-xs">
              <div className="divide-y divide-slate-100">
                {edgeTapeSummary.detalhesPorTipo.map((det) => (
                  <div key={det.categoria} className="py-2 flex items-center justify-between">
                    <div>
                      <div className="font-medium text-slate-900">{det.nome}</div>
                      <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                        {det.metros.toFixed(2)} m · {det.rolos} rolo(s)
                      </div>
                    </div>
                    <div className="text-right font-mono tabular-nums text-slate-900">
                      {det.custoTotal !== null
                        ? `R$ ${det.custoTotal.toFixed(2)}`
                        : 'A cotar'}
                    </div>
                  </div>
                ))}
              </div>
              <div className="pt-2 border-t border-slate-200 flex items-center justify-between font-medium text-slate-900">
                <span>Total: {edgeTapeSummary.metragemTotal.toFixed(2)} m ({edgeTapeSummary.rolosNecessarios} rolo(s))</span>
                <span className="font-mono tabular-nums">
                  {edgeTapeSummary.custoTotal !== null
                    ? `R$ ${edgeTapeSummary.custoTotal.toFixed(2)}`
                    : 'Pendente'}
                </span>
              </div>
            </div>
          )}
        </section>

        {/* Cálculo de Ferragens */}
        <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">
              Ferragens e Acessórios
            </h3>
            <span className="text-xs text-slate-500">
              {hardwareRequirements.length} item(ns)
            </span>
          </div>

          {hardwareRequirements.length === 0 ? (
            <p className="text-xs text-slate-500">
              Nenhuma ferragem quantificada nos módulos.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 text-xs">
              {hardwareRequirements.map((hw) => (
                <div key={hw.id} className="py-2 space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-medium text-slate-900">{hw.nome}</div>
                      <div className="text-[11px] text-slate-500">
                        {hw.especificacao} · {hw.quantidade} {hw.unidade}
                      </div>
                    </div>
                    <div className="text-right font-mono tabular-nums shrink-0">
                      {hw.pendenteCotacao ? (
                        <span className="text-amber-700 font-medium">
                          Pendente cotação
                        </span>
                      ) : (
                        <span className="text-slate-900">
                          R$ {hw.subtotal?.toFixed(2)}
                        </span>
                      )}
                    </div>
                  </div>
                  {hw.alerta && (
                    <div className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded px-2 py-1">
                      {hw.alerta}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
