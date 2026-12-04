import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useCallback, useSyncExternalStore } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Colors, FontFamilies } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import {
  dismissAppAlert,
  getCurrentAppAlert,
  subscribeAppAlert,
  type AppAlertButton,
  type AppAlertRequest,
} from '@/lib/app-alert';

type Tone = 'success' | 'danger' | 'info';

const SUCCESS_WORDS = /\b(saved|approved|updated|complete|sent|success|done)\b/i;
const DANGER_WORDS = /\b(error|failed|denied|invalid|unavailable|not)\b/i;

function toneFor(alert: AppAlertRequest): Tone {
  if (alert.buttons.some((button) => button.style === 'destructive')) return 'danger';
  if (SUCCESS_WORDS.test(alert.title)) return 'success';
  if (DANGER_WORDS.test(alert.title)) return 'danger';
  return 'info';
}

const TONE_ICON: Record<Tone, keyof typeof MaterialIcons.glyphMap> = {
  success: 'check-circle-outline',
  danger: 'error-outline',
  info: 'info-outline',
};

export function AppAlertHost() {
  const alert = useSyncExternalStore(subscribeAppAlert, getCurrentAppAlert, getCurrentAppAlert);
  const colorScheme = useColorScheme() ?? 'light';
  const theme = Colors[colorScheme];

  const press = useCallback(
    (current: AppAlertRequest, button?: AppAlertButton) => {
      dismissAppAlert(current.id);
      if (button?.onPress) {
        void Promise.resolve(button.onPress()).catch((error) => console.error(error));
      }
    },
    []
  );

  if (!alert) return null;

  const tone = toneFor(alert);
  const toneColor = tone === 'success' ? theme.success : tone === 'danger' ? theme.danger : theme.accent;
  const cancelButton = alert.buttons.find((button) => button.style === 'cancel');
  const stacked = alert.buttons.length > 2;

  return (
    <Modal
      transparent
      visible
      animationType="fade"
      statusBarTranslucent
      onRequestClose={() => press(alert, cancelButton)}>
      <View style={[styles.backdrop, { backgroundColor: colorScheme === 'dark' ? 'rgba(0,0,0,0.7)' : 'rgba(15,26,43,0.45)' }]}>
        <View
          accessibilityRole="alert"
          style={[
            styles.card,
            {
              backgroundColor: colorScheme === 'dark' ? '#11141C' : theme.surface,
              borderColor: theme.cardTintBorder,
            },
          ]}>
          <View style={[styles.iconWrap, { backgroundColor: `${toneColor}1F` }]}>
            <MaterialIcons name={TONE_ICON[tone]} size={28} color={toneColor} />
          </View>

          <ThemedText style={[styles.title, { color: theme.text }]}>{alert.title}</ThemedText>
          {alert.message ? (
            <ThemedText style={[styles.message, { color: theme.mutedText }]}>{alert.message}</ThemedText>
          ) : null}

          <View style={[styles.buttons, stacked ? styles.buttonsStacked : null]}>
            {alert.buttons.map((button, index) => {
              const isCancel = button.style === 'cancel';
              const isDestructive = button.style === 'destructive';
              const background = isCancel ? 'transparent' : isDestructive ? theme.danger : theme.primary;
              return (
                <Pressable
                  key={`${button.text ?? 'OK'}-${index}`}
                  accessibilityRole="button"
                  onPress={() => press(alert, button)}
                  style={({ pressed }) => [
                    styles.button,
                    stacked ? styles.buttonStacked : null,
                    {
                      backgroundColor: background,
                      borderColor: isCancel ? theme.inputBorder : background,
                      opacity: pressed ? 0.8 : 1,
                    },
                  ]}>
                  <ThemedText
                    style={[styles.buttonText, { color: isCancel ? theme.text : '#FFFFFF' }]}
                    numberOfLines={1}>
                    {button.text ?? 'OK'}
                  </ThemedText>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 24,
    paddingTop: 26,
    paddingBottom: 22,
    alignItems: 'center',
  },
  iconWrap: {
    width: 56,
    height: 56,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  title: {
    fontFamily: FontFamilies.semiBold,
    fontSize: 18,
    lineHeight: 26,
    textAlign: 'center',
    marginBottom: 6,
  },
  message: {
    fontFamily: FontFamilies.regular,
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
  },
  buttons: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 22,
    alignSelf: 'stretch',
  },
  buttonsStacked: {
    flexDirection: 'column',
  },
  button: {
    flex: 1,
    height: 46,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  buttonStacked: {
    flex: 0,
    alignSelf: 'stretch',
  },
  buttonText: {
    fontFamily: FontFamilies.semiBold,
    fontSize: 14,
  },
});
