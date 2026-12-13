import { api } from './api';

export interface EmpresaOption {
  id: number;
  nome: string;
  sisEmpresaId?: number | null;
  sisEmpresaNome?: string | null;
}

export interface SisEmpresaOption {
  id: number;
  nome: string;
}

export const empresaService = {
  async listarParaUsuario(_usuarioId?: number): Promise<EmpresaOption[]> {
    const { data } = await api.get<EmpresaOption[]>('/api/galeria/empresas');
    return Array.isArray(data) ? data.filter((e) => Boolean(e && e.id)) : [];
  },
};
