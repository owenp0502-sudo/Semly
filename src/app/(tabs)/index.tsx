import { router } from 'expo-router';
import { Pressable } from 'react-native';
import { colors } from '@/theme/tokens';
import { EmptyState } from '@/ui/EmptyState';
import { Icon } from '@/ui/icons';
import { Screen } from '@/ui/Screen';

const today = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });

export default function Today() {
  return (
    <Screen
      title="Let’s build your semester."
      subtitle={today}
      right={
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add to Semly"
          onPress={() => router.push('/add')}
          style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' }}
        >
          <Icon name="plus" color={colors.inkText} strokeWidth={2} />
        </Pressable>
      }
    >
      <EmptyState
        title="Add your first syllabus"
        body="Snap a photo, upload a file or paste the text. Semly pulls out every deadline, grade weight and policy."
        actionLabel="Add a syllabus"
        onAction={() => router.push('/add')}
      />
    </Screen>
  );
}
