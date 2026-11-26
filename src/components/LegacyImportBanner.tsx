import { StyleSheet, Text, View } from 'react-native';

import type { LegacyImportState } from '../services/legacyWardrobeImport';
import { theme } from '../styles/theme';
import { AppButton } from './AppButton';

type LegacyImportBannerProps = {
  importState: LegacyImportState;
  isImporting: boolean;
  onImport: () => void;
};

export function LegacyImportBanner({
  importState,
  isImporting,
  onImport,
}: LegacyImportBannerProps) {
  const hasAvailableItems = importState.availableItems.length > 0;
  const hasMissingPhotos = importState.missingPhotoItems.length > 0;

  if (!hasAvailableItems && !hasMissingPhotos) {
    return null;
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Armario anterior encontrado</Text>

      {hasAvailableItems ? (
        <Text style={styles.description}>
          Hay {importState.availableItems.length} prendas locales listas para importar a esta cuenta.
          Las copias del dispositivo o navegador se conservarán.
        </Text>
      ) : null}

      {hasMissingPhotos ? (
        <View style={styles.missingBox}>
          <Text style={styles.missingTitle}>Fotos que ya no están disponibles:</Text>
          {importState.missingPhotoItems.map((item) => (
            <Text key={item.id} style={styles.missingItem}>
              • {item.category} — {item.id}
            </Text>
          ))}
        </View>
      ) : null}

      {hasAvailableItems ? (
        <View style={styles.action}>
          <AppButton
            disabled={isImporting}
            onPress={onImport}
            title={isImporting ? 'Importando...' : 'Importar prendas'}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  action: {
    alignItems: 'flex-start',
    marginTop: theme.spacing.md,
  },
  container: {
    backgroundColor: theme.colors.infoSoft,
    borderColor: '#bfd2e7',
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    marginBottom: theme.spacing.xl,
    padding: theme.spacing.lg,
  },
  description: {
    color: theme.colors.info,
    lineHeight: 21,
    marginTop: theme.spacing.xs,
  },
  missingBox: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    marginTop: theme.spacing.md,
    padding: theme.spacing.md,
  },
  missingItem: {
    color: theme.colors.warning,
    fontSize: 12,
    lineHeight: 18,
  },
  missingTitle: {
    color: theme.colors.warning,
    fontSize: 13,
    fontWeight: '800',
    marginBottom: theme.spacing.xs,
  },
  title: {
    color: theme.colors.info,
    fontSize: 17,
    fontWeight: '800',
  },
});
