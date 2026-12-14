/** «پرداخت شد» / «وصول شد» (Android v1.5 §6.2, v1.6 B2): fixed width, ✓, 350 ms commit, one tap = one payment. */
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Pressable, Text } from 'react-native';
import { t } from '../../i18n/t';
import { paidDelay, shapes, typography, useTheme } from '../theme';
import { Icon } from '../icons/Icon';

export const PAID_BUTTON_WIDTH = 120;

interface Props { received?: boolean; onPaid: () => void }

export function PaidButton({ received = false, onPaid }: Props) {
  const { colors } = useTheme();
  const [pending, setPending] = useState(false);
  const [reduce, setReduce] = useState(false);
  const fired = useRef(false);
  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduce);
  }, []);

  const press = () => {
    if (fired.current) return; // a second tap never pays again
    fired.current = true;
    setPending(true);
    const delay = paidDelay(reduce);
    if (delay === 0) onPaid();
    else setTimeout(() => onPaid(), delay);
  };

  const label = t(received ? 'collected' : 'fin_paid');
  return (
    <Pressable
      onPress={press}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ busy: pending }}
      style={{
        width: PAID_BUTTON_WIDTH, height: 40, borderRadius: shapes.pill, backgroundColor: colors.primary,
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center', columnGap: 8,
      }}
    >
      {pending ? (
        <Icon testID="paid-check" name="check" color={colors.onPrimary} size={22} />
      ) : (
        <>
          <Text style={[typography.labelLarge, { color: colors.onPrimary }]}>{label}</Text>
          <Icon name="check" color={colors.onPrimary} />
        </>
      )}
    </Pressable>
  );
}
