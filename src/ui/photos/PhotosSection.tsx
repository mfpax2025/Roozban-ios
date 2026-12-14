/** «تصاویر» section of the editor (boards 120–125): counter, thumbnails with ✕, add tile; disabled at the limit. */
import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import { localize } from '../../core/format/digits';
import { MAX_PHOTOS } from '../../domain/model/attachment';
import { getLanguage, t } from '../../i18n/t';
import { Icon } from '../icons/Icon';
import { shapes, typography, useTheme } from '../theme';
import type { Thumb } from './useEditorPhotos';

const SIZE = 76;

interface Props { photos: readonly Thumb[]; onAdd: () => void; onRemove: (index: number) => void; onOpen?: (index: number) => void }

export function PhotosSection({ photos, onAdd, onRemove, onOpen }: Props) {
  const { colors } = useTheme();
  const fa = getLanguage() === 'fa';
  const [n, max] = [localize(String(photos.length), fa), localize(String(MAX_PHOTOS), fa)];
  const full = photos.length >= MAX_PHOTOS;
  const hint = full ? t('photos_max', max) : photos.length === 0 ? t('photos_hint_empty', max) : null;
  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text accessibilityRole="header" style={[typography.labelLarge, { color: colors.onSurface }]}>{t('photos_section_title')}</Text>
        <Text accessibilityLabel={t('photos_count_cd', n, max)} style={[typography.labelMedium, { color: colors.onSurfaceVariant }]}>{t('photos_count', n, max)}</Text>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingTop: 8, paddingEnd: 8 }}>
        <Pressable
          onPress={onAdd} disabled={full} accessibilityRole="button" accessibilityLabel={t('photos_add_cd')} accessibilityState={{ disabled: full }}
          style={{ width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center', gap: 2, borderRadius: shapes.medium, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.outline, opacity: full ? 0.38 : 1 }}
        >
          <Icon name="camera" size={22} color={colors.primary} />
          <Text style={[typography.labelMedium, { color: colors.primary, textAlign: 'center' }]}>{t('photos_add')}</Text>
        </Pressable>
        {photos.map((p, i) => (
          <View key={p.key} style={{ width: SIZE, height: SIZE }}>
            <Pressable onPress={() => onOpen?.(i)} accessibilityRole="imagebutton" accessibilityLabel={t('photo_viewer_position_cd', localize(String(i + 1), fa), n)}>
              <Image source={{ uri: p.uri }} style={{ width: SIZE, height: SIZE, borderRadius: shapes.medium, backgroundColor: colors.surfaceVariant }} />
            </Pressable>
            <Pressable
              onPress={() => onRemove(i)} accessibilityRole="button" accessibilityLabel={t('photos_remove_cd', localize(String(i + 1), fa))} hitSlop={12}
              style={{ position: 'absolute', top: -8, end: -8, width: 24, height: 24, borderRadius: shapes.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.inverseSurface }}
            >
              <Icon name="close" size={14} color={colors.inverseOnSurface} />
            </Pressable>
          </View>
        ))}
      </ScrollView>
      {hint && <Text style={[typography.labelMedium, { color: colors.onSurfaceVariant }]}>{hint}</Text>}
    </View>
  );
}
