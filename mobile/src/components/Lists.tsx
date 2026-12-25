/** Anuncios, galería, eventos próximos y medios de contacto. */
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { gcalEventLink } from '../lib/calendar';
import { openLink } from '../lib/links';
import { mediaOf } from '../lib/media';
import { colors, fonts, radius } from '../lib/theme';
import type { Announcement, ChurchEvent, GalleryItem, SiteInfo } from '../lib/types';
import { formatDate, formatTime, links, socialHandle } from '../lib/utils';
import { Icon, type IoniconName } from './Icon';
import { MediaGallery } from './MediaGallery';
import { MediaViewer } from './MediaViewer';
import { SmartImage } from './SmartImage';
import { Body, Button, Card, Empty } from './ui';

export function sortAnnouncements(items: Announcement[]) {
  return [...items].sort((a, b) => Number(!!b.featured) - Number(!!a.featured) || b.date.localeCompare(a.date));
}

export function AnnouncementList({ items, limit }: { items: Announcement[]; limit?: number }) {
  const list = sortAnnouncements(items).slice(0, limit);
  if (!list.length) return <Empty title="No hay anuncios publicados por el momento." />;
  return (
    <View style={{ gap: 12 }}>
      {list.map((a) => (
        <Card key={a.id} featured={a.featured}>
          {mediaOf(a).length ? <MediaGallery item={a} title={a.title} /> : null}
          <View style={styles.pad}>
            <View style={styles.meta}>
              <Icon name="megaphone" size={16} />
              <Text style={styles.metaText}>{formatDate(a.date)}</Text>
              {a.featured ? <Text style={styles.tag}>Destacado</Text> : null}
            </View>
            <Text style={styles.h3} accessibilityRole="header">{a.title}</Text>
            <Body>{a.body}</Body>
          </View>
        </Card>
      ))}
    </View>
  );
}

export function Gallery({ items, initial = 6 }: { items: GalleryItem[]; initial?: number }) {
  const [all, setAll] = useState(false);
  const [viewer, setViewer] = useState<number | null>(null);
  const sorted = [...items].sort((a, b) => Number(!!b.featured) - Number(!!a.featured));
  if (!sorted.length) return <Empty title="Aún no hay fotografías publicadas." />;
  const shown = all ? sorted : sorted.slice(0, initial);
  const viewerItems = sorted.filter((g) => g.image).map((g) => ({ url: g.image!, type: 'image' as const, caption: g.title }));
  return (
    <View style={{ gap: 12 }}>
      <View style={styles.grid}>
        {shown.map((g) => (
          <Pressable
            key={g.id}
            style={styles.gItem}
            disabled={!g.image}
            onPress={() => setViewer(viewerItems.findIndex((v) => v.url === g.image))}
            accessibilityRole="imagebutton"
            accessibilityLabel={`${g.title}${g.description ? `. ${g.description}` : ''}. Abrir foto`}
          >
            <SmartImage src={g.image} alt={g.title} ratio={1} />
            <View style={styles.gCaption}>
              <Text style={styles.gTitle} numberOfLines={1}>{g.title}</Text>
              {g.description ? <Text style={styles.gDesc} numberOfLines={1}>{g.description}</Text> : null}
            </View>
          </Pressable>
        ))}
      </View>
      {!all && sorted.length > initial ? <Button variant="ghost" label="Ver más fotografías" onPress={() => setAll(true)} /> : null}
      <MediaViewer items={viewerItems} index={viewer !== null && viewer >= 0 ? viewer : null} title="Galería" onClose={() => setViewer(null)} />
    </View>
  );
}

export function EventCard({ e }: { e: ChurchEvent }) {
  return (
    <Card>
      <MediaGallery item={e} title={e.title} />
      <View style={styles.pad}>
        <View style={styles.meta}>
          <Icon name="calendar" size={16} />
          <Text style={[styles.metaText, { color: colors.gold }]}>{formatDate(e.date)}{e.time ? ` · ${formatTime(e.time)}` : ''}</Text>
        </View>
        <Text style={styles.h3} accessibilityRole="header">{e.title}</Text>
        {e.description ? <Body muted>{e.description}</Body> : null}
        {e.location ? <Body muted>📍 {e.location}</Body> : null}
        <Button small variant="ghost" icon="calendar" label="Agregar a Google Calendar" style={{ alignSelf: 'flex-start', marginTop: 4 }} onPress={() => openLink(gcalEventLink(e), 'gcal', '/app/eventos')} />
      </View>
    </Card>
  );
}

