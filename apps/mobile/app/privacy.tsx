import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";

const SECTIONS = [
  {
    title: "مقدمة",
    body: `نحن في Sonday نحترم خصوصيتك ونلتزم بحماية بياناتك الشخصية. توضح هذه السياسة ما نجمعه من معلومات، وكيف نستخدمها، وكيف نحميها.

تنطبق هذه السياسة على جميع مستخدمي تطبيق Sonday على iOS وAndroid.`,
  },
  {
    title: "المعلومات التي نجمعها",
    body: `أ) معلومات تقدمها أنت مباشرة:
• الاسم وعنوان البريد الإلكتروني عند التسجيل
• تفضيلاتك وإعداداتك في التطبيق

ب) معلومات نجمعها تلقائياً:
• عنوان IP الخاص بك (لحماية النظام ومنع التلاعب)
• سجل المشاهدة والحلقات التي شاهدتها
• التقييمات والإعجابات التي أضفتها
• بيانات الاستخدام (وقت المشاهدة، أنماط الاستخدام)
• معلومات الجهاز (نوع الجهاز، نسخة نظام التشغيل)`,
  },
  {
    title: "كيف نستخدم معلوماتك",
    body: `نستخدم معلوماتك للأغراض التالية:
• تقديم الخدمة وتحسينها
• منع الاحتيال والتلاعب في سجلات المشاهدة والتقييمات
• تخصيص تجربة المشاهدة وفق تفضيلاتك
• إرسال إشعارات مهمة تتعلق بالخدمة
• الامتثال للالتزامات القانونية
• تحليل استخدام التطبيق لتحسين الأداء`,
  },
  {
    title: "ربط السجلات بعنوان IP",
    body: `لضمان نزاهة نظام التقييمات وسجل المشاهدة والإعجابات، نقوم بربط هذه السجلات بعنوان IP الخاص بك. هذا الإجراء:
• يمنع التلاعب بالإحصاءات والتقييمات
• يضمن أن كل مستخدم يُعبر عن رأيه مرة واحدة فقط
• يحمي نزاهة المنصة ومصداقية المحتوى
• لا يُستخدم لأغراض التسويق أو المراقبة الشخصية`,
  },
  {
    title: "مشاركة المعلومات مع الأطراف الثالثة",
    body: `نحن لا نبيع معلوماتك الشخصية لأي طرف ثالث. قد نشارك معلوماتك فقط في الحالات التالية:
• عند الاقتضاء القانوني أو بأمر قضائي
• مع مزودي الخدمات الذين يساعدوننا في تشغيل التطبيق (بموجب اتفاقيات سرية)
• لحماية حقوقنا القانونية أو ممتلكاتنا

موفرو الإعلانات: قد يستخدم موفرو الإعلانات ملفات تعريف الارتباط لعرض إعلانات ذات صلة. يخضع استخدامهم لسياسات الخصوصية الخاصة بهم.`,
  },
  {
    title: "الأمان وحماية البيانات",
    body: `نتخذ تدابير أمنية مناسبة لحماية معلوماتك:
• تشفير البيانات أثناء النقل (HTTPS/TLS)
• تخزين آمن للبيانات الحساسة
• قيود صارمة على الوصول إلى البيانات الشخصية
• مراجعات أمنية دورية

على الرغم من جهودنا، لا يمكن ضمان الأمان الكامل لأي نظام إلكتروني.`,
  },
  {
    title: "حقوق المستخدم",
    body: `وفقاً للوائح حماية البيانات (GDPR وCCPA وغيرها)، يحق لك:
• الوصول: طلب نسخة من بياناتك الشخصية
• التصحيح: تصحيح أي بيانات غير دقيقة
• الحذف: طلب حذف بياناتك ("الحق في النسيان")
• التقييد: تقييد معالجة بياناتك
• الاعتراض: الاعتراض على معالجة بياناتك

لممارسة هذه الحقوق: ادخل إلى إعدادات التطبيق ← حذف الحساب، أو تواصل معنا على support@sonday.app`,
  },
  {
    title: "خصوصية الأطفال",
    body: `Sonday غير مخصص للأطفال دون سن ١٣ عاماً. نحن لا نجمع معلومات شخصية عن الأطفال دون سن ١٣ عاماً عن قصد. إذا علمنا بأننا جمعنا مثل هذه المعلومات، سنحذفها فوراً.

إذا كنت ولياً أو وصياً وتعتقد أن طفلك قدّم معلومات شخصية، يرجى التواصل معنا.`,
  },
  {
    title: "الاحتفاظ بالبيانات",
    body: `• نحتفظ ببياناتك طالما حسابك نشط.
• عند حذف حسابك، يتم حذف بياناتك الشخصية خلال ٣٠ يوماً.
• قد نحتفظ ببعض البيانات المجهولة الهوية لأغراض إحصائية.
• سجلات الأمان قد تُحتفظ بها لفترة أطول وفقاً للمتطلبات القانونية.`,
  },
  {
    title: "التغييرات على هذه السياسة",
    body: `قد نحدّث هذه السياسة من وقت لآخر. سنخطرك بأي تغييرات جوهرية عبر:
• إشعار داخل التطبيق
• رسالة بريد إلكتروني (إن كنت مسجلاً)

مواصلة استخدام التطبيق بعد التحديث يعني قبولك للسياسة الجديدة.`,
  },
  {
    title: "التواصل معنا",
    body: `مسؤول حماية البيانات:
📧 privacy@sonday.app
📞 01226282928

نلتزم بالرد على طلبات الخصوصية خلال ٣٠ يوماً.`,
  },
];

export default function PrivacyScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + 8, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-forward" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: colors.textPrimary }]}>سياسة الخصوصية</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={[styles.badge, { backgroundColor: `${colors.success}15`, borderColor: `${colors.success}40` }]}>
          <Ionicons name="shield-checkmark" size={18} color={colors.success} />
          <Text style={[styles.badgeText, { color: colors.success }]}>
            متوافقة مع GDPR • CCPA • متطلبات المتاجر
          </Text>
        </View>

        {SECTIONS.map((sec) => (
          <View key={sec.title} style={styles.section}>
            <Text style={[styles.secTitle, { color: colors.textPrimary }]}>{sec.title}</Text>
            <Text style={[styles.secBody, { color: colors.textSecondary }]}>{sec.body}</Text>
          </View>
        ))}

        <View style={[styles.lastUpdate, { borderTopColor: colors.border, paddingBottom: insets.bottom + 20 }]}>
          <Text style={[styles.lastUpdateText, { color: colors.textTertiary }]}>
            آخر تحديث: مايو ٢٠٢٥ • الإصدار ١.٠.٠
          </Text>
        </View>
      </ScrollView>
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
  content: { padding: 20 },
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
});
