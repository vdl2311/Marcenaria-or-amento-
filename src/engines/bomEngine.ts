import {
  EdgeTapeSummary,
  FurnitureModule,
  HardwareRequirement,
  ManufacturingPiece,
  MaterialAreaSummary,
  MaterialCatalog,
  MaterialCuttingPlan,
} from '../types/carpentry';

export function round2(val: number): number {
  return Math.round((val + Number.EPSILON) * 100) / 100;
}

export function round4(val: number): number {
  return Math.round((val + Number.EPSILON) * 10000) / 10000;
}

export function calculatePieceAreaM2(piece: ManufacturingPiece): number {
  if (!piece.comprimentoMm || !piece.larguraMm || piece.quantidade <= 0) return 0;
  const compM = piece.comprimentoMm / 1000;
  const largM = piece.larguraMm / 1000;
  return round4(compM * largM * piece.quantidade);
}

export function generatePiecesFromModules(
  modules: FurnitureModule[],
  catalog: MaterialCatalog
): { pieces: ManufacturingPiece[]; warnings: string[] } {
  const pieces: ManufacturingPiece[] = [];
  const warnings: string[] = [];
  let seq = 1;

  for (const mod of modules) {
    if (!mod.larguraMm || !mod.alturaMm || !mod.profundidadeMm) {
      warnings.push(
        `Módulo "${mod.nome}" possui dimensões PENDENTES (L: ${mod.larguraMm ?? 'PENDENTE'}, A: ${mod.alturaMm ?? 'PENDENTE'}, P: ${mod.profundidadeMm ?? 'PENDENTE'}). Peças não geradas automaticamente.`
      );
      continue;
    }

    const L = mod.larguraMm;
    const A = mod.alturaMm;
    const P = mod.profundidadeMm;
    const esp = mod.espessuraMdfMm || 15;

    const extSheet =
      catalog.chapas.find((c) => c.id === mod.materialExternoId) || catalog.chapas[0];
    const intSheet =
      catalog.chapas.find((c) => c.id === mod.materialInternoId) || catalog.chapas[0];
    const backSheet =
      catalog.chapas.find((c) => c.id === mod.materialFundoId) ||
      catalog.chapas.find((c) => c.categoria === 'fundo_6mm') ||
      intSheet;

    const prefix = `M${modules.indexOf(mod) + 1}`;
    const nextCode = () => `${prefix}-P${String(seq++).padStart(2, '0')}`;

    const internalWidth = Math.max(100, L - 2 * esp);
    const internalHeight = Math.max(100, A - 2 * esp);
    const shelfDepth = Math.max(80, P - 20);

    // 1. Laterais (2x)
    pieces.push({
      id: crypto.randomUUID(),
      codigo: nextCode(),
      moduloId: mod.id,
      moduloNome: mod.nome,
      identificacao: `Lateral (${mod.nome})`,
      quantidade: 2,
      comprimentoMm: A,
      larguraMm: P,
      espessuraMm: intSheet.espessuraMm,
      materialId: intSheet.id,
      categoriaFita: intSheet.fitaPadrao,
      bordas: { c1: true, c2: false, l1: false, l2: false }, // Apenas borda frontal visível
      bordasDetalhadas: true,
      permiteGirar: intSheet.permiteGirarPadrao,
      sentidoVeio: intSheet.permiteGirarPadrao ? 'livre' : 'comprimento',
    });

    // 2. Base e Topo (2x)
    pieces.push({
      id: crypto.randomUUID(),
      codigo: nextCode(),
      moduloId: mod.id,
      moduloNome: mod.nome,
      identificacao: `Base / Tampo estrutural (${mod.nome})`,
      quantidade: 2,
      comprimentoMm: internalWidth,
      larguraMm: P,
      espessuraMm: intSheet.espessuraMm,
      materialId: intSheet.id,
      categoriaFita: intSheet.fitaPadrao,
      bordas: { c1: true, c2: false, l1: false, l2: false },
      bordasDetalhadas: true,
      permiteGirar: intSheet.permiteGirarPadrao,
      sentidoVeio: intSheet.permiteGirarPadrao ? 'livre' : 'comprimento',
    });

    // 3. Fundo (se aplicável)
    if (mod.tipoFundo && !mod.tipoFundo.toLowerCase().includes('sem fundo')) {
      pieces.push({
        id: crypto.randomUUID(),
        codigo: nextCode(),
        moduloId: mod.id,
        moduloNome: mod.nome,
        identificacao: `Fundo (${mod.nome})`,
        quantidade: 1,
        comprimentoMm: A - 10,
        larguraMm: L - 10,
        espessuraMm: backSheet.espessuraMm,
        materialId: backSheet.id,
        categoriaFita: 'nenhuma',
        bordas: { c1: false, c2: false, l1: false, l2: false },
        bordasDetalhadas: true,
        permiteGirar: backSheet.permiteGirarPadrao,
        sentidoVeio: 'livre',
      });
    }

    // 4. Prateleiras
    if (mod.qtdPrateleiras > 0) {
      const spanWidth =
        mod.qtdDivisorias > 0
          ? Math.max(100, Math.floor((internalWidth - mod.qtdDivisorias * esp) / (mod.qtdDivisorias + 1)))
          : internalWidth;
      pieces.push({
        id: crypto.randomUUID(),
        codigo: nextCode(),
        moduloId: mod.id,
        moduloNome: mod.nome,
        identificacao: `Prateleira interna (${mod.nome})`,
        quantidade: mod.qtdPrateleiras,
        comprimentoMm: spanWidth,
        larguraMm: shelfDepth,
        espessuraMm: intSheet.espessuraMm,
        materialId: intSheet.id,
        categoriaFita: intSheet.fitaPadrao,
        bordas: { c1: true, c2: false, l1: false, l2: false },
        bordasDetalhadas: true,
        permiteGirar: intSheet.permiteGirarPadrao,
        sentidoVeio: intSheet.permiteGirarPadrao ? 'livre' : 'comprimento',
      });
    }

    // 5. Divisórias
    if (mod.qtdDivisorias > 0) {
      pieces.push({
        id: crypto.randomUUID(),
        codigo: nextCode(),
        moduloId: mod.id,
        moduloNome: mod.nome,
        identificacao: `Divisória vertical (${mod.nome})`,
        quantidade: mod.qtdDivisorias,
        comprimentoMm: internalHeight,
        larguraMm: shelfDepth,
        espessuraMm: intSheet.espessuraMm,
        materialId: intSheet.id,
        categoriaFita: intSheet.fitaPadrao,
        bordas: { c1: true, c2: false, l1: false, l2: false },
        bordasDetalhadas: true,
        permiteGirar: intSheet.permiteGirarPadrao,
        sentidoVeio: intSheet.permiteGirarPadrao ? 'livre' : 'comprimento',
      });
    }

    // 6. Portas de giro
    if (mod.qtdPortasGiro > 0) {
      const doorWidth = Math.max(100, Math.floor(L / mod.qtdPortasGiro) - 3);
      const doorHeight = Math.max(100, A - 4);
      pieces.push({
        id: crypto.randomUUID(),
        codigo: nextCode(),
        moduloId: mod.id,
        moduloNome: mod.nome,
        identificacao: `Porta de giro (${mod.nome})`,
        quantidade: mod.qtdPortasGiro,
        comprimentoMm: doorHeight,
        larguraMm: doorWidth,
        espessuraMm: extSheet.espessuraMm,
        materialId: extSheet.id,
        categoriaFita: extSheet.fitaPadrao,
        bordas: { c1: true, c2: true, l1: true, l2: true }, // 4 bordas visíveis
        bordasDetalhadas: true,
        permiteGirar: extSheet.permiteGirarPadrao,
        sentidoVeio: extSheet.permiteGirarPadrao ? 'livre' : 'comprimento',
      });
    }

    // 7. Portas basculantes
    if (mod.qtdPortasBasculantes > 0) {
      const bascHeight = Math.max(100, Math.floor(A / mod.qtdPortasBasculantes) - 3);
      const bascWidth = Math.max(100, L - 4);
      pieces.push({
        id: crypto.randomUUID(),
        codigo: nextCode(),
        moduloId: mod.id,
        moduloNome: mod.nome,
        identificacao: `Porta basculante (${mod.nome})`,
        quantidade: mod.qtdPortasBasculantes,
        comprimentoMm: bascWidth,
        larguraMm: bascHeight,
        espessuraMm: extSheet.espessuraMm,
        materialId: extSheet.id,
        categoriaFita: extSheet.fitaPadrao,
        bordas: { c1: true, c2: true, l1: true, l2: true },
        bordasDetalhadas: true,
        permiteGirar: extSheet.permiteGirarPadrao,
        sentidoVeio: extSheet.permiteGirarPadrao ? 'livre' : 'comprimento',
      });
    }

    // 8. Gavetas (Frentes + Caixa de gaveta)
    if (mod.qtdGavetas > 0) {
      const frenteAltura = Math.max(100, Math.min(240, Math.floor((A * 0.6) / mod.qtdGavetas)));
      const frenteLargura = Math.max(120, L - 4);
      const gavetaProf = mod.profundidadeGavetaMm || Math.max(250, P - 50);

      pieces.push({
        id: crypto.randomUUID(),
        codigo: nextCode(),
        moduloId: mod.id,
        moduloNome: mod.nome,
        identificacao: `Frente de gaveta (${mod.nome})`,
        quantidade: mod.qtdGavetas,
        comprimentoMm: frenteLargura,
        larguraMm: frenteAltura,
        espessuraMm: extSheet.espessuraMm,
        materialId: extSheet.id,
        categoriaFita: extSheet.fitaPadrao,
        bordas: { c1: true, c2: true, l1: true, l2: true },
        bordasDetalhadas: true,
        permiteGirar: extSheet.permiteGirarPadrao,
        sentidoVeio: extSheet.permiteGirarPadrao ? 'livre' : 'comprimento',
      });

      const caixaAltura = Math.max(80, frenteAltura - 40);
      pieces.push({
        id: crypto.randomUUID(),
        codigo: nextCode(),
        moduloId: mod.id,
        moduloNome: mod.nome,
        identificacao: `Lateral caixa gaveta (${mod.nome})`,
        quantidade: mod.qtdGavetas * 2,
        comprimentoMm: gavetaProf,
        larguraMm: caixaAltura,
        espessuraMm: intSheet.espessuraMm,
        materialId: intSheet.id,
        categoriaFita: intSheet.fitaPadrao,
        bordas: { c1: true, c2: false, l1: false, l2: false },
        bordasDetalhadas: true,
        permiteGirar: intSheet.permiteGirarPadrao,
        sentidoVeio: 'livre',
      });

      const caixaLarguraInterna = Math.max(100, internalWidth - 26 - 2 * intSheet.espessuraMm);
      pieces.push({
        id: crypto.randomUUID(),
        codigo: nextCode(),
        moduloId: mod.id,
        moduloNome: mod.nome,
        identificacao: `Traseira/Contra-frente gaveta (${mod.nome})`,
        quantidade: mod.qtdGavetas * 2,
        comprimentoMm: caixaLarguraInterna,
        larguraMm: caixaAltura,
        espessuraMm: intSheet.espessuraMm,
        materialId: intSheet.id,
        categoriaFita: intSheet.fitaPadrao,
        bordas: { c1: true, c2: false, l1: false, l2: false },
        bordasDetalhadas: true,
        permiteGirar: intSheet.permiteGirarPadrao,
        sentidoVeio: 'livre',
      });

      pieces.push({
        id: crypto.randomUUID(),
        codigo: nextCode(),
        moduloId: mod.id,
        moduloNome: mod.nome,
        identificacao: `Fundo de gaveta (${mod.nome})`,
        quantidade: mod.qtdGavetas,
        comprimentoMm: gavetaProf,
        larguraMm: Math.max(100, internalWidth - 26),
        espessuraMm: backSheet.espessuraMm,
        materialId: backSheet.id,
        categoriaFita: 'nenhuma',
        bordas: { c1: false, c2: false, l1: false, l2: false },
        bordasDetalhadas: true,
        permiteGirar: backSheet.permiteGirarPadrao,
        sentidoVeio: 'livre',
      });
    }
  }

  return { pieces, warnings };
}

