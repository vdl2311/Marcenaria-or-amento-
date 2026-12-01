import {
  CutSheetLayout,
  CuttingPlanSummary,
  ManufacturingPiece,
  MaterialAreaSummary,
  MaterialCatalog,
  MaterialCuttingPlan,
  PlacedPiece,
  SheetOffcut,
} from '../types/carpentry';
import { round2, round4 } from './bomEngine';

interface ExpandedPiece {
  pieceId: string;
  codigo: string;
  identificacao: string;
  moduloNome: string;
  lengthMm: number;
  widthMm: number;
  permiteGirar: boolean;
}

interface ShelfState {
  yMm: number;
  heightMm: number;
  usedWidthMm: number;
}

interface SheetState {
  sheetIndex: number;
  sheetLengthMm: number;
  sheetWidthMm: number;
  shelves: ShelfState[];
  placedPieces: PlacedPiece[];
}

function tryPlaceOnSheet(
  sheet: SheetState,
  piece: ExpandedPiece,
  kerfMm: number
): boolean {
  const candidates: { w: number; h: number; rotated: boolean }[] = [
    { w: piece.lengthMm, h: piece.widthMm, rotated: false },
  ];

  if (piece.permiteGirar && piece.lengthMm !== piece.widthMm) {
    candidates.push({ w: piece.widthMm, h: piece.lengthMm, rotated: true });
  }

  // 1. Tentar encaixar em uma prateleira (guilhotina horizontal) existente
  for (const shelf of sheet.shelves) {
    for (const cand of candidates) {
      const neededW = shelf.usedWidthMm === 0 ? cand.w : cand.w + kerfMm;
      if (
        cand.h <= shelf.heightMm &&
        shelf.usedWidthMm + neededW <= sheet.sheetLengthMm
      ) {
        const xMm = shelf.usedWidthMm === 0 ? 0 : shelf.usedWidthMm + kerfMm;
        sheet.placedPieces.push({
          pieceId: piece.pieceId,
          codigo: piece.codigo,
          identificacao: piece.identificacao,
          moduloNome: piece.moduloNome,
          xMm,
          yMm: shelf.yMm,
          widthMm: cand.w,
          heightMm: cand.h,
          rotated: cand.rotated,
          grainLocked: !piece.permiteGirar,
        });
        shelf.usedWidthMm = xMm + cand.w;
        return true;
      }
    }
  }

  // 2. Abrir nova faixa guilhotina horizontal
  const usedY =
    sheet.shelves.length === 0
      ? 0
      : sheet.shelves[sheet.shelves.length - 1].yMm +
        sheet.shelves[sheet.shelves.length - 1].heightMm +
        kerfMm;

  // Escolhe orientação que minimiza altura da faixa (se girar for permitido)
  const validCands = candidates.filter(
    (c) => c.w <= sheet.sheetLengthMm && usedY + c.h <= sheet.sheetWidthMm
  );

  if (validCands.length === 0) return false;

  validCands.sort((a, b) => a.h - b.h);
  const chosen = validCands[0];

  sheet.shelves.push({
    yMm: usedY,
    heightMm: chosen.h,
    usedWidthMm: chosen.w,
  });

  sheet.placedPieces.push({
    pieceId: piece.pieceId,
    codigo: piece.codigo,
    identificacao: piece.identificacao,
    moduloNome: piece.moduloNome,
    xMm: 0,
    yMm: usedY,
    widthMm: chosen.w,
    heightMm: chosen.h,
    rotated: chosen.rotated,
    grainLocked: !piece.permiteGirar,
  });

  return true;
}

function extractUsableOffcuts(sheet: SheetState, kerfMm: number): SheetOffcut[] {
  const offcuts: SheetOffcut[] = [];

  // Sobra à direita de cada faixa guilhotina (mínimo 150x150 mm para ser considerada retalho aproveitável)
  for (const shelf of sheet.shelves) {
    const remW = sheet.sheetLengthMm - shelf.usedWidthMm - kerfMm;
    if (remW >= 150 && shelf.heightMm >= 150) {
      offcuts.push({
        xMm: shelf.usedWidthMm + kerfMm,
        yMm: shelf.yMm,
        widthMm: remW,
        heightMm: shelf.heightMm,
        areaM2: round4((remW / 1000) * (shelf.heightMm / 1000)),
      });
    }
  }

  // Sobra inferior da chapa inteira
  if (sheet.shelves.length > 0) {
    const last = sheet.shelves[sheet.shelves.length - 1];
    const usedBottom = last.yMm + last.heightMm + kerfMm;
    const remH = sheet.sheetWidthMm - usedBottom;
    if (remH >= 150 && sheet.sheetLengthMm >= 150) {
      offcuts.push({
        xMm: 0,
        yMm: usedBottom,
        widthMm: sheet.sheetLengthMm,
        heightMm: remH,
        areaM2: round4((sheet.sheetLengthMm / 1000) * (remH / 1000)),
      });
    }
  }

  return offcuts;
}

