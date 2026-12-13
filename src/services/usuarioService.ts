import { api } from './api';

export interface UsuarioModel {
  id: number;
  username: string;
  nickname: string;
  password: string;
  idEmpresa: number;
  [key: string]: unknown;
}

export const usuarioService = {
  async buscarPorNome(idEmpresa: number, username: string): Promise<UsuarioModel[]> {
    const { data } = await api.get<UsuarioModel[]>(
      `/usuario/nome/${idEmpresa},${encodeURIComponent(username)}`
    );
    return Array.isArray(data) ? data : [];
  },

  async atualizar(usuario: UsuarioModel): Promise<UsuarioModel> {
    const { data } = await api.put<UsuarioModel>(`/usuario/${usuario.id}`, usuario);
    return data;
  },

  async getAvatar(idEmpresa: number, username: string): Promise<Blob | null> {
    try {
      const { data } = await api.get<Blob>(
        `/usuario/getavatar/${idEmpresa},${encodeURIComponent(username)}`,
        { responseType: 'blob' }
      );
      return data && data.size > 0 ? data : null;
    } catch {
      return null;
    }
  },

  async setAvatar(id: number, file: File): Promise<void> {
    const formData = new FormData();
    formData.append('file', file);
    await api.post(`/usuario/setavatar/${id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
};