export function calculateMaterialAreaSummaries(
  pieces: ManufacturingPiece[],
  catalog: MaterialCatalog,
  cuttingPlans: MaterialCuttingPlan[]
): MaterialAreaSummary[] {
  const groups = new Map<string, ManufacturingPiece[]>();

  for (const p of pieces) {
    const existing = groups.get(p.materialId) || [];
    existing.push(p);
    groups.set(p.materialId, existing);
  }

  const summaries: MaterialAreaSummary[] = [];
  const lossFactor = 1 + catalog.margemPerdaPercent / 100;

  for (const [materialId, matPieces] of groups.entries()) {
    const sheet = catalog.chapas.find((c) => c.id === materialId);
    const materialNome = sheet ? sheet.nome : `Material ${materialId}`;
    const espessuraMm = sheet ? sheet.espessuraMm : matPieces[0]?.espessuraMm || 15;
    const areaChapaM2 = sheet
      ? round4((sheet.comprimentoMm / 1000) * (sheet.larguraMm / 1000))
      : 5.0875;

    let areaLiquida = 0;
    let qtdPecas = 0;
    for (const p of matPieces) {
      areaLiquida += calculatePieceAreaM2(p);
      qtdPecas += p.quantidade;
    }

    areaLiquida = round4(areaLiquida);
    const areaComPerda = round4(areaLiquida * lossFactor);
    const chapasEstimadasArea = areaComPerda > 0 ? Math.ceil(areaComPerda / areaChapaM2) : 0;

    const cutPlan = cuttingPlans.find((cp) => cp.materialId === materialId);
    const chapasPlanoCorte = cutPlan ? cutPlan.chapasCalculadasPorCorte : chapasEstimadasArea;

    const chapasParaCusto = cutPlan ? chapasPlanoCorte : chapasEstimadasArea;
    const custoChapa = sheet ? sheet.custoChapa : null;
    const custoTotalMdf =
      custoChapa !== null ? round2(chapasParaCusto * custoChapa) : null;

    summaries.push({
      materialId,
      materialNome,
      espessuraMm,
      areaChapaM2,
      qtdPecas,
      areaLiquidaM2: areaLiquida,
      areaComPerdaM2: areaComPerda,
      chapasEstimadasArea,
      chapasPlanoCorte,
      custoChapa,
      custoTotalMdf,
      pendenteCotacao: custoChapa === null,
    });
  }

  return summaries;
}

