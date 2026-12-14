/** Archive (Android boards 200-215): range, category chips, tabs «گزارش» / «پرداخت‌ها». */
import { useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { t } from '../../src/i18n/t';
import { jalaliOf } from '../../src/core/zone';
import { ArchiveEmpty } from '../../src/ui/archive/ArchiveEmpty';
import { ArchiveHeader } from '../../src/ui/archive/ArchiveHeader';
import { PaymentsTab } from '../../src/ui/archive/PaymentsTab';
import { RangeDialog } from '../../src/ui/archive/RangeDialog';
import { ReportTab } from '../../src/ui/archive/ReportTab';
import { emptyReportBody, monthLabel } from '../../src/ui/archive/archiveText';
import { useArchive } from '../../src/ui/archive/useArchive';
import { EnterView } from '../../src/ui/components/Motion';
import { Snackbar } from '../../src/ui/home/Snackbar';
import { AddPhotoSheet } from '../../src/ui/photos/AddPhotoSheet';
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
      <EnterView key={a.tab}>
      {a.tab === 'report' && (a.empty
        ? <ArchiveEmpty title={t('archive_report_empty_title')} body={emptyReportBody(a.report)} onShowAll={a.categories.size > 0 ? a.clearCategories : undefined} />
        : <ReportTab report={a.report} />)}
      {a.tab === 'payments' && (a.empty
        ? <ArchiveEmpty title={t('archive_empty_title')} body={t('archive_empty_body')} onShowAll={a.categories.size > 0 ? a.clearCategories : undefined} />
        : <PaymentsTab a={a} />)}
      </EnterView>
      {a.sheet && (
        <AddPhotoSheet header={t('receipt_sheet_header', a.sheet.payment.title, monthLabel(jalaliOf(a.sheet.payment.dueEpochDay)))} count={a.sheet.count} storage={a.storage}
          onClose={a.closeSheet} onChangeStorage={a.toggleStorage} onRequest={(kind) => void a.launch(kind)} />
      )}
      <Snackbar snack={a.snack} onDismiss={a.dismissSnack} />
      {dialog && <RangeDialog value={a.report} onCancel={() => setDialog(false)} onConfirm={(r) => { a.setRange(r); setDialog(false); }} />}
    </SafeAreaView>
  );
}
