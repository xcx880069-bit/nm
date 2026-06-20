/**
 * HOXBOX - HTML/JS Integration Page
 * 
 * Renders static HTML content with inline CSS and JS for web.
 * 🔒 SECURITY: Uses ONLY pre-sanitized static content - NO user input
 */
import React, { useEffect } from 'react';
import { View, StyleSheet, Linking, Text } from 'react-native';
import * as WebBrowser from 'expo-web-browser';

export default function HtmlPage() {
  useEffect(() => {
    // Open all links in browser
    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === 'A') {
        e.preventDefault();
        const href = (target as HTMLAnchorElement).href;
        if (href.startsWith('http')) {
          WebBrowser.openBrowserAsync(href);
        } else if (href.startsWith('hoxbox://')) {
          Linking.openURL(href);
        }
      }
    };
    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, []);

  // 🔒 This page renders only safe, static content
  // No dangerouslySetInnerHTML with user input
  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.logo}>HOXBOX</Text>
        <Text style={styles.subtitle}>مسلسلات وأفلام عربية</Text>
        <Text 
          style={styles.button}
          onPress={() => Linking.openURL('hoxbox://')}
        >
          فتح التطبيق
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  logo: {
    fontSize: 48,
    fontWeight: '900',
    color: '#fff',
    marginBottom: 20,
  },
  subtitle: {
    fontSize: 18,
    color: 'rgba(255,255,255,0.7)',
    marginBottom: 40,
  },
  button: {
    paddingVertical: 14,
    paddingHorizontal: 32,
    backgroundColor: '#fff',
    color: '#000',
    fontWeight: '700',
    fontSize: 16,
    borderRadius: 12,
  },
});