export function calculateEdgeTapeSummary(
  pieces: ManufacturingPiece[],
  materialSummaries: MaterialAreaSummary[],
  catalog: MaterialCatalog
): EdgeTapeSummary {
  const hasAnyDetailed = pieces.some((p) => p.bordasDetalhadas);
  const usingEstimativaProvisoria = pieces.length > 0 && !hasAnyDetailed;

  const totalsByCategory: Record<'branca' | 'amadeirada' | 'outra', number> = {
    branca: 0,
    amadeirada: 0,
    outra: 0,
  };

  if (usingEstimativaProvisoria) {
    // Estimativa provisória de 30m por chapa quando não houver detalhamento das bordas
    for (const mat of materialSummaries) {
      const sheet = catalog.chapas.find((c) => c.id === mat.materialId);
      const cat = sheet?.fitaPadrao;
      if (cat && cat !== 'nenhuma') {
        const chapas = mat.chapasPlanoCorte > 0 ? mat.chapasPlanoCorte : mat.chapasEstimadasArea;
        totalsByCategory[cat] += chapas * catalog.estimativaFitaPorChapaMetros;
      }
    }
  } else {
    for (const piece of pieces) {
      if (piece.categoriaFita === 'nenhuma') continue;
      if (!piece.comprimentoMm || !piece.larguraMm || piece.quantidade <= 0) continue;

      let metrosPeca = 0;
      if (piece.bordasDetalhadas) {
        const compM = piece.comprimentoMm / 1000;
        const largM = piece.larguraMm / 1000;
        if (piece.bordas.c1) metrosPeca += compM;
        if (piece.bordas.c2) metrosPeca += compM;
        if (piece.bordas.l1) metrosPeca += largM;
        if (piece.bordas.l2) metrosPeca += largM;
        totalsByCategory[piece.categoriaFita] += metrosPeca * piece.quantidade;
      }
    }
  }

  const metrosBranca = round2(totalsByCategory.branca);
  const metrosAmadeirada = round2(totalsByCategory.amadeirada);
  const metrosOutras = round2(totalsByCategory.outra);
  const metragemTotal = round2(metrosBranca + metrosAmadeirada + metrosOutras);

  const detalhesPorTipo: EdgeTapeSummary['detalhesPorTipo'] = [];
  let rolosNecessarios = 0;
  let custoTotal = 0;
  let hasNullCost = false;

  (['branca', 'amadeirada', 'outra'] as const).forEach((cat) => {
    const metros = round2(totalsByCategory[cat]);
    if (metros <= 0) return;

    const tape = catalog.fitas.find((f) => f.categoria === cat);
    const metrosPorRolo = tape?.metrosPorRolo || 50;
    const rolos = Math.ceil(metros / metrosPorRolo);
    const custoPorMetro =
      tape && tape.custoRolo !== null && metrosPorRolo > 0
        ? round2(tape.custoRolo / metrosPorRolo)
        : null;
    const custoSub = custoPorMetro !== null ? round2(metros * custoPorMetro) : null;

    rolosNecessarios += rolos;
    if (custoSub !== null) {
      custoTotal += custoSub;
    } else {
      hasNullCost = true;
    }

    detalhesPorTipo.push({
      categoria: cat,
      nome: tape?.nome || `Fita ${cat}`,
      metros,
      rolos,
      custoPorMetro,
      custoTotal: custoSub,
    });
  });

  return {
    metrosBranca,
    metrosAmadeirada,
    metrosOutras,
    metragemTotal,
    rolosNecessarios,
    custoTotal: hasNullCost && custoTotal === 0 ? null : round2(custoTotal),
    usandoEstimativaProvisoria: usingEstimativaProvisoria,
    detalhesPorTipo,
  };
}

