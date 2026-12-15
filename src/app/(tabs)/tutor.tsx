import { router } from 'expo-router';
import { EmptyState } from '@/ui/EmptyState';
import { Screen } from '@/ui/Screen';

export default function Tutor() {
  return (
    <Screen title="Tutor">
      <EmptyState
        title="Practice built from your classes"
        body="Add lecture slides and notes, and the tutor writes practice questions at your class’s level."
        actionLabel="Add class material"
        onAction={() => router.push('/add')}
      />
    </Screen>
  );
}
