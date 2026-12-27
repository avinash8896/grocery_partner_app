import React, { Component } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    console.error('[ErrorBoundary]', error?.message || error);
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <View style={styles.root}>
        <Text style={styles.title}>Something went wrong</Text>
        <Text style={styles.sub}>Tap below to reload the screen safely.</Text>
        <Pressable onPress={() => this.setState({ hasError: false })} style={styles.btn}>
          <Text style={styles.btnText}>Reload App</Text>
        </Pressable>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28, backgroundColor: '#F1F5F9' },
  title: { fontSize: 20, fontWeight: '900', color: '#0F172A' },
  sub: { fontSize: 13.5, color: '#64748B', marginTop: 6, textAlign: 'center' },
  btn: { marginTop: 18, backgroundColor: '#0F172A', paddingHorizontal: 22, paddingVertical: 12, borderRadius: 12 },
  btnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },
});
