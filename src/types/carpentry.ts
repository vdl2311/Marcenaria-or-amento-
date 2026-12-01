export type BudgetStatus = 'PRELIMINAR' | 'VALIDADO' | 'PRONTO PARA PRODUÇÃO';

export type EdgeTapeCategory = 'branca' | 'amadeirada' | 'outra' | 'nenhuma';

export type HingeType = 'reta' | 'curva' | 'supercurva';

export type SlideType = 'telescopica' | 'oculta' | 'outro';

export interface Supplier {
  id: string;
  nome: string;
  categoria: string;
  contato: string;
  observacoes: string;
}

export interface SheetMaterial {
  id: string;
  nome: string;
  categoria: 'branco_15mm' | 'amadeirado_18mm' | 'fundo_6mm' | 'mdf_9mm' | 'outro';
  espessuraMm: number;
  comprimentoMm: number;
  larguraMm: number;
  custoChapa: number | null; // null = custo a cadastrar / pendente de cotação
  fornecedorId: string;
  fitaPadrao: EdgeTapeCategory;
  permiteGirarPadrao: boolean;
}

export interface EdgeTapeMaterial {
  id: string;
  nome: string;
  categoria: 'branca' | 'amadeirada' | 'outra';
  metrosPorRolo: number;
  custoRolo: number | null;
  fornecedorId: string;
}

export interface HardwareItemCatalog {
  id: string;
  chave: string;
  nome: string;
  unidade: string;
  categoria: 'dobradica' | 'corredica' | 'puxador' | 'parafuso' | 'suporte' | 'acessorio';
  custoUnitario: number | null; // null = pendente de cotação
  fornecedorId: string;
  observacao?: string;
}

export interface MaterialCatalog {
  chapas: SheetMaterial[];
  fitas: EdgeTapeMaterial[];
  ferragens: HardwareItemCatalog[];
  fornecedores: Supplier[];
  margemPerdaPercent: number; // 18% inicial
  espessuraSerraMm: number; // 4 mm padrão
  estimativaFitaPorChapaMetros: number; // 30 m inicial quando não houver detalhamento
}

export interface BriefingInterpretation {
  resumoProjeto: string;
  tipoAmbiente: string;
  dimensoesAmbiente: string;
  quantidadeParedes: string;
  dimensoesMoveis: string;
  quantidadeModulos: string;
  portasGiro: string;
  portasBasculantes: string;
  gavetas: string;
  prateleiras: string;
  nichos: string;
  paineis: string;
  divisorias: string;
  rodapes: string;
  tampos: string;
  acabamentos: string;
  tipoMdfPorComponente: string;
  medidasPrincipais: string;
  pendencias: string[];
  contradicoes: string[];
  perguntasEsclarecimento: string[];
  alertasTecnicos: string[];
}

export interface FurnitureModule {
  id: string;
  nome: string;
  larguraMm: number | null;
  alturaMm: number | null;
  profundidadeMm: number | null;
  espessuraMdfMm: number;
  materialExternoId: string;
  materialInternoId: string;
  materialFundoId: string;
  qtdPortasGiro: number;
  tipoDobradica: HingeType;
  dobradicasPorPorta: number;
  qtdPortasBasculantes: number;
  qtdGavetas: number;
  tipoCorredica: SlideType;
  profundidadeGavetaMm: number | null;
  comprimentoCorredicaMm: number | null;
  qtdPrateleiras: number;
  qtdDivisorias: number;
  tipoFundo: string;
  tipoAbertura: string;
  puxadoresQtd: number;
  ferragensExtras: string[];
  observacoes: string;
}

export interface PieceEdges {
  c1: boolean; // Comprimento 1
  c2: boolean; // Comprimento 2
  l1: boolean; // Largura 1
  l2: boolean; // Largura 2
}

export interface ManufacturingPiece {
  id: string;
  codigo: string;
  moduloId: string;
  moduloNome: string;
  identificacao: string;
  quantidade: number;
  comprimentoMm: number | null;
  larguraMm: number | null;
  espessuraMm: number;
  materialId: string;
  categoriaFita: EdgeTapeCategory;
  bordas: PieceEdges;
  bordasDetalhadas: boolean; // false => usa estimativa provisória de 30m/chapa se sem detalhamento global
  permiteGirar: boolean;
  sentidoVeio: 'livre' | 'comprimento' | 'largura';
}

export interface HardwareRequirement {
  id: string;
  chave: string;
  nome: string;
  especificacao: string;
  quantidade: number;
  unidade: string;
  custoUnitario: number | null;
  subtotal: number | null;
  pendenteCotacao: boolean;
  alerta?: string;
}

export interface MaterialAreaSummary {
  materialId: string;
  materialNome: string;
  espessuraMm: number;
  areaChapaM2: number;
  qtdPecas: number;
  areaLiquidaM2: number;
  areaComPerdaM2: number;
  chapasEstimadasArea: number;
  chapasPlanoCorte: number;
  custoChapa: number | null;
  custoTotalMdf: number | null;
  pendenteCotacao: boolean;
}

