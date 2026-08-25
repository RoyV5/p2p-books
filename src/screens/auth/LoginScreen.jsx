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

import { login as loginApi } from '../../api/auth';
import { useAuth } from '../../context/AuthContext';
import useKeyboardOffset from '../../hooks/useKeyboardOffset';

export default function LoginScreen({ navigation }) {
  const { login } = useAuth();
  const keyboardOffset = useKeyboardOffset();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

async function handleLogin() {
  setError(null);
  setLoading(true);

  try {
    const result = await loginApi(email, password);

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
        <Text style={styles.title}>My Library</Text>
        <Text style={styles.subtitle}>Log in to your library</Text>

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
          // keyboard's height mid-typing, which was causing a visible
          // jiggle as the field reflowed around it.
          textContentType={Platform.OS === 'ios' ? 'oneTimeCode' : undefined}
        />

        <TextInput
          style={styles.input}
          placeholder="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          textContentType="password"
        />

        {error && <Text style={styles.error}>{error}</Text>}

        <TouchableOpacity
          style={styles.button}
          onPress={handleLogin}
          disabled={loading}
        >
          {loading
            ? <ActivityIndicator color="white" />
            : <Text style={styles.buttonText}>Log in</Text>
          }
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => navigation.navigate('Register')}
        >
          <Text style={styles.link}>Create an account</Text>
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
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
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