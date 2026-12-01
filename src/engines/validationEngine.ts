import {
  BriefingInterpretation,
  BudgetStatus,
  CuttingPlanSummary,
  EdgeTapeSummary,
  FinalOutputJson,
  FinancialSummary,
  FurnitureModule,
  HardwareRequirement,
  ManufacturingPiece,
  MaterialAreaSummary,
  MaterialCatalog,
  ValidationCheck,
} from '../types/carpentry';
import { calculatePieceAreaM2, round2 } from './bomEngine';

export interface ProductionReviewFlags {
  detalhamentoTecnicoRevisado: boolean;
  planoCorteRevisado: boolean;
}

export function runValidationChecks(params: {
  briefing: BriefingInterpretation | null;
  modules: FurnitureModule[];
  pieces: ManufacturingPiece[];
  materialSummaries: MaterialAreaSummary[];
  cuttingPlan: CuttingPlanSummary;
  edgeTapeSummary: EdgeTapeSummary;
  hardwareRequirements: HardwareRequirement[];
  financial: FinancialSummary;
  catalog: MaterialCatalog;
}): ValidationCheck[] {
  const {
    briefing,
    modules,
    pieces,
    materialSummaries,
    cuttingPlan,
    edgeTapeSummary,
    hardwareRequirements,
    financial,
    catalog,
  } = params;

  // 1. Todas as peças possuem dimensões válidas?
  const invalidPieces = pieces.filter(
    (p) => !p.comprimentoMm || !p.larguraMm || p.comprimentoMm <= 0 || p.larguraMm <= 0 || p.quantidade <= 0
  );
  const check1: ValidationCheck = {
    id: 1,
    pergunta: 'Todas as peças possuem dimensões válidas?',
    status:
      pieces.length === 0
        ? 'pendente'
        : invalidPieces.length > 0
        ? 'pendente'
        : 'aprovado',
    detalhe:
      pieces.length === 0
        ? 'Nenhuma peça cadastrada na lista de fabricação.'
        : invalidPieces.length > 0
        ? `${invalidPieces.length} peça(s) com dimensões ou quantidade inválida/pendente.`
        : `${pieces.length} item(ns) de peças com medidas e quantidades válidas.`,
  };

  // 2. Todas as chapas estão separadas por material?
  const uniqueMaterialsInPieces = new Set(pieces.map((p) => p.materialId)).size;
  const check2: ValidationCheck = {
    id: 2,
    pergunta: 'Todas as chapas estão separadas por material?',
    status:
      pieces.length === 0
        ? 'pendente'
        : materialSummaries.length === uniqueMaterialsInPieces
        ? 'aprovado'
        : 'atencao',
    detalhe:
      pieces.length === 0
        ? 'Aguardando peças para agrupamento por material e espessura.'
        : `${materialSummaries.length} categoria(s) de chapa separadas por material, cor e espessura.`,
  };

  // 3. A quantidade de chapas respeita as dimensões físicas?
  const totalUnplaced = cuttingPlan.porMaterial.reduce(
    (acc, m) => acc + m.unplacedPieces.length,
    0
  );
  const check3: ValidationCheck = {
    id: 3,
    pergunta: 'A quantidade de chapas respeita as dimensões físicas?',
    status:
      pieces.length === 0
        ? 'pendente'
        : totalUnplaced > 0
        ? 'pendente'
        : 'aprovado',
    detalhe:
      pieces.length === 0
        ? 'Aguardando peças para validar dimensões físicas na chapa.'
        : totalUnplaced > 0
        ? `${totalUnplaced} peça(s) excedem as dimensões da chapa ou restrição de veio.`
        : `Todas as peças comportam-se dentro das chapas configuradas (${cuttingPlan.chapasCalculadasPorCorteTotal} chapa(s)).`,
  };

  // 4. O plano de corte considera a espessura da serra?
  const check4: ValidationCheck = {
    id: 4,
    pergunta: 'O plano de corte considera a espessura da serra?',
    status:
      pieces.length === 0
        ? 'pendente'
        : cuttingPlan.espessuraSerraMm > 0
        ? 'aprovado'
        : 'atencao',
    detalhe:
      cuttingPlan.espessuraSerraMm > 0
        ? `Serra configurada em ${cuttingPlan.espessuraSerraMm} mm aplicada entre todas as peças e faixas.`
        : 'Espessura da serra está zerada (0 mm). Configure a espessura real da lâmina.',
  };

  // 5. As bordas foram contabilizadas corretamente?
  const check5: ValidationCheck = {
    id: 5,
    pergunta: 'As bordas foram contabilizadas corretamente?',
    status:
      pieces.length === 0
        ? 'pendente'
        : edgeTapeSummary.usandoEstimativaProvisoria
        ? 'atencao'
        : 'aprovado',
    detalhe:
      pieces.length === 0
        ? 'Aguardando peças para cálculo de fita de borda.'
        : edgeTapeSummary.usandoEstimativaProvisoria
        ? `Usando estimativa provisória de ${catalog.estimativaFitaPorChapaMetros} m/chapa (${edgeTapeSummary.metragemTotal} m). Detalhe as bordas por peça para precisão.`
        : `Medição detalhada por borda revestida: ${edgeTapeSummary.metragemTotal} m (${edgeTapeSummary.rolosNecessarios} rolo(s)).`,
  };

  // 6. As dobradiças correspondem às portas?
  const totalPortasGiro = modules.reduce((acc, m) => acc + (m.qtdPortasGiro || 0), 0);
  const totalDobradicas = hardwareRequirements
    .filter((h) => h.chave === 'dobradica')
    .reduce((acc, h) => acc + h.quantidade, 0);
  const hasHingeWarning = hardwareRequirements.some(
    (h) => h.chave === 'dobradica' && Boolean(h.alerta)
  );
  const check6: ValidationCheck = {
    id: 6,
    pergunta: 'As dobradiças correspondem às portas?',
    status:
      modules.length === 0
        ? 'pendente'
        : totalPortasGiro > 0 && totalDobradicas < totalPortasGiro * 2
        ? 'pendente'
        : hasHingeWarning
        ? 'atencao'
        : 'aprovado',
    detalhe:
      totalPortasGiro === 0
        ? 'Nenhuma porta de giro nos módulos identificados.'
        : `${totalDobradicas} dobradiça(s) para ${totalPortasGiro} porta(s) de giro${hasHingeWarning ? ' (revisar alerta de altura/peso)' : ''}.`,
  };

  // 7. As corrediças correspondem às gavetas?
  const totalGavetas = modules.reduce((acc, m) => acc + (m.qtdGavetas || 0), 0);
  const totalCorredicas = hardwareRequirements
    .filter((h) => h.chave === 'corredica')
    .reduce((acc, h) => acc + h.quantidade, 0);
  const hasSlideWarning = hardwareRequirements.some(
    (h) => h.chave === 'corredica' && Boolean(h.alerta)
  );
  const check7: ValidationCheck = {
    id: 7,
    pergunta: 'As corrediças correspondem às gavetas?',
    status:
      modules.length === 0
        ? 'pendente'
        : totalGavetas !== totalCorredicas
        ? 'pendente'
        : hasSlideWarning
        ? 'atencao'
        : 'aprovado',
    detalhe:
      totalGavetas === 0
        ? 'Nenhuma gaveta nos módulos identificados.'
        : `${totalCorredicas} par(es) de corrediças para ${totalGavetas} gaveta(s)${hasSlideWarning ? ' (conferir comprimento/profundidade)' : ''}.`,
  };

  // 8. Existem ferragens sem preço cadastrado?
  const missingHwPrice = hardwareRequirements.filter((h) => h.pendenteCotacao);
  const check8: ValidationCheck = {
    id: 8,
    pergunta: 'Existem ferragens sem preço cadastrado?',
    status:
      hardwareRequirements.length === 0
        ? 'pendente'
        : missingHwPrice.length > 0
        ? 'pendente'
        : 'aprovado',
    detalhe:
      missingHwPrice.length > 0
        ? `${missingHwPrice.length} item(ns) pendente(s) de cotação: ${missingHwPrice.map((m) => m.nome).join(', ')}.`
        : 'Todas as ferragens quantificadas possuem preço unitário cadastrado.',
  };

  // 9. Existem custos pendentes?
  const pendingBriefing = briefing?.pendencias?.length || 0;
  const pendingModules = modules.filter(
    (m) => !m.larguraMm || !m.alturaMm || !m.profundidadeMm
  ).length;
  const pendingCostsCount = financial.itensPendentesCotacao.length;
  const check9: ValidationCheck = {
    id: 9,
    pergunta: 'Existem custos ou informações pendentes?',
    status:
      pendingCostsCount > 0 || pendingBriefing > 0 || pendingModules > 0
        ? 'pendente'
        : 'aprovado',
    detalhe:
      pendingCostsCount === 0 && pendingBriefing === 0 && pendingModules === 0
        ? 'Nenhum custo ou medida pendente identificado.'
        : `${pendingCostsCount} item(ns) sem cotação · ${pendingModules} módulo(s) com medida pendente · ${pendingBriefing} pendência(s) de briefing.`,
  };

  // 10. O preço final foi calculado corretamente?
  const expectedPrice = round2(financial.custoTotalMateriais * financial.markup);
  const priceOk =
    financial.custoTotalMateriais > 0 &&
    Math.abs(financial.precoSugeridoVenda - expectedPrice) < 0.02;
  const check10: ValidationCheck = {
    id: 10,
    pergunta: 'O preço final foi calculado corretamente?',
    status:
      financial.custoTotalMateriais <= 0
        ? 'pendente'
        : priceOk
        ? 'aprovado'
        : 'atencao',
    detalhe:
      financial.custoTotalMateriais <= 0
        ? 'Aguardando quantitativo e custos de materiais.'
        : `Preço sugerido = R$ ${financial.custoTotalMateriais.toFixed(2)} × ${financial.markup} = R$ ${financial.precoSugeridoVenda.toFixed(2)}.`,
  };

  return [check1, check2, check3, check4, check5, check6, check7, check8, check9, check10];
}

