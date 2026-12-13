export type TipoGaleria = 'fotos' | 'anexos';
export type TipoGeracao = 'COMPRESSAO' | 'ARQUIVO' | 'LIMPEZA';

export interface TokenResponse {
  access_token: string;
  token_type: string;
  refresh_token: string;
  expires_in: number;
  scope: string;
}

export interface UsuarioDTO {
  id: number;
  username: string;
  nickname: string;
  idEmpresa: number;
  nomeEmpresa?: string;
  master?: boolean;
  perfil?: {
    nome?: string;
    master?: boolean;
  };
}

export interface GaleriaItem {
  id: number;
  clienteId: number;
  clienteCodigo: number;
  clienteNome: string;
  descricao: string;
  tipo: string;
  tamanho: number;
  slug: string;
  comprimido?: boolean;
  empresaId?: number;
  empresaNome?: string;
}

export interface GaleriaResumo {
  numAnexo: number;
  anexadoSize: number;
  numArquivo: number;
  galeriaSize: number;
  listaAll: GaleriaItem[];
}
