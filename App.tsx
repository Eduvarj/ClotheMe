import { ActivityIndicator, Alert, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';

import { AuthScreen } from './src/components/AuthScreen';
import { useAuthSession } from './src/hooks/useAuthSession';
import { requireSupabase } from './src/lib/supabase';
import { HomeScreen } from './src/screens/HomeScreen';
import { theme } from './src/styles/theme';

export default function App() {
  const { isLoadingSession, session } = useAuthSession();

  const signOut = async () => {
    const { error } = await requireSupabase().auth.signOut();

    if (error) {
      Alert.alert('No se pudo cerrar la sesión', 'Revisa tu conexión e intenta nuevamente.');
    }
  };

  return (
    <>
      <StatusBar style="dark" />
      {isLoadingSession ? (
        <View style={styles.loading}>
          <ActivityIndicator color={theme.colors.primary} size="large" />
        </View>
      ) : session ? (
        <HomeScreen
          email={session.user.email ?? 'Cuenta privada'}
          onSignOut={() => void signOut()}
          ownerId={session.user.id}
        />
      ) : (
        <AuthScreen />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  loading: {
    alignItems: 'center',
    backgroundColor: theme.colors.background,
    flex: 1,
    justifyContent: 'center',
  },
});
