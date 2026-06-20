import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";

const SECTIONS = [
  {
    title: "١. القبول بالشروط",
    body: `باستخدامك لتطبيق Sonday ("التطبيق")، فإنك توافق على الالتزام بهذه الشروط والأحكام. إذا كنت لا توافق على هذه الشروط، يرجى عدم استخدام التطبيق.

آخر تحديث: مايو ٢٠٢٥. نحتفظ بالحق في تعديل هذه الشروط في أي وقت، وسيتم إخطارك بأي تغييرات جوهرية.`,
  },
  {
    title: "٢. وصف الخدمة",
    body: `Sonday هو تطبيق عربي لمشاهدة المسلسلات الدرامية القصيرة. يتيح التطبيق للمستخدمين:
• مشاهدة حلقات مجانية دون تسجيل
• فتح حلقات مقفلة عبر مشاهدة إعلانات اختيارية
• كسب عملات رقمية من خلال المشاهدة والتفاعل
• متابعة المسلسلات وإنشاء قائمة مشاهدة شخصية`,
  },
  {
    title: "٣. حساب المستخدم",
    body: `• يجب أن تكون بعمر ١٣ عاماً أو أكثر لإنشاء حساب.
• أنت مسؤول عن الحفاظ على سرية كلمة مرورك.
• يُمنع إنشاء أكثر من حساب واحد لنفس الشخص.
• يمكنك حذف حسابك في أي وقت من إعدادات التطبيق، وسيتم حذف جميع بياناتك الشخصية خلال ٣٠ يوماً.
• نحتفظ بالحق في تعليق أو إلغاء الحسابات التي تنتهك هذه الشروط.`,
  },
  {
    title: "٤. نظام العملات والمكافآت",
    body: `• العملات في Sonday مجانية تماماً ولا يمكن شراؤها بالمال.
• تُكسب العملات من خلال: المكافآت اليومية، إتمام الحلقات، مشاهدة الإعلانات الاختيارية.
• العملات المكتسبة غير قابلة للتحويل أو الاسترداد نقداً.
• لا تمثل العملات أي قيمة مالية حقيقية.
• نحتفظ بالحق في تعديل نظام العملات بإشعار مسبق.`,
  },
  {
    title: "٥. نظام الإعلانات",
    body: `• يمكن للمستخدمين مشاهدة إعلانات اختيارية لفتح المحتوى المقفل.
• الإعلانات لا يمكن تخطيها خلال مدة العرض.
• مشاهدة الإعلانات تمنح المستخدم عملات مجانية وتفتح الحلقات.
• جميع الإعلانات المعروضة تخضع لمعايير ملائمة المحتوى.`,
  },
  {
    title: "٦. الملكية الفكرية",
    body: `• جميع المحتويات في التطبيق (مقاطع الفيديو، الصور، النصوص) محمية بحقوق الملكية الفكرية.
• يُمنع تنزيل أو نسخ أو إعادة توزيع أي محتوى من التطبيق.
• علامة Sonday التجارية وشعارها ملكية حصرية للشركة.`,
  },
  {
    title: "٧. قواعد الاستخدام المقبول",
    body: `يُحظر على المستخدمين:
• محاولة اختراق أو تعطيل أنظمة التطبيق.
• استخدام برامج آلية (bots) لكسب العملات أو التلاعب بالسجلات.
• نشر أي محتوى مسيء أو غير لائق.
• انتهاك حقوق المستخدمين الآخرين.
• التلاعب بنظام التقييمات أو سجل المشاهدة.`,
  },
  {
    title: "٨. إخلاء المسؤولية وتحديدها",
    body: `يُقدَّم التطبيق "كما هو" دون أي ضمانات صريحة أو ضمنية. لا تتحمل شركة Sonday المسؤولية عن:
• انقطاع الخدمة أو الأعطال التقنية.
• فقدان البيانات أو العملات نتيجة ظروف خارجة عن إرادتنا.
• الأضرار الناجمة عن استخدام التطبيق بطريقة تخالف هذه الشروط.

الحد الأقصى لمسؤوليتنا هو المبلغ الذي دفعته (إن وجد) مقابل الخدمة في الثلاثة أشهر السابقة.`,
  },
  {
    title: "٩. إنهاء الخدمة وحذف الحساب",
    body: `• يحق للمستخدم حذف حسابه في أي وقت من خلال: الملف الشخصي ← الإعدادات ← حذف الحساب.
• عند الحذف، يتم مسح جميع البيانات الشخصية خلال ٣٠ يوماً.
• يحق لنا إنهاء حسابك فوراً في حالة انتهاك جسيم للشروط.
• انتهاء الخدمة لا يُلزمنا برد أي شيء إذا لم يكن هناك أي مدفوعات.`,
  },
  {
    title: "١٠. القانون المطبق والاختصاص القضائي",
    body: `تخضع هذه الشروط لقوانين المملكة العربية السعودية (أو البلد الذي تعمل منه الشركة). أي نزاع ينشأ عن هذه الشروط يخضع للاختصاص القضائي المختص.`,
  },
  {
    title: "١١. التواصل معنا",
    body: `لأي استفسارات قانونية أو شكاوى، يرجى التواصل عبر:
📞 01226282928
📧 support@sonday.app

نلتزم بالرد على جميع الاستفسارات خلال ٧ أيام عمل.`,
  },
];

