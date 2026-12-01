import React from 'react';
import { Plus, RotateCcw, Trash2 } from 'lucide-react';
import {
  EdgeTapeMaterial,
  HardwareItemCatalog,
  MaterialCatalog,
  SheetMaterial,
  Supplier,
} from '../types/carpentry';

interface CatalogSettingsViewProps {
  catalog: MaterialCatalog;
  onChangeCatalog: (catalog: MaterialCatalog) => void;
  onResetDefaults: () => void;
}

export const CatalogSettingsView: React.FC<CatalogSettingsViewProps> = ({
  catalog,
  onChangeCatalog,
  onResetDefaults,
}) => {
  const updateSheet = (id: string, patch: Partial<SheetMaterial>) => {
    onChangeCatalog({
      ...catalog,
      chapas: catalog.chapas.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    });
  };

  const addSheet = () => {
    const newSheet: SheetMaterial = {
      id: `mdf-${crypto.randomUUID().slice(0, 6)}`,
      nome: 'Nova Chapa MDF',
      categoria: 'outro',
      espessuraMm: 18,
      comprimentoMm: 2750,
      larguraMm: 1850,
      custoChapa: null,
      fornecedorId: catalog.fornecedores[0]?.id || '',
      fitaPadrao: 'amadeirada',
      permiteGirarPadrao: false,
    };
    onChangeCatalog({ ...catalog, chapas: [...catalog.chapas, newSheet] });
  };

  const removeSheet = (id: string) => {
    if (catalog.chapas.length <= 1) return;
    onChangeCatalog({
      ...catalog,
      chapas: catalog.chapas.filter((c) => c.id !== id),
    });
  };

  const updateTape = (id: string, patch: Partial<EdgeTapeMaterial>) => {
    onChangeCatalog({
      ...catalog,
      fitas: catalog.fitas.map((f) => (f.id === id ? { ...f, ...patch } : f)),
    });
  };

  const updateHardware = (id: string, patch: Partial<HardwareItemCatalog>) => {
    onChangeCatalog({
      ...catalog,
      ferragens: catalog.ferragens.map((h) => (h.id === id ? { ...h, ...patch } : h)),
    });
  };

  const addHardware = () => {
    const newHw: HardwareItemCatalog = {
      id: `hw-${crypto.randomUUID().slice(0, 6)}`,
      chave: `custom_${Date.now()}`,
      nome: 'Novo Acessório',
      unidade: 'un',
      categoria: 'acessorio',
      custoUnitario: null,
      fornecedorId: catalog.fornecedores[0]?.id || '',
    };
    onChangeCatalog({ ...catalog, ferragens: [...catalog.ferragens, newHw] });
  };

  const removeHardware = (id: string) => {
    onChangeCatalog({
      ...catalog,
      ferragens: catalog.ferragens.filter((h) => h.id !== id),
    });
  };

  const updateSupplier = (id: string, patch: Partial<Supplier>) => {
    onChangeCatalog({
      ...catalog,
      fornecedores: catalog.fornecedores.map((f) =>
        f.id === id ? { ...f, ...patch } : f
      ),
    });
  };

  const addSupplier = () => {
    const newSup: Supplier = {
      id: `forn-${crypto.randomUUID().slice(0, 6)}`,
      nome: 'Novo Fornecedor',
      categoria: 'Geral',
      contato: '',
      observacoes: '',
    };
    onChangeCatalog({
      ...catalog,
      fornecedores: [...catalog.fornecedores, newSup],
    });
  };

  const removeSupplier = (id: string) => {
    onChangeCatalog({
      ...catalog,
      fornecedores: catalog.fornecedores.filter((f) => f.id !== id),
    });
  };

  return (
    <div className="space-y-8">
      {/* Parâmetros Globais de Engenharia */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              05. Cadastro de Chapas, Ferragens, Fitas e Fornecedores
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Todos os valores de referência são editáveis pelo administrador e salvos automaticamente. Itens sem custo cadastrado ficam marcados como &ldquo;A cadastrar&rdquo;.
            </p>
          </div>
          <button
            type="button"
            onClick={onResetDefaults}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Restaurar padrões iniciais
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-slate-200 text-xs">
          <label className="space-y-1">
            <span className="font-medium text-slate-700 block">
              Margem inicial de perda (%)
            </span>
            <input
              type="number"
              min={0}
              max={60}
              value={catalog.margemPerdaPercent}
              onChange={(e) =>
                onChangeCatalog({
                  ...catalog,
                  margemPerdaPercent: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className="w-full font-mono tabular-nums border border-slate-300 rounded px-3 py-1.5"
            />
          </label>
          <label className="space-y-1">
            <span className="font-medium text-slate-700 block">
              Espessura da serra padrão (mm)
            </span>
            <input
              type="number"
              min={0}
              max={15}
              step={0.5}
              value={catalog.espessuraSerraMm}
              onChange={(e) =>
                onChangeCatalog({
                  ...catalog,
                  espessuraSerraMm: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className="w-full font-mono tabular-nums border border-slate-300 rounded px-3 py-1.5"
            />
          </label>
          <label className="space-y-1">
            <span className="font-medium text-slate-700 block">
              Estimativa provisória de fita por chapa (m)
            </span>
            <input
              type="number"
              min={0}
              value={catalog.estimativaFitaPorChapaMetros}
              onChange={(e) =>
                onChangeCatalog({
                  ...catalog,
                  estimativaFitaPorChapaMetros: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className="w-full font-mono tabular-nums border border-slate-300 rounded px-3 py-1.5"
            />
          </label>
        </div>
      </section>

      {/* Chapas de MDF */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h3 className="text-base font-semibold text-slate-900">
            Chapas de MDF
          </h3>
          <button
            type="button"
            onClick={addSheet}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Adicionar chapa
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 font-medium">
                <th className="py-2 pr-3">Descrição</th>
                <th className="py-2 px-2">Esp. (mm)</th>
                <th className="py-2 px-2">Comp. (mm)</th>
                <th className="py-2 px-2">Larg. (mm)</th>
                <th className="py-2 px-2">Área (m²)</th>
                <th className="py-2 px-2">Custo/Chapa (R$)</th>
                <th className="py-2 px-2">Girar padrão</th>
                <th className="py-2 px-2">Fornecedor</th>
                <th className="py-2 pl-2 text-right">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {catalog.chapas.map((sheet) => {
                const area = ((sheet.comprimentoMm / 1000) * (sheet.larguraMm / 1000)).toFixed(4);
                return (
                  <tr key={sheet.id}>
                    <td className="py-2 pr-3 min-w-[200px]">
                      <input
                        type="text"
                        value={sheet.nome}
                        onChange={(e) => updateSheet(sheet.id, { nome: e.target.value })}
                        className="w-full border border-slate-200 rounded px-2 py-1 text-slate-900"
                      />
                    </td>
                    <td className="py-2 px-2 w-20">
                      <input
                        type="number"
                        value={sheet.espessuraMm}
                        onChange={(e) =>
                          updateSheet(sheet.id, { espessuraMm: Number(e.target.value) || 15 })
                        }
                        className="w-16 font-mono tabular-nums border border-slate-200 rounded px-2 py-1"
                      />
                    </td>
                    <td className="py-2 px-2 w-24">
                      <input
                        type="number"
                        value={sheet.comprimentoMm}
                        onChange={(e) =>
                          updateSheet(sheet.id, {
                            comprimentoMm: Number(e.target.value) || 2750,
                          })
                        }
                        className="w-20 font-mono tabular-nums border border-slate-200 rounded px-2 py-1"
                      />
                    </td>
                    <td className="py-2 px-2 w-24">
                      <input
                        type="number"
                        value={sheet.larguraMm}
                        onChange={(e) =>
                          updateSheet(sheet.id, {
                            larguraMm: Number(e.target.value) || 1850,
                          })
                        }
                        className="w-20 font-mono tabular-nums border border-slate-200 rounded px-2 py-1"
                      />
                    </td>
                    <td className="py-2 px-2 font-mono tabular-nums text-slate-600">
                      {area}
                    </td>
                    <td className="py-2 px-2 w-32">
                      <input
                        type="number"
                        step="0.01"
                        placeholder="A cadastrar"
                        value={sheet.custoChapa ?? ''}
                        onChange={(e) =>
                          updateSheet(sheet.id, {
                            custoChapa:
                              e.target.value === '' ? null : Number(e.target.value),
                          })
                        }
                        className={`w-28 font-mono tabular-nums border rounded px-2 py-1 ${
                          sheet.custoChapa === null
                            ? 'border-amber-400 bg-amber-50/40'
                            : 'border-slate-200'
                        }`}
                      />
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="checkbox"
                        checked={sheet.permiteGirarPadrao}
                        onChange={(e) =>
                          updateSheet(sheet.id, { permiteGirarPadrao: e.target.checked })
                        }
                      />
                    </td>
                    <td className="py-2 px-2 min-w-[170px]">
                      <select
                        value={sheet.fornecedorId}
                        onChange={(e) =>
                          updateSheet(sheet.id, { fornecedorId: e.target.value })
                        }
                        className="w-full border border-slate-200 rounded px-2 py-1 bg-white"
                      >
                        {catalog.fornecedores.map((f) => (
                          <option key={f.id} value={f.id}>
                            {f.nome}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2 pl-2 text-right">
                      <button
                        type="button"
                        onClick={() => removeSheet(sheet.id)}
                        disabled={catalog.chapas.length <= 1}
                        className="p-1 text-slate-400 hover:text-red-600 disabled:opacity-30 cursor-pointer"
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
      </section>

      {/* Fitas de Borda */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
        <h3 className="text-base font-semibold text-slate-900">
          Fitas de Borda
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 font-medium">
                <th className="py-2 pr-3">Descrição</th>
                <th className="py-2 px-2">Categoria</th>
                <th className="py-2 px-2">Metros / Rolo</th>
                <th className="py-2 px-2">Custo Rolo (R$)</th>
                <th className="py-2 px-2">Custo / Metro</th>
                <th className="py-2 pl-2">Fornecedor</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {catalog.fitas.map((tape) => {
                const perMeter =
                  tape.custoRolo !== null && tape.metrosPorRolo > 0
                    ? (tape.custoRolo / tape.metrosPorRolo).toFixed(2)
                    : 'A cadastrar';
                return (
                  <tr key={tape.id}>
                    <td className="py-2 pr-3">
                      <input
                        type="text"
                        value={tape.nome}
                        onChange={(e) => updateTape(tape.id, { nome: e.target.value })}
                        className="w-full border border-slate-200 rounded px-2 py-1"
                      />
                    </td>
                    <td className="py-2 px-2 capitalize text-slate-600">
                      {tape.categoria}
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="number"
                        min={1}
                        value={tape.metrosPorRolo}
                        onChange={(e) =>
                          updateTape(tape.id, {
                            metrosPorRolo: Math.max(1, Number(e.target.value) || 50),
                          })
                        }
                        className="w-20 font-mono tabular-nums border border-slate-200 rounded px-2 py-1"
                      />
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="number"
                        step="0.01"
                        placeholder="A cadastrar"
                        value={tape.custoRolo ?? ''}
                        onChange={(e) =>
                          updateTape(tape.id, {
                            custoRolo:
                              e.target.value === '' ? null : Number(e.target.value),
                          })
                        }
                        className="w-24 font-mono tabular-nums border border-slate-200 rounded px-2 py-1"
                      />
                    </td>
                    <td className="py-2 px-2 font-mono tabular-nums text-slate-800">
                      {perMeter === 'A cadastrar' ? perMeter : `R$ ${perMeter}`}
                    </td>
                    <td className="py-2 pl-2">
                      <select
                        value={tape.fornecedorId}
                        onChange={(e) =>
                          updateTape(tape.id, { fornecedorId: e.target.value })
                        }
                        className="w-full border border-slate-200 rounded px-2 py-1 bg-white"
                      >
                        {catalog.fornecedores.map((f) => (
                          <option key={f.id} value={f.id}>
                            {f.nome}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Ferragens e Acessórios */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h3 className="text-base font-semibold text-slate-900">
            Ferragens e Acessórios
          </h3>
          <button
            type="button"
            onClick={addHardware}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Adicionar acessório
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 font-medium">
                <th className="py-2 pr-3">Item</th>
                <th className="py-2 px-2">Unidade</th>
                <th className="py-2 px-2">Custo Unitário (R$)</th>
                <th className="py-2 px-2">Fornecedor</th>
                <th className="py-2 pl-2 text-right">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {catalog.ferragens.map((hw) => (
                <tr key={hw.id}>
                  <td className="py-2 pr-3 min-w-[210px]">
                    <input
                      type="text"
                      value={hw.nome}
                      onChange={(e) => updateHardware(hw.id, { nome: e.target.value })}
                      className="w-full border border-slate-200 rounded px-2 py-1 text-slate-900"
                    />
                  </td>
                  <td className="py-2 px-2 w-20">
                    <input
                      type="text"
                      value={hw.unidade}
                      onChange={(e) => updateHardware(hw.id, { unidade: e.target.value })}
                      className="w-16 border border-slate-200 rounded px-2 py-1"
                    />
                  </td>
                  <td className="py-2 px-2 w-32">
                    <input
                      type="number"
                      step="0.01"
                      placeholder="A cadastrar"
                      value={hw.custoUnitario ?? ''}
                      onChange={(e) =>
                        updateHardware(hw.id, {
                          custoUnitario:
                            e.target.value === '' ? null : Number(e.target.value),
                        })
                      }
                      className={`w-28 font-mono tabular-nums border rounded px-2 py-1 ${
                        hw.custoUnitario === null
                          ? 'border-amber-400 bg-amber-50/40'
                          : 'border-slate-200'
                      }`}
                    />
                  </td>
                  <td className="py-2 px-2 min-w-[180px]">
                    <select
                      value={hw.fornecedorId}
                      onChange={(e) =>
                        updateHardware(hw.id, { fornecedorId: e.target.value })
                      }
                      className="w-full border border-slate-200 rounded px-2 py-1 bg-white"
                    >
                      {catalog.fornecedores.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.nome}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-2 pl-2 text-right">
                    <button
                      type="button"
                      onClick={() => removeHardware(hw.id)}
                      className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Fornecedores */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h3 className="text-base font-semibold text-slate-900">
            Fornecedores
          </h3>
          <button
            type="button"
            onClick={addSupplier}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Adicionar fornecedor
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 font-medium">
                <th className="py-2 pr-3">Nome do Fornecedor</th>
                <th className="py-2 px-2">Categoria</th>
                <th className="py-2 px-2">Contato</th>
                <th className="py-2 px-2">Observações</th>
                <th className="py-2 pl-2 text-right">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {catalog.fornecedores.map((sup) => (
                <tr key={sup.id}>
                  <td className="py-2 pr-3 min-w-[180px]">
                    <input
                      type="text"
                      value={sup.nome}
                      onChange={(e) => updateSupplier(sup.id, { nome: e.target.value })}
                      className="w-full border border-slate-200 rounded px-2 py-1"
                    />
                  </td>
                  <td className="py-2 px-2 min-w-[140px]">
                    <input
                      type="text"
                      value={sup.categoria}
                      onChange={(e) =>
                        updateSupplier(sup.id, { categoria: e.target.value })
                      }
                      className="w-full border border-slate-200 rounded px-2 py-1"
                    />
                  </td>
                  <td className="py-2 px-2 min-w-[160px]">
                    <input
                      type="text"
                      value={sup.contato}
                      onChange={(e) =>
                        updateSupplier(sup.id, { contato: e.target.value })
                      }
                      className="w-full border border-slate-200 rounded px-2 py-1"
                    />
                  </td>
                  <td className="py-2 px-2 min-w-[200px]">
                    <input
                      type="text"
                      value={sup.observacoes}
                      onChange={(e) =>
                        updateSupplier(sup.id, { observacoes: e.target.value })
                      }
                      className="w-full border border-slate-200 rounded px-2 py-1"
                    />
                  </td>
                  <td className="py-2 pl-2 text-right">
                    <button
                      type="button"
                      onClick={() => removeSupplier(sup.id)}
                      disabled={catalog.fornecedores.length <= 1}
                      className="p-1 text-slate-400 hover:text-red-600 disabled:opacity-30 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