export interface EdgeTapeSummary {
  metrosBranca: number;
  metrosAmadeirada: number;
  metrosOutras: number;
  metragemTotal: number;
  rolosNecessarios: number;
  custoTotal: number | null;
  usandoEstimativaProvisoria: boolean;
  detalhesPorTipo: {
    categoria: 'branca' | 'amadeirada' | 'outra';
    nome: string;
    metros: number;
    rolos: number;
    custoPorMetro: number | null;
    custoTotal: number | null;
  }[];
}

export interface PlacedPiece {
  pieceId: string;
  codigo: string;
  identificacao: string;
  moduloNome: string;
  xMm: number;
  yMm: number;
  widthMm: number;
  heightMm: number;
  rotated: boolean;
  grainLocked: boolean;
}

export interface SheetOffcut {
  xMm: number;
  yMm: number;
  widthMm: number;
  heightMm: number;
  areaM2: number;
}

export interface CutSheetLayout {
  sheetIndex: number;
  materialId: string;
  materialNome: string;
  espessuraMm: number;
  sheetLengthMm: number;
  sheetWidthMm: number;
  placedPieces: PlacedPiece[];
  offcuts: SheetOffcut[];
  usedAreaM2: number;
  offcutAreaM2: number;
  utilizationPercent: number;
}

export interface MaterialCuttingPlan {
  materialId: string;
  materialNome: string;
  espessuraMm: number;
  chapasEstimadasPorArea: number;
  chapasCalculadasPorCorte: number;
  areaChapasTotalM2: number;
  areaAproveitadaM2: number;
  areaRetalhosM2: number;
  percentualAproveitamento: number;
  perdaEstimadaPercent: number;
  sheets: CutSheetLayout[];
  unplacedPieces: { identificacao: string; motivo: string }[];
}

export interface CuttingPlanSummary {
  metodo: string;
  espessuraSerraMm: number;
  respeitaVeio: boolean;
  chapasEstimadasPorAreaTotal: number;
  chapasCalculadasPorCorteTotal: number;
  areaAproveitadaTotalM2: number;
  areaRetalhosTotalM2: number;
  percentualAproveitamentoGeral: number;
  perdaEstimadaGeralPercent: number;
  porMaterial: MaterialCuttingPlan[];
  observacoes: string[];
}

export interface AdditionalCosts {
  maoDeObra: number;
  transporte: number;
  montagem: number;
  impostos: number;
  despesasOperacionais: number;
  terceirizacoes: number;
}

export interface FinancialSummary {
  custoMdf: number;
  custoFitas: number;
  custoDobradicas: number;
  custoCorredicas: number;
  custoOutrosMateriais: number;
  custoTotalMateriais: number;
  custoMaoDeObra: number;
  custosAdicionais: number;
  custoTotalProducao: number;
  markup: number;
  precoSugeridoVenda: number;
  margemContribuicaoEstimada: number;
  margemContribuicaoPercent: number;
  lucroBrutoEstimado: number;
  itensPendentesCotacao: string[];
}

export interface ValidationCheck {
  id: number;
  pergunta: string;
  status: 'aprovado' | 'atencao' | 'pendente';
  detalhe: string;
}

export interface FinalOutputJson {
  resumo_projeto: string;
  status_orcamento: BudgetStatus;
  medidas_principais: string;
  pendencias: string[];
  quantitativo_materiais: {
    chapas_mdf_branco_15mm: number;
    chapas_mdf_amadeirado_18mm: number;
    chapas_mdf_6mm: number;
    metros_fita_branca: number;
    metros_fita_amadeirada: number;
    total_dobradicas: number;
    total_corredicas: number;
    total_puxadores: number;
  };
  plano_de_corte: {
    metodo: string;
    chapas_estimadas_por_area: number;
    chapas_calculadas_por_corte: number;
    percentual_aproveitamento: number;
    observacoes: string[];
  };
  financeiro: {
    custo_mdf: number;
    custo_fitas: number;
    custo_dobradicas: number;
    custo_corredicas: number;
    custo_outros_materiais: number;
    custo_total_materiais: number;
    custo_mao_de_obra: number;
    custos_adicionais: number;
    custo_total_producao: number;
    markup: number;
    preco_sugerido_venda: number;
    lucro_bruto_estimado: number;
  };
  lista_modulos_identificados: {
    nome: string;
    largura_mm: number | string;
    altura_mm: number | string;
    profundidade_mm: number | string;
    espessura_mdf_mm: number;
    material_externo: string;
    material_interno: string;
    portas_giro: number;
    portas_basculantes: number;
    gavetas: number;
    prateleiras: number;
    divisorias: number;
    tipo_fundo: string;
    tipo_abertura: string;
    ferragens_necessarias: string[];
  }[];
  lista_pecas_fabricacao: {
    identificacao: string;
    quantidade: number;
    comprimento_mm: number | string;
    largura_mm: number | string;
    espessura_mm: number;
    material: string;
    fita_borda_laterais: string;
    area_total_m2: number;
  }[];
  lista_ferragens: {
    nome: string;
    especificacao: string;
    quantidade: number;
    unidade: string;
    custo_unitario: number | string;
    subtotal: number | string;
  }[];
  alertas_tecnicos: string[];
}
