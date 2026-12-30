import React, { useEffect, useState } from 'react';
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
import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { restoreSessionFromUrl, updateUserPassword } from '@/lib/supabase';

export default function ResetPasswordScreen() {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  useEffect(() => {
    (async () => {
      const url =
        Platform.OS === 'web' && typeof window !== 'undefined'
          ? window.location.href
          : await Linking.getInitialURL();
      if (url) {
        const res = await restoreSessionFromUrl(url);
        if (res.error) setError(res.error);
      }
    })();
  }, []);

  const handleSave = async () => {
    setError('');
    if (password.length < 6) {
      setError('A nova palavra-passe deve ter pelo menos 6 caracteres.');
      return;
    }
    if (password !== confirm) {
      setError('As palavras-passe não coincidem.');
      return;
    }

    setBusy(true);
    try {
      const res = await updateUserPassword(password);
      if (!res.ok) {
        setError(res.error || 'Não foi possível atualizar a palavra-passe.');
        return;
      }
      setDone(true);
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
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <View style={styles.brand}>
            <Text style={styles.logoText}>
              FIT<Text style={styles.logoAccent}>PLAN</Text>
            </Text>
            <Text style={styles.title}>Nova palavra-passe</Text>
            <Text style={styles.subtitle}>
              Define uma nova palavra-passe segura para a tua conta FitPlan.
            </Text>
          </View>

          <View style={styles.card}>
            {done ? (
              <>
                <Text style={styles.successText}>
                  Palavra-passe atualizada com sucesso! Já podes continuar na FitPlan.
                </Text>
                <Pressable style={styles.cta} onPress={() => router.replace('/')}>
                  <Text style={styles.ctaText}>Ir para a app</Text>
                </Pressable>
              </>
            ) : (
              <>
                <Text style={[styles.label, { marginTop: 0 }]}>Nova palavra-passe</Text>
                <TextInput
                  style={styles.input}
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Mínimo 6 caracteres"
                  placeholderTextColor="#8D98BD"
                  secureTextEntry
                  autoCapitalize="none"
                  editable={!busy}
                />

                <Text style={styles.label}>Confirmar nova palavra-passe</Text>
                <TextInput
                  style={styles.input}
                  value={confirm}
                  onChangeText={setConfirm}
                  placeholder="Repete a nova palavra-passe"
                  placeholderTextColor="#8D98BD"
                  secureTextEntry
                  autoCapitalize="none"
                  editable={!busy}
                />

                {error ? <Text style={styles.errorText}>{error}</Text> : null}

                <Pressable
                  style={[styles.cta, busy && styles.ctaDisabled]}
                  onPress={handleSave}
                  disabled={busy}
                >
                  {busy ? (
                    <ActivityIndicator color="#0A1128" />
                  ) : (
                    <Text style={styles.ctaText}>Guardar palavra-passe</Text>
                  )}
                </Pressable>

                <Pressable style={styles.backBtn} onPress={() => router.replace('/login')}>
                  <Text style={styles.backText}>Voltar ao login</Text>
                </Pressable>
              </>
            )}
          </View>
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
  title: { fontSize: 22, fontWeight: '700', color: '#F5F7FF', textAlign: 'center' },
  subtitle: { fontSize: 14, color: '#8D98BD', textAlign: 'center', marginTop: 6, lineHeight: 20 },
  card: {
    backgroundColor: '#121B3A',
    borderWidth: 1,
    borderColor: '#26335F',
    borderRadius: 20,
    padding: 18,
  },
  label: { fontSize: 13, fontWeight: '600', color: '#8D98BD', marginTop: 14, marginBottom: 6 },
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
  successText: { color: '#C6F432', fontSize: 14, lineHeight: 20, textAlign: 'center' },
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
  backBtn: { alignItems: 'center', marginTop: 14, paddingVertical: 6 },
  backText: { color: '#7FA8FF', fontSize: 13, fontWeight: '600' },
});
