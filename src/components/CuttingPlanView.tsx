import React, { useState } from 'react';
import { AlertTriangle, Info, Layers } from 'lucide-react';
import { CuttingPlanSummary, MaterialCatalog } from '../types/carpentry';

interface CuttingPlanViewProps {
  cuttingPlan: CuttingPlanSummary;
  catalog: MaterialCatalog;
  onUpdateKerf: (kerfMm: number) => void;
  onGoToFinance: () => void;
}

export const CuttingPlanView: React.FC<CuttingPlanViewProps> = ({
  cuttingPlan,
  catalog,
  onUpdateKerf,
  onGoToFinance,
}) => {
  const [selectedMaterialId, setSelectedMaterialId] = useState<string>(
    cuttingPlan.porMaterial[0]?.materialId || ''
  );

  const activeMaterial =
    cuttingPlan.porMaterial.find((m) => m.materialId === selectedMaterialId) ||
    cuttingPlan.porMaterial[0];

  const [selectedSheetIndex, setSelectedSheetIndex] = useState<number>(1);

  const activeSheet =
    activeMaterial?.sheets.find((s) => s.sheetIndex === selectedSheetIndex) ||
    activeMaterial?.sheets[0];

  return (
    <div className="space-y-6">
      {/* Cabeçalho e KPIs globais de corte */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              03. Motor de Otimização de Corte 2D
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Separação automática por material, cor e espessura, respeitando sentido do veio e espessura da serra.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-xs text-slate-700">
              <span>Espessura da serra (mm):</span>
              <input
                type="number"
                min={0}
                max={15}
                step={0.5}
                value={catalog.espessuraSerraMm}
                onChange={(e) => onUpdateKerf(Math.max(0, Number(e.target.value) || 0))}
                className="w-16 font-mono tabular-nums border border-slate-300 rounded px-2 py-1 text-slate-900"
              />
            </label>
            <button
              type="button"
              onClick={onGoToFinance}
              className="px-3.5 py-2 text-xs font-medium rounded-md bg-amber-700 text-white hover:bg-amber-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Avançar para Orçamento & Validação
            </button>
          </div>
        </div>

        {/* Métricas consolidadas */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 pt-3 border-t border-slate-200">
          <div>
            <div className="text-xs text-slate-500">Chapas est. (área)</div>
            <div className="text-xl font-semibold text-slate-900 font-mono tabular-nums mt-0.5">
              {cuttingPlan.chapasEstimadasPorAreaTotal}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Chapas plano corte</div>
            <div className="text-xl font-semibold text-slate-900 font-mono tabular-nums mt-0.5">
              {cuttingPlan.chapasCalculadasPorCorteTotal}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Área aproveitada</div>
            <div className="text-xl font-semibold text-slate-900 font-mono tabular-nums mt-0.5">
              {cuttingPlan.areaAproveitadaTotalM2.toFixed(2)} m²
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Área de retalhos</div>
            <div className="text-xl font-semibold text-slate-900 font-mono tabular-nums mt-0.5">
              {cuttingPlan.areaRetalhosTotalM2.toFixed(2)} m²
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Aproveitamento</div>
            <div className="text-xl font-semibold text-emerald-700 font-mono tabular-nums mt-0.5">
              {cuttingPlan.percentualAproveitamentoGeral.toFixed(1)}%
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Perda estimada</div>
            <div className="text-xl font-semibold text-amber-800 font-mono tabular-nums mt-0.5">
              {cuttingPlan.perdaEstimadaGeralPercent.toFixed(1)}%
            </div>
          </div>
        </div>

        <div className="flex items-start gap-2 text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-md px-3.5 py-2.5">
          <Info className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <div>
              <strong className="font-medium text-slate-800">Método:</strong> {cuttingPlan.metodo}
            </div>
            {cuttingPlan.observacoes.map((obs, idx) => (
              <div key={idx}>{obs}</div>
            ))}
          </div>
        </div>
      </section>

      {cuttingPlan.porMaterial.length === 0 ? (
        <section className="bg-white border border-slate-200 rounded-lg p-12 text-center space-y-2">
          <Layers className="w-8 h-8 text-slate-400 mx-auto" />
          <h3 className="text-sm font-semibold text-slate-900">
            Nenhuma peça válida para gerar plano de corte
          </h3>
          <p className="text-xs text-slate-500">
            Cadastre ou gere as peças na etapa de Módulos & BOM com medidas válidas em milímetros.
          </p>
        </section>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Seletor por Material */}
          <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-5 space-y-4">
            <h3 className="text-sm font-semibold text-slate-900">
              Materiais no Plano de Corte
            </h3>
            <div className="space-y-2">
              {cuttingPlan.porMaterial.map((mat) => {
                const isSelected = activeMaterial?.materialId === mat.materialId;
                return (
                  <button
                    key={mat.materialId}
                    type="button"
                    onClick={() => {
                      setSelectedMaterialId(mat.materialId);
                      setSelectedSheetIndex(1);
                    }}
                    className={`w-full text-left p-3.5 rounded-md border transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-slate-900 bg-slate-50'
                        : 'border-slate-200 hover:bg-slate-50/70'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-slate-900">
                        {mat.materialNome}
                      </span>
                      <span className="text-xs font-mono tabular-nums text-slate-700">
                        {mat.chapasCalculadasPorCorte} ch.
                      </span>
                    </div>
                    <div className="mt-1.5 text-xs text-slate-600 font-mono tabular-nums flex flex-wrap gap-x-2">
                      <span>Est. área: {mat.chapasEstimadasPorArea}</span>
                      <span>·</span>
                      <span>Aprov.: {mat.percentualAproveitamento.toFixed(1)}%</span>
                      <span>·</span>
                      <span>Retalhos: {mat.areaRetalhosM2.toFixed(2)} m²</span>
                    </div>
                    {mat.unplacedPieces.length > 0 && (
                      <div className="mt-1.5 text-[11px] text-red-700 font-medium">
                        {mat.unplacedPieces.length} peça(s) fora da chapa
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {activeMaterial && activeMaterial.unplacedPieces.length > 0 && (
              <div className="border border-red-200 bg-red-50 rounded-md p-3 space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-red-800">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  Peças não alocadas
                </div>
                <ul className="list-disc pl-4 text-xs text-red-800 space-y-1">
                  {activeMaterial.unplacedPieces.map((u, idx) => (
                    <li key={idx}>
                      {u.identificacao}: {u.motivo}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </aside>

          {/* Visualizador 2D SVG da Chapa */}
          <section className="lg:col-span-8 bg-white border border-slate-200 rounded-lg p-6 space-y-4">
            {activeMaterial && activeSheet ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      {activeMaterial.materialNome} — Chapa #{activeSheet.sheetIndex} de{' '}
                      {activeMaterial.sheets.length}
                    </h3>
                    <div className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                      Dimensão útil: {activeSheet.sheetLengthMm} × {activeSheet.sheetWidthMm} mm · Aproveitamento desta chapa: {activeSheet.utilizationPercent.toFixed(1)}% · Retalhos úteis: {activeSheet.offcutAreaM2.toFixed(2)} m²
                    </div>
                  </div>

                  {/* Botões de seleção de chapa */}
                  <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-md">
                    {activeMaterial.sheets.map((s) => (
                      <button
                        key={s.sheetIndex}
                        type="button"
                        onClick={() => setSelectedSheetIndex(s.sheetIndex)}
                        className={`px-2.5 py-1 text-xs font-mono rounded transition-colors cursor-pointer ${
                          activeSheet.sheetIndex === s.sheetIndex
                            ? 'bg-white text-slate-900 shadow-sm font-medium'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Chapa {s.sheetIndex}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Diagrama SVG proporcional */}
                <div className="border border-slate-200 rounded-md bg-slate-50 p-3 overflow-x-auto">
                  <svg
                    viewBox={`0 0 ${activeSheet.sheetLengthMm} ${activeSheet.sheetWidthMm}`}
                    className="w-full h-auto max-h-[460px] bg-white border border-slate-400"
                  >
                    {/* Fundo da chapa */}
                    <rect
                      x={0}
                      y={0}
                      width={activeSheet.sheetLengthMm}
                      height={activeSheet.sheetWidthMm}
                      fill="#F8FAFC"
                    />

                    {/* Retalhos aproveitáveis */}
                    {activeSheet.offcuts.map((oc, idx) => (
                      <g key={`oc-${idx}`}>
                        <rect
                          x={oc.xMm}
                          y={oc.yMm}
                          width={oc.widthMm}
                          height={oc.heightMm}
                          fill="#FEF3C7"
                          fillOpacity={0.55}
                          stroke="#D97706"
                          strokeWidth={3}
                          strokeDasharray="14 10"
                        />
                        {oc.widthMm > 260 && oc.heightMm > 140 && (
                          <text
                            x={oc.xMm + oc.widthMm / 2}
                            y={oc.yMm + oc.heightMm / 2}
                            textAnchor="middle"
                            dominantBaseline="middle"
                            fill="#92400E"
                            fontSize={38}
                            fontFamily="JetBrains Mono, monospace"
                          >
                            Retalho {Math.round(oc.widthMm)}×{Math.round(oc.heightMm)}
                          </text>
                        )}
                      </g>
                    ))}

                    {/* Peças posicionadas */}
                    {activeSheet.placedPieces.map((pp, idx) => {
                      const showLabel = pp.widthMm >= 180 && pp.heightMm >= 90;
                      const fontSize = Math.max(24, Math.min(44, pp.heightMm * 0.22));
                      return (
                        <g key={`pp-${idx}`}>
                          <rect
                            x={pp.xMm}
                            y={pp.yMm}
                            width={pp.widthMm}
                            height={pp.heightMm}
                            fill="#E2E8F0"
                            stroke="#0F172A"
                            strokeWidth={4}
                          />
                          {showLabel && (
                            <>
                              <text
                                x={pp.xMm + pp.widthMm / 2}
                                y={pp.yMm + pp.heightMm / 2 - fontSize * 0.45}
                                textAnchor="middle"
                                dominantBaseline="middle"
                                fill="#0F172A"
                                fontWeight="600"
                                fontSize={fontSize}
                                fontFamily="JetBrains Mono, monospace"
                              >
                                {pp.codigo}
                                {pp.rotated ? ' (90°)' : ''}
                                {pp.grainLocked ? ' [Veio]' : ''}
                              </text>
                              <text
                                x={pp.xMm + pp.widthMm / 2}
                                y={pp.yMm + pp.heightMm / 2 + fontSize * 0.65}
                                textAnchor="middle"
                                dominantBaseline="middle"
                                fill="#334155"
                                fontSize={fontSize * 0.85}
                                fontFamily="JetBrains Mono, monospace"
                              >
                                {pp.widthMm}×{pp.heightMm}
                              </text>
                            </>
                          )}
                        </g>
                      );
                    })}
                  </svg>
                </div>

                {/* Legenda limpa */}
                <div className="flex flex-wrap items-center gap-6 text-xs text-slate-600 pt-1">
                  <div className="flex items-center gap-2">
                    <span className="w-4 h-3 bg-slate-200 border border-slate-900 inline-block" />
                    <span>Peça posicionada (medida em mm)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-4 h-3 bg-amber-100 border border-dashed border-amber-600 inline-block" />
                    <span>Retalho aproveitável (≥ 150×150 mm)</span>
                  </div>
                  <span>[Veio] = rotação travada · (90°) = peça rotacionada</span>
                </div>

                {/* Tabela de peças nesta chapa */}
                <div className="overflow-x-auto pt-2 border-t border-slate-100">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-2 pr-3">Código</th>
                        <th className="py-2 px-2">Peça</th>
                        <th className="py-2 px-2 text-right">Corte (mm)</th>
                        <th className="py-2 px-2 text-right">Posição X, Y</th>
                        <th className="py-2 pl-2">Orientação</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {activeSheet.placedPieces.map((pp, i) => (
                        <tr key={i}>
                          <td className="py-1.5 pr-3 font-mono text-slate-700">{pp.codigo}</td>
                          <td className="py-1.5 px-2 text-slate-900">{pp.identificacao}</td>
                          <td className="py-1.5 px-2 text-right font-mono tabular-nums">
                            {pp.widthMm} × {pp.heightMm}
                          </td>
                          <td className="py-1.5 px-2 text-right font-mono tabular-nums text-slate-500">
                            {pp.xMm}, {pp.yMm}
                          </td>
                          <td className="py-1.5 pl-2 text-slate-600">
                            {pp.rotated
                              ? 'Girada 90°'
                              : pp.grainLocked
                              ? 'Original (veio travado)'
                              : 'Original'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            ) : (
              <div className="py-12 text-center text-sm text-slate-500">
                Nenhuma chapa gerada para este material.
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
