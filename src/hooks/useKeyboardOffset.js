import { useEffect, useRef } from 'react';
import { Animated, Easing, Keyboard, Platform } from 'react-native';

// A fixed, symmetric animation for both directions - the OS's own
// keyboard show/hide events don't always report the same duration or
// curve (Android in particular commonly reports a slower, different
// close than open), which reads as an inconsistent, sluggish close
// even when the open felt snappy. Driving both with the same short
// duration/easing removes that asymmetry entirely.
const ANIMATION_DURATION_MS = 180;

// Returns an Animated.Value tracking the keyboard's height (0 when
// hidden) - apply it directly as `paddingBottom` (or similar) to keep
// the focused field clear of the keyboard.
//
// iOS-only by design: Android already resizes the window natively for
// the keyboard (the default `softwareKeyboardLayoutMode`), so adding a
// second, JS-driven offset on top of that would double-compensate.
// iOS never does this itself, which is why it needs one here.
export default function useKeyboardOffset() {
  const offset = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (Platform.OS !== 'ios') {
      return;
    }

    function animateTo(toValue) {
      Animated.timing(offset, {
        toValue,
        duration: ANIMATION_DURATION_MS,
        easing: Easing.out(Easing.ease),
        useNativeDriver: false
      }).start();
    }

    const showSubscription = Keyboard.addListener('keyboardWillShow', (event) => {
      animateTo(event.endCoordinates.height);
    });

    const hideSubscription = Keyboard.addListener('keyboardWillHide', () => {
      animateTo(0);
    });

    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, [offset]);

  return offset;
}
