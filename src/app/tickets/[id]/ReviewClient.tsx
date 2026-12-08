'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

// ------------------------------------------------------------------ tipos
export interface Sugerencia {
  producto: string;
  marca: string;
  formato: string;
  categoria: string;
  confianza: number;
  motivo: string;
}

export interface LineaConSugerencia {
  id: string;
  orden: number;
  texto_original: string;
  norm: string;
  precio: number;
  precio_ref: number | null;
  cant: number | null;
  kg: number | null;
  eurkg: number | null;
  fmt: string | null;
  estado: 'auto' | 'sugerida' | 'confirmada' | 'sin_identificar' | 'descartada';
  motivo_descarte: string | null;
  alias_id: string | null;
  producto_id: string | null;
  sugerencia: Sugerencia | null;
  productoNombre: string | null;
}

export interface TicketRow {
  id: string;
  cadena: string | null;
  fecha: string | null;
  total: number | null;
  cuadra: boolean | null;
  avisos: string[];
  estado: 'procesando' | 'revision' | 'confirmado' | 'error';
  imagen_path: string;
}

// ------------------------------------------------------------------ helpers
function fmtFecha(fecha: string | null) {
  if (!fecha) return null;
  const [y, m, d] = fecha.split('-');
  return `${d}/${m}/${y}`;
}

function fmtEuros(n: number) {
  return n.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' });
}

function nombreLinea(l: LineaConSugerencia): string | null {
  return l.productoNombre ?? l.sugerencia?.producto ?? null;
}

// ------------------------------------------------------------------ subcomponentes

function LineaItem({
  linea,
  onConfirmar,
  onRechazar,
  onEliminar,
}: {
  linea: LineaConSugerencia;
  onConfirmar: (id: string) => void;
  onRechazar: (id: string, correccion: string) => void;
  onEliminar: (id: string) => void;
}) {
  const [corrigiendo, setCorrigiendo] = useState(false);
  const [texto, setTexto] = useState('');
  const nombre = nombreLinea(linea);

  if (linea.estado === 'descartada') return null;

  function handleEnviarCorreccion() {
    onRechazar(linea.id, texto.trim());
    setCorrigiendo(false);
    setTexto('');
  }

  return (
    <li className="flex gap-3 py-3 border-b border-tq-line last:border-0">
      {/* Indicador de estado */}
      <div className="mt-0.5 shrink-0">
        {linea.estado === 'auto' || linea.estado === 'confirmada' ? (
          <span aria-label="Identificado" className="flex h-5 w-5 items-center justify-center rounded-full bg-tq-mint-soft">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} className="h-3 w-3 text-tq-mint-text">
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </span>
        ) : linea.estado === 'sugerida' ? (
          <span aria-label="Por confirmar" className="flex h-5 w-5 items-center justify-center rounded-full bg-amber-100">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} className="h-3 w-3 text-amber-500">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126z" />
            </svg>
          </span>
        ) : (
          <span aria-label="Sin identificar" className="flex h-5 w-5 items-center justify-center rounded-full bg-tq-chip">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-3 w-3 text-tq-ink2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9.879 7.519c1.171-1.025 3.071-1.025 4.242 0 1.172 1.025 1.172 2.687 0 3.712-.203.179-.43.326-.67.442-.745.361-1.45.999-1.45 1.827v.75M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9 5.25h.008v.008H12v-.008z" />
            </svg>
          </span>
        )}
      </div>

      {/* Contenido */}
      <div className="flex-1 min-w-0">
        {nombre ? (
          <>
            <p className="text-sm text-tq-ink leading-snug">{nombre}</p>
            <p className="text-xs text-tq-ink2 mt-0.5 truncate">{linea.texto_original}</p>
          </>
        ) : (
          <p className="text-sm text-tq-ink2 leading-snug">{linea.texto_original}</p>
        )}

          {/* Acciones según estado */}
        {!corrigiendo && linea.estado === 'sugerida' && nombre && (
          <div className="flex gap-2 mt-1.5">
            <button
              onClick={() => onConfirmar(linea.id)}
              className="rounded-md border border-tq-line bg-tq-mint-soft px-2 py-0.5 text-xs font-medium text-tq-mint-text hover:opacity-80 transition-opacity"
            >
              Confirmar
            </button>
            <button
              onClick={() => setCorrigiendo(true)}
              className="rounded-md border border-tq-line px-2 py-0.5 text-xs font-medium text-tq-ink2 hover:text-tq-ink transition-colors"
            >
              No es correcto
            </button>
          </div>
        )}

        {!corrigiendo && (linea.estado === 'auto' || linea.estado === 'confirmada') && (
          <button
            onClick={() => setCorrigiendo(true)}
            className="mt-1 text-xs text-tq-ink2 hover:text-tq-ink transition-colors underline-offset-2 hover:underline"
          >
            No es correcto
          </button>
        )}

        {!corrigiendo && linea.estado === 'sin_identificar' && (
          <button
            onClick={() => setCorrigiendo(true)}
            className="mt-1.5 rounded-md border border-tq-line px-2 py-0.5 text-xs font-medium text-tq-ink2 hover:text-tq-ink transition-colors"
          >
            ¿Qué es este producto?
          </button>
        )}

        {/* Input de corrección */}
        {corrigiendo && (
          <div className="mt-2 space-y-1.5">
            <input
              autoFocus
              type="text"
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && texto.trim()) handleEnviarCorreccion();
                if (e.key === 'Escape') { setCorrigiendo(false); setTexto(''); }
              }}
              placeholder="Escribe el nombre correcto del producto"
              className="w-full rounded-md border border-tq-line bg-tq-card px-2.5 py-1.5 text-xs text-tq-ink placeholder:text-tq-ink2 focus:border-tq-mint focus:outline-none focus:ring-1 focus:ring-tq-mint"
            />
            <div className="flex gap-2">
              <button
                onClick={handleEnviarCorreccion}
                disabled={!texto.trim()}
                className="rounded-md border border-tq-line bg-tq-mint-soft px-2 py-0.5 text-xs font-medium text-tq-mint-text hover:opacity-80 transition-opacity disabled:opacity-40"
              >
                Enviar
              </button>
              <button
                onClick={() => { setCorrigiendo(false); setTexto(''); }}
                className="rounded-md border border-tq-line px-2 py-0.5 text-xs font-medium text-tq-ink2 hover:text-tq-ink transition-colors"
              >
                Cancelar
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Precio + eliminar */}
      <div className="shrink-0 flex flex-col items-end gap-1.5">
        <span className="font-mono text-sm font-medium text-tq-ink">
          {fmtEuros(linea.precio)}
        </span>
        {linea.kg != null && linea.eurkg != null && (
          <p className="text-xs text-tq-ink2">
            {linea.kg.toLocaleString('es-ES', { minimumFractionDigits: 3 })} kg
          </p>
        )}
        {!corrigiendo && (
          <button
            onClick={() => onEliminar(linea.id)}
            aria-label="Eliminar línea"
            className="w-6 h-6 flex items-center justify-center rounded-md text-tq-ink2 hover:text-tq-coral-text hover:bg-tq-coral-soft transition-colors"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-3.5 w-3.5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>
    </li>
  );
}

