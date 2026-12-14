import { api } from './api';
import { authService } from './authService';
import { EmpresaOption } from './empresaService';
import { GaleriaResumo, TipoGaleria, TipoGeracao } from '../types/galeria';

interface GaleriaStatusResponse {
  id: number;
  concluido: boolean;
}

export interface GaleriaLoteStatus {
  jobId: string;
  total: number;
  concluidos: number;
  erros: number;
  percentual: number;
  finalizado: boolean;
  mensagem: string;
}

export const galeriaService = {
  async getListaAll(tipo: TipoGaleria, idEmpresa?: number, _empresaNome?: string): Promise<GaleriaResumo> {
    const empresa = idEmpresa ?? authService.getIdEmpresa();
    const { data } = await api.get<GaleriaResumo>(`/api/galeria/${tipo}/listar`, {
      params: { idEmpresa: empresa },
    });
    return {
      numAnexo: data?.numAnexo ?? 0,
      anexadoSize: data?.anexadoSize ?? 0,
      numArquivo: data?.numArquivo ?? 0,
      galeriaSize: data?.galeriaSize ?? 0,
      listaAll: Array.isArray(data?.listaAll) ? data.listaAll : [],
    };
  },

  async getListaGeral(tipo: TipoGaleria, _empresas: EmpresaOption[]): Promise<GaleriaResumo> {
    const { data } = await api.get<GaleriaResumo>(`/api/galeria/${tipo}/listar`, {
      params: { idEmpresa: 0 },
    });
    return {
      numAnexo: data?.numAnexo ?? 0,
      anexadoSize: data?.anexadoSize ?? 0,
      numArquivo: data?.numArquivo ?? 0,
      galeriaSize: data?.galeriaSize ?? 0,
      listaAll: Array.isArray(data?.listaAll) ? data.listaAll : [],
    };
  },

  async gerar(tipo: TipoGaleria, tipoGeracao: TipoGeracao, id: number, idEmpresa?: number): Promise<void> {
    const empresa = idEmpresa ?? authService.getIdEmpresa();
    await api.post(`/api/galeria/${tipo}/processar`, {
      id,
      idEmpresa: empresa,
      tipoGeracao,
    });
  },

  async iniciarLote(
    tipo: TipoGaleria,
    tipoGeracao: TipoGeracao,
    itens: Array<{ id: number; idEmpresa: number }>
  ): Promise<GaleriaLoteStatus> {
    const { data } = await api.post<GaleriaLoteStatus>(`/api/galeria/${tipo}/processar-lote`, {
      tipoGeracao,
      itens,
    });
    return data;
  },

  async consultarLote(jobId: string): Promise<GaleriaLoteStatus> {
    const { data } = await api.get<GaleriaLoteStatus>(`/api/galeria/lote/${encodeURIComponent(jobId)}`);
    return data;
  },

  async isVerificaProcessamento(tipo: TipoGaleria, id: number): Promise<boolean> {
    const { data } = await api.get<GaleriaStatusResponse>(`/api/galeria/${tipo}/status/${id}`);
    return Boolean(data?.concluido);
  },

  async gerarBackup(tipo: TipoGaleria): Promise<Blob> {
    const { data } = await api.get<Blob>(`/api/galeria/${tipo}/backup`, {
      responseType: 'blob',
      timeout: 0,
    });
    return data;
  },
};
