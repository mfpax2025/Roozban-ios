/** Archive (Android boards 200-215): range, category chips, tabs «گزارش» / «پرداخت‌ها». */
import { useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { t } from '../../src/i18n/t';
import { ArchiveEmpty } from '../../src/ui/archive/ArchiveEmpty';
import { ArchiveHeader } from '../../src/ui/archive/ArchiveHeader';
import { RangeDialog } from '../../src/ui/archive/RangeDialog';
import { ReportTab } from '../../src/ui/archive/ReportTab';
import { emptyReportBody } from '../../src/ui/archive/archiveText';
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
      {a.tab === 'report' && (a.empty
        ? <ArchiveEmpty title={t('archive_report_empty_title')} body={emptyReportBody(a.report)} onShowAll={a.categories.size > 0 ? a.clearCategories : undefined} />
        : <ReportTab report={a.report} />)}
      {dialog && <RangeDialog value={a.report} onCancel={() => setDialog(false)} onConfirm={(r) => { a.setRange(r); setDialog(false); }} />}
    </SafeAreaView>
  );
}