// ------------------------------------------------------------------ ReviewClient
export default function ReviewClient({
  ticket,
  lineas: initialLineas,
}: {
  ticket: TicketRow;
  lineas: LineaConSugerencia[];
}) {
  const router = useRouter();
  const [lineas, setLineas] = useState<LineaConSugerencia[]>(initialLineas);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');
  const [confirmandoBorrar, setConfirmandoBorrar] = useState(false);
  const [borrando, setBorrando] = useState(false);

  // Sync lineas state once background processing delivers real data via router.refresh()
  const lineasSynced = useRef(initialLineas.length > 0);
  useEffect(() => {
    if (!lineasSynced.current && initialLineas.length > 0) {
      lineasSynced.current = true;
      setLineas(initialLineas);
    }
  }, [initialLineas]);

  useEffect(() => {
    if (ticket.estado !== 'procesando') return;
    const id = setInterval(() => router.refresh(), 2000);
    return () => clearInterval(id);
  }, [ticket.estado, router]);

  // ---------------------------------------------------------------- estados especiales
  if (ticket.estado === 'procesando') {
    return (
      <main className="min-h-screen bg-tq-bg font-jakarta">
        <div className="sticky top-0 z-10 border-b border-tq-line bg-tq-bg/90 backdrop-blur-sm px-4 py-3">
          <div className="max-w-lg mx-auto flex items-center gap-3">
            <Link href="/tickets" className="text-tq-ink2 hover:text-tq-ink transition-colors" aria-label="Volver a mis tickets">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="h-5 w-5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
              </svg>
            </Link>
            <p className="font-medium text-tq-ink text-sm">{ticket.cadena ?? 'Ticket'}</p>
          </div>
        </div>
        <div role="status" className="flex flex-col items-center justify-center py-24 px-4 text-center">
          <svg aria-hidden="true" className="h-8 w-8 animate-spin text-tq-mint mb-4" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          <p className="text-sm font-medium text-tq-ink">Analizando ticket…</p>
          <p className="text-xs text-tq-ink2 mt-1">Puedes cerrar esta pantalla, el análisis continuará.</p>
        </div>
      </main>
    );
  }

  if (ticket.estado === 'error') {
    return (
      <main className="min-h-screen bg-tq-bg font-jakarta">
        <div className="sticky top-0 z-10 border-b border-tq-line bg-tq-bg/90 backdrop-blur-sm px-4 py-3">
          <div className="max-w-lg mx-auto flex items-center gap-3">
            <Link href="/tickets" className="text-tq-ink2 hover:text-tq-ink transition-colors" aria-label="Volver a mis tickets">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="h-5 w-5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
              </svg>
            </Link>
            <p className="font-medium text-tq-ink text-sm">{ticket.cadena ?? 'Ticket'}</p>
          </div>
        </div>
        <div className="max-w-lg mx-auto px-4 py-10">
          <div role="alert" className="rounded-[20px] bg-tq-coral-soft p-6 text-center">
            <p className="text-sm font-medium text-tq-coral-text mb-1">Error al procesar el ticket</p>
            <p className="text-xs text-tq-ink2 mb-4">
              No se pudo analizar la imagen. Intenta subir de nuevo con una foto más clara.
            </p>
            <Link
              href="/escanear"
              className="inline-flex h-11 px-5 rounded-[14px] bg-tq-mint items-center justify-center text-sm font-bold text-tq-mint-ink no-underline transition-transform active:scale-[0.97]"
            >
              Subir de nuevo
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const yaConfirmado = ticket.estado === 'confirmado';
  const lineasVisibles = lineas.filter((l) => l.estado !== 'descartada');

  async function eliminarLinea(id: string) {
    const original = lineas.find((l) => l.id === id);
    setLineas((prev) => prev.map((l) => (l.id === id ? { ...l, estado: 'descartada' as const } : l)));
    try {
      const res = await fetch(`/api/ticket-lineas/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accion: 'eliminar' }),
      });
      if (!res.ok) throw new Error();
    } catch {
      if (original) setLineas((prev) => prev.map((l) => (l.id === id ? original : l)));
    }
  }

  async function actualizarLinea(id: string, accion: 'confirmar' | 'rechazar', correccion?: string) {
    const nuevoEstado = accion === 'confirmar' ? 'confirmada' : 'sin_identificar';
    setLineas((prev) =>
      prev.map((l) => (l.id === id ? { ...l, estado: nuevoEstado } : l)),
    );
    try {
      const res = await fetch(`/api/ticket-lineas/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accion, correccion }),
      });
      if (!res.ok) throw new Error();
    } catch {
      setLineas((prev) =>
        prev.map((l) => (l.id === id ? { ...l, estado: 'sugerida' as const } : l)),
      );
    }
  }

  async function borrarTicket() {
    setBorrando(true);
    try {
      const res = await fetch(`/api/tickets/${ticket.id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error();
      router.push('/tickets');
    } catch {
      setError('No se pudo eliminar el ticket');
      setConfirmandoBorrar(false);
    } finally {
      setBorrando(false);
    }
  }

  async function confirmarTicket() {
    setCargando(true);
    setError('');
    try {
      const res = await fetch(`/api/tickets/${ticket.id}/confirmar`, { method: 'POST' });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(json.error ?? 'Error al confirmar');
        return;
      }
      router.push('/tickets');
    } catch {
      setError('No se pudo conectar con el servidor');
    } finally {
      setCargando(false);
    }
  }

  return (
    <main className="min-h-screen pb-32 bg-tq-bg font-jakarta">
      {/* Header */}
      <div className="sticky top-0 z-10 border-b border-tq-line bg-tq-bg/90 backdrop-blur-sm px-4 py-3">
        <div className="max-w-lg mx-auto flex items-center gap-3">
          <Link href="/tickets" className="text-tq-ink2 hover:text-tq-ink transition-colors" aria-label="Volver a mis tickets">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="h-5 w-5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
            </svg>
          </Link>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-tq-ink text-sm truncate">
              {ticket.cadena ?? 'Ticket'}
              {ticket.fecha && (
                <span className="text-tq-ink2 font-normal"> · {fmtFecha(ticket.fecha)}</span>
              )}
            </p>
          </div>
          {ticket.total != null && (
            <span className="font-mono text-sm font-semibold text-tq-ink shrink-0">
              {fmtEuros(ticket.total)}
            </span>
          )}
          <button
            onClick={() => setConfirmandoBorrar(true)}
            aria-label="Eliminar ticket"
            className="ml-1 w-8 h-8 flex items-center justify-center rounded-[10px] text-tq-ink2 hover:text-tq-coral-text hover:bg-tq-coral-soft transition-colors shrink-0"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} className="h-4.5 w-4.5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" />
            </svg>
          </button>
        </div>
      </div>

      {/* Confirmación de borrado */}
      {confirmandoBorrar && (
        <div className="max-w-lg mx-auto px-4 pt-3">
          <div className="rounded-[16px] bg-tq-coral-soft p-4 flex flex-col gap-3">
            <p className="text-sm font-medium text-tq-coral-text">¿Eliminar este ticket?</p>
            <p className="text-xs text-tq-coral-text/80">Se borrarán todas sus líneas. Esta acción no se puede deshacer.</p>
            <div className="flex gap-2">
              <button
                onClick={borrarTicket}
                disabled={borrando}
                className="flex-1 h-9 rounded-[12px] bg-tq-coral-text text-white text-xs font-bold transition-opacity active:opacity-80 disabled:opacity-40"
              >
                {borrando ? 'Eliminando…' : 'Sí, eliminar'}
              </button>
              <button
                onClick={() => setConfirmandoBorrar(false)}
                disabled={borrando}
                className="flex-1 h-9 rounded-[12px] border border-tq-line bg-tq-card text-xs font-medium text-tq-ink transition-opacity active:opacity-80 disabled:opacity-40"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="max-w-lg mx-auto px-4 pt-4">
        {/* Avisos si no cuadra */}
        {ticket.cuadra === false && ticket.avisos?.length > 0 && (
          <div className="mb-4 rounded-[16px] bg-tq-coral-soft p-3">
            <p className="text-xs font-medium text-tq-coral-text mb-1">Revisa estos importes</p>
            {ticket.avisos.map((a, i) => (
              <p key={i} className="text-xs text-tq-coral-text leading-snug">
                {a}
              </p>
            ))}
          </div>
        )}

        {/* Ya confirmado */}
        {yaConfirmado && (
          <div className="mb-4 rounded-[16px] bg-tq-mint-soft px-3 py-2">
            <p className="text-xs font-medium text-tq-mint-text">Ticket confirmado</p>
          </div>
        )}

        {/* Lista de líneas */}
        {lineasVisibles.length === 0 ? (
          <p className="text-sm text-tq-ink2 py-8 text-center">
            No se detectaron líneas de producto.
          </p>
        ) : (
          <ul>
            {lineasVisibles.map((l) => (
              <LineaItem
                key={l.id}
                linea={l}
                onConfirmar={(id) => actualizarLinea(id, 'confirmar')}
                onRechazar={(id, correccion) => actualizarLinea(id, 'rechazar', correccion)}
                onEliminar={eliminarLinea}
              />
            ))}
          </ul>
        )}

        {/* Resumen */}
        {lineasVisibles.length > 0 && (
          <div role="status" aria-live="polite" className="mt-4 pt-4 border-t border-tq-line flex justify-between text-xs text-tq-ink2">
            <span>
              {lineasVisibles.filter((l) => l.estado === 'auto' || l.estado === 'confirmada').length} identificadas
            </span>
            <span>
              {lineasVisibles.filter((l) => l.estado === 'sugerida').length} por revisar
            </span>
            <span>
              {lineasVisibles.filter((l) => l.estado === 'sin_identificar').length} sin identificar
            </span>
          </div>
        )}
      </div>

      {/* Botón confirmar sticky */}
      {!yaConfirmado && (
        <div className="fixed bottom-0 left-0 right-0 border-t border-tq-line bg-tq-bg/95 backdrop-blur-sm p-4">
          <div className="max-w-lg mx-auto space-y-2">
            {error && (
              <p role="alert" className="text-xs text-tq-coral-text text-center">
                {error}
              </p>
            )}
            <button
              onClick={confirmarTicket}
              disabled={cargando}
              aria-busy={cargando}
              className="w-full h-14 rounded-[18px] bg-tq-mint font-bold text-tq-mint-ink text-base transition-transform active:scale-[0.97] disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {cargando ? (
                <>
                  <svg aria-hidden="true" className="h-5 w-5 animate-spin" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Guardando…
                </>
              ) : (
                'Confirmar y guardar ticket'
              )}
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
