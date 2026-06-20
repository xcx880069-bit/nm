import { LiquidButton } from "@/components/ui";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";

const { width } = Dimensions.get("window");

const PAGES = [
  {
    icon: "play-circle" as const,
    title: "دراما لا تتوقف",
    subtitle: "آلاف الحلقات القصيرة في مكان واحد.\nاستمتع بوقتك أينما كنت.",
  },
  {
    icon: "cash" as const,
    title: "اكسب وأنت تشاهد",
    subtitle: "أكمل الحلقات، شارك الأصدقاء،\nواكسب عملات لفتح المحتوى المميز.",
  },
  {
    icon: "flash" as const,
    title: "بدون انتظار",
    subtitle: "حلقات قصيرة مصممة للحياة السريعة.\nابدأ وانتهِ في دقائق.",
  },
];

export default function OnboardingScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { completeOnboarding } = useAuth();
  const [page, setPage] = useState(0);
  const flatListRef = useRef<FlatList>(null);
  const iconScale = useRef(new Animated.Value(1)).current;
  const iconOpacity = useRef(new Animated.Value(1)).current;

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
    Animated.sequence([
      Animated.parallel([
        Animated.timing(iconScale, { toValue: 0.85, duration: 120, useNativeDriver: true }),
        Animated.timing(iconOpacity, { toValue: 0.6, duration: 120, useNativeDriver: true }),
      ]),
      Animated.parallel([
        Animated.spring(iconScale, { toValue: 1, tension: 70, friction: 6, useNativeDriver: true }),
        Animated.timing(iconOpacity, { toValue: 1, duration: 200, useNativeDriver: true }),
      ]),
    ]).start();
  };

  const next = async () => {
    if (page < PAGES.length - 1) {
      const newPage = page + 1;
      flatListRef.current?.scrollToOffset({ offset: newPage * width, animated: true });
      handlePageChange(newPage);
    } else {
      await completeOnboarding();
      router.replace("/terms");
    }
  };

  const skip = async () => {
    await completeOnboarding();
    router.replace("/terms");
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <TouchableOpacity onPress={skip} style={styles.skipBtn}>
        <Text style={styles.skipText}>تخطّى</Text>
      </TouchableOpacity>

      <FlatList
        ref={flatListRef}
        data={PAGES}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => {
          const newPage = Math.round(e.nativeEvent.contentOffset.x / width);
          handlePageChange(newPage);
        }}
        renderItem={({ item }) => (
          <View style={[styles.page, { width }]}>
            <Animated.View
              style={[
                styles.iconContainer,
                { transform: [{ scale: iconScale }], opacity: iconOpacity },
              ]}
            >
              <View style={styles.iconInner}>
                <Ionicons name={item.icon} size={64} color="#FFFFFF" />
              </View>
            </Animated.View>
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.subtitle}>{item.subtitle}</Text>
          </View>
        )}
        keyExtractor={(_, i) => i.toString()}
      />

      <View style={styles.footer}>
        <View style={styles.dots}>
          {PAGES.map((_, i) => (
            <Animated.View
              key={i}
              style={[
                styles.dot,
                {
                  width: page === i ? 28 : 6,
                  backgroundColor: page === i ? "#FFFFFF" : "#333333",
                },
              ]}
            />
          ))}
        </View>

        <TouchableOpacity onPress={next} style={styles.btn}>
          <Text style={styles.btnText}>
            {page === PAGES.length - 1 ? "ابدأ الآن" : "التالي"}
          </Text>
          <Ionicons name="arrow-forward" size={20} color="#000000" />
        </TouchableOpacity>

        <View style={{ height: insets.bottom + 12 }} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000000" },
  skipBtn: { alignSelf: "flex-end", padding: 20, paddingBottom: 0 },
  skipText: { fontSize: 14, fontWeight: "500", color: "#555555", letterSpacing: 0.3 },
  page: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 40,
    gap: 28,
  },
  iconContainer: {
    marginBottom: 8,
  },
  iconInner: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: "#141414",
    borderWidth: 1,
    borderColor: "#2A2A2A",
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 30,
    fontWeight: "800",
    textAlign: "center",
    letterSpacing: 0.3,
    color: "#FFFFFF",
  },
  subtitle: {
    fontSize: 16,
    textAlign: "center",
    lineHeight: 27,
    fontWeight: "400",
    color: "#A0A0A0",
  },
  footer: { paddingHorizontal: 24, gap: 24 },
  dots: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 },
  dot: { height: 4, borderRadius: 2 },
  btn: {
    height: 56,
    borderRadius: 16,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
  },
  btnText: { color: "#000000", fontSize: 16, fontWeight: "700" },
});
