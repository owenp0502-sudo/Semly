import { router } from 'expo-router';
import { EmptyState } from '@/ui/EmptyState';
import { Screen } from '@/ui/Screen';

export default function Vault() {
  return (
    <Screen title="Vault">
      <EmptyState
        title="Your vault is empty"
        body="Everything you add lands here, sorted by class: syllabi, lecture slides, notes and assignments."
        actionLabel="Add something"
        onAction={() => router.push('/add')}
      />
    </Screen>
  );
}
