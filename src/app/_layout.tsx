import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { ActivityIndicator, useColorScheme, View } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { AuthProvider, useAuth } from '@/context/auth-context';

SplashScreen.preventAutoHideAsync();

function RootNavigator() {
  const { user, loading, localMode } = useAuth();
  const canAccessApp = Boolean(user) || localMode;

  if (loading) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: '#0A1128',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <ActivityIndicator size="large" color="#C6F432" />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      {/* Rota pública: acessível apenas quando NÃO autenticado */}
      <Stack.Protected guard={!canAccessApp}>
        <Stack.Screen name="login" />
      </Stack.Protected>

      {/* Rota de recuperação de palavra-passe (deep link do email Supabase) */}
      <Stack.Screen name="reset-password" />

      {/* Informação legal (Privacidade, Termos e Aviso Médico) */}
      <Stack.Screen name="legal" />

      {/* Rotas protegidas: acessíveis apenas quando autenticado (ou modo local sem .env) */}
      <Stack.Protected guard={canAccessApp}>
        <Stack.Screen name="index" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  const colorScheme = useColorScheme();
  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <AuthProvider>
        <AnimatedSplashOverlay />
        <RootNavigator />
      </AuthProvider>
    </ThemeProvider>
  );
}
