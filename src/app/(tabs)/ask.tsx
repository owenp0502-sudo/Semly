import { router } from 'expo-router';
import { EmptyState } from '@/ui/EmptyState';
import { Screen } from '@/ui/Screen';

export default function Ask() {
  return (
    <Screen title="Ask">
      <EmptyState
        title="Ask anything about your classes"
        body="When’s my final? Does this class drop the lowest exam? Add a syllabus and Semly answers from it."
        actionLabel="Add a syllabus"
        onAction={() => router.push('/add')}
      />
    </Screen>
  );
}
