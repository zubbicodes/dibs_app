/**
 * Themed replacement for React Native's Alert.alert.
 *
 * Alert.alert shows the OS-native dialog on Android/iOS (which ignores the app's
 * colour scheme) and does nothing at all on web. appAlert() has the same call
 * signature but renders <AppAlertHost /> (mounted once in app/_layout.tsx), so the
 * dialog looks the same on every platform.
 */

export type AppAlertButtonStyle = 'default' | 'cancel' | 'destructive';

export type AppAlertButton = {
  text?: string;
  style?: AppAlertButtonStyle;
  onPress?: () => void | Promise<void>;
};

export type AppAlertRequest = {
  id: number;
  title: string;
  message?: string;
  buttons: AppAlertButton[];
};

type Listener = () => void;

let queue: AppAlertRequest[] = [];
let nextId = 1;
const listeners = new Set<Listener>();

function emit() {
  for (const listener of listeners) listener();
}

export function appAlert(title: string, message?: string, buttons?: AppAlertButton[]) {
  queue = [
    ...queue,
    {
      id: nextId++,
      title,
      message,
      buttons: buttons && buttons.length > 0 ? buttons : [{ text: 'OK' }],
    },
  ];
  emit();
}

/** Removes the alert currently on screen. */
export function dismissAppAlert(id: number) {
  queue = queue.filter((item) => item.id !== id);
  emit();
}

export function subscribeAppAlert(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getCurrentAppAlert(): AppAlertRequest | null {
  return queue[0] ?? null;
}
