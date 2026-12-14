/** Full-screen photo viewer (boards 130–133): pager in reading order, pinch-zoom, share, delete (W3 wording per owner). */
import * as Sharing from 'expo-sharing';
import { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import PagerView from 'react-native-pager-view';
import { localize } from '../../core/format/digits';
import type { AttachmentOwnerType } from '../../domain/model/attachment';
import { getLanguage, t } from '../../i18n/t';
import { Icon, type IconName } from '../icons/Icon';
import { lightColors } from '../theme/colors';
import { shapes, spacing, typography, useTheme } from '../theme';
import { ZoomableImage } from './ZoomableImage';
import type { Thumb } from './useEditorPhotos';

interface Props {
  photos: readonly Thumb[]; initial: number; owner: AttachmentOwnerType; /** Reminder / payment title under the position. */ title: string;
  onDelete: (index: number) => void; onClose: () => void;
}

export function PhotoViewer({ photos, initial, owner, title, onDelete, onClose }: Props) {
  const { colors } = useTheme();
  const ink = lightColors.surfaceContainerLowest; // the viewer is dark in both themes: light foreground
  const fa = getLanguage() === 'fa';
  const [page, setPage] = useState(Math.min(initial, photos.length - 1));
  const current = photos[page];
  if (!current) return null;
  const [n, total] = [localize(String(page + 1), fa), localize(String(photos.length), fa)];
  const share = async () => { if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(current.uri, { mimeType: 'image/jpeg' }); };
  const confirm = () => Alert.alert(t(owner === 'REMINDER' ? 'photo_delete_reminder' : 'photo_delete_payment'), current.storage === 'GALLERY' ? t('photo_delete_gallery_note') : undefined, [
    { text: t('time_picker_cancel'), style: 'cancel' },
    { text: t('editor_delete_dialog_confirm'), style: 'destructive', onPress: () => { onDelete(page); setPage(Math.max(0, Math.min(page, photos.length - 2))); if (photos.length === 1) onClose(); } },
  ]);
  const action = (icon: IconName, label: string, onPress: () => void) => (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={{ width: spacing.minTouchTarget, height: spacing.minTouchTarget, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={icon} size={24} color={ink} />
    </Pressable>
  );
  return (
    <GestureHandlerRootView style={{ position: 'absolute', top: 0, bottom: 0, start: 0, end: 0, backgroundColor: colors.viewerBackground }} accessibilityViewIsModal>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingTop: 56, paddingHorizontal: 4 }}>
        {action('close', t('photo_viewer_close_cd'), onClose)}
        <View style={{ flex: 1 }}>
          <Text accessibilityLabel={t('photo_viewer_position_cd', n, total)} style={[typography.titleLarge, { color: ink }]}>{t('photo_viewer_position', n, total)}</Text>
          <Text numberOfLines={1} style={[typography.labelMedium, { color: lightColors.outlineVariant }]}>{current.storage === 'GALLERY' ? `${title} · ${t('photo_source_gallery')}` : title}</Text>
        </View>
        {action('share', t('photo_viewer_share_cd'), () => void share())}
        {action('trash', t('photo_viewer_delete_cd'), confirm)}
      </View>
      <PagerView key={photos.length} style={{ flex: 1 }} initialPage={page} layoutDirection={fa ? 'rtl' : 'ltr'} onPageSelected={(e) => setPage(e.nativeEvent.position)}>
        {photos.map((p, i) => <View key={p.key} style={{ justifyContent: 'center' }}><ZoomableImage uri={p.uri} label={t('photo_viewer_position_cd', localize(String(i + 1), fa), total)} /></View>)}
      </PagerView>
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8, paddingBottom: 48 }}>
        {photos.map((p, i) => <View key={p.key} style={{ width: 6, height: 6, borderRadius: shapes.pill, backgroundColor: i === page ? ink : lightColors.outline }} />)}
      </View>
    </GestureHandlerRootView>
  );
}
