import React, { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Download,
} from 'lucide-react';
import {
  AdditionalCosts,
  BudgetStatus,
  FinalOutputJson,
  FinancialSummary,
  ValidationCheck,
} from '../types/carpentry';
import { ProductionReviewFlags } from '../engines/validationEngine';

interface FinancialValidationViewProps {
  additionalCosts: AdditionalCosts;
  markup: number;
  financial: FinancialSummary;
  checks: ValidationCheck[];
  statusOrcamento: BudgetStatus;
  reviewFlags: ProductionReviewFlags;
  outputJson: FinalOutputJson;
  onChangeAdditionalCosts: (costs: AdditionalCosts) => void;
  onChangeMarkup: (markup: number) => void;
  onChangeReviewFlags: (flags: ProductionReviewFlags) => void;
}

function formatBRL(value: number): string {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

export const FinancialValidationView: React.FC<FinancialValidationViewProps> = ({
  additionalCosts,
  markup,
  financial,
  checks,
  statusOrcamento,
  reviewFlags,
  outputJson,
  onChangeAdditionalCosts,
  onChangeMarkup,
  onChangeReviewFlags,
}) => {
  const [copied, setCopied] = useState(false);

  const jsonString = JSON.stringify(outputJson, null, 2);

  const handleCopyJson = async () => {
    await navigator.clipboard.writeText(jsonString);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadJson = () => {
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `orcamento-marcenaria-${statusOrcamento.toLowerCase().replace(/\s+/g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const hasAnyPending = checks.some((c) => c.status === 'pendente');

  return (
    <div className="space-y-6">
      {/* Estrutura Financeira e Precificação */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-6 space-y-5">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              04. Motor Financeiro e Custos de Produção
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Custos diretos de materiais cotados separados de mão de obra e despesas operacionais, sem dupla contagem.
            </p>
          </div>

          {financial.itensPendentesCotacao.length > 0 && (
            <div className="border border-amber-200 bg-amber-50/70 rounded-md p-3.5 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-900">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                Itens sem custo cadastrado (não contabilizados como R$ 0,00)
              </div>
              <ul className="list-disc pl-5 text-xs text-amber-900 space-y-0.5">
                {financial.itensPendentesCotacao.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Custos Diretos de Materiais */}
          <div className="space-y-2 border-t border-slate-200 pt-4">
            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Custos Diretos de Materiais Cotados
            </h3>
            <div className="divide-y divide-slate-100 text-sm">
              <div className="py-2 flex justify-between">
                <span className="text-slate-700">Chapas MDF</span>
                <span className="font-mono tabular-nums text-slate-900">
                  {formatBRL(financial.custoMdf)}
                </span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-slate-700">Fitas de borda</span>
                <span className="font-mono tabular-nums text-slate-900">
                  {formatBRL(financial.custoFitas)}
                </span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-slate-700">Dobradiças</span>
                <span className="font-mono tabular-nums text-slate-900">
                  {formatBRL(financial.custoDobradicas)}
                </span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-slate-700">Corrediças</span>
                <span className="font-mono tabular-nums text-slate-900">
                  {formatBRL(financial.custoCorredicas)}
                </span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-slate-700">Outros materiais e ferragens</span>
                <span className="font-mono tabular-nums text-slate-900">
                  {formatBRL(financial.custoOutrosMateriais)}
                </span>
              </div>
              <div className="py-2.5 flex justify-between font-semibold text-slate-900 bg-slate-50 px-2 rounded">
                <span>Custo total de materiais</span>
                <span className="font-mono tabular-nums">
                  {formatBRL(financial.custoTotalMateriais)}
                </span>
              </div>
            </div>
          </div>

          {/* Mão de Obra e Custos Adicionais Separados */}
          <div className="space-y-3 border-t border-slate-200 pt-4">
            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Mão de Obra, Logística e Despesas (Separados)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className="space-y-1">
                <span className="text-slate-700 font-medium block">Mão de obra (R$)</span>
                <input
                  type="number"
                  min={0}
                  step={50}
                  value={additionalCosts.maoDeObra}
                  onChange={(e) =>
                    onChangeAdditionalCosts({
                      ...additionalCosts,
                      maoDeObra: Number(e.target.value) || 0,
                    })
                  }
                  className="w-full font-mono tabular-nums border border-slate-300 rounded px-2.5 py-1.5 text-slate-900"
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-700 font-medium block">Transporte / Frete (R$)</span>
                <input
                  type="number"
                  min={0}
                  step={20}
                  value={additionalCosts.transporte}
                  onChange={(e) =>
                    onChangeAdditionalCosts({
                      ...additionalCosts,
                      transporte: Number(e.target.value) || 0,
                    })
                  }
                  className="w-full font-mono tabular-nums border border-slate-300 rounded px-2.5 py-1.5 text-slate-900"
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-700 font-medium block">Montagem (R$)</span>
                <input
                  type="number"
                  min={0}
                  step={50}
                  value={additionalCosts.montagem}
                  onChange={(e) =>
                    onChangeAdditionalCosts({
                      ...additionalCosts,
                      montagem: Number(e.target.value) || 0,
                    })
                  }
                  className="w-full font-mono tabular-nums border border-slate-300 rounded px-2.5 py-1.5 text-slate-900"
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-700 font-medium block">Impostos (R$)</span>
                <input
                  type="number"
                  min={0}
                  step={20}
                  value={additionalCosts.impostos}
                  onChange={(e) =>
                    onChangeAdditionalCosts({
                      ...additionalCosts,
                      impostos: Number(e.target.value) || 0,
                    })
                  }
                  className="w-full font-mono tabular-nums border border-slate-300 rounded px-2.5 py-1.5 text-slate-900"
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-700 font-medium block">Despesas operacionais (R$)</span>
                <input
                  type="number"
                  min={0}
                  step={20}
                  value={additionalCosts.despesasOperacionais}
                  onChange={(e) =>
                    onChangeAdditionalCosts({
                      ...additionalCosts,
                      despesasOperacionais: Number(e.target.value) || 0,
                    })
                  }
                  className="w-full font-mono tabular-nums border border-slate-300 rounded px-2.5 py-1.5 text-slate-900"
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-700 font-medium block">Terceirizações / Corte (R$)</span>
                <input
                  type="number"
                  min={0}
                  step={20}
                  value={additionalCosts.terceirizacoes}
                  onChange={(e) =>
                    onChangeAdditionalCosts({
                      ...additionalCosts,
                      terceirizacoes: Number(e.target.value) || 0,
                    })
                  }
                  className="w-full font-mono tabular-nums border border-slate-300 rounded px-2.5 py-1.5 text-slate-900"
                />
              </label>
            </div>
          </div>
        </section>

        {/* Formação de Preço + Markup + Resumo de Rentabilidade */}
        <section className="lg:col-span-6 space-y-6">
          <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Precificação Comercial e Rentabilidade
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  Preço sugerido = custo direto de materiais × multiplicador de markup.
                </p>
              </div>
              <label className="flex items-center gap-2 text-xs font-medium text-slate-800">
                <span>Markup:</span>
                <input
                  type="number"
                  min={1}
                  max={10}
                  step={0.1}
                  value={markup}
                  onChange={(e) => onChangeMarkup(Math.max(1, Number(e.target.value) || 2.5))}
                  className="w-18 font-mono tabular-nums border border-slate-300 rounded px-2 py-1 text-slate-900"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-3 border-t border-slate-200">
              <div>
                <div className="text-xs text-slate-500">Custo total de produção</div>
                <div className="text-lg font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
                  {formatBRL(financial.custoTotalProducao)}
                </div>
                <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                  Mat. {formatBRL(financial.custoTotalMateriais)} + M.O./Adic.{' '}
                  {formatBRL(financial.custoMaoDeObra + financial.custosAdicionais)}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Preço sugerido de venda</div>
                <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                  {formatBRL(financial.precoSugeridoVenda)}
                </div>
                <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                  Markup aplicado: {financial.markup.toFixed(2)}x
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Margem de contribuição estimada</div>
                <div className="text-lg font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
                  {formatBRL(financial.margemContribuicaoEstimada)}
                </div>
                <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                  {financial.margemContribuicaoPercent.toFixed(1)}% sobre o preço sugerido
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Lucro bruto estimado</div>
                <div
                  className={`text-lg font-semibold font-mono tabular-nums mt-0.5 ${
                    financial.lucroBrutoEstimado >= 0
                      ? 'text-emerald-700'
                      : 'text-red-700'
                  }`}
                >
                  {formatBRL(financial.lucroBrutoEstimado)}
                </div>
                <div className="text-[11px] text-slate-500">
                  Preço sugerido − custo total de produção
                </div>
              </div>
            </div>

            <div className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-md px-3.5 py-2.5">
              O markup de {markup.toFixed(1)} é uma referência comercial inicial, não uma garantia de lucro líquido. Considere todos os custos de mão de obra, transporte, montagem, impostos e despesas operacionais ao lado.
            </div>
          </div>

          {/* Validação dos 10 Critérios (Seção 9) */}
          <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Validação Técnica (10 Verificações)
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  Classificação atual do orçamento:{' '}
                  <strong className="text-slate-900">{statusOrcamento}</strong>
                </p>
              </div>
            </div>

            <div className="divide-y divide-slate-100 text-xs">
              {checks.map((c) => (
                <div key={c.id} className="py-2 flex items-start gap-2.5">
                  {c.status === 'aprovado' && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  )}
                  {c.status === 'atencao' && (
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  )}
                  {c.status === 'pendente' && (
                    <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <div className="font-medium text-slate-900">
                      {c.id}. {c.pergunta}
                    </div>
                    <div className="text-slate-600 mt-0.5">{c.detalhe}</div>
                  </div>
                </div>
              ))}
            </div>

            {/* Revisão para PRONTO PARA PRODUÇÃO */}
            <div className="border-t border-slate-200 pt-3 space-y-2">
              <div className="text-xs font-semibold text-slate-800">
                Liberação para Produção
              </div>
              <div className="flex flex-col sm:flex-row gap-4 text-xs">
                <label className="inline-flex items-center gap-2 text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    disabled={hasAnyPending}
                    checked={reviewFlags.detalhamentoTecnicoRevisado}
                    onChange={(e) =>
                      onChangeReviewFlags({
                        ...reviewFlags,
                        detalhamentoTecnicoRevisado: e.target.checked,
                      })
                    }
                  />
                  <span>Detalhamento técnico revisado</span>
                </label>
                <label className="inline-flex items-center gap-2 text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    disabled={hasAnyPending}
                    checked={reviewFlags.planoCorteRevisado}
                    onChange={(e) =>
                      onChangeReviewFlags({
                        ...reviewFlags,
                        planoCorteRevisado: e.target.checked,
                      })
                    }
                  />
                  <span>Plano de corte revisado</span>
                </label>
              </div>
              {hasAnyPending && (
                <p className="text-[11px] text-amber-800">
                  Resolva os itens pendentes acima para habilitar a classificação VALIDADO e PRONTO PARA PRODUÇÃO.
                </p>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* Saída JSON Estruturada (Seção 10) */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Saída JSON Estruturada do Orçamento
            </h3>
            <p className="text-xs text-slate-600">
              JSON válido no padrão de engenharia e quantitativo especificado, pronto para integração.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyJson}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copiado' : 'Copiar JSON'}
            </button>
            <button
              type="button"
              onClick={handleDownloadJson}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-slate-900 text-white hover:bg-slate-800 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Baixar .json
            </button>
          </div>
        </div>

        <pre className="bg-slate-900 text-slate-100 rounded-md p-4 text-xs font-mono overflow-x-auto max-h-[400px] leading-relaxed">
          {jsonString}
        </pre>
      </section>
    </div>
  );
};
