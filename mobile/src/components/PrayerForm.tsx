/** Formulario de petición de oración (equivale a PrayerForm.astro). */
import { Link } from 'expo-router';
import { useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { LIMITS, RESULT_MESSAGES, submitPrayer, validatePrayer, type PrayerErrors, type SubmitResult } from '../lib/prayer';
import { HIT, colors, fonts, radius } from '../lib/theme';
import { Icon } from './Icon';
import { Button } from './ui';

/** `openedAt` permite fijar cuándo se abrió el formulario (antispam); solo se usa en pruebas. */
export function PrayerForm({ onWhatsApp, openedAt }: { onWhatsApp?: () => void; openedAt?: number }) {
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [request, setRequest] = useState('');
  const [isPrivate, setIsPrivate] = useState(true);
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<PrayerErrors>({});
  const [status, setStatus] = useState<SubmitResult | null>(null);
  const [sending, setSending] = useState(false);
  const [startedAt, setStartedAt] = useState(() => openedAt ?? Date.now());
  const requestRef = useRef<ComponentRef<typeof TextInput>>(null);
  const contactRef = useRef<ComponentRef<typeof TextInput>>(null);

  const submit = async () => {
    setStatus(null);
    const input = { name, contact, request, isPrivate, consent };
    const errs = validatePrayer(input);
    setErrors(errs);
    if (Object.keys(errs).length) {
      if (errs.request) requestRef.current?.focus();
      else if (errs.contact) contactRef.current?.focus();
      return;
    }
    setSending(true);
    const result = await submitPrayer(input, startedAt);
    setSending(false);
    setStatus(result);
    if (result === 'ok') {
      setName(''); setContact(''); setRequest(''); setConsent(false); setIsPrivate(true);
      setStartedAt(Date.now());
    }
  };

  return (
    <View style={{ gap: 14 }}>
      <Field label="Nombre" optional>
        <TextInput
          value={name} onChangeText={setName} maxLength={LIMITS.nameMax} placeholder="¿Cómo te llamas?"
          placeholderTextColor={colors.muted} style={styles.input} autoComplete="name" textContentType="name"
          accessibilityLabel="Nombre (opcional)" returnKeyType="next" onSubmitEditing={() => contactRef.current?.focus()}
        />
      </Field>
      <Field label="Teléfono o correo" optional error={errors.contact}>
        <TextInput
          ref={contactRef} value={contact} onChangeText={setContact} maxLength={LIMITS.contactMax}
          placeholder="Si deseas que te contactemos" placeholderTextColor={colors.muted} style={[styles.input, errors.contact && styles.invalid]}
          autoCapitalize="none" autoCorrect={false} keyboardType="email-address"
          accessibilityLabel="Teléfono o correo (opcional)" accessibilityHint={errors.contact} returnKeyType="next"
          onSubmitEditing={() => requestRef.current?.focus()}
        />
      </Field>
      <Field label="Tu petición" required error={errors.request} help={`Mínimo 10 caracteres. ${request.length} / ${LIMITS.requestMax}`}>
        <TextInput
          ref={requestRef} value={request} onChangeText={setRequest} maxLength={LIMITS.requestMax} multiline numberOfLines={6}
          placeholder="Escribe aquí tu motivo de oración…" placeholderTextColor={colors.muted}
          style={[styles.input, styles.textarea, errors.request && styles.invalid]} textAlignVertical="top"
          accessibilityLabel="Tu petición (obligatorio)" accessibilityHint={errors.request}
        />
      </Field>

      <View style={styles.check}>
        <Text style={styles.checkText} nativeID="lbl-private">Mantener mi petición confidencial (solo la verá el equipo pastoral).</Text>
        <Switch
          value={isPrivate} onValueChange={setIsPrivate} accessibilityLabelledBy="lbl-private"
          accessibilityLabel="Mantener mi petición confidencial"
          trackColor={{ true: colors.goldDark, false: colors.surface3 }} thumbColor={isPrivate ? colors.gold : colors.muted}
        />
      </View>

      <Pressable
        onPress={() => setConsent(!consent)}
        style={styles.consent}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: consent }}
        accessibilityLabel="Acepto que la información enviada se use únicamente para orar por mí y, si lo indiqué, contactarme. Las peticiones se eliminan automáticamente después de 3 meses."
      >
        <View style={[styles.box, consent && styles.boxOn, errors.consent && { borderColor: colors.danger }]}>
          {consent ? <Icon name="checkmark" size={18} color={colors.onGold} /> : null}
        </View>
        <Text style={[styles.checkText, { flex: 1 }]}>
          Acepto que la información enviada se use únicamente para orar por mí y, si lo indiqué, contactarme.
          Las peticiones se eliminan automáticamente después de 3 meses.
        </Text>
      </Pressable>
      <View style={styles.legal}>
        <Link href="/privacidad" style={styles.privacy} accessibilityRole="link">Aviso de privacidad</Link>
        <Link href="/terminos" style={styles.privacy} accessibilityRole="link">Términos y condiciones</Link>
      </View>
      {errors.consent ? <Text style={styles.error} accessibilityLiveRegion="polite">{errors.consent}</Text> : null}

      <Button label={sending ? 'Enviando…' : 'Enviar petición'} icon="heart" onPress={submit} loading={sending} />

      {status ? (
        <View style={[styles.status, status === 'ok' ? styles.ok : styles.bad]} accessibilityLiveRegion="assertive" accessibilityRole="alert">
          <Text style={styles.statusText}>{RESULT_MESSAGES[status]}</Text>
          {status !== 'ok' && onWhatsApp ? <Button small variant="ghost" icon="logo-whatsapp" label="Escribir por WhatsApp" onPress={onWhatsApp} /> : null}
        </View>
      ) : null}
    </View>
  );
}

function Field({ label, optional, required, error, help, children }: { label: string; optional?: boolean; required?: boolean; error?: string; help?: string; children: ReactNode }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={styles.label}>
        {label} {optional ? <Text style={styles.opt}>(opcional)</Text> : null}{required ? <Text style={{ color: colors.gold }}>*</Text> : null}
      </Text>
      {children}
      {help ? <Text style={styles.help}>{help}</Text> : null}
      {error ? <Text style={styles.error} accessibilityLiveRegion="polite">{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontFamily: fonts.bold, color: colors.white, fontSize: 14 },
  opt: { fontFamily: fonts.body, color: colors.muted },
  input: {
    minHeight: HIT, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface3,
    color: colors.white, fontFamily: fonts.body, fontSize: 16, paddingHorizontal: 14, paddingVertical: 10,
  },
  textarea: { minHeight: 140 },
  invalid: { borderColor: colors.danger },
  help: { fontFamily: fonts.body, color: colors.muted, fontSize: 12.5 },
  error: { fontFamily: fonts.medium, color: colors.danger, fontSize: 13 },
  check: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: HIT },
  checkText: { flex: 1, fontFamily: fonts.body, color: colors.text, fontSize: 14, lineHeight: 20 },
  consent: { flexDirection: 'row', gap: 12, alignItems: 'flex-start', minHeight: HIT },
  box: { width: 26, height: 26, borderRadius: 6, borderWidth: 2, borderColor: colors.lineGold, alignItems: 'center', justifyContent: 'center', marginTop: 2 },
  boxOn: { backgroundColor: colors.gold, borderColor: colors.gold },
  legal: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 20 },
  privacy: { fontFamily: fonts.bold, color: colors.gold, textDecorationLine: 'underline', paddingVertical: 13, alignSelf: 'flex-start' },
  status: { padding: 14, borderRadius: radius.sm, gap: 10 },
  ok: { backgroundColor: 'rgba(143,209,158,0.12)', borderWidth: 1, borderColor: colors.success },
  bad: { backgroundColor: 'rgba(255,138,128,0.1)', borderWidth: 1, borderColor: colors.danger },
  statusText: { fontFamily: fonts.medium, color: colors.white, fontSize: 14.5, lineHeight: 21 },
});