export default function TermsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { acceptTerms, hasAcceptedTerms } = useAuth();
  const fromSettings = hasAcceptedTerms;

  const handleAccept = async () => {
    await acceptTerms();
    router.replace("/sign-in");
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + 8, borderBottomColor: colors.border }]}>
        {fromSettings && (
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="arrow-forward" size={24} color={colors.textPrimary} />
          </TouchableOpacity>
        )}
        <Text style={[styles.title, { color: colors.textPrimary }]}>الشروط والأحكام</Text>
        {fromSettings && <View style={{ width: 24 }} />}
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={[styles.badge, { backgroundColor: `${colors.primary}20`, borderColor: `${colors.primary}40` }]}>
          <Ionicons name="shield-checkmark" size={18} color={colors.primary} />
          <Text style={[styles.badgeText, { color: colors.primary }]}>
            متوافق مع متطلبات Google Play وApple App Store
          </Text>
        </View>

        {SECTIONS.map((sec) => (
          <View key={sec.title} style={styles.section}>
            <Text style={[styles.secTitle, { color: colors.textPrimary }]}>{sec.title}</Text>
            <Text style={[styles.secBody, { color: colors.textSecondary }]}>{sec.body}</Text>
          </View>
        ))}

        <View style={[styles.lastUpdate, { borderTopColor: colors.border }]}>
          <Text style={[styles.lastUpdateText, { color: colors.textTertiary }]}>
            آخر تحديث: مايو ٢٠٢٥ • الإصدار ١.٠.٠
          </Text>
        </View>
      </ScrollView>

      {!fromSettings && (
        <View style={[styles.footer, { paddingBottom: insets.bottom + 16, borderTopColor: colors.border }]}>
          <TouchableOpacity onPress={handleAccept} style={[styles.acceptBtn, { backgroundColor: colors.primary }]}>
            <Ionicons name="checkmark-circle" size={20} color="#fff" />
            <Text style={styles.acceptText}>أوافق على الشروط والأحكام</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
    gap: 12,
  },
  title: { fontSize: 20, fontWeight: "800", textAlign: "right", flex: 1 },
  content: { padding: 20, gap: 0 },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 20,
  },
  badgeText: { fontSize: 12, fontWeight: "600", flex: 1, textAlign: "right" },
  section: { marginBottom: 20 },
  secTitle: { fontSize: 15, fontWeight: "800", textAlign: "right", marginBottom: 8 },
  secBody: { fontSize: 13, lineHeight: 24, textAlign: "right" },
  lastUpdate: { borderTopWidth: 1, paddingTop: 16, marginTop: 8 },
  lastUpdateText: { fontSize: 11, textAlign: "center" },
  footer: { paddingHorizontal: 20, paddingTop: 12, borderTopWidth: 1 },
  acceptBtn: {
    height: 54,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  acceptText: { color: "#fff", fontSize: 15, fontWeight: "700" },
});
