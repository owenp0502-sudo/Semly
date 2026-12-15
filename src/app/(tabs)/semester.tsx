import { router } from 'expo-router';
import { EmptyState } from '@/ui/EmptyState';
import { Screen } from '@/ui/Screen';

export default function Semester() {
  return (
    <Screen title="Semester">
      <EmptyState
        title="Your semester shows up here"
        body="Every deadline from your syllabi, week by week, with your heaviest weeks flagged."
        actionLabel="Add a syllabus"
        onAction={() => router.push('/add')}
      />
    </Screen>
  );
}
