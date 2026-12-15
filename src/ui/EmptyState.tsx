import { View } from 'react-native';
import { Button } from './Button';
import { Card } from './Card';
import { Text } from './Text';

type Props = { title: string; body: string; actionLabel?: string; onAction?: () => void };

export function EmptyState({ title, body, actionLabel, onAction }: Props) {
  return (
    <Card style={{ padding: 22, gap: 14 }}>
      <View style={{ gap: 6 }}>
        <Text variant="title">{title}</Text>
        <Text variant="sub" style={{ fontSize: 14, lineHeight: 20, maxWidth: 620 }}>{body}</Text>
      </View>
      {actionLabel && onAction ? <Button label={actionLabel} onPress={onAction} style={{ alignSelf: 'flex-start' }} /> : null}
    </Card>
  );
}