type ContactItem = { icon: IoniconName; label: string; value: string; owner?: string; href: string; track: string; cta: string };

export function contactItems(site: SiteInfo): ContactItem[] {
  const l = links(site);
  return [
    { icon: 'logo-whatsapp', label: 'WhatsApp', value: site.phone, owner: site.phoneContact, href: l.whatsapp, track: 'whatsapp', cta: 'Abrir chat' },
    { icon: 'call', label: 'Teléfono', value: site.phone, owner: site.phoneContact, href: l.phone, track: 'phone', cta: 'Llamar' },
    { icon: 'mail', label: 'Correo', value: site.email, owner: site.emailContact, href: l.email, track: 'email', cta: 'Escribir' },
    { icon: 'location', label: 'Ubicación', value: site.address, href: l.directions, track: 'maps', cta: 'Cómo llegar' },
    { icon: 'logo-facebook', label: 'Facebook', value: site.name, href: site.social.facebook, track: 'facebook', cta: 'Visitar' },
    { icon: 'logo-instagram', label: 'Instagram', value: socialHandle(site.social.instagram, 'Instagram'), href: site.social.instagram, track: 'instagram', cta: 'Seguir' },
    { icon: 'logo-tiktok', label: 'TikTok', value: socialHandle(site.social.tiktok, 'TikTok'), href: site.social.tiktok, track: 'tiktok', cta: 'Seguir' },
  ];
}

export function ContactLinks({ site, path = '/app/contacto' }: { site: SiteInfo; path?: string }) {
  return (
    <View style={{ gap: 10 }}>
      {contactItems(site).map((it) => (
        <Pressable
          key={it.label}
          onPress={() => openLink(it.href, it.track, path)}
          style={({ pressed }) => [styles.contact, pressed && { borderColor: colors.gold }]}
          android_ripple={{ color: colors.goldSoft }}
          accessibilityRole="link"
          accessibilityLabel={`${it.label}: ${it.value}${it.owner ? `, ${it.owner}` : ''}. ${it.cta}`}
        >
          <View style={styles.cIcon}><Icon name={it.icon} size={22} /></View>
          <View style={{ flex: 1 }}>
            <Text style={styles.cLabel}>{it.label}</Text>
            <Text style={styles.cValue} numberOfLines={2}>{it.value}</Text>
            {it.owner ? <Text style={styles.cOwner}>{it.owner}</Text> : null}
          </View>
          <Text style={styles.cCta}>{it.cta}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  pad: { padding: 16, gap: 6 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  metaText: { fontFamily: fonts.bold, color: colors.muted, fontSize: 13 },
  tag: { fontFamily: fonts.bold, fontSize: 11, color: colors.onGold, backgroundColor: colors.gold, paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.pill, overflow: 'hidden' },
  h3: { fontFamily: fonts.display, color: colors.white, fontSize: 20 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  gItem: { width: '48%', flexGrow: 1, borderRadius: radius.md, overflow: 'hidden', backgroundColor: colors.surface2 },
  gCaption: { padding: 10 },
  gTitle: { fontFamily: fonts.bold, color: colors.white, fontSize: 14 },
  gDesc: { fontFamily: fonts.body, color: colors.muted, fontSize: 12 },
  contact: {
    flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, minHeight: 64, borderRadius: radius.md,
    backgroundColor: colors.surface2, borderWidth: 1, borderColor: colors.line, overflow: 'hidden',
  },
  cIcon: { width: 44, height: 44, borderRadius: 12, backgroundColor: colors.goldSoft, alignItems: 'center', justifyContent: 'center' },
  cLabel: { fontFamily: fonts.bold, color: colors.muted, fontSize: 12, textTransform: 'uppercase', letterSpacing: 1 },
  cValue: { fontFamily: fonts.medium, color: colors.white, fontSize: 15 },
  cOwner: { fontFamily: fonts.body, color: colors.muted, fontSize: 13 },
  cCta: { fontFamily: fonts.bold, color: colors.gold, fontSize: 13 },
});
