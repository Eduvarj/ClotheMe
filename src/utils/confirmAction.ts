import { Alert, Platform } from 'react-native';

export function confirmAction(title: string, message: string) {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    return Promise.resolve(window.confirm(`${title}\n\n${message}`));
  }

  return new Promise<boolean>((resolve) => {
    Alert.alert(title, message, [
      { onPress: () => resolve(false), style: 'cancel', text: 'Cancelar' },
      { onPress: () => resolve(true), style: 'destructive', text: 'Confirmar' },
    ]);
  });
}
