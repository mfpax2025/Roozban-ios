/** Archive (Android boards 200-215): range, category chips, tabs «گزارش» / «پرداخت‌ها». */
import { useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArchiveHeader } from '../../src/ui/archive/ArchiveHeader';
import { RangeDialog } from '../../src/ui/archive/RangeDialog';
import { useArchive } from '../../src/ui/archive/useArchive';
import { useTheme } from '../../src/ui/theme';

export default function Archive() {
  const { colors } = useTheme();
  const a = useArchive();
  const [dialog, setDialog] = useState(false);
  const base = { flex: 1, backgroundColor: colors.background };
  if (!a) return <SafeAreaView style={base} />;
  return (
    <SafeAreaView style={base}>
      <ArchiveHeader a={a} onPickRange={() => setDialog(true)} />
      {dialog && <RangeDialog value={a.report} onCancel={() => setDialog(false)} onConfirm={(r) => { a.setRange(r); setDialog(false); }} />}
    </SafeAreaView>
  );
}
