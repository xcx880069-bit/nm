/**
 * HOXBOX - Internationalization (i18n) Service
 * @updated 2026-06-17
 */

export const translations = {
  ar: {
    // Navigation
    'nav.home': 'الرئيسية',
    'nav.discover': 'اكتشف',
    'nav.library': 'مكتبتي',
    'nav.profile': 'حسابي',
    // Auth
    'auth.signIn': 'تسجيل الدخول',
    'auth.signUp': 'إنشاء حساب',
    'auth.email': 'البريد الإلكتروني',
    'auth.password': 'كلمة المرور',
    'auth.forgotPassword': 'نسيت كلمة المرور؟',
    // Series
    'series.details': 'تفاصيل المسلسل',
    'series.episodes': 'حلقات',
    // Coins
    'coins.balance': 'الرصيد',
    'coins.buy': 'شراء عملات',
  },
  en: {
    // Navigation
    'nav.home': 'Home',
    'nav.discover': 'Discover',
    'nav.library': 'My Library',
    'nav.profile': 'Profile',
    // Auth
    'auth.signIn': 'Sign In',
    'auth.signUp': 'Sign Up',
    'auth.email': 'Email',
    'auth.password': 'Password',
    'auth.forgotPassword': 'Forgot Password?',
    // Series
    'series.details': 'Series Details',
    'series.episodes': 'Episodes',
    // Coins
    'coins.balance': 'Balance',
    'coins.buy': 'Buy Coins',
  },
};

type Locale = keyof typeof translations;
type TranslationKey = keyof typeof translations.ar;

let currentLocale: Locale = 'ar';

export const setLocale = (locale: Locale) => {
  currentLocale = locale;
};

export const getLocale = (): Locale => currentLocale;

export const t = (key: TranslationKey): string => {
  return translations[currentLocale][key] || translations.ar[key] || key;
};

export const isRTL = (): boolean => currentLocale === 'ar';

export const formatNumber = (num: number): string => {
  return new Intl.NumberFormat(currentLocale === 'ar' ? 'ar-EG' : 'en-US').format(num);
};

export const formatDate = (date: Date | string): string => {
  const d = typeof date === 'string' ? new Date(date) : date;
  return new Intl.DateTimeFormat(currentLocale === 'ar' ? 'ar-EG' : 'en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(d);
};
