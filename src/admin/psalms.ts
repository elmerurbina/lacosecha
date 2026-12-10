/**
 * Salmo del día: estado de la notificación y botón «Enviar ahora» del listado.
 * El envío lo hace la base de datos (public.admin_send_psalm, migración 008).
 */
import { sb, friendlyError } from './sb';
import { h, icon, toast, confirmDialog } from './dom';
import type { Row } from './resources';

const managuaToday = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Managua' });

/** Texto del estado: enviada, programada, no se enviará… */
export function psalmStatus(r: Row): Node {
  if (r.notified_at) {
    const when = new Date(r.notified_at).toLocaleString('es-NI', { timeZone: 'America/Managua', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
    const n = Number(r.notified_count ?? 0);
    return h('span', { class: 'tag tag--gold' }, `Enviada ${when} · ${n} ${n === 1 ? 'teléfono' : 'teléfonos'}`);
  }
  if (!r.notify) return h('span', { class: 'tag' }, 'Sin notificación');
  if (!r.published) return h('span', { class: 'tag' }, 'Oculto: no se enviará');
  if (String(r.date) < managuaToday()) return h('span', { class: 'tag' }, 'No enviada');
  return h('span', { class: 'tag' }, 'Programada');
}

export function psalmSendButton(row: Row, update: (patch: Row) => void): Node {
  const btn = h('button', {
    type: 'button', class: 'icon-btn', title: row.notified_at ? 'Enviar la notificación otra vez' : 'Enviar la notificación ahora',
    'aria-label': `Enviar notificación: ${row.reference ?? 'salmo'}`,
    onclick: async () => {
      if (!row.published) return toast('Publica el salmo antes de enviarlo.', 'error');
      btn.disabled = true;
      try {
        const { data: count, error: countErr } = await sb.rpc('admin_push_device_count');
        if (countErr) throw countErr;
        const n = Number(count ?? 0);
        if (!n) { toast('Todavía ningún teléfono activó las notificaciones de la app.', 'error'); return; }
        const again = row.notified_at ? ' Este salmo ya se envió antes: se enviará otra vez.' : '';
        const ok = await confirmDialog('¿Enviar notificación?',
          `Se enviará «${row.reference}» a ${n} ${n === 1 ? 'teléfono' : 'teléfonos'} ahora mismo.${again}`, 'Enviar', false);
        if (!ok) return;
        const { data, error } = await sb.rpc('admin_send_psalm', { p_id: row.id });
        if (error) throw error;
        toast(`Notificación enviada a ${data} ${data === 1 ? 'teléfono' : 'teléfonos'}.`);
        update({ notified_at: new Date().toISOString(), notified_count: data });
      } catch (err) {
        toast(friendlyError(err), 'error');
      } finally {
        btn.disabled = false;
      }
    },
  }, icon('bell'));
  return btn;
}
