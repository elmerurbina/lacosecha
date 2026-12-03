/* Simulaciones de módulos nativos para las pruebas (Jest no ejecuta código Android). */
import mockAsyncStorage from '@react-native-async-storage/async-storage/jest/async-storage-mock';

jest.mock('@react-native-async-storage/async-storage', () => mockAsyncStorage);

jest.mock('expo-constants', () => {
  const app = jest.requireActual('./app.json');
  return { __esModule: true, default: { expoConfig: app.expo } };
});

jest.mock('expo-video', () => {
  const { View } = jest.requireActual('react-native');
  const player = { play: jest.fn(), pause: jest.fn() };
  return {
    __player: player,
    useVideoPlayer: () => player,
    VideoView: (props: object) => {
      const React = jest.requireActual('react');
      return React.createElement(View, { ...props, testID: 'video-view' });
    },
  };
});

jest.mock('react-native-webview', () => {
  const { View } = jest.requireActual('react-native');
  const React = jest.requireActual('react');
  const injectJavaScript = jest.fn();
  const WebView = React.forwardRef((props: { source?: { uri?: string; html?: string }; testID?: string }, ref: unknown) => {
    React.useImperativeHandle(ref, () => ({ injectJavaScript }));
    return React.createElement(View, { testID: 'webview', accessibilityHint: props.source?.uri ?? props.source?.html });
  });
  WebView.displayName = 'WebView';
  return { WebView, __injectJavaScript: injectJavaScript };
});

jest.mock('expo-crypto', () => ({ randomUUID: () => '00000000-0000-4000-8000-000000000000' }));

// Por defecto, ninguna prueba sale a la red.
beforeEach(() => {
  globalThis.fetch = jest.fn(() => Promise.reject(new Error('offline'))) as unknown as typeof fetch;
});

// Márgenes seguros simulados (en la app los da SafeAreaProvider).
jest.mock('react-native-safe-area-context', () => jest.requireActual('react-native-safe-area-context/jest/mock').default);

// Reproductor de audio simulado: guarda las llamadas para verificarlas.
jest.mock('expo-audio', () => {
  const player = { play: jest.fn(), pause: jest.fn(), seekTo: jest.fn(() => Promise.resolve()) };
  return {
    __player: player,
    useAudioPlayer: () => player,
    useAudioPlayerStatus: () => ({ playing: false, currentTime: 75, duration: 3725, isLoaded: true, isBuffering: false, didJustFinish: false }),
    setAudioModeAsync: jest.fn(() => Promise.resolve()),
  };
});
