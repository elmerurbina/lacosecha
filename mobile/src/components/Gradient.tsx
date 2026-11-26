/** Velo oscuro de arriba hacia abajo sobre la foto de portada (para que el texto sea legible). */
import { StyleSheet, View } from 'react-native';

// Muchos pasos pequeños para que no se noten franjas.
const STEPS = Array.from({ length: 40 }, (_, i) => 0.3 + 0.7 * (i / 39) ** 1.6);

export function LinearGradientLike() {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {STEPS.map((o, i) => <View key={i} style={{ flex: 1, backgroundColor: `rgba(10,10,10,${o.toFixed(3)})` }} />)}
    </View>
  );
}
