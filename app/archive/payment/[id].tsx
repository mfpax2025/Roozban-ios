/** Payment detail (boards 134-137, v1.6.2 Q2): snapshot facts, receipts, top-bar ⋮ with unmark; nothing at the bottom. */
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getLanguage, t } from '../../../src/i18n/t';
import { PaymentFacts } from '../../../src/ui/archive/PaymentFacts';
import { confirmUnmark } from '../../../src/ui/archive/archiveText';
import { usePaymentDetail } from '../../../src/ui/archive/usePaymentDetail';
import { Icon } from '../../../src/ui/icons/Icon';
import { Snackbar } from '../../../src/ui/home/Snackbar';
import { AddPhotoSheet } from '../../../src/ui/photos/AddPhotoSheet';
import { PhotoViewer } from '../../../src/ui/photos/PhotoViewer';
import { PhotosSection } from '../../../src/ui/photos/PhotosSection';
import { shapes, spacing, typography, useTheme } from '../../../src/ui/theme';

export default function PaymentDetail() {
  const { colors } = useTheme();
  const fa = getLanguage() === 'fa';
  const { id } = useLocalSearchParams<{ id: string }>();
  const p = usePaymentDetail(Number(id));
  const [menu, setMenu] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [viewing, setViewing] = useState<number | null>(null);
  const touch = { width: spacing.minTouchTarget, height: spacing.minTouchTarget, alignItems: 'center' as const, justifyContent: 'center' as const };
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 4 }}>
        <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel={t('settings_back_cd')} style={touch}>
          <View style={{ transform: [{ scaleX: fa ? -1 : 1 }] }}><Icon name="arrowBack" size={24} color={colors.onSurface} /></View>
        </Pressable>
        <Text accessibilityRole="header" style={[typography.titleLarge, { flex: 1, color: colors.onBackground }]}>{t('payment_detail_title')}</Text>
        {p.canUnmark && (
          <Pressable onPress={() => setMenu(true)} accessibilityRole="button" accessibilityLabel={t('payment_detail_more_cd')} style={touch}>
            <Icon name="more" size={24} color={colors.onSurface} />
          </Pressable>
        )}
      </View>
      {p.payment && p.d && (
        <ScrollView contentContainerStyle={{ padding: spacing.screenPadding, gap: 24 }}>
          <PaymentFacts p={p.payment} zone={p.d.clock.zone} />
          <PhotosSection photos={p.photos} onAdd={() => setSheet(true)} onRemove={(i) => void p.remove(i)} onOpen={setViewing} />
        </ScrollView>
      )}
      {menu && (
        <Modal transparent visible animationType="fade" onRequestClose={() => setMenu(false)}>
          <Pressable accessibilityLabel={t('photo_viewer_close_cd')} onPress={() => setMenu(false)} style={{ flex: 1 }}>
            <View accessibilityRole="menu" style={{ position: 'absolute', top: 96, end: spacing.screenPadding, width: 240, paddingVertical: 8, borderRadius: shapes.medium, backgroundColor: colors.surfaceContainer }}>
              <Pressable accessibilityRole="menuitem" onPress={() => { setMenu(false); confirmUnmark(() => void p.unmark().then((ok) => ok && router.back())); }}
                style={{ flexDirection: 'row', alignItems: 'center', columnGap: 16, minHeight: spacing.minTouchTarget, paddingHorizontal: 16 }}>
                <Icon name="undo" size={20} color={colors.onSurfaceVariant} />
                <Text style={[typography.bodyLarge, { color: colors.onSurface }]}>{t('archive_unmark_action')}</Text>
              </Pressable>
            </View>
          </Pressable>
        </Modal>
      )}
      {viewing !== null && p.payment && <PhotoViewer photos={p.photos} initial={viewing} owner="PAYMENT" title={p.payment.title} onDelete={(i) => void p.remove(i)} onClose={() => setViewing(null)} />}
      {sheet && <AddPhotoSheet count={p.count} storage={p.storage} onClose={() => setSheet(false)} onChangeStorage={p.toggleStorage} onRequest={(kind) => { setSheet(false); void p.launch(kind); }} />}
      <Snackbar snack={p.savedInside ? { message: t('photo_saved_internal') } : null} onDismiss={p.clearSavedInside} />
    </SafeAreaView>
  );
}
