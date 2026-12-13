import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Database,
  HardDrive,
  Search,
  Minimize2,
  FileDown,
  Trash2,
  RefreshCw,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { galeriaService } from '../services/galeriaService';
import { EmpresaOption } from '../services/empresaService';
import { GaleriaResumo, TipoGaleria, TipoGeracao } from '../types/galeria';
import { formatBytes } from '../utils/format';

interface GaleriaPanelProps {
  tipo: TipoGaleria;
  idEmpresa: number;
  modoGeral: boolean;
  empresas: EmpresaOption[];
}

const ITEMS_PER_PAGE = 20;

export function GaleriaPanel({ tipo, idEmpresa, modoGeral, empresas }: GaleriaPanelProps) {
  const [resumo, setResumo] = useState<GaleriaResumo>({
    numAnexo: 0,
    anexadoSize: 0,
    numArquivo: 0,
    galeriaSize: 0,
    listaAll: [],
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [page, setPage] = useState(1);

  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressLabel, setProgressLabel] = useState('');

  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const carregar = useCallback(async () => {
    if (!modoGeral && !idEmpresa) {
      setLoading(false);
      return;
    }
    if (modoGeral && empresas.length === 0) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setFeedback(null);
    try {
      const data = modoGeral
        ? await galeriaService.getListaGeral(tipo, empresas)
        : await galeriaService.getListaAll(
            tipo,
            idEmpresa,
            empresas.find((e) => e.id === idEmpresa)?.nome
          );
      setResumo(data);
      setSelectedIds(new Set());
      setPage(1);
    } catch {
      setFeedback({ type: 'error', text: 'Não foi possível carregar os registros da galeria.' });
    } finally {
      setLoading(false);
    }
  }, [tipo, idEmpresa, modoGeral, empresas]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return resumo.listaAll;
    return resumo.listaAll.filter((item) =>
      [item.id, item.clienteId, item.clienteCodigo, item.clienteNome, item.descricao, item.tipo, item.slug]
        .filter((v) => v !== null && v !== undefined)
        .some((v) => String(v).toLowerCase().includes(q))
    );
  }, [resumo.listaAll, search]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / ITEMS_PER_PAGE));
  const currentPage = Math.min(page, totalPages);
  const paginatedItems = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredItems.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredItems, currentPage]);

  const allFilteredSelected =
    filteredItems.length > 0 && filteredItems.every((item) => selectedIds.has(item.id));

  function toggleSelectAll() {
    if (allFilteredSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredItems.map((i) => i.id)));
    }
  }

  function toggleItem(id: number) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function executarLote(acao: TipoGeracao) {
    const itensSelecionados = resumo.listaAll.filter((item) => selectedIds.has(item.id));
    if (itensSelecionados.length === 0) return;

    const rotulos: Record<TipoGeracao, string> = {
      COMPRESSAO: 'Comprimindo',
      ARQUIVO: 'Gerando arquivos',
      LIMPEZA: 'Limpando',
    };

    setProcessing(true);
    setProgress(0);
    setProgressLabel(`${rotulos[acao]} (0/${itensSelecionados.length})...`);
    setFeedback(null);

    try {
      const payloadItens = itensSelecionados.map((item) => ({
        id: item.id,
        idEmpresa: item.empresaId ?? idEmpresa,
      }));

      let status = await galeriaService.iniciarLote(tipo, acao, payloadItens);
      setProgress(status.percentual);
      setProgressLabel(`${rotulos[acao]} (${status.concluidos}/${status.total})...`);

      while (!status.finalizado) {
        await new Promise((r) => setTimeout(r, 1200));
        status = await galeriaService.consultarLote(status.jobId);
        setProgress(status.percentual);
        setProgressLabel(`${rotulos[acao]} (${status.concluidos}/${status.total})...`);
      }

      setFeedback({
        type: status.erros > 0 ? 'error' : 'success',
        text: status.mensagem,
      });
      await carregar();
    } catch {
      setFeedback({ type: 'error', text: `Erro ao executar "${acao}". Tente novamente.` });
    } finally {
      setProcessing(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 flex items-center gap-4">
          <div className="h-12 w-12 rounded-xl bg-sky-500/15 border border-sky-400/20 flex items-center justify-center">
            <Database className="h-6 w-6 text-sky-400" />
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-slate-400">Em Banco (Anexado)</p>
            <p className="text-xl font-bold text-white mt-0.5">
              {resumo.numAnexo} <span className="text-sm font-normal text-slate-400">itens</span>
              <span className="mx-2 text-slate-700">|</span>
              <span className="text-sky-300">{formatBytes(resumo.anexadoSize)}</span>
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 flex items-center gap-4">
          <div className="h-12 w-12 rounded-xl bg-emerald-500/15 border border-emerald-400/20 flex items-center justify-center">
            <HardDrive className="h-6 w-6 text-emerald-400" />
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-slate-400">Em Disco (Galeria)</p>
            <p className="text-xl font-bold text-white mt-0.5">
              {resumo.numArquivo} <span className="text-sm font-normal text-slate-400">arquivos</span>
              <span className="mx-2 text-slate-700">|</span>
              <span className="text-emerald-300">{formatBytes(resumo.galeriaSize)}</span>
            </p>
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 flex flex-col lg:flex-row gap-3 lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {selectedIds.size > 0 && (
            <>
              <button
                type="button"
                disabled={processing}
                onClick={() => executarLote('COMPRESSAO')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 px-3.5 py-2 text-xs font-semibold text-white transition cursor-pointer"
              >
                <Minimize2 className="h-3.5 w-3.5" />
                Comprimir ({selectedIds.size})
              </button>

              <button
                type="button"
                disabled={processing}
                onClick={() => executarLote('ARQUIVO')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 px-3.5 py-2 text-xs font-semibold text-white transition cursor-pointer"
              >
                <FileDown className="h-3.5 w-3.5" />
                Gerar Arquivo
              </button>

              <button
                type="button"
                disabled={processing}
                onClick={() => executarLote('LIMPEZA')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-50 px-3.5 py-2 text-xs font-semibold text-white transition cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Limpar
              </button>
            </>
          )}

          <button
            type="button"
            disabled={loading || processing}
            onClick={carregar}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 px-3 py-2 text-xs font-medium text-slate-300 transition cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Atualizar
          </button>
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="h-4 w-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Filtrar por cliente, descrição, slug..."
            className="w-full rounded-xl border border-slate-700 bg-slate-950/70 pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Progress Bar */}
      {processing && (
        <div className="rounded-2xl border border-indigo-500/30 bg-indigo-500/10 p-4 space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-indigo-200">
            <span className="flex items-center gap-2">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              {progressLabel}
            </span>
            <span>{progress}%</span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-indigo-500 transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm ${
            feedback.type === 'success'
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
              : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertTriangle className="h-4 w-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Data List (Mobile Cards + Desktop Table) */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 overflow-hidden">
        {/* Mobile Cards */}
        <div className="md:hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800 bg-slate-950/60 text-xs text-slate-300">
            <label className="inline-flex items-center gap-2 cursor-pointer font-medium">
              <input
                type="checkbox"
                checked={allFilteredSelected}
                onChange={toggleSelectAll}
                className="rounded border-slate-600 bg-slate-800 text-indigo-500 cursor-pointer"
              />
              Selecionar todos ({filteredItems.length})
            </label>
          </div>

          {loading ? (
            <div className="px-4 py-10 text-center text-xs text-slate-400">
              <Loader2 className="h-5 w-5 animate-spin mx-auto mb-2 text-indigo-400" />
              Carregando registros...
            </div>
          ) : paginatedItems.length === 0 ? (
            <div className="px-4 py-10 text-center text-xs text-slate-500">
              Nenhum registro encontrado.
            </div>
          ) : (
            <div className="divide-y divide-slate-800/70">
              {paginatedItems.map((item) => (
                <label
                  key={item.id}
                  className={`flex items-start gap-3 p-4 cursor-pointer transition ${
                    selectedIds.has(item.id) ? 'bg-indigo-500/10' : 'hover:bg-slate-800/30'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={selectedIds.has(item.id)}
                    onChange={() => toggleItem(item.id)}
                    className="mt-0.5 rounded border-slate-600 bg-slate-800 text-indigo-500 cursor-pointer"
                  />
                  <div className="min-w-0 flex-1 space-y-1 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-100 truncate">
                        {item.clienteCodigo} - {item.clienteNome}
                      </span>
                      <span className="font-mono text-[11px] text-emerald-300 shrink-0">
                        {formatBytes(item.tamanho)}
                      </span>
                    </div>
                    <p className="text-slate-300 truncate">{item.descricao}</p>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                      <span className="font-mono">ID #{item.id}</span>
                      {item.tipo && (
                        <span className="rounded bg-slate-800 px-1.5 py-0.5 text-slate-300">
                          {item.tipo}
                        </span>
                      )}
                      {modoGeral && (
                        <span className="rounded bg-indigo-500/15 px-1.5 py-0.5 text-indigo-300">
                          {item.empresaNome || `Empresa #${item.empresaId}`}
                        </span>
                      )}
                    </div>
                    {item.slug && (
                      <p className="font-mono text-[10px] text-slate-500 truncate">{item.slug}</p>
                    )}
                  </div>
                </label>
              ))}
            </div>
          )}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/60 text-slate-400 uppercase tracking-wider border-b border-slate-800">
              <tr>
                <th className="px-4 py-3 w-10">
                  <input
                    type="checkbox"
                    checked={allFilteredSelected}
                    onChange={toggleSelectAll}
                    className="rounded border-slate-600 bg-slate-800 text-indigo-500 cursor-pointer"
                  />
                </th>
                <th className="px-4 py-3">ID</th>
                {modoGeral && <th className="px-4 py-3">Empresa</th>}
                <th className="px-4 py-3">Cliente</th>
                <th className="px-4 py-3">Tipo</th>
                <th className="px-4 py-3">Descrição</th>
                <th className="px-4 py-3">Slug</th>
                <th className="px-4 py-3 text-right">Tamanho</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-slate-400">
                    <Loader2 className="h-5 w-5 animate-spin mx-auto mb-2 text-indigo-400" />
                    Carregando registros...
                  </td>
                </tr>
              ) : paginatedItems.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-slate-500">
                    Nenhum registro encontrado.
                  </td>
                </tr>
              ) : (
                paginatedItems.map((item) => (
                  <tr
                    key={item.id}
                    className={`hover:bg-slate-800/40 transition ${
                      selectedIds.has(item.id) ? 'bg-indigo-500/10' : ''
                    }`}
                  >
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={selectedIds.has(item.id)}
                        onChange={() => toggleItem(item.id)}
                        className="rounded border-slate-600 bg-slate-800 text-indigo-500 cursor-pointer"
                      />
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-300">{item.id}</td>
                    {modoGeral && (
                      <td className="px-4 py-3 text-indigo-300 font-medium">
                        {item.empresaNome || `#${item.empresaId}`}
                      </td>
                    )}
                    <td className="px-4 py-3 text-slate-200 font-medium">
                      <span className="text-slate-500 mr-1">#{item.clienteId}</span>
                      {item.clienteCodigo} - {item.clienteNome}
                    </td>
                    <td className="px-4 py-3 text-slate-300">{item.tipo}</td>
                    <td className="px-4 py-3 text-slate-300">{item.descricao}</td>
                    <td className="px-4 py-3 font-mono text-slate-400">{item.slug}</td>
                    <td className="px-4 py-3 text-right font-mono text-slate-200">
                      {formatBytes(item.tamanho)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {filteredItems.length > ITEMS_PER_PAGE && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-slate-800 bg-slate-950/40 text-xs text-slate-400">
            <span>
              Mostrando {(currentPage - 1) * ITEMS_PER_PAGE + 1}–
              {Math.min(currentPage * ITEMS_PER_PAGE, filteredItems.length)} de {filteredItems.length}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="p-1.5 rounded-lg border border-slate-800 hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="px-2.5 text-slate-200 font-medium">
                {currentPage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="p-1.5 rounded-lg border border-slate-800 hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
