/** Add-photo bottom sheet (boards 126/127). It only REQUESTS a launch (I8): the screen closes it and launches the picker. */
import { Pressable, Text, View } from 'react-native';
import { localize } from '../../core/format/digits';
import { MAX_PHOTOS, type PhotoStorage } from '../../domain/model/attachment';
import { getLanguage, t } from '../../i18n/t';
import { Icon, type IconName } from '../icons/Icon';
import { shapes, typography, useTheme } from '../theme';

interface Props { /** Context line under the title, e.g. «رسید برای: …». */ header?: string; count: number; storage: PhotoStorage; onRequest: (kind: 'camera' | 'library') => void; onChangeStorage: () => void; onClose: () => void }

export function AddPhotoSheet({ header, count, storage, onRequest, onChangeStorage, onClose }: Props) {
  const { colors } = useTheme();
  const fa = getLanguage() === 'fa';
  const tile = (kind: 'camera' | 'library', icon: IconName, label: string) => (
    <Pressable onPress={() => onRequest(kind)} accessibilityRole="button" style={{ flex: 1, height: 112, alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: shapes.large, backgroundColor: colors.primaryContainer }}>
      <View style={{ width: 48, height: 48, borderRadius: shapes.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceContainerLowest }}>
        <Icon name={icon} size={24} color={colors.primary} />
      </View>
      <Text style={[typography.labelLarge, { color: colors.onPrimaryContainer }]}>{label}</Text>
    </Pressable>
  );
  return (
    <View style={{ position: 'absolute', top: 0, bottom: 0, start: 0, end: 0, justifyContent: 'flex-end' }}>
      <Pressable accessibilityLabel={t('photo_viewer_close_cd')} onPress={onClose} style={{ position: 'absolute', top: 0, bottom: 0, start: 0, end: 0, backgroundColor: colors.scrim, opacity: colors.scrimAlpha }} />
      <View accessibilityViewIsModal style={{ gap: 16, padding: 24, borderTopStartRadius: shapes.extraLarge, borderTopEndRadius: shapes.extraLarge, backgroundColor: colors.surfaceContainerLow }}>
        <View style={{ alignSelf: 'center', width: 32, height: 4, borderRadius: shapes.pill, backgroundColor: colors.outlineVariant }} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text accessibilityRole="header" style={[typography.titleLarge, { color: colors.onSurface }]}>{t('add_photo_title')}</Text>
          <Text style={[typography.labelMedium, { color: colors.onSurfaceVariant }]}>{t('add_photo_free', localize(String(MAX_PHOTOS - count), fa), localize(String(MAX_PHOTOS), fa))}</Text>
        </View>
        {header && <Text style={[typography.labelLarge, { color: colors.onSurface }]}>{header}</Text>}
        <View style={{ flexDirection: 'row', gap: 12 }}>
          {tile('camera', 'camera', t('add_photo_camera'))}
          {tile('library', 'image', t('add_photo_gallery'))}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.outlineVariant }}>
          <Icon name="folder" size={20} color={colors.onSurfaceVariant} />
          <Text style={[typography.bodyMedium, { flex: 1, color: colors.onSurfaceVariant }]}>
            {t('add_photo_saved_in')} <Text style={[typography.labelLarge, { color: colors.onSurface }]}>{t(storage === 'GALLERY' ? 'settings_photo_gallery' : 'settings_photo_internal')}</Text>
          </Text>
          <Pressable onPress={onChangeStorage} accessibilityRole="button" style={{ minHeight: 48, justifyContent: 'center' }}>
            <Text style={[typography.labelLarge, { color: colors.primary }]}>{t('add_photo_change')}</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}
