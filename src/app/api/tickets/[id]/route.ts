import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'No autenticado' }, { status: 401 });

  const { data: ticket } = await supabase
    .from('tickets')
    .select('id, imagen_path')
    .eq('id', id)
    .eq('user_id', user.id)
    .single();

  if (!ticket) return NextResponse.json({ error: 'Ticket no encontrado' }, { status: 404 });

  // Borrar imagen del Storage si existe
  if (ticket.imagen_path) {
    const { error: removeErr } = await supabase.storage.from('tickets').remove([ticket.imagen_path]);
    if (removeErr) console.error('[delete ticket] Error borrando imagen:', removeErr.message);
  }

  // ticket_lineas se borra en cascada (FK on delete cascade)
  const { error } = await supabase.from('tickets').delete().eq('id', id);
  if (error) return NextResponse.json({ error: 'Error al eliminar' }, { status: 500 });

  return NextResponse.json({ ok: true });
}
