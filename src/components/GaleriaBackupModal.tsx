import { useCallback, useEffect, useState } from 'react';
import { X, Archive, Download, Trash2, Loader2, RefreshCw, PlusCircle } from 'lucide-react';
import { api } from '../services/api';
import { TipoGaleria } from '../types/galeria';
import { formatBytes } from '../utils/format';

interface BackupArquivo {
  nome: string;
  tamanho: number;
  dataCriacao: string;
}

interface BackupStatus {
  gerando: boolean;
  mensagem: string;
  arquivos: BackupArquivo[];
}

interface GaleriaBackupModalProps {
  open: boolean;
  tipo: TipoGaleria;
  idEmpresa: number;
  modoGeral: boolean;
  onClose: () => void;
}

export function GaleriaBackupModal({
  open,
  tipo,
  idEmpresa,
  modoGeral,
  onClose,
}: GaleriaBackupModalProps) {
  const [status, setStatus] = useState<BackupStatus>({
    gerando: false,
    mensagem: 'Carregando...',
    arquivos: [],
  });
  const [loading, setLoading] = useState(false);
  const [downloadingName, setDownloadingName] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get<BackupStatus>('/api/galeria/backup/listar');
      setStatus({
        gerando: Boolean(data?.gerando),
        mensagem: data?.mensagem || '',
        arquivos: Array.isArray(data?.arquivos) ? data.arquivos : [],
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) {
      carregar();
    }
  }, [open, carregar]);

  useEffect(() => {
    if (!open || !status.gerando) return;
    const timer = setInterval(async () => {
      try {
        const { data } = await api.get<BackupStatus>('/api/galeria/backup/listar');
        setStatus({
          gerando: Boolean(data?.gerando),
          mensagem: data?.mensagem || '',
          arquivos: Array.isArray(data?.arquivos) ? data.arquivos : [],
        });
      } catch {
        // ignora erro temporário
      }
    }, 2000);
    return () => clearInterval(timer);
  }, [open, status.gerando]);

  if (!open) return null;

  async function handleGerarNovo() {
    const empresaParam = modoGeral ? 0 : idEmpresa;
    const { data } = await api.post<BackupStatus>(`/api/galeria/${tipo}/backup/gerar`, null, {
      params: { idEmpresa: empresaParam },
    });
    setStatus({
      gerando: Boolean(data?.gerando),
      mensagem: data?.mensagem || '',
      arquivos: Array.isArray(data?.arquivos) ? data.arquivos : [],
    });
  }

  async function handleDownload(nome: string) {
    setDownloadingName(nome);
    try {
      const { data } = await api.get<Blob>(`/api/galeria/backup/download/${encodeURIComponent(nome)}`, {
        responseType: 'blob',
      });
      const url = URL.createObjectURL(data);
      const a = document.createElement('a');
      a.href = url;
      a.download = nome;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setDownloadingName(null);
    }
  }

  async function handleExcluir(nome: string) {
    const { data } = await api.delete<BackupStatus>(`/api/galeria/backup/${encodeURIComponent(nome)}`);
    setStatus({
      gerando: Boolean(data?.gerando),
      mensagem: data?.mensagem || '',
      arquivos: Array.isArray(data?.arquivos) ? data.arquivos : [],
    });
  }

  async function handleLimparTodos() {
    const { data } = await api.delete<BackupStatus>('/api/galeria/backup');
    setStatus({
      gerando: Boolean(data?.gerando),
      mensagem: data?.mensagem || '',
      arquivos: Array.isArray(data?.arquivos) ? data.arquivos : [],
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-4">
      <div className="w-full max-w-2xl rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800 bg-slate-950/60">
          <div className="flex items-center gap-2.5">
            <Archive className="h-5 w-5 text-indigo-400" />
            <div>
              <h2 className="text-sm sm:text-base font-bold text-white">Gerenciador de Backups (.zip)</h2>
              <p className="text-[11px] text-slate-400">
                Geração em segundo plano na pasta de backup (sem timeout)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Ações */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              disabled={status.gerando}
              onClick={handleGerarNovo}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 px-4 py-2 text-xs font-semibold text-white transition cursor-pointer"
            >
              {status.gerando ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <PlusCircle className="h-4 w-4" />
              )}
              Gerar Backup de {tipo === 'fotos' ? 'Fotos' : 'Anexos'} ({modoGeral ? 'Todas' : `Empresa #${idEmpresa}`})
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={carregar}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 px-3 py-2 text-xs font-medium text-slate-200 transition cursor-pointer"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                Atualizar
              </button>

              {status.arquivos.length > 0 && (
                <button
                  type="button"
                  disabled={status.gerando}
                  onClick={handleLimparTodos}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 disabled:opacity-40 px-3 py-2 text-xs font-medium text-rose-300 transition cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Limpar Todos
                </button>
              )}
            </div>
          </div>

          {/* Status de geração */}
          {status.gerando ? (
            <div className="flex items-center gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
              <Loader2 className="h-4 w-4 animate-spin shrink-0" />
              <span>{status.mensagem || 'Gerando arquivo .zip em segundo plano...'}</span>
            </div>
          ) : status.mensagem ? (
            <div className="rounded-xl border border-slate-800 bg-slate-950/50 px-4 py-2.5 text-xs text-slate-300">
              {status.mensagem}
            </div>
          ) : null}

          {/* Lista de arquivos prontos */}
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 overflow-hidden">
            {status.arquivos.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                Nenhum arquivo `.zip` disponível na pasta de backup. Clique em <strong>Gerar Backup</strong> acima.
              </div>
            ) : (
              <ul className="divide-y divide-slate-800/80 max-h-72 overflow-y-auto">
                {status.arquivos.map((arq) => (
                  <li
                    key={arq.nome}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-3 hover:bg-slate-900/60"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-mono font-medium text-slate-100 truncate">{arq.nome}</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {formatBytes(arq.tamanho)} • {arq.dataCriacao}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={downloadingName === arq.nome}
                        onClick={() => handleDownload(arq.nome)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 px-3 py-1.5 text-xs font-semibold text-white transition cursor-pointer"
                      >
                        {downloadingName === arq.nome ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Download className="h-3.5 w-3.5" />
                        )}
                        Baixar
                      </button>
                      <button
                        type="button"
                        onClick={() => handleExcluir(arq.nome)}
                        className="inline-flex items-center justify-center rounded-lg border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 p-1.5 text-rose-300 transition cursor-pointer"
                        title="Excluir backup"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
