/** «همهٔ اقساط پرداخت شد 🎉» (Android v1.6 §6.1): «پایان یادآور» / «بعداً»; back or outside = «بعداً». */
import { Modal, Pressable, Text, View } from 'react-native';
import { localize } from '../../core/format/digits';
import { getLanguage, t } from '../../i18n/t';
import { shapes, spacing, typography, useTheme } from '../theme';

export interface LoanFinished { id: number; title: string; total: number }
interface Props { loan: LoanFinished; onEnd: () => void; onLater: () => void }

export function LoanFinishedDialog({ loan, onEnd, onLater }: Props) {
  const { colors } = useTheme();
  const n = localize(String(loan.total), getLanguage() === 'fa');
  const action = (label: string, onPress: () => void) => (
    <Pressable onPress={onPress} accessibilityRole="button" style={{ minHeight: spacing.minTouchTarget, paddingHorizontal: 16, justifyContent: 'center' }}>
      <Text style={[typography.labelLarge, { color: colors.primary }]}>{label}</Text>
    </Pressable>
  );
  return (
    <Modal transparent visible animationType="fade" onRequestClose={onLater}>
      <Pressable onPress={onLater} accessible={false} style={{ flex: 1, justifyContent: 'center', padding: spacing.screenPadding, backgroundColor: `rgba(0,0,0,${colors.scrimAlpha})` }}>
        <Pressable accessible={false} accessibilityViewIsModal style={{ gap: 16, padding: 24, borderRadius: shapes.extraLarge, backgroundColor: colors.surfaceContainerHigh }}>
          <Text accessibilityRole="header" style={[typography.headlineSmall, { color: colors.onSurface }]}>{t('loan_done_title')}</Text>
          <Text style={[typography.bodyMedium, { color: colors.onSurfaceVariant }]}>{t('loan_done_text', loan.title, n, n)}</Text>
          <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
            {action(t('onboarding_later'), onLater)}
            {action(t('loan_done_confirm'), onEnd)}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
