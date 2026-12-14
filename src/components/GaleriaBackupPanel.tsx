import { useCallback, useEffect, useState } from 'react';
import { Archive, Download, Trash2, Loader2, RefreshCw, PlusCircle } from 'lucide-react';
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

interface GaleriaBackupPanelProps {
  idEmpresa: number;
  modoGeral: boolean;
}

export function GaleriaBackupPanel({ idEmpresa, modoGeral }: GaleriaBackupPanelProps) {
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
    carregar();
  }, [carregar]);

  useEffect(() => {
    if (!status.gerando) return;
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
  }, [status.gerando]);

  async function handleGerarNovo(tipo: TipoGaleria) {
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
      const { data } = await api.post<{ ticket: string }>(`/api/galeria/backup/ticket/${encodeURIComponent(nome)}`);
      const base = (api.defaults.baseURL || '').replace(/\/$/, '');
      const url = `${base}/api/galeria/backup/download-ticket/${encodeURIComponent(data.ticket)}`;
      const a = document.createElement('a');
      a.href = url;
      a.download = nome;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (err) {
      console.error('Erro ao iniciar download do backup:', err);
      alert('Não foi possível iniciar o download do backup.');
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

  const escopoTexto = modoGeral ? 'Todas as Empresas' : `Empresa #${idEmpresa}`;
  const gerandoFotos = status.gerando && status.mensagem.toLowerCase().includes('fotos');
  const gerandoAnexos = status.gerando && status.mensagem.toLowerCase().includes('anexos');

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 flex flex-col lg:flex-row gap-3 lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={status.gerando}
            onClick={() => handleGerarNovo('fotos')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 px-3.5 py-2 text-xs font-semibold text-white transition cursor-pointer"
          >
            {gerandoFotos ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <PlusCircle className="h-3.5 w-3.5" />}
            Gerar Backup Fotos ({escopoTexto})
          </button>

          <button
            type="button"
            disabled={status.gerando}
            onClick={() => handleGerarNovo('anexos')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-50 px-3.5 py-2 text-xs font-semibold text-white transition cursor-pointer"
          >
            {gerandoAnexos ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <PlusCircle className="h-3.5 w-3.5" />}
            Gerar Backup Anexos ({escopoTexto})
          </button>
        </div>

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
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 px-4 py-2.5 text-xs text-slate-300">
          {status.mensagem}
        </div>
      ) : null}

      {/* Lista de arquivos prontos */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 overflow-hidden">
        <div className="flex items-center gap-2 px-5 py-3.5 border-b border-slate-800 bg-slate-950/50">
          <Archive className="h-4 w-4 text-indigo-400" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
            Arquivos disponíveis para download ({status.arquivos.length})
          </h3>
        </div>

        {status.arquivos.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500">
            Nenhum arquivo `.zip` gerado na pasta de backup. Clique em um dos botões acima para gerar em segundo plano.
          </div>
        ) : (
          <ul className="divide-y divide-slate-800/80">
            {status.arquivos.map((arq) => (
              <li
                key={arq.nome}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5 hover:bg-slate-800/30 transition"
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
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 px-3.5 py-1.5 text-xs font-semibold text-white transition cursor-pointer"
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
  );
}
