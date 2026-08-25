import React, { useState } from 'react';
import {
  Animated,
  Platform,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
} from 'react-native';

import { register } from '../../api/auth';
import { useAuth } from '../../context/AuthContext';
import useKeyboardOffset from '../../hooks/useKeyboardOffset';

export default function RegisterScreen({ navigation }) {
  const { login } = useAuth();
  const keyboardOffset = useKeyboardOffset();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [handle, setHandle] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  async function handleRegister() {
    setError(null);
    setLoading(true);

    try {
      const result = await register(
        email,
        password,
        handle
      );

      login(result);
    } catch (err) {
      setError(
        err.response?.data?.error ||
        'Could not connect to the server'
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <Animated.View style={[styles.flex, { paddingBottom: keyboardOffset }]}>
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.title}>Create account</Text>

        <TextInput
          style={styles.input}
          placeholder="Handle"
          value={handle}
          onChangeText={setHandle}
          autoCapitalize="none"
          autoComplete="off"
          autoCorrect={false}
          // See the Email field below - same fix, same reason.
          textContentType={Platform.OS === 'ios' ? 'oneTimeCode' : undefined}
        />

        <TextInput
          style={styles.input}
          placeholder="Email"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          autoComplete="off"
          autoCorrect={false}
          // Suppresses iOS's QuickType "Passwords" suggestion bar on
          // this field - without it, the bar's appearance changes the
          // keyboard's height mid-typing, which causes a visible
          // jiggle as the field reflows around it.
          textContentType={Platform.OS === 'ios' ? 'oneTimeCode' : undefined}
        />

        <TextInput
          style={styles.input}
          placeholder="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          // newPassword (not password) - this field creates an
          // account's password rather than filling in an existing
          // one, which is what lets iOS offer to generate/save a
          // strong password here instead of just autofill-suggesting.
          textContentType="newPassword"
        />

        {error && <Text style={styles.error}>{error}</Text>}

        <TouchableOpacity
          style={styles.button}
          onPress={handleRegister}
          disabled={loading}
        >
          {loading
            ? <ActivityIndicator color="white" />
            : <Text style={styles.buttonText}>Register</Text>
          }
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.link}>Back to login</Text>
        </TouchableOpacity>
      </ScrollView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 30,
  },
  title: {
    fontSize: 30,
    fontWeight: 'bold',
    marginBottom: 30,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    padding: 14,
    marginBottom: 12,
    backgroundColor: 'white',
  },
  button: {
    backgroundColor: '#222',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonText: {
    color: 'white',
    fontWeight: 'bold',
  },
  link: {
    textAlign: 'center',
    marginTop: 20,
  },
  error: {
    color: 'red',
    marginBottom: 10,
  },
});