import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { isSupabaseConfigured, requireSupabase } from '../lib/supabase';
import { theme } from '../styles/theme';
import { AppButton } from './AppButton';

export function AuthScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const signIn = async () => {
    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail || !password) {
      setErrorMessage('Escribe el correo y la contraseña de tu cuenta privada.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const { error } = await requireSupabase().auth.signInWithPassword({
        email: normalizedEmail,
        password,
      });

      if (error) {
        setErrorMessage('No se pudo iniciar sesión. Revisa el correo y la contraseña.');
      }
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'No se pudo iniciar sesión.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.screen}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.card}>
          <Text style={styles.eyebrow}>ClotheMe 2.0</Text>
          <Text style={styles.title}>Tu armario, solo para ti</Text>
          <Text style={styles.description}>
            Inicia sesión para ver las mismas prendas y fotos en tu celular y en la web.
          </Text>

          {!isSupabaseConfigured ? (
            <View style={styles.configurationNotice}>
              <Text style={styles.noticeTitle}>Falta configurar Supabase</Text>
              <Text style={styles.noticeText}>
                Copia .env.example como .env y agrega la URL y la clave publicable del proyecto.
              </Text>
            </View>
          ) : (
            <View style={styles.form}>
              <Text style={styles.label}>Correo</Text>
              <TextInput
                autoCapitalize="none"
                autoComplete="email"
                editable={!isSubmitting}
                keyboardType="email-address"
                onChangeText={setEmail}
                placeholder="tu@correo.com"
                returnKeyType="next"
                style={styles.input}
                value={email}
              />

              <Text style={styles.label}>Contraseña</Text>
              <TextInput
                autoCapitalize="none"
                autoComplete="current-password"
                editable={!isSubmitting}
                onChangeText={setPassword}
                onSubmitEditing={() => void signIn()}
                placeholder="Tu contraseña"
                returnKeyType="go"
                secureTextEntry
                style={styles.input}
                value={password}
              />

              {errorMessage ? <Text style={styles.error}>{errorMessage}</Text> : null}

              <AppButton
                disabled={isSubmitting}
                onPress={() => void signIn()}
                title={isSubmitting ? 'Entrando...' : 'Iniciar sesión'}
              />

              {isSubmitting ? <ActivityIndicator color={theme.colors.primary} /> : null}

              <Text style={styles.privateHint}>
                El registro público está cerrado. La cuenta se crea desde el panel de Supabase.
              </Text>
            </View>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.xl,
    borderWidth: 1,
    maxWidth: 460,
    padding: theme.spacing.xxl,
    width: '100%',
    ...theme.shadow,
  },
  configurationNotice: {
    backgroundColor: theme.colors.warningSoft,
    borderColor: '#efd69c',
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    marginTop: theme.spacing.xl,
    padding: theme.spacing.lg,
  },
  container: {
    alignItems: 'center',
    flexGrow: 1,
    justifyContent: 'center',
    padding: theme.spacing.lg,
  },
  description: {
    color: theme.colors.textMuted,
    fontSize: 16,
    lineHeight: 24,
  },
  error: {
    color: theme.colors.danger,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: theme.spacing.md,
  },
  eyebrow: {
    color: theme.colors.primary,
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  form: {
    gap: theme.spacing.sm,
    marginTop: theme.spacing.xl,
  },
  input: {
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    color: theme.colors.text,
    fontSize: 16,
    minHeight: 48,
    paddingHorizontal: theme.spacing.md,
  },
  label: {
    color: theme.colors.text,
    fontSize: 14,
    fontWeight: '700',
    marginTop: theme.spacing.xs,
  },
  noticeText: {
    color: theme.colors.warning,
    lineHeight: 20,
  },
  noticeTitle: {
    color: theme.colors.warning,
    fontSize: 16,
    fontWeight: '800',
    marginBottom: theme.spacing.xs,
  },
  privateHint: {
    color: theme.colors.textMuted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: theme.spacing.sm,
    textAlign: 'center',
  },
  screen: {
    backgroundColor: theme.colors.background,
    flex: 1,
  },
  title: {
    color: theme.colors.text,
    fontSize: 30,
    fontWeight: '800',
    marginBottom: theme.spacing.sm,
    marginTop: theme.spacing.xs,
  },
});
