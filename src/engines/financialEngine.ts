import {
  AdditionalCosts,
  EdgeTapeSummary,
  FinancialSummary,
  HardwareRequirement,
  MaterialAreaSummary,
} from '../types/carpentry';
import { round2 } from './bomEngine';

export function calculateFinancialSummary(
  materialSummaries: MaterialAreaSummary[],
  edgeTapeSummary: EdgeTapeSummary,
  hardwareRequirements: HardwareRequirement[],
  additionalCosts: AdditionalCosts,
  markup: number
): FinancialSummary {
  const itensPendentesCotacao: string[] = [];

  let custoMdf = 0;
  for (const mat of materialSummaries) {
    if (mat.custoTotalMdf === null) {
      itensPendentesCotacao.push(`${mat.materialNome} (custo da chapa a cadastrar)`);
    } else {
      custoMdf += mat.custoTotalMdf;
    }
  }
  custoMdf = round2(custoMdf);

  let custoFitas = 0;
  if (edgeTapeSummary.custoTotal === null && edgeTapeSummary.metragemTotal > 0) {
    itensPendentesCotacao.push('Fita de borda (custo do rolo não cadastrado)');
  } else {
    custoFitas = edgeTapeSummary.custoTotal || 0;
  }
  custoFitas = round2(custoFitas);

  let custoDobradicas = 0;
  let custoCorredicas = 0;
  let custoOutrosMateriais = 0;

  for (const hw of hardwareRequirements) {
    if (hw.pendenteCotacao || hw.subtotal === null) {
      itensPendentesCotacao.push(`${hw.nome} (${hw.especificacao})`);
      continue;
    }
    if (hw.chave === 'dobradica') {
      custoDobradicas += hw.subtotal;
    } else if (hw.chave === 'corredica') {
      custoCorredicas += hw.subtotal;
    } else {
      custoOutrosMateriais += hw.subtotal;
    }
  }

  custoDobradicas = round2(custoDobradicas);
  custoCorredicas = round2(custoCorredicas);
  custoOutrosMateriais = round2(custoOutrosMateriais);

  const custoTotalMateriais = round2(
    custoMdf + custoFitas + custoDobradicas + custoCorredicas + custoOutrosMateriais
  );

  const custoMaoDeObra = round2(additionalCosts.maoDeObra || 0);
  const custosAdicionais = round2(
    (additionalCosts.transporte || 0) +
      (additionalCosts.montagem || 0) +
      (additionalCosts.impostos || 0) +
      (additionalCosts.despesasOperacionais || 0) +
      (additionalCosts.terceirizacoes || 0)
  );

  const custoTotalProducao = round2(
    custoTotalMateriais + custoMaoDeObra + custosAdicionais
  );

  const safeMarkup = markup > 0 ? markup : 2.5;
  const precoSugeridoVenda = round2(custoTotalMateriais * safeMarkup);
  const margemContribuicaoEstimada = round2(
    precoSugeridoVenda - custoTotalMateriais - (additionalCosts.impostos || 0)
  );
  const margemContribuicaoPercent =
    precoSugeridoVenda > 0
      ? round2((margemContribuicaoEstimada / precoSugeridoVenda) * 100)
      : 0;
  const lucroBrutoEstimado = round2(precoSugeridoVenda - custoTotalProducao);

  return {
    custoMdf,
    custoFitas,
    custoDobradicas,
    custoCorredicas,
    custoOutrosMateriais,
    custoTotalMateriais,
    custoMaoDeObra,
    custosAdicionais,
    custoTotalProducao,
    markup: safeMarkup,
    precoSugeridoVenda,
    margemContribuicaoEstimada,
    margemContribuicaoPercent,
    lucroBrutoEstimado,
    itensPendentesCotacao,
  };
}
