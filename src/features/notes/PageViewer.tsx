import { Image, Modal, Pressable, View } from 'react-native';
import { colors } from '@/theme/tokens';
import { Icon } from '@/ui/icons';
import { Text } from '@/ui/Text';

/** Full-size view of one page of the original note. */
export function PageViewer({ urls, page, onClose, onPage }: { urls: string[]; page: number | null; onClose: () => void; onPage: (n: number) => void }) {
  if (page === null) return null;
  const url = urls[page - 1];
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.92)', padding: 16, paddingTop: 48, gap: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={{ color: colors.inkText }} variant="label">Page {page} of {urls.length}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="close" color={colors.inkText} />
          </Pressable>
        </View>
        {url ? <Image source={{ uri: url }} accessibilityLabel={`Page ${page} of your note`} style={{ flex: 1, width: '100%' }} resizeMode="contain" /> : <View style={{ flex: 1 }} />}
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 12 }}>
          <Pressable accessibilityRole="button" accessibilityLabel="Previous page" disabled={page <= 1} onPress={() => onPage(page - 1)} style={{ minHeight: 44, paddingHorizontal: 18, borderRadius: 22, justifyContent: 'center', backgroundColor: '#222', opacity: page <= 1 ? 0.4 : 1 }}>
            <Text style={{ color: colors.inkText }} variant="label">Previous</Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Next page" disabled={page >= urls.length} onPress={() => onPage(page + 1)} style={{ minHeight: 44, paddingHorizontal: 18, borderRadius: 22, justifyContent: 'center', backgroundColor: '#222', opacity: page >= urls.length ? 0.4 : 1 }}>
            <Text style={{ color: colors.inkText }} variant="label">Next</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}
