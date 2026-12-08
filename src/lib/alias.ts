import type { SupabaseClient } from '@supabase/supabase-js';

/**
 * Incrementa n_confirmaciones de los alias dados y los marca como
 * 'confirmado' en cuanto alcanzan 3 confirmaciones.
 */
export async function incrementarConfirmaciones(
  service: SupabaseClient,
  aliasIds: string[],
): Promise<void> {
  if (!aliasIds.length) return;

  const { data: aliases } = await service
    .from('alias')
    .select('id, n_confirmaciones, estado')
    .in('id', aliasIds);

  for (const a of aliases ?? []) {
    const newCount = (a.n_confirmaciones as number) + 1;
    const newEstado =
      newCount >= 3 && a.estado !== 'confirmado' ? 'confirmado' : (a.estado as string);
    await service
      .from('alias')
      .update({ n_confirmaciones: newCount, estado: newEstado })
      .eq('id', a.id as string);
  }
}
