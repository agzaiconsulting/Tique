import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

// Vercel Cron invoca esta ruta con el header Authorization: Bearer <CRON_SECRET>
// En desarrollo se puede llamar directamente con ?secret=<CRON_SECRET>
function autorizado(request: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  return request.headers.get('authorization') === `Bearer ${secret}`;
}

export async function GET(request: NextRequest) {
  if (!autorizado(request))
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  const service = createServiceClient();
  const ahora = new Date();
  const hace24h = new Date(ahora.getTime() - 24 * 60 * 60 * 1000).toISOString();

  // ---- 1. Tickets confirmados con imagen sin borrar ----
  const { data: confirmados } = await service
    .from('tickets')
    .select('id, imagen_path, user_id')
    .eq('estado', 'confirmado')
    .not('imagen_path', 'is', null);

  // ---- 2. Tickets atascados (>24h en procesando o error) ----
  const { data: atascados } = await service
    .from('tickets')
    .select('id, imagen_path, user_id')
    .in('estado', ['procesando', 'error'])
    .lt('created_at', hace24h)
    .not('imagen_path', 'is', null);

  const aLimpiar = [...(confirmados ?? []), ...(atascados ?? [])];

  let borradas = 0;
  let errores = 0;

  if (aLimpiar.length > 0) {
    const paths = aLimpiar.map((t) => t.imagen_path as string);
    const { error } = await service.storage.from('tickets').remove(paths);
    if (error) {
      errores = paths.length;
      console.error('[housekeeping] Error borrando imágenes en batch:', error.message);
    } else {
      borradas = paths.length;
    }

    // Marcar imagen_path como null en todos independientemente del resultado de Storage
    const ids = aLimpiar.map((t) => t.id as string);
    await service.from('tickets').update({ imagen_path: null }).in('id', ids);
  }

  // ---- 3. Marcar procesando>24h como error ----
  const { data: marcadosData } = await service
    .from('tickets')
    .update({ estado: 'error', error: 'Tiempo de procesado agotado' })
    .eq('estado', 'procesando')
    .lt('created_at', hace24h)
    .select('id');

  return NextResponse.json({
    ok: true,
    imagenesBorradas: borradas,
    erroresStorage: errores,
    ticketsMarcadosError: marcadosData?.length ?? 0,
    ejecutadoEn: ahora.toISOString(),
  });
}
