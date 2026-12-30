import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { useAuth } from '@/context/auth-context';

export default function LoginScreen() {
  const { signIn, signUp, resetPassword, configured, enterLocalMode } = useAuth();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const handleForgotPassword = async () => {
    setError('');
    setInfo('');
    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Escreve primeiro o teu email para receberes o link de recuperação.');
      return;
    }
    setBusy(true);
    try {
      const res = await resetPassword(cleanEmail);
      if (!res.ok) {
        setError(res.error || 'Não foi possível enviar o email de recuperação.');
        return;
      }
      setInfo('Enviámos um email com o link para redefinires a tua palavra-passe.');
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async () => {
    setError('');
    setInfo('');
    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Indica um endereço de email válido.');
      return;
    }
    if (password.length < 6) {
      setError('A palavra-passe deve ter pelo menos 6 caracteres.');
      return;
    }
    if (mode === 'signup' && password !== confirm) {
      setError('As palavras-passe não coincidem.');
      return;
    }

    setBusy(true);
    try {
      const res =
        mode === 'login'
          ? await signIn(cleanEmail, password)
          : await signUp(cleanEmail, password);

      if (res.error) {
        setError(res.error);
        return;
      }
      if (res.needsEmailConfirmation) {
        setInfo(
          'Conta criada! Verifica o teu email para confirmar a conta e depois inicia sessão.'
        );
        setMode('login');
        setPassword('');
        setConfirm('');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <StatusBar style="light" />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.brand}>
            <Text style={styles.logoText}>
              FIT<Text style={styles.logoAccent}>PLAN</Text>
            </Text>
            <Text style={styles.title}>
              {mode === 'login' ? 'Bem-vindo de volta' : 'Cria a tua conta'}
            </Text>
            <Text style={styles.subtitle}>
              {mode === 'login'
                ? 'Entra para acederes ao teu plano, treinos e corridas em qualquer dispositivo.'
                : 'Guarda o teu plano e evolução na cloud para nunca perderes o progresso.'}
            </Text>
          </View>

          <View style={styles.segmented}>
            <Pressable
              style={[styles.segBtn, mode === 'login' && styles.segBtnActive]}
              onPress={() => {
                setMode('login');
                setError('');
                setInfo('');
              }}
            >
              <Text style={[styles.segText, mode === 'login' && styles.segTextActive]}>
                Entrar
              </Text>
            </Pressable>
            <Pressable
              style={[styles.segBtn, mode === 'signup' && styles.segBtnActive]}
              onPress={() => {
                setMode('signup');
                setError('');
                setInfo('');
              }}
            >
              <Text style={[styles.segText, mode === 'signup' && styles.segTextActive]}>
                Criar conta
              </Text>
            </Pressable>
          </View>

          <View style={styles.card}>
            <Text style={[styles.label, { marginTop: 0 }]}>Email</Text>
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              placeholder="nome@exemplo.com"
              placeholderTextColor="#8D98BD"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              editable={!busy}
            />

            <Text style={styles.label}>Palavra-passe</Text>
            <TextInput
              style={styles.input}
              value={password}
              onChangeText={setPassword}
              placeholder="Mínimo 6 caracteres"
              placeholderTextColor="#8D98BD"
              secureTextEntry
              autoCapitalize="none"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              editable={!busy}
            />

            {mode === 'login' && (
              <Pressable
                style={styles.forgotBtn}
                onPress={handleForgotPassword}
                disabled={busy}
              >
                <Text style={styles.forgotText}>Esqueci-me da palavra-passe</Text>
              </Pressable>
            )}

            {mode === 'signup' && (
              <>
                <Text style={styles.label}>Confirmar palavra-passe</Text>
                <TextInput
                  style={styles.input}
                  value={confirm}
                  onChangeText={setConfirm}
                  placeholder="Repete a palavra-passe"
                  placeholderTextColor="#8D98BD"
                  secureTextEntry
                  autoCapitalize="none"
                  autoComplete="new-password"
                  editable={!busy}
                />
              </>
            )}

            {error ? <Text style={styles.errorText}>{error}</Text> : null}
            {info ? <Text style={styles.infoText}>{info}</Text> : null}

            <Pressable
              style={[styles.cta, busy && styles.ctaDisabled]}
              onPress={handleSubmit}
              disabled={busy}
            >
              {busy ? (
                <ActivityIndicator color="#0A1128" />
              ) : (
                <Text style={styles.ctaText}>
                  {mode === 'login' ? 'Entrar' : 'Criar conta'}
                </Text>
              )}
            </Pressable>

            <Pressable style={styles.legalLink} onPress={() => router.push('/legal' as Href)}>
              <Text style={styles.legalText}>
                Ao continuar, aceitas os{' '}
                <Text style={styles.legalUnderline}>Termos, Privacidade e Aviso Médico</Text>.
              </Text>
            </Pressable>
          </View>

          {!configured && (
            <View style={styles.warningCard}>
              <Text style={styles.warningTitle}>Supabase ainda não configurado</Text>
              <Text style={styles.warningBody}>
                Adiciona EXPO_PUBLIC_SUPABASE_URL e EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ao
                ficheiro .env para ativar o login e a sincronização na cloud.
              </Text>
              <Pressable style={styles.outlineBtn} onPress={enterLocalMode}>
                <Text style={styles.outlineBtnText}>Continuar em modo local por agora</Text>
              </Pressable>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#0A1128' },
  flex: { flex: 1 },
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
    maxWidth: 440,
    width: '100%',
    alignSelf: 'center',
  },
  brand: { alignItems: 'center', marginBottom: 22 },
  logoText: {
    fontSize: 30,
    fontWeight: '800',
    letterSpacing: 3,
    color: '#F5F7FF',
    marginBottom: 12,
  },
  logoAccent: { color: '#C6F432' },
  title: { fontSize: 24, fontWeight: '700', color: '#F5F7FF', textAlign: 'center' },
  subtitle: {
    fontSize: 14,
    color: '#8D98BD',
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 20,
  },
  segmented: {
    flexDirection: 'row',
    backgroundColor: '#121B3A',
    borderWidth: 1,
    borderColor: '#26335F',
    borderRadius: 99,
    padding: 4,
    marginBottom: 16,
  },
  segBtn: {
    flex: 1,
    height: 38,
    borderRadius: 99,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segBtnActive: { backgroundColor: '#C6F432' },
  segText: { fontSize: 14, fontWeight: '600', color: '#8D98BD' },
  segTextActive: { color: '#0A1128', fontWeight: '700' },
  card: {
    backgroundColor: '#121B3A',
    borderWidth: 1,
    borderColor: '#26335F',
    borderRadius: 20,
    padding: 18,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#8D98BD',
    marginTop: 14,
    marginBottom: 6,
  },
  input: {
    backgroundColor: '#1A2549',
    borderWidth: 1,
    borderColor: '#26335F',
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 46,
    color: '#F5F7FF',
    fontSize: 15,
  },
  errorText: { color: '#FF6B5B', fontSize: 13, marginTop: 12 },
  infoText: { color: '#C6F432', fontSize: 13, marginTop: 12 },
  forgotBtn: { alignSelf: 'flex-end', marginTop: 10, paddingVertical: 2 },
  forgotText: { color: '#7FA8FF', fontSize: 12.5, fontWeight: '600' },
  legalLink: { marginTop: 14, alignItems: 'center' },
  legalText: { color: '#8D98BD', fontSize: 11.5, textAlign: 'center', lineHeight: 17 },
  legalUnderline: { color: '#7FA8FF', textDecorationLine: 'underline' },
  cta: {
    backgroundColor: '#C6F432',
    borderRadius: 14,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 18,
  },
  ctaDisabled: { opacity: 0.6 },
  ctaText: { color: '#0A1128', fontSize: 15, fontWeight: '700' },
  warningCard: {
    marginTop: 14,
    backgroundColor: '#121B3A',
    borderWidth: 1,
    borderColor: '#FF6B5B',
    borderRadius: 16,
    padding: 14,
  },
  warningTitle: { color: '#F5F7FF', fontWeight: '700', fontSize: 14, marginBottom: 4 },
  warningBody: { color: '#8D98BD', fontSize: 12, lineHeight: 18, marginBottom: 12 },
  outlineBtn: {
    borderWidth: 1,
    borderColor: '#26335F',
    borderRadius: 12,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outlineBtnText: { color: '#F5F7FF', fontSize: 13, fontWeight: '600' },
});
