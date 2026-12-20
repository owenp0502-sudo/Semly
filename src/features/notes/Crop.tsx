import { useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import { colors } from '@/theme/tokens';
import { Text } from '@/ui/Text';
import { cropLayout } from './crop';

type Box = [number, number, number, number];

/** Shows only the boxed part of one of the student's own page images. Tapping opens the whole page. */
export function Crop({ uri, box, label, onPress }: { uri: string | null; box: Box; label: string; onPress: () => void }) {
  const [width, setWidth] = useState(0);
  const [aspect, setAspect] = useState(3 / 4);
  const MAX_H = 420;
  const first = width ? cropLayout(box, width, aspect) : null;
  // Tall figures shrink to fit instead of being cut off
  const frameWidth = first && first.frameHeight > MAX_H ? Math.round((width * MAX_H) / first.frameHeight) : width;
  const l = first ? cropLayout(box, frameWidth, aspect) : null;
  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ width: '100%', alignItems: 'center' }}>
    <Pressable accessibilityRole="imagebutton" accessibilityLabel={label} onPress={onPress}
      style={{ width: l ? frameWidth : '100%', height: l ? l.frameHeight : 160, borderRadius: 14, overflow: 'hidden', backgroundColor: colors.chip, borderWidth: 1, borderColor: colors.line }}>
      {uri && l ? (
        <Image source={{ uri }} onLoad={(e) => { const src = e.nativeEvent?.source; if (src?.width && src?.height) setAspect(src.width / src.height); }} style={{ position: 'absolute', width: l.imageWidth, height: l.imageHeight, left: l.left, top: l.top }} />
      ) : (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Text variant="sub" style={{ fontSize: 13 }}>Tap to see the page</Text>
        </View>
      )}
    </Pressable>
    </View>
  );
}
