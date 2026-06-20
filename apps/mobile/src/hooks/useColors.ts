import { useColorScheme } from "react-native";
import colors from "@theme/colors";

export function useColors() {
  const scheme = useColorScheme();
  return { ...colors.light, radius: colors.radius };
}

export const fonts = {
  regular: "Cairo_400Regular",
  semiBold: "Cairo_600SemiBold",
  bold: "Cairo_700Bold",
  black: "Cairo_900Black",
} as const;