export function determineBudgetStatus(
  checks: ValidationCheck[],
  reviewFlags: ProductionReviewFlags
): BudgetStatus {
  const hasAnyPending = checks.some((c) => c.status === 'pendente');
  if (hasAnyPending) return 'PRELIMINAR';
  if (reviewFlags.detalhamentoTecnicoRevisado && reviewFlags.planoCorteRevisado) {
    return 'PRONTO PARA PRODUÇÃO';
  }
  return 'VALIDADO';
}

export function buildFinalOutputJson(params: {
  briefing: BriefingInterpretation | null;
  statusOrcamento: BudgetStatus;
  modules: FurnitureModule[];
  pieces: ManufacturingPiece[];
  materialSummaries: MaterialAreaSummary[];
  edgeTapeSummary: EdgeTapeSummary;
  hardwareRequirements: HardwareRequirement[];
  cuttingPlan: CuttingPlanSummary;
  financial: FinancialSummary;
  catalog: MaterialCatalog;
}): FinalOutputJson {
  const {
    briefing,
    statusOrcamento,
    modules,
    pieces,
    materialSummaries,
    edgeTapeSummary,
    hardwareRequirements,
    cuttingPlan,
    financial,
    catalog,
  } = params;

  const findSheetsByCat = (cat: string) => {
    const ids = new Set(catalog.chapas.filter((c) => c.categoria === cat).map((c) => c.id));
    return materialSummaries
      .filter((m) => ids.has(m.materialId))
      .reduce((acc, m) => acc + m.chapasPlanoCorte, 0);
  };

  const totalDobradicas = hardwareRequirements
    .filter((h) => h.chave === 'dobradica')
    .reduce((acc, h) => acc + h.quantidade, 0);

  const totalCorredicas = hardwareRequirements
    .filter((h) => h.chave === 'corredica')
    .reduce((acc, h) => acc + h.quantidade, 0);

  const totalPuxadores = hardwareRequirements
    .filter((h) => h.chave === 'puxador')
    .reduce((acc, h) => acc + h.quantidade, 0);

  const pendenciasSet = new Set<string>(briefing?.pendencias || []);
  for (const mod of modules) {
    if (!mod.larguraMm || !mod.alturaMm || !mod.profundidadeMm) {
      pendenciasSet.add(`Dimensões pendentes no módulo ${mod.nome}`);
    }
  }
  for (const item of financial.itensPendentesCotacao) {
    pendenciasSet.add(`Pendente de cotação: ${item}`);
  }

  const alertas = [
    ...(briefing?.alertasTecnicos || []),
    ...hardwareRequirements.filter((h) => h.alerta).map((h) => h.alerta as string),
  ];

  return {
    resumo_projeto:
      briefing?.resumoProjeto ||
      (modules.length > 0
        ? `Projeto com ${modules.length} módulo(s) sob medida.`
        : 'Projeto em fase inicial de levantamento.'),
    status_orcamento: statusOrcamento,
    medidas_principais:
      briefing?.medidasPrincipais ||
      (modules.length > 0
        ? modules
            .map(
              (m) =>
                `${m.nome}: ${m.larguraMm ?? 'PENDENTE'}×${m.alturaMm ?? 'PENDENTE'}×${m.profundidadeMm ?? 'PENDENTE'} mm`
            )
            .join(' | ')
        : 'PENDENTE'),
    pendencias: Array.from(pendenciasSet),
    quantitativo_materiais: {
      chapas_mdf_branco_15mm: findSheetsByCat('branco_15mm'),
      chapas_mdf_amadeirado_18mm: findSheetsByCat('amadeirado_18mm'),
      chapas_mdf_6mm: findSheetsByCat('fundo_6mm'),
      metros_fita_branca: edgeTapeSummary.metrosBranca,
      metros_fita_amadeirada: edgeTapeSummary.metrosAmadeirada,
      total_dobradicas: totalDobradicas,
      total_corredicas: totalCorredicas,
      total_puxadores: totalPuxadores,
    },
    plano_de_corte: {
      metodo: cuttingPlan.metodo,
      chapas_estimadas_por_area: cuttingPlan.chapasEstimadasPorAreaTotal,
      chapas_calculadas_por_corte: cuttingPlan.chapasCalculadasPorCorteTotal,
      percentual_aproveitamento: cuttingPlan.percentualAproveitamentoGeral,
      observacoes: cuttingPlan.observacoes,
    },
    financeiro: {
      custo_mdf: financial.custoMdf,
      custo_fitas: financial.custoFitas,
      custo_dobradicas: financial.custoDobradicas,
      custo_corredicas: financial.custoCorredicas,
      custo_outros_materiais: financial.custoOutrosMateriais,
      custo_total_materiais: financial.custoTotalMateriais,
      custo_mao_de_obra: financial.custoMaoDeObra,
      custos_adicionais: financial.custosAdicionais,
      custo_total_producao: financial.custoTotalProducao,
      markup: financial.markup,
      preco_sugerido_venda: financial.precoSugeridoVenda,
      lucro_bruto_estimado: financial.lucroBrutoEstimado,
    },
    lista_modulos_identificados: modules.map((m) => ({
      nome: m.nome,
      largura_mm: m.larguraMm ?? 'PENDENTE',
      altura_mm: m.alturaMm ?? 'PENDENTE',
      profundidade_mm: m.profundidadeMm ?? 'PENDENTE',
      espessura_mdf_mm: m.espessuraMdfMm,
      material_externo:
        catalog.chapas.find((c) => c.id === m.materialExternoId)?.nome || m.materialExternoId,
      material_interno:
        catalog.chapas.find((c) => c.id === m.materialInternoId)?.nome || m.materialInternoId,
      portas_giro: m.qtdPortasGiro,
      portas_basculantes: m.qtdPortasBasculantes,
      gavetas: m.qtdGavetas,
      prateleiras: m.qtdPrateleiras,
      divisorias: m.qtdDivisorias,
      tipo_fundo: m.tipoFundo,
      tipo_abertura: m.tipoAbertura,
      ferragens_necessarias: [
        ...(m.qtdPortasGiro > 0
          ? [`${m.qtdPortasGiro * m.dobradicasPorPorta}x Dobradiça ${m.tipoDobradica}`]
          : []),
        ...(m.qtdGavetas > 0
          ? [`${m.qtdGavetas}x Par Corrediça ${m.tipoCorredica}`]
          : []),
        ...(m.qtdPortasBasculantes > 0
          ? [`${m.qtdPortasBasculantes * 2}x Pistão a gás / Sistema basculante`]
          : []),
        ...m.ferragensExtras,
      ],
    })),
    lista_pecas_fabricacao: pieces.map((p) => {
      const sheetName =
        catalog.chapas.find((c) => c.id === p.materialId)?.nome || p.materialId;
      const bordasAtivas = [
        p.bordas.c1 ? 'C1' : null,
        p.bordas.c2 ? 'C2' : null,
        p.bordas.l1 ? 'L1' : null,
        p.bordas.l2 ? 'L2' : null,
      ]
        .filter(Boolean)
        .join(', ');

      return {
        identificacao: p.identificacao,
        quantidade: p.quantidade,
        comprimento_mm: p.comprimentoMm ?? 'PENDENTE',
        largura_mm: p.larguraMm ?? 'PENDENTE',
        espessura_mm: p.espessuraMm,
        material: sheetName,
        fita_borda_laterais: p.bordasDetalhadas
          ? bordasAtivas || 'Sem fita'
          : 'Estimativa provisória (30m/chapa)',
        area_total_m2: calculatePieceAreaM2(p),
      };
    }),
    lista_ferragens: hardwareRequirements.map((h) => ({
      nome: h.nome,
      especificacao: h.especificacao,
      quantidade: h.quantidade,
      unidade: h.unidade,
      custo_unitario: h.custoUnitario !== null ? h.custoUnitario : 'PENDENTE DE COTAÇÃO',
      subtotal: h.subtotal !== null ? h.subtotal : 'PENDENTE DE COTAÇÃO',
    })),
    alertas_tecnicos: alertas,
  };
}