export function calculateHardwareRequirements(
  modules: FurnitureModule[],
  catalog: MaterialCatalog
): HardwareRequirement[] {
  const reqs: HardwareRequirement[] = [];
  const hwMap = new Map(catalog.ferragens.map((h) => [h.chave, h]));

  // 1. Dobradiças por tipo (reta, curva, supercurva)
  const hingeGroups: Record<string, number> = {};
  const hingeWarnings: string[] = [];

  for (const mod of modules) {
    if (mod.qtdPortasGiro > 0) {
      const perDoor = mod.dobradicasPorPorta || 2;
      if (mod.alturaMm && mod.alturaMm > 1400 && perDoor < 3) {
        hingeWarnings.push(
          `Módulo "${mod.nome}": porta com ${mod.alturaMm}mm de altura utilizando apenas ${perDoor} dobradiças; recomenda-se revisar para 3+ unidades.`
        );
      }
      const key = mod.tipoDobradica || 'reta';
      hingeGroups[key] = (hingeGroups[key] || 0) + mod.qtdPortasGiro * perDoor;
    }
  }

  const baseHinge = hwMap.get('dobradica');
  Object.entries(hingeGroups).forEach(([tipo, qty]) => {
    if (qty <= 0) return;
    const unit = baseHinge?.custoUnitario ?? null;
    reqs.push({
      id: `req-dobradica-${tipo}`,
      chave: 'dobradica',
      nome: baseHinge?.nome || 'Dobradiça com amortecedor',
      especificacao: `Modelo ${tipo.charAt(0).toUpperCase() + tipo.slice(1)}`,
      quantidade: qty,
      unidade: baseHinge?.unidade || 'un',
      custoUnitario: unit,
      subtotal: unit !== null ? round2(qty * unit) : null,
      pendenteCotacao: unit === null,
      alerta: hingeWarnings.length > 0 ? hingeWarnings.join(' ') : undefined,
    });
  });

  // 2. Corrediças por modelo e comprimento (conferir profundidade da gaveta)
  const slideGroups = new Map<string, { qty: number; tipo: string; comp: number | null; alertas: string[] }>();

  for (const mod of modules) {
    if (mod.qtdGavetas > 0) {
      const tipo = mod.tipoCorredica || 'telescopica';
      const comp = mod.comprimentoCorredicaMm || null;
      const prof = mod.profundidadeGavetaMm || (mod.profundidadeMm ? mod.profundidadeMm - 50 : null);
      const alertas: string[] = [];

      if (comp && mod.profundidadeMm && comp > mod.profundidadeMm - 20) {
        alertas.push(
          `Módulo "${mod.nome}": corrediça ${comp}mm pode ser incompatível com profundidade do módulo (${mod.profundidadeMm}mm).`
        );
      } else if (!comp && prof) {
        alertas.push(
          `Módulo "${mod.nome}": comprimento da corrediça não especificado para profundidade útil estimada de ${prof}mm.`
        );
      }

      const groupKey = `${tipo}-${comp ?? 'padrao'}`;
      const existing = slideGroups.get(groupKey) || {
        qty: 0,
        tipo,
        comp,
        alertas: [],
      };
      existing.qty += mod.qtdGavetas;
      existing.alertas.push(...alertas);
      slideGroups.set(groupKey, existing);
    }
  }

  const baseSlide = hwMap.get('corredica');
  slideGroups.forEach((grp, key) => {
    const unit = grp.tipo === 'telescopica' ? baseSlide?.custoUnitario ?? null : null;
    reqs.push({
      id: `req-corredica-${key}`,
      chave: 'corredica',
      nome:
        grp.tipo === 'telescopica'
          ? baseSlide?.nome || 'Par de corrediças telescópicas'
          : `Par de corrediças (${grp.tipo})`,
      especificacao: grp.comp ? `${grp.comp} mm` : 'Comprimento a confirmar',
      quantidade: grp.qty,
      unidade: 'par',
      custoUnitario: unit,
      subtotal: unit !== null ? round2(grp.qty * unit) : null,
      pendenteCotacao: unit === null,
      alerta: grp.alertas.length > 0 ? grp.alertas.join(' ') : undefined,
    });
  });

  // 3. Portas basculantes -> pistões a gás / sistema basculante
  const totalBasculantes = modules.reduce((acc, m) => acc + (m.qtdPortasBasculantes || 0), 0);
  if (totalBasculantes > 0) {
    const pistao = hwMap.get('pistao_gas');
    const qty = totalBasculantes * 2; // 2 pistões por porta basculante como padrão técnico
    const unit = pistao?.custoUnitario ?? null;
    reqs.push({
      id: 'req-pistao-gas',
      chave: 'pistao_gas',
      nome: pistao?.nome || 'Pistão a gás / Sistema basculante',
      especificacao: `${totalBasculantes} porta(s) basculante(s) (2 un/porta)`,
      quantidade: qty,
      unidade: pistao?.unidade || 'un',
      custoUnitario: unit,
      subtotal: unit !== null ? round2(qty * unit) : null,
      pendenteCotacao: unit === null,
    });
  }

  // 4. Puxadores
  const totalPuxadores = modules.reduce((acc, m) => acc + (m.puxadoresQtd || 0), 0);
  if (totalPuxadores > 0) {
    const puxador = hwMap.get('puxador');
    const unit = puxador?.custoUnitario ?? null;
    reqs.push({
      id: 'req-puxador',
      chave: 'puxador',
      nome: puxador?.nome || 'Puxadores',
      especificacao: 'Conforme módulos',
      quantidade: totalPuxadores,
      unidade: puxador?.unidade || 'un',
      custoUnitario: unit,
      subtotal: unit !== null ? round2(totalPuxadores * unit) : null,
      pendenteCotacao: unit === null,
    });
  }

  // 5. Suportes de prateleiras (4 por prateleira)
  const totalPrateleiras = modules.reduce((acc, m) => acc + (m.qtdPrateleiras || 0), 0);
  if (totalPrateleiras > 0) {
    const sup = hwMap.get('suporte_prateleira');
    const qty = totalPrateleiras * 4;
    const unit = sup?.custoUnitario ?? null;
    reqs.push({
      id: 'req-suporte-prat',
      chave: 'suporte_prateleira',
      nome: sup?.nome || 'Suportes de prateleiras',
      especificacao: `4 suportes × ${totalPrateleiras} prateleira(s)`,
      quantidade: qty,
      unidade: sup?.unidade || 'un',
      custoUnitario: unit,
      subtotal: unit !== null ? round2(qty * unit) : null,
      pendenteCotacao: unit === null,
    });
  }

  // 6. Outros acessórios listados nos módulos
  const extraCounts = new Map<string, number>();
  for (const mod of modules) {
    for (const extra of mod.ferragensExtras || []) {
      const clean = extra.trim();
      if (!clean) continue;
      extraCounts.set(clean, (extraCounts.get(clean) || 0) + 1);
    }
  }

  extraCounts.forEach((qty, label) => {
    const matched = catalog.ferragens.find(
      (f) =>
        f.nome.toLowerCase().includes(label.toLowerCase()) ||
        label.toLowerCase().includes(f.chave.replace('_', ' '))
    );
    const unit = matched?.custoUnitario ?? null;
    reqs.push({
      id: `req-extra-${label}`,
      chave: matched?.chave || 'acessorio_extra',
      nome: matched?.nome || label,
      especificacao: matched ? label : 'Acessório especificado no briefing',
      quantidade: qty,
      unidade: matched?.unidade || 'un',
      custoUnitario: unit,
      subtotal: unit !== null ? round2(qty * unit) : null,
      pendenteCotacao: unit === null,
    });
  });

  return reqs;
}
