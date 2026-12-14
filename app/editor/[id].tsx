import { useLocalSearchParams } from 'expo-router';
import { EditorScreen } from '../../src/ui/editor/EditorScreen';

export default function EditReminder() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <EditorScreen id={Number(id)} />;
}