export function runCuttingOptimization2D(
  pieces: ManufacturingPiece[],
  catalog: MaterialCatalog,
  areaSummaries: MaterialAreaSummary[]
): CuttingPlanSummary {
  const kerfMm = Math.max(0, catalog.espessuraSerraMm || 4);
  const groups = new Map<string, ManufacturingPiece[]>();

  for (const p of pieces) {
    const list = groups.get(p.materialId) || [];
    list.push(p);
    groups.set(p.materialId, list);
  }

  const porMaterial: MaterialCuttingPlan[] = [];
  const observacoes: string[] = [
    `Algoritmo heurístico Guilhotina 2D (Shelf Next/First-Fit Decreasing) considerando espessura de serra de ${kerfMm} mm. Resultados representam uma heurística prática de corte e não garantia matemática de ótimo global.`,
  ];

  let anyGrainLocked = false;

  for (const [materialId, matPieces] of groups.entries()) {
    const sheetDef = catalog.chapas.find((c) => c.id === materialId);
    const sheetLengthMm = sheetDef?.comprimentoMm || 2750;
    const sheetWidthMm = sheetDef?.larguraMm || 1850;
    const sheetAreaM2 = round4((sheetLengthMm / 1000) * (sheetWidthMm / 1000));
    const materialNome = sheetDef?.nome || `Material ${materialId}`;
    const espessuraMm = sheetDef?.espessuraMm || matPieces[0]?.espessuraMm || 15;

    const expanded: ExpandedPiece[] = [];
    const unplacedPieces: { identificacao: string; motivo: string }[] = [];

    for (const p of matPieces) {
      if (!p.comprimentoMm || !p.larguraMm || p.comprimentoMm <= 0 || p.larguraMm <= 0) {
        unplacedPieces.push({
          identificacao: p.identificacao,
          motivo: 'Dimensões pendentes ou inválidas.',
        });
        continue;
      }

      if (!p.permiteGirar) anyGrainLocked = true;

      const fitsNormal =
        p.comprimentoMm <= sheetLengthMm && p.larguraMm <= sheetWidthMm;
      const fitsRotated =
        p.permiteGirar &&
        p.larguraMm <= sheetLengthMm &&
        p.comprimentoMm <= sheetWidthMm;

      if (!fitsNormal && !fitsRotated) {
        unplacedPieces.push({
          identificacao: `${p.identificacao} (${p.comprimentoMm}×${p.larguraMm} mm)`,
          motivo: `Excede as dimensões físicas da chapa (${sheetLengthMm}×${sheetWidthMm} mm)${!p.permiteGirar ? ' com sentido do veio travado' : ''}.`,
        });
        continue;
      }

      for (let i = 0; i < p.quantidade; i++) {
        expanded.push({
          pieceId: p.id,
          codigo: p.quantidade > 1 ? `${p.codigo}.${i + 1}` : p.codigo,
          identificacao: p.identificacao,
          moduloNome: p.moduloNome,
          lengthMm: p.comprimentoMm,
          widthMm: p.larguraMm,
          permiteGirar: p.permiteGirar,
        });
      }
    }

    // Ordenação decrescente por maior lado / área para melhorar aproveitamento guilhotina
    expanded.sort((a, b) => {
      const areaDiff = b.lengthMm * b.widthMm - a.lengthMm * a.widthMm;
      if (areaDiff !== 0) return areaDiff;
      return Math.max(b.lengthMm, b.widthMm) - Math.max(a.lengthMm, a.widthMm);
    });

    const sheetStates: SheetState[] = [];

    for (const ep of expanded) {
      let placed = false;
      for (const sh of sheetStates) {
        if (tryPlaceOnSheet(sh, ep, kerfMm)) {
          placed = true;
          break;
        }
      }
      if (!placed) {
        const newSheet: SheetState = {
          sheetIndex: sheetStates.length + 1,
          sheetLengthMm,
          sheetWidthMm,
          shelves: [],
          placedPieces: [],
        };
        if (tryPlaceOnSheet(newSheet, ep, kerfMm)) {
          sheetStates.push(newSheet);
        } else {
          unplacedPieces.push({
            identificacao: ep.identificacao,
            motivo: 'Não coube na chapa respeitando restrições de corte e veio.',
          });
        }
      }
    }

    const sheets: CutSheetLayout[] = sheetStates.map((sh) => {
      const usedAreaM2 = round4(
        sh.placedPieces.reduce(
          (acc, pp) => acc + (pp.widthMm / 1000) * (pp.heightMm / 1000),
          0
        )
      );
      const offcuts = extractUsableOffcuts(sh, kerfMm);
      const offcutAreaM2 = round4(
        offcuts.reduce((acc, oc) => acc + oc.areaM2, 0)
      );
      const utilizationPercent =
        sheetAreaM2 > 0 ? round2((usedAreaM2 / sheetAreaM2) * 100) : 0;

      return {
        sheetIndex: sh.sheetIndex,
        materialId,
        materialNome,
        espessuraMm,
        sheetLengthMm,
        sheetWidthMm,
        placedPieces: sh.placedPieces,
        offcuts,
        usedAreaM2,
        offcutAreaM2,
        utilizationPercent,
      };
    });

    const areaChapasTotalM2 = round4(sheets.length * sheetAreaM2);
    const areaAproveitadaM2 = round4(
      sheets.reduce((acc, s) => acc + s.usedAreaM2, 0)
    );
    const areaRetalhosM2 = round4(
      sheets.reduce((acc, s) => acc + s.offcutAreaM2, 0)
    );
    const percentualAproveitamento =
      areaChapasTotalM2 > 0
        ? round2((areaAproveitadaM2 / areaChapasTotalM2) * 100)
        : 0;
    const perdaEstimadaPercent =
      areaChapasTotalM2 > 0 ? round2(100 - percentualAproveitamento) : 0;

    const areaSummary = areaSummaries.find((a) => a.materialId === materialId);
    const chapasEstimadasPorArea = areaSummary?.chapasEstimadasArea || 0;

    if (unplacedPieces.length > 0) {
      observacoes.push(
        `${materialNome}: ${unplacedPieces.length} peça(s) não puderam ser alocadas no plano de corte.`
      );
    }

    porMaterial.push({
      materialId,
      materialNome,
      espessuraMm,
      chapasEstimadasPorArea,
      chapasCalculadasPorCorte: sheets.length,
      areaChapasTotalM2,
      areaAproveitadaM2,
      areaRetalhosM2,
      percentualAproveitamento,
      perdaEstimadaPercent,
      sheets,
      unplacedPieces,
    });
  }

  const chapasEstimadasPorAreaTotal = porMaterial.reduce(
    (acc, m) => acc + m.chapasEstimadasPorArea,
    0
  );
  const chapasCalculadasPorCorteTotal = porMaterial.reduce(
    (acc, m) => acc + m.chapasCalculadasPorCorte,
    0
  );
  const areaChapasGeral = porMaterial.reduce((acc, m) => acc + m.areaChapasTotalM2, 0);
  const areaAproveitadaTotalM2 = round4(
    porMaterial.reduce((acc, m) => acc + m.areaAproveitadaM2, 0)
  );
  const areaRetalhosTotalM2 = round4(
    porMaterial.reduce((acc, m) => acc + m.areaRetalhosM2, 0)
  );
  const percentualAproveitamentoGeral =
    areaChapasGeral > 0
      ? round2((areaAproveitadaTotalM2 / areaChapasGeral) * 100)
      : 0;
  const perdaEstimadaGeralPercent =
    areaChapasGeral > 0 ? round2(100 - percentualAproveitamentoGeral) : 0;

  if (anyGrainLocked) {
    observacoes.push(
      'Restrições de sentido do veio aplicadas: peças com veio travado não foram rotacionadas.'
    );
  }

  return {
    metodo: 'Guilhotina 2D Heurística (Faixas Horizontais)',
    espessuraSerraMm: kerfMm,
    respeitaVeio: anyGrainLocked,
    chapasEstimadasPorAreaTotal,
    chapasCalculadasPorCorteTotal,
    areaAproveitadaTotalM2,
    areaRetalhosTotalM2,
    percentualAproveitamentoGeral,
    perdaEstimadaGeralPercent,
    porMaterial,
    observacoes,
  };
}
