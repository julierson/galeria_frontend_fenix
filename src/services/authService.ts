import axios from 'axios';
import { api, clearSession, getBasicAuthHeader, STORAGE_KEYS } from './api';
import { TokenResponse, UsuarioDTO } from '../types/galeria';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080';

function hasMasterRole(accessToken: string): boolean {
  try {
    const parts = accessToken.split('.');
    if (parts.length < 2) return false;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const payload = JSON.parse(atob(base64)) as { authorities?: string[] };
    const authorities = Array.isArray(payload.authorities) ? payload.authorities : [];
    return authorities.some((role) => role === 'ROLE_MASTER' || role === 'MASTER');
  } catch {
    return false;
  }
}

export const authService = {
  async login(username: string, password: string): Promise<UsuarioDTO> {
    const params = new URLSearchParams();
    params.append('username', username);
    params.append('password', password);
    params.append('grant_type', 'password');

    const { data: tokenData } = await axios.post<TokenResponse>(`${API_URL}/oauth/token`, params, {
      headers: {
        Authorization: getBasicAuthHeader(),
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    });

    if (!hasMasterRole(tokenData.access_token)) {
      clearSession();
      throw new Error('ACCESS_DENIED_NOT_MASTER');
    }

    sessionStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, tokenData.access_token);
    if (tokenData.refresh_token) {
      sessionStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, tokenData.refresh_token);
    }

    const { data: usuario } = await api.get<UsuarioDTO>(`/usuario/dados/${encodeURIComponent(username)}`);
    sessionStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(usuario));
    if (usuario.idEmpresa) {
      sessionStorage.setItem(STORAGE_KEYS.EMPRESA_ID, String(usuario.idEmpresa));
    }
    if (usuario.nomeEmpresa) {
      sessionStorage.setItem(STORAGE_KEYS.EMPRESA_NOME, usuario.nomeEmpresa);
    }

    return usuario;
  },

  logout(): void {
    clearSession();
  },

  isAuthenticated(): boolean {
    return Boolean(sessionStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN));
  },

  getUser(): UsuarioDTO | null {
    const raw = sessionStorage.getItem(STORAGE_KEYS.USER);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as UsuarioDTO;
    } catch {
      return null;
    }
  },

  getIdEmpresa(): number {
    const raw = sessionStorage.getItem(STORAGE_KEYS.EMPRESA_ID);
    return raw ? Number(raw) : 0;
  },

  setEmpresa(id: number, nome?: string): void {
    sessionStorage.setItem(STORAGE_KEYS.EMPRESA_ID, String(id));
    if (nome) {
      sessionStorage.setItem(STORAGE_KEYS.EMPRESA_NOME, nome);
    }
  },

  getEmpresaNome(): string {
    return sessionStorage.getItem(STORAGE_KEYS.EMPRESA_NOME) || '';
  },
};
