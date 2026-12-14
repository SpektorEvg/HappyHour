import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  CompositeNavigationProp,
  NavigationContainer,
  NavigatorScreenParams,
  useNavigation,
} from "@react-navigation/native";
import type { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import {
  createNativeStackNavigator,
  NativeStackNavigationProp,
  NativeStackScreenProps,
} from "@react-navigation/native-stack";
import { StatusBar } from "expo-status-bar";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import * as Location from "expo-location";
import * as Notifications from "expo-notifications";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile,
  type User,
} from "firebase/auth";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Linking,
  Modal,
  Pressable,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import bars, {
  Bar,
  districts,
  getActiveDeal,
  getBarById,
  getBarStatus,
  getBarsByDistrict,
  isActiveNow,
  isTodayDeal,
} from "./src/data/bars";
import { cities, getCityById } from "./src/data/cities";
import translations, { Lang, langMeta } from "./src/i18n/translations";
import { getBarsWithinRadius, type Coordinates } from "./src/lib/proximity";
import {
  type CollaborationProfile,
  type CollaborationRole,
  type Conversation,
  type ConversationMessage,
  type Opportunity,
  getProfile,
  listenConversations,
  listenMessages,
  listenOpportunities,
  listenProfiles,
  publishOpportunity,
  saveProfile,
  sendConversationMessage,
  startConversation,
} from "./src/lib/collaboration";
import { auth, firebaseConfigured } from "./src/lib/firebase";

type RootStackParamList = {
  MainTabs: NavigatorScreenParams<TabParamList> | undefined;
  District: { districtId: string };
  BarDetails: { barId: string };
};

type TabParamList = {
  Explore: undefined;
  Saved: undefined;
  Community: undefined;
};

type AppContextValue = {
  lang: Lang;
  setLang: (lang: Lang) => void;
  theme: "light" | "dark";
  setTheme: (theme: "light" | "dark") => void;
  toggleTheme: () => void;
  t: (key: string) => string;
  savedBars: string[];
  toggleSaved: (barId: string) => void;
  user: User | null;
  authReady: boolean;
  authConfigured: boolean;
  signOut: () => Promise<void>;
};

const RootStack = createNativeStackNavigator<RootStackParamList>();
const Tabs = createBottomTabNavigator<TabParamList>();
const AppContext = createContext<AppContextValue | null>(null);

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

const mobileCopy: Record<Lang, Record<string, string>> = {
  he: {
    "mobile.search": "חיפוש מקום, אזור או משקה",
    "mobile.allDistricts": "כל האזורים",
    "mobile.saved": "שמורים",
    "mobile.noSaved": "עוד לא שמרת מקומות",
    "mobile.noResults": "לא נמצאו מקומות מתאימים",
    "mobile.language": "שפה",
    "mobile.directions": "הוראות הגעה",
    "mobile.call": "התקשרו",
    "mobile.rating": "דירוג",
    "mobile.deals": "מבצעי Happy Hour",
    "mobile.results": "מקומות",
    "mobile.back": "חזרה",
    "mobile.save": "שמירה",
    "mobile.removeSaved": "הסרה משמורים",
    "mobile.chooseLanguage": "שפה:",
    "mobile.explore": "גילוי",
    "mobile.openDetails": "לפרטים",
    "mobile.switchToLight": "מצב יום",
    "mobile.switchToDark": "מצב לילה",
    "mobile.community": "קהילה",
    "mobile.nearbyTitle": "התראות Happy Hour בסביבה",
    "mobile.nearbyDescription": "נשתמש במיקום מדויק פעם אחת כדי לתזמן התראות לפי לוח המבצעים שבאפליקציה. אין מעקב רציף; עדכנו מיקום אם עברתם מקום. הנתונים אינם עדכונים חיים.",
    "mobile.alertRadius": "מרחק התראה",
    "mobile.enableAlerts": "הפעלת התראות",
    "mobile.disableAlerts": "כיבוי התראות",
    "mobile.refreshLocation": "עדכון מיקום",
    "mobile.alertsEnabled": "התראות פעילות · {count} מבצעים מתוזמנים",
    "mobile.alertsDisabled": "התראות Happy Hour כבויות.",
    "mobile.locationDenied": "נדרשת הרשאת מיקום כדי למצוא מבצעים קרובים.",
    "mobile.notificationsDenied": "נדרשת הרשאת התראות כדי לקבל עדכונים.",
    "mobile.alertsError": "לא הצלחנו להגדיר התראות. בדקו את הרשאות המיקום וההתראות.",
  },
  en: {
    "mobile.search": "Search venue, area, or drink",
    "mobile.allDistricts": "All districts",
    "mobile.saved": "Saved",
    "mobile.noSaved": "You haven't saved any venues yet",
    "mobile.noResults": "No matching venues found",
    "mobile.language": "Language",
    "mobile.directions": "Get directions",
    "mobile.call": "Call",
    "mobile.rating": "Rating",
    "mobile.deals": "Happy Hour deals",
    "mobile.results": "venues",
    "mobile.back": "Back",
    "mobile.save": "Save",
    "mobile.removeSaved": "Remove from saved",
    "mobile.chooseLanguage": "Language:",
    "mobile.explore": "Explore",
    "mobile.openDetails": "View details",
    "mobile.switchToLight": "Day mode",
    "mobile.switchToDark": "Night mode",
    "mobile.community": "Community",
    "mobile.nearbyTitle": "Nearby Happy Hour alerts",
    "mobile.nearbyDescription": "We use your precise location once to schedule alerts from the deal schedule bundled with the app. No continuous tracking; refresh after moving. Deal data is not live.",
    "mobile.alertRadius": "Alert distance",
    "mobile.enableAlerts": "Enable alerts",
    "mobile.disableAlerts": "Turn alerts off",
    "mobile.refreshLocation": "Refresh location",
    "mobile.alertsEnabled": "Alerts on · {count} deals scheduled",
    "mobile.alertsDisabled": "Happy Hour alerts are off.",
    "mobile.locationDenied": "Location permission is needed to find nearby deals.",
    "mobile.notificationsDenied": "Notification permission is needed to receive alerts.",
    "mobile.alertsError": "Couldn't set up alerts. Check location and notification permissions.",
  },
  ru: {
    "mobile.search": "Поиск места, района или напитка",
    "mobile.allDistricts": "Все районы",
    "mobile.saved": "Сохранённое",
    "mobile.noSaved": "Вы ещё не сохранили ни одного места",
    "mobile.noResults": "Подходящих мест не найдено",
    "mobile.language": "Язык",
    "mobile.directions": "Маршрут",
    "mobile.call": "Позвонить",
    "mobile.rating": "Рейтинг",
    "mobile.deals": "Предложения Happy Hour",
    "mobile.results": "мест",
    "mobile.back": "Назад",
    "mobile.save": "Сохранить",
    "mobile.removeSaved": "Удалить из сохранённого",
    "mobile.chooseLanguage": "Язык:",
    "mobile.explore": "Обзор",
    "mobile.openDetails": "Подробнее",
    "mobile.switchToLight": "Дневной режим",
    "mobile.switchToDark": "Ночной режим",
    "mobile.community": "Сообщество",
    "mobile.nearbyTitle": "Уведомления о Happy Hour рядом",
    "mobile.nearbyDescription": "Точное местоположение используется один раз для уведомлений по расписанию акций в приложении. Постоянного отслеживания нет; обновите местоположение после перемещения. Данные не обновляются в реальном времени.",
    "mobile.alertRadius": "Радиус уведомлений",
    "mobile.enableAlerts": "Включить уведомления",
    "mobile.disableAlerts": "Выключить уведомления",
    "mobile.refreshLocation": "Обновить местоположение",
    "mobile.alertsEnabled": "Уведомления включены · запланировано: {count}",
    "mobile.alertsDisabled": "Уведомления Happy Hour выключены.",
    "mobile.locationDenied": "Для поиска заведений рядом нужен доступ к местоположению.",
    "mobile.notificationsDenied": "Для получения уведомлений разрешите оповещения.",
    "mobile.alertsError": "Не удалось настроить уведомления. Проверьте разрешения.",
  },
  am: {
    "mobile.search": "ቦታ፣ ሰፈር ወይም መጠጥ ይፈልጉ",
    "mobile.allDistricts": "ሁሉም ሰፈሮች",
    "mobile.saved": "የተቀመጡ",
    "mobile.noSaved": "ገና ምንም ቦታ አላስቀመጡም",
    "mobile.noResults": "የሚስማሙ ቦታዎች አልተገኙም",
    "mobile.language": "ቋንቋ",
    "mobile.directions": "አቅጣጫ ያግኙ",
    "mobile.call": "ይደውሉ",
    "mobile.rating": "ደረጃ",
    "mobile.deals": "የHappy Hour ቅናሾች",
    "mobile.results": "ቦታዎች",
    "mobile.back": "ተመለስ",
    "mobile.save": "አስቀምጥ",
    "mobile.removeSaved": "ከተቀመጡት አስወግድ",
    "mobile.chooseLanguage": "ቋንቋ ይምረጡ:",
    "mobile.explore": "ያስሱ",
    "mobile.openDetails": "ዝርዝር ይመልከቱ",
    "mobile.switchToLight": "የቀን ሁነታ",
    "mobile.switchToDark": "የሌሊት ሁነታ",
    "mobile.community": "ማህበረሰብ",
    "mobile.nearbyTitle": "በአቅራቢያ ያሉ የHappy Hour ማሳወቂያዎች",
    "mobile.nearbyDescription": "በመተግበሪያው ያለውን የቅናሽ መርሃ ግብር ለማሳወቂያ ትክክለኛ አካባቢዎን አንድ ጊዜ እንጠቀማለን። ቀጣይ ክትትል የለም፤ ከተንቀሳቀሱ ያድሱ። መረጃው በቀጥታ አይዘመንም።",
    "mobile.alertRadius": "የማሳወቂያ ርቀት",
    "mobile.enableAlerts": "ማሳወቂያዎችን አንቃ",
    "mobile.disableAlerts": "ማሳወቂያዎችን አጥፋ",
    "mobile.refreshLocation": "አካባቢን አድስ",
    "mobile.alertsEnabled": "ማሳወቂያዎች ንቁ ናቸው · {count} ቅናሾች ተዘጋጅተዋል",
    "mobile.alertsDisabled": "የHappy Hour ማሳወቂያዎች ጠፍተዋል።",
    "mobile.locationDenied": "በአቅራቢያ ያሉ ቅናሾችን ለማግኘት የአካባቢ ፈቃድ ያስፈልጋል።",
    "mobile.notificationsDenied": "ማሳወቂያዎችን ለመቀበል ፈቃድ ያስፈልጋል።",
    "mobile.alertsError": "ማሳወቂያዎችን ማዘጋጀት አልተቻለም። ፈቃዶቹን ያረጋግጡ።",
  },
  ar: {
    "mobile.search": "ابحث عن مكان أو حي أو مشروب",
    "mobile.allDistricts": "كل الأحياء",
    "mobile.saved": "المحفوظات",
    "mobile.noSaved": "لم تحفظ أي أماكن بعد",
    "mobile.noResults": "لم يتم العثور على أماكن مطابقة",
    "mobile.language": "اللغة",
    "mobile.directions": "الاتجاهات",
    "mobile.call": "اتصل",
    "mobile.rating": "التقييم",
    "mobile.deals": "عروض Happy Hour",
    "mobile.results": "أماكن",
    "mobile.back": "رجوع",
    "mobile.save": "حفظ",
    "mobile.removeSaved": "إزالة من المحفوظات",
    "mobile.chooseLanguage": "اللغة:",
    "mobile.explore": "استكشف",
    "mobile.openDetails": "عرض التفاصيل",
    "mobile.switchToLight": "الوضع النهاري",
    "mobile.switchToDark": "الوضع الليلي",
    "mobile.community": "المجتمع",
    "mobile.nearbyTitle": "تنبيهات Happy Hour القريبة",
    "mobile.nearbyDescription": "نستخدم موقعك الدقيق مرة واحدة لجدولة التنبيهات حسب جدول العروض في التطبيق. لا يوجد تتبع مستمر؛ حدّث موقعك عند الانتقال. البيانات ليست مباشرة.",
    "mobile.alertRadius": "نطاق التنبيه",
    "mobile.enableAlerts": "تفعيل التنبيهات",
    "mobile.disableAlerts": "إيقاف التنبيهات",
    "mobile.refreshLocation": "تحديث الموقع",
    "mobile.alertsEnabled": "التنبيهات مفعّلة · العروض المجدولة: {count}",
    "mobile.alertsDisabled": "تنبيهات Happy Hour متوقفة.",
    "mobile.locationDenied": "يلزم السماح بالموقع للعثور على العروض القريبة.",
    "mobile.notificationsDenied": "يلزم السماح بالإشعارات لاستلام التنبيهات.",
    "mobile.alertsError": "تعذّر إعداد التنبيهات. تحقق من أذونات الموقع والإشعارات.",
  },
};

const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error("useApp must be used inside AppContext.");
  return context;
};

const useAppStyles = () => {
  const { theme } = useApp();
  const colors = palettes[theme];
  const styles = useMemo(() => createStyles(colors), [colors]);
  return { colors, styles };
};

const districtTitle = (districtId: string, t: AppContextValue["t"]) =>
  t(`district.${districtId}`);

const isRtlLanguage = (lang: Lang) => lang === "he" || lang === "ar";

const cancelNearbyDealNotifications = async () => {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const nearbyNotifications = scheduled.filter(
    (notification) => notification.content.data?.source === "nearby-happy-hour",
  );
  await Promise.all(
    nearbyNotifications.map((notification) =>
      Notifications.cancelScheduledNotificationAsync(notification.identifier),
    ),
  );
};

const scheduleNearbyDealNotifications = async (
  origin: Coordinates,
  radiusKm: number,
  title: string,
) => {
  await cancelNearbyDealNotifications();
  const nearbyBars = getBarsWithinRadius(bars, origin, radiusKm);
  const notificationIds: string[] = [];
  const dayIndexes = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

  try {
    for (const bar of nearbyBars) {
      for (const deal of bar.happyHours) {
        const weekday = dayIndexes.indexOf(deal.day);
        const [hour, minute] = deal.startTime.split(":").map(Number);
        if (weekday < 0 || !Number.isInteger(hour) || !Number.isInteger(minute)) continue;
        const identifier = await Notifications.scheduleNotificationAsync({
          content: {
            title,
            body: `${bar.name}: ${deal.description}`,
            data: { source: "nearby-happy-hour", barId: bar.id },
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
            weekday: weekday + 1,
            hour,
            minute,
          },
        });
        notificationIds.push(identifier);
      }
    }
  } catch (error) {
    await Promise.all(
      notificationIds.map((identifier) =>
        Notifications.cancelScheduledNotificationAsync(identifier),
      ),
    );
    throw error;
  }

  return {
    scheduledCount: notificationIds.length,
    activeNearbyBars: nearbyBars.filter((bar) => getBarStatus(bar) === "active"),
  };
};

function App() {
  const [lang, setLang] = useState<Lang>("he");
  const [theme, setTheme] = useState<"light" | "dark">("dark");
  const [savedBars, setSavedBars] = useState<string[]>([]);
  const [storageReady, setStorageReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(!auth);
  const colors = palettes[theme];
  const styles = useMemo(() => createStyles(colors), [colors]);

  useEffect(() => {
    if (!auth) return;
    return onAuthStateChanged(
      auth,
      (nextUser) => {
        setUser(nextUser);
        setAuthReady(true);
      },
      (authError) => {
        console.error("Firebase mobile authentication failed.", authError);
        setAuthReady(true);
        Alert.alert("שגיאת חשבון", "לא הצלחנו לבדוק את מצב ההתחברות.");
      },
    );
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      AsyncStorage.getItem("aw_mobile_lang"),
      AsyncStorage.getItem("aw_mobile_saved_bars"),
      AsyncStorage.getItem("aw_mobile_theme"),
    ])
      .then(([storedLang, storedBars, storedTheme]) => {
        if (!active) return;
        if (storedLang && storedLang in translations) {
          setLang(storedLang as Lang);
        }
        if (storedTheme === "light" || storedTheme === "dark") {
          setTheme(storedTheme);
        }
        if (storedBars) {
          const parsed: unknown = JSON.parse(storedBars);
          if (Array.isArray(parsed) && parsed.every((id) => typeof id === "string")) {
            setSavedBars(parsed);
          }
        }
      })
      .catch((error: unknown) => {
        console.error("Could not load mobile preferences.", error);
        Alert.alert("Storage error", "Your saved venues and language could not be loaded.");
      })
      .finally(() => {
        if (active) setStorageReady(true);
      });

    return () => {
      active = false;
    };
  }, []);

  const updateLanguage = (nextLang: Lang) => {
    setLang(nextLang);
    AsyncStorage.setItem("aw_mobile_lang", nextLang).catch((error: unknown) => {
      console.error("Could not save mobile language.", error);
      Alert.alert("Storage error", "Your language preference could not be saved.");
    });
  };

  const updateTheme = (nextTheme: "light" | "dark") => {
    setTheme(nextTheme);
    AsyncStorage.setItem("aw_mobile_theme", nextTheme).catch((error: unknown) => {
      console.error("Could not save mobile theme.", error);
      Alert.alert("Storage error", "Your display preference could not be saved.");
    });
  };

  const toggleSaved = (barId: string) => {
    setSavedBars((current) => {
      const next = current.includes(barId)
        ? current.filter((id) => id !== barId)
        : [...current, barId];
      AsyncStorage.setItem("aw_mobile_saved_bars", JSON.stringify(next)).catch(
        (error: unknown) => {
          console.error("Could not save favorite venues.", error);
          Alert.alert("Storage error", "Your saved venues could not be updated.");
        },
      );
      return next;
    });
  };

  const translate = useCallback(
    (key: string) =>
      mobileCopy[lang][key] ??
      translations[lang]?.[key] ??
      translations.en[key] ??
      key,
    [lang],
  );
  const contextValue = useMemo<AppContextValue>(
    () => ({
      lang,
      setLang: updateLanguage,
      theme,
      setTheme: updateTheme,
      toggleTheme: () => updateTheme(theme === "dark" ? "light" : "dark"),
      t: translate,
      savedBars,
      toggleSaved,
      user,
      authReady,
      authConfigured: firebaseConfigured,
      signOut: async () => {
        if (!auth) throw new Error("Firebase is not configured.");
        await firebaseSignOut(auth);
      },
    }),
    [lang, savedBars, user, authReady, theme, translate],
  );

  if (!storageReady) {
    return (
      <SafeAreaProvider>
        <SafeAreaView style={styles.loading}>
          <ActivityIndicator color={colors.accent} size="large" />
        </SafeAreaView>
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <AppContext.Provider value={contextValue}>
        <StatusBar style={theme === "dark" ? "light" : "dark"} />
        <NavigationContainer>
          <RootStack.Navigator
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: colors.background },
            }}
          >
            <RootStack.Screen name="MainTabs" component={MainTabs} />
            <RootStack.Screen name="District" component={DistrictScreen} />
            <RootStack.Screen name="BarDetails" component={BarDetailsScreen} />
          </RootStack.Navigator>
        </NavigationContainer>
      </AppContext.Provider>
    </SafeAreaProvider>
  );
}

function MainTabs() {
  const { t, savedBars } = useApp();
  const { styles, colors } = useAppStyles();
  return (
    <Tabs.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: styles.tabBar,
        tabBarLabelStyle: styles.tabLabel,
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen
        name="Explore"
        component={ExploreScreen}
        options={{ title: t("mobile.explore"), tabBarLabel: t("mobile.explore"), tabBarIcon: () => <Text style={styles.tabIcon}>⌕</Text> }}
      />
      <Tabs.Screen
        name="Saved"
        component={SavedScreen}
        options={{
          title: t("mobile.saved"),
          tabBarLabel: t("mobile.saved"),
          tabBarIcon: () => <Text style={styles.tabIcon}>♡</Text>,
          tabBarBadge: savedBars.length || undefined,
          tabBarBadgeStyle: styles.tabBadge,
        }}
      />
      <Tabs.Screen
        name="Community"
        component={CommunityScreen}
        options={{
          title: t("mobile.community"),
          tabBarLabel: t("mobile.community"),
          tabBarIcon: () => <Text style={styles.tabIcon}>♫</Text>,
        }}
      />
    </Tabs.Navigator>
  );
}

type ExploreNavigation = CompositeNavigationProp<
  BottomTabNavigationProp<TabParamList, "Explore">,
  NativeStackNavigationProp<RootStackParamList>
>;

function ExploreScreen() {
  const navigation = useNavigation<ExploreNavigation>();
  const { lang, setLang, t, theme, toggleTheme } = useApp();
  const { colors, styles } = useAppStyles();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "today" | "drinks" | "food">("all");
  const [selectedCityId, setSelectedCityId] = useState("all");
  const [alertsEnabled, setAlertsEnabled] = useState(false);
  const [alertRadiusKm, setAlertRadiusKm] = useState(5);
  const [alertsBusy, setAlertsBusy] = useState(false);
  const [alertsFeedback, setAlertsFeedback] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([
      AsyncStorage.getItem("aw_mobile_nearby_radius"),
      AsyncStorage.getItem("aw_mobile_nearby_enabled"),
    ])
      .then(([storedRadius, storedEnabled]) => {
        if (!active) return;
        const radius = Number(storedRadius);
        if ([1, 3, 5, 10, 20].includes(radius)) setAlertRadiusKm(radius);
        setAlertsEnabled(storedEnabled === "true");
      })
      .catch((error: unknown) => {
        console.error("Could not load nearby alert preferences.", error);
        setAlertsFeedback(t("mobile.alertsError"));
      });
    return () => {
      active = false;
    };
  }, [t]);

  const configureNearbyAlerts = async (
    radiusKm: number,
    refreshLocation: boolean,
  ) => {
    if (Platform.OS === "web") {
      setAlertsFeedback(t("mobile.alertsError"));
      return;
    }

    setAlertsBusy(true);
    setAlertsFeedback("");
    try {
      const currentPermission = await Location.getForegroundPermissionsAsync();
      const locationPermission = currentPermission.granted
        ? currentPermission
        : await Location.requestForegroundPermissionsAsync();
      if (!locationPermission.granted) {
        setAlertsFeedback(t("mobile.locationDenied"));
        return;
      }

      let origin: Coordinates | null = null;
      if (!refreshLocation) {
        const [latitude, longitude] = await Promise.all([
          AsyncStorage.getItem("aw_mobile_nearby_latitude"),
          AsyncStorage.getItem("aw_mobile_nearby_longitude"),
        ]);
        if (latitude && longitude) {
          const parsedLatitude = Number(latitude);
          const parsedLongitude = Number(longitude);
          if (Number.isFinite(parsedLatitude) && Number.isFinite(parsedLongitude)) {
            origin = { latitude: parsedLatitude, longitude: parsedLongitude };
          }
        }
      }

      if (!origin) {
        const currentPosition = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.High,
          mayShowUserSettingsDialog: true,
        });
        origin = {
          latitude: currentPosition.coords.latitude,
          longitude: currentPosition.coords.longitude,
        };
      }

      if (Platform.OS === "android") {
        await Notifications.setNotificationChannelAsync("nearby-deals", {
          name: t("mobile.nearbyTitle"),
          importance: Notifications.AndroidImportance.DEFAULT,
        });
      }

      const currentNotificationPermission = await Notifications.getPermissionsAsync();
      const notificationPermission = currentNotificationPermission.granted
        ? currentNotificationPermission
        : await Notifications.requestPermissionsAsync();
      const notificationsAllowed =
        notificationPermission.granted ||
        notificationPermission.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL;
      if (!notificationsAllowed) {
        setAlertsFeedback(t("mobile.notificationsDenied"));
        return;
      }

      const result = await scheduleNearbyDealNotifications(origin, radiusKm, t("mobile.nearbyTitle"));
      await AsyncStorage.multiSet([
        ["aw_mobile_nearby_latitude", String(origin.latitude)],
        ["aw_mobile_nearby_longitude", String(origin.longitude)],
        ["aw_mobile_nearby_radius", String(radiusKm)],
        ["aw_mobile_nearby_enabled", "true"],
      ]);
      setAlertRadiusKm(radiusKm);
      setAlertsEnabled(true);
      setAlertsFeedback(
        t("mobile.alertsEnabled").replace("{count}", String(result.scheduledCount)),
      );
      if (refreshLocation && result.activeNearbyBars.length > 0) {
        Alert.alert(
          t("mobile.nearbyTitle"),
          result.activeNearbyBars.map((bar) => bar.name).join(", "),
        );
      }
    } catch (error) {
      console.error("Nearby Happy Hour alerts could not be configured.", error);
      setAlertsEnabled(false);
      AsyncStorage.setItem("aw_mobile_nearby_enabled", "false").catch((storageError: unknown) => {
        console.error("Could not save disabled nearby alert state.", storageError);
      });
      setAlertsFeedback(t("mobile.alertsError"));
    } finally {
      setAlertsBusy(false);
    }
  };

  const disableNearbyAlerts = async () => {
    setAlertsBusy(true);
    setAlertsFeedback("");
    try {
      await cancelNearbyDealNotifications();
      await AsyncStorage.setItem("aw_mobile_nearby_enabled", "false");
      setAlertsEnabled(false);
      setAlertsFeedback(t("mobile.alertsDisabled"));
    } catch (error) {
      console.error("Nearby Happy Hour alerts could not be disabled.", error);
      setAlertsFeedback(t("mobile.alertsError"));
    } finally {
      setAlertsBusy(false);
    }
  };

  const changeAlertRadius = async (radiusKm: number) => {
    setAlertRadiusKm(radiusKm);
    try {
      await AsyncStorage.setItem("aw_mobile_nearby_radius", String(radiusKm));
      if (alertsEnabled) {
        await configureNearbyAlerts(radiusKm, false);
      }
    } catch (error) {
      console.error("Nearby alert radius could not be saved.", error);
      setAlertsFeedback(t("mobile.alertsError"));
    }
  };

  const filteredBars = useMemo(
    () =>
      bars.filter((bar) => {
        const query = search.trim().toLocaleLowerCase();
        const city = getCityById(bar.cityId);
        const matchesCity = selectedCityId === "all" || bar.cityId === selectedCityId;
        const matchesSearch =
          !query ||
          `${bar.name} ${bar.address} ${bar.description} ${bar.tags.join(" ")} ${districtTitle(bar.district, t)} ${city?.name[lang] ?? ""}`
            .toLocaleLowerCase()
            .includes(query);
        if (!matchesCity || !matchesSearch) return false;
        if (filter === "today") return getBarStatus(bar) !== "closed";
        if (filter === "drinks") {
          return bar.tags.some((tag) => /beer|cocktail|wine|whiskey/i.test(tag));
        }
        if (filter === "food") {
          return bar.tags.some((tag) => /food|tapas|gastropub|seafood/i.test(tag));
        }
        return true;
      }),
    [filter, lang, search, selectedCityId, t],
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <FlatList
        data={filteredBars}
        keyExtractor={(bar) => bar.id}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <View>
            <View style={styles.topRow}>
              <View>
                <Text style={styles.eyebrow}>ISRAEL · AFTERWORK</Text>
                <Text style={[styles.brand, isRtlLanguage(lang) && styles.rtlText]}>
                  AfterWork
                </Text>
              </View>
              <PreferencesControls
                lang={lang}
                onChangeLanguage={setLang}
                theme={theme}
                onToggleTheme={toggleTheme}
              />
            </View>
            <Text style={[styles.heroTitle, isRtlLanguage(lang) && styles.rtlText]}>
              {t("hero.title1")}
              <Text style={styles.accentText}>{t("hero.titleHighlight")}</Text>
            </Text>
            <Text style={[styles.heroSubtitle, isRtlLanguage(lang) && styles.rtlText]}>
              {t("hero.subtitle")}
            </Text>
            {Platform.OS !== "web" && <NearbyAlertsPanel
              enabled={alertsEnabled}
              radiusKm={alertRadiusKm}
              busy={alertsBusy}
              feedback={alertsFeedback}
              t={t}
              rtl={isRtlLanguage(lang)}
              onChangeRadius={(radius) => void changeAlertRadius(radius)}
              onToggle={() =>
                alertsEnabled
                  ? void disableNearbyAlerts()
                  : void configureNearbyAlerts(alertRadiusKm, true)
              }
              onRefreshLocation={() => void configureNearbyAlerts(alertRadiusKm, true)}
            />}
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder={t("mobile.search")}
              placeholderTextColor={colors.muted}
              style={[styles.searchInput, isRtlLanguage(lang) && styles.rtlText]}
              accessibilityLabel={t("mobile.search")}
              returnKeyType="search"
              clearButtonMode="while-editing"
            />
            <Text style={[styles.sectionTitle, isRtlLanguage(lang) && styles.rtlText]}>
              {t("home.citiesTitle")}
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.districtList}
            >
              <Pressable
                onPress={() => setSelectedCityId("all")}
                style={[styles.districtChip, selectedCityId === "all" && styles.selectedDistrictChip]}
              >
                <Text style={styles.districtChipText}>{t("home.allCities")}</Text>
              </Pressable>
              {cities.map((city) => (
                <Pressable
                  key={city.id}
                  onPress={() => setSelectedCityId(city.id)}
                  style={[styles.districtChip, selectedCityId === city.id && styles.selectedDistrictChip]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: selectedCityId === city.id }}
                >
                  <Text style={styles.districtChipText}>{city.name[lang]}</Text>
                </Pressable>
              ))}
            </ScrollView>
            {selectedCityId === "haifa" && (
              <>
                <Text style={[styles.sectionTitle, isRtlLanguage(lang) && styles.rtlText]}>
                  {t("districts.title")}
                </Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.districtList}
                >
                  {districts.map((district) => (
                    <Pressable
                      key={district.id}
                      onPress={() => navigation.navigate("District", { districtId: district.id })}
                      style={styles.districtChip}
                    >
                      <Text style={styles.districtChipText}>{districtTitle(district.id, t)}</Text>
                    </Pressable>
                  ))}
                </ScrollView>
              </>
            )}
            <Text style={[styles.sectionTitle, isRtlLanguage(lang) && styles.rtlText]}>
              {t("hero.cta")}
            </Text>
            <FilterChips selected={filter} onSelect={setFilter} t={t} />
            <Text style={[styles.resultCount, isRtlLanguage(lang) && styles.rtlText]}>
              {filteredBars.length} {t("mobile.results")}
            </Text>
          </View>
        }
        renderItem={({ item, index }) => (
          <VenueCard
            bar={item}
            index={index}
            onPress={() => navigation.navigate("BarDetails", { barId: item.id })}
          />
        )}
        ListEmptyComponent={
          <EmptyMessage
            message={selectedCityId === "all" || bars.some((bar) => bar.cityId === selectedCityId)
              ? t("mobile.noResults")
              : `${t("home.cityEmptyTitle")}: ${t("home.cityEmptyHelp").replace("{city}", getCityById(selectedCityId)?.name[lang] ?? "")}`}
          />
        }
      />
    </SafeAreaView>
  );
}

type SavedNavigation = CompositeNavigationProp<
  BottomTabNavigationProp<TabParamList, "Saved">,
  NativeStackNavigationProp<RootStackParamList>
>;

function SavedScreen() {
  const navigation = useNavigation<SavedNavigation>();
  const { lang, setLang, t, savedBars, theme, toggleTheme } = useApp();
  const { styles } = useAppStyles();
  const saved = bars.filter((bar) => savedBars.includes(bar.id));

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <FlatList
        data={saved}
        keyExtractor={(bar) => bar.id}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <View style={styles.topRow}>
            <View>
              <Text style={styles.eyebrow}>AFTERWORK HAIFA</Text>
              <Text style={[styles.sectionTitle, isRtlLanguage(lang) && styles.rtlText]}>
                {t("mobile.saved")}
              </Text>
            </View>
            <PreferencesControls
              lang={lang}
              onChangeLanguage={setLang}
              theme={theme}
              onToggleTheme={toggleTheme}
            />
          </View>
        }
        renderItem={({ item, index }) => (
          <VenueCard
            bar={item}
            index={index}
            onPress={() => navigation.navigate("BarDetails", { barId: item.id })}
          />
        )}
        ListEmptyComponent={
          <EmptyMessage
            message={t("mobile.noSaved")}
            actionLabel={t("mobile.explore")}
            onAction={() => navigation.navigate("MainTabs", { screen: "Explore" })}
          />
        }
      />
    </SafeAreaView>
  );
}

type CommunityTab = "opportunities" | "artists" | "inbox" | "profile";
type MobileProfileForm = Omit<CollaborationProfile, "uid" | "id">;

const emptyMobileProfile: MobileProfileForm = {
  name: "",
  role: "artist",
  bio: "",
  genres: [],
  portfolioUrl: "",
  venueName: "",
  district: "",
};

function CommunityScreen() {
  const { user, authReady, authConfigured, signOut, lang, setLang, theme, toggleTheme } = useApp();
  const { colors, styles } = useAppStyles();
  const [isRegistering, setIsRegistering] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [profileReady, setProfileReady] = useState(false);
  const [profile, setProfile] = useState<CollaborationProfile | null>(null);
  const [profileForm, setProfileForm] = useState<MobileProfileForm>(emptyMobileProfile);
  const [tab, setTab] = useState<CommunityTab>("opportunities");
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [artists, setArtists] = useState<CollaborationProfile[]>([]);
  const [venues, setVenues] = useState<CollaborationProfile[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversationId, setSelectedConversationId] = useState("");
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [messageDraft, setMessageDraft] = useState("");
  const [opportunityTitle, setOpportunityTitle] = useState("");
  const [opportunityDescription, setOpportunityDescription] = useState("");
  const [errorText, setErrorText] = useState("");

  useEffect(() => {
    if (!user || !authConfigured) {
      setProfile(null);
      setProfileReady(true);
      return;
    }

    let active = true;
    setProfileReady(false);
    getProfile(user.uid)
      .then((savedProfile) => {
        if (!active) return;
        if (savedProfile) {
          setProfile(savedProfile);
          setProfileForm({
            name: savedProfile.name,
            role: savedProfile.role,
            bio: savedProfile.bio,
            genres: savedProfile.genres,
            portfolioUrl: savedProfile.portfolioUrl,
            venueName: savedProfile.venueName,
            district: savedProfile.district,
          });
        } else {
          setProfile(null);
          setProfileForm({ ...emptyMobileProfile, name: user.displayName || "" });
        }
      })
      .catch((profileError: unknown) => {
        console.error("Could not load mobile collaboration profile.", profileError);
        setErrorText("לא הצלחנו לטעון את הפרופיל.");
      })
      .finally(() => {
        if (active) setProfileReady(true);
      });

    return () => {
      active = false;
    };
  }, [authConfigured, user]);

  useEffect(() => {
    if (!user || !profile) return;
    const reportError = (readError: Error) => {
      console.error("Mobile collaboration data could not be loaded.", readError);
      setErrorText("לא הצלחנו לטעון נתוני קהילה.");
    };
    const stopOpportunities = listenOpportunities(setOpportunities, reportError);
    const stopArtists = listenProfiles("artist", setArtists, reportError);
    const stopVenues = listenProfiles("venue", setVenues, reportError);
    const stopConversations = listenConversations(user.uid, setConversations, reportError);
    return () => {
      stopOpportunities();
      stopArtists();
      stopVenues();
      stopConversations();
    };
  }, [profile, user]);

  useEffect(() => {
    if (!selectedConversationId) {
      setMessages([]);
      return;
    }
    return listenMessages(
      selectedConversationId,
      setMessages,
      (readError) => {
        console.error("Mobile conversation could not be loaded.", readError);
        setErrorText("לא הצלחנו לטעון את השיחה.");
      },
    );
  }, [selectedConversationId]);

  const updateProfileField = <K extends keyof MobileProfileForm>(
    key: K,
    value: MobileProfileForm[K],
  ) => setProfileForm((current) => ({ ...current, [key]: value }));

  const handleAccountSubmit = async () => {
    if (!auth) {
      setErrorText("צריך להגדיר Firebase כדי להתחבר.");
      return;
    }
    setBusy(true);
    setErrorText("");
    try {
      if (isRegistering) {
        if (password.length < 6) {
          setErrorText("הסיסמה צריכה להכיל לפחות 6 תווים.");
          return;
        }
        const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
        if (name.trim()) await updateProfile(credential.user, { displayName: name.trim() });
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      }
    } catch (accountError) {
      console.error("Mobile community authentication failed.", accountError);
      setErrorText("לא הצלחנו להתחבר. בדקו את כתובת הדוא״ל והסיסמה.");
    } finally {
      setBusy(false);
    }
  };

  const handleProfileSave = async () => {
    if (!user) return;
    if (!profileForm.name.trim()) {
      setErrorText("צריך למלא שם לתצוגה.");
      return;
    }
    if (profileForm.role === "venue" && !profileForm.venueName.trim()) {
      setErrorText("צריך למלא את שם המקום.");
      return;
    }
    setBusy(true);
    setErrorText("");
    try {
      const cleanProfile: MobileProfileForm = {
        ...profileForm,
        name: profileForm.name.trim(),
        bio: profileForm.bio.trim(),
        genres: profileForm.genres.map((genre) => genre.trim()).filter(Boolean).slice(0, 12),
        portfolioUrl: profileForm.portfolioUrl.trim(),
        venueName: profileForm.venueName.trim(),
        district: profileForm.district.trim(),
      };
      await saveProfile(cleanProfile, user.uid);
      setProfile({ ...cleanProfile, uid: user.uid });
      Alert.alert("הפרופיל נשמר", "הפרופיל שלכם עודכן.");
      setTab("opportunities");
    } catch (saveError) {
      console.error("Mobile profile could not be saved.", saveError);
      setErrorText("לא הצלחנו לשמור את הפרופיל.");
    } finally {
      setBusy(false);
    }
  };

  const handleOpportunityPublish = async () => {
    if (!user || !profile || profile.role !== "venue") return;
    if (!opportunityTitle.trim()) {
      setErrorText("צריך להוסיף כותרת להזדמנות.");
      return;
    }
    setBusy(true);
    setErrorText("");
    try {
      await publishOpportunity(
        {
          venueName: profile.venueName || profile.name,
          title: opportunityTitle.trim(),
          description: opportunityDescription.trim(),
          district: profile.district,
          eventDate: "",
        },
        user.uid,
      );
      setOpportunityTitle("");
      setOpportunityDescription("");
      Alert.alert("ההזדמנות פורסמה", "אמנים יכולים לפנות אליכם עכשיו.");
    } catch (publishError) {
      console.error("Mobile opportunity could not be published.", publishError);
      setErrorText("לא הצלחנו לפרסם. בדקו את הפרופיל ונסו שוב.");
    } finally {
      setBusy(false);
    }
  };

  const openConversation = async (
    artist: CollaborationProfile,
    venue: CollaborationProfile,
    subject: string,
  ) => {
    setErrorText("");
    try {
      const id = await startConversation({ artist, venue, subject });
      setSelectedConversationId(id);
      setTab("inbox");
    } catch (startError) {
      console.error("Mobile conversation could not be started.", startError);
      setErrorText("לא הצלחנו לפתוח שיחה.");
    }
  };

  const sendMessage = async () => {
    if (!user || !profile || !selectedConversationId || !messageDraft.trim()) return;
    setBusy(true);
    setErrorText("");
    try {
      await sendConversationMessage({
        conversationId: selectedConversationId,
        senderId: user.uid,
        senderName: profile.name,
        text: messageDraft,
      });
      setMessageDraft("");
    } catch (sendError) {
      console.error("Mobile message could not be sent.", sendError);
      setErrorText("לא הצלחנו לשלוח את ההודעה.");
    } finally {
      setBusy(false);
    }
  };

  if (!authReady || (user && authConfigured && !profileReady)) {
    return <SafeAreaView style={styles.safeArea}><View style={styles.loading}><ActivityIndicator color={colors.accent} size="large" /></View></SafeAreaView>;
  }

  if (!user) {
    return (
      <SafeAreaView style={styles.safeArea} edges={["top"]}>
        <ScrollView contentContainerStyle={styles.communityContent} keyboardShouldPersistTaps="handled">
          <Text style={styles.eyebrow}>AFTERWORK COMMUNITY</Text>
          <Text style={[styles.heroTitle, styles.rtlText]}>הבמה שלכם, המקום שלהם.</Text>
          <Text style={[styles.heroSubtitle, styles.rtlText]}>פרופיל לאמנים ולמקומות, הזדמנויות ושיחות ישירות.</Text>
          {!authConfigured && (
            <View style={styles.mobileNotice}>
              <Text style={styles.mobileNoticeText}>יש להגדיר Firebase בקובץ mobile/.env לפני הרשמה והתחברות.</Text>
            </View>
          )}
          {errorText ? <Text style={styles.communityError}>{errorText}</Text> : null}
          <View style={styles.communityCard}>
            {isRegistering && (
              <TextInput value={name} onChangeText={setName} placeholder="שם לתצוגה" placeholderTextColor={colors.muted} style={styles.communityInput} />
            )}
            <TextInput value={email} onChangeText={setEmail} placeholder="דוא״ל" placeholderTextColor={colors.muted} autoCapitalize="none" keyboardType="email-address" style={styles.communityInput} />
            <TextInput value={password} onChangeText={setPassword} placeholder="סיסמה (לפחות 6 תווים)" placeholderTextColor={colors.muted} secureTextEntry style={styles.communityInput} />
            <Pressable onPress={() => void handleAccountSubmit()} disabled={busy || !authConfigured} style={[styles.communityPrimary, (busy || !authConfigured) && styles.disabledButton]}>
              <Text style={styles.communityPrimaryText}>{busy ? "מתחברים…" : isRegistering ? "יצירת חשבון" : "התחברות"}</Text>
            </Pressable>
            <Pressable onPress={() => { setIsRegistering((current) => !current); setErrorText(""); }}>
              <Text style={styles.communityLink}>{isRegistering ? "כבר יש חשבון? התחברות" : "אין חשבון? הרשמה"}</Text>
            </Pressable>
          </View>
          <PreferencesControls
            lang={lang}
            onChangeLanguage={setLang}
            theme={theme}
            onToggleTheme={toggleTheme}
          />
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (!profile) {
    return (
      <SafeAreaView style={styles.safeArea} edges={["top"]}>
        <ScrollView contentContainerStyle={styles.communityContent} keyboardShouldPersistTaps="handled">
          <PreferencesControls
            lang={lang}
            onChangeLanguage={setLang}
            theme={theme}
            onToggleTheme={toggleTheme}
          />
          <Text style={styles.eyebrow}>בואו נתחיל</Text>
          <Text style={[styles.sectionTitle, styles.rtlText]}>מי אתם בקהילה?</Text>
          <View style={styles.communityRoleRow}>
            {(["artist", "venue"] as CollaborationRole[]).map((role) => (
              <Pressable key={role} onPress={() => updateProfileField("role", role)} style={[styles.communityRoleCard, profileForm.role === role && styles.communityRoleSelected]}>
                <Text style={styles.communityRoleTitle}>{role === "artist" ? "אמן/ית" : "בעל/ת מקום"}</Text>
                <Text style={styles.communityRoleSub}>{role === "artist" ? "הופעות ושיתופי פעולה" : "חיפוש יוצרים והופעות"}</Text>
              </Pressable>
            ))}
          </View>
          <View style={styles.communityCard}>
            <TextInput value={profileForm.name} onChangeText={(value) => updateProfileField("name", value)} placeholder="שם לתצוגה" placeholderTextColor={colors.muted} style={styles.communityInput} />
            {profileForm.role === "venue" && <TextInput value={profileForm.venueName} onChangeText={(value) => updateProfileField("venueName", value)} placeholder="שם המקום" placeholderTextColor={colors.muted} style={styles.communityInput} />}
            {errorText ? <Text style={styles.communityError}>{errorText}</Text> : null}
            <Pressable onPress={() => void handleProfileSave()} disabled={busy} style={styles.communityPrimary}><Text style={styles.communityPrimaryText}>{busy ? "שומרים…" : "יצירת פרופיל"}</Text></Pressable>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  const otherPartyName = (conversation: Conversation) =>
    profile.role === "artist" ? conversation.venueName : conversation.artistName;
  const ownConversations = conversations;
  const visibleOpportunities = opportunities.filter(
    (item) => profile.role === "artist" || item.venueUid === user.uid,
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.communityContent} keyboardShouldPersistTaps="handled">
        <View style={styles.communityTopline}>
          <View style={styles.communityTopCopy}>
            <Text style={styles.eyebrow}>AFTERWORK COMMUNITY</Text>
            <Text style={[styles.sectionTitle, styles.rtlText]}>{profile.role === "artist" ? "אזור האמנים" : "מרחב המקומות"}</Text>
          </View>
          <Pressable onPress={() => signOut().catch((signOutError: unknown) => {
            console.error("Mobile user sign-out failed.", signOutError);
            Alert.alert("שגיאת חשבון", "לא הצלחנו להתנתק.");
          })} style={styles.signOutButton}><Text style={styles.signOutText}>יציאה</Text></Pressable>
        </View>
        <PreferencesControls
          lang={lang}
          onChangeLanguage={setLang}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
        <Text style={[styles.mutedText, styles.rtlText]}>שלום {profile.name}. כאן מתחילים שיתופי פעולה.</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.communityTabs}>
          {([
            { id: "opportunities" as const, label: "הזדמנויות" },
            ...(profile.role === "venue" ? [{ id: "artists" as const, label: "אמנים" }] : []),
            { id: "inbox" as const, label: `הודעות${conversations.length ? ` (${conversations.length})` : ""}` },
            { id: "profile" as const, label: "הפרופיל שלי" },
          ]).map((item) => (
            <Pressable key={item.id} onPress={() => setTab(item.id)} style={[styles.communityTab, tab === item.id && styles.communityTabActive]}>
              <Text style={[styles.communityTabText, tab === item.id && styles.communityTabTextActive]}>{item.label}</Text>
            </Pressable>
          ))}
        </ScrollView>
        {errorText ? <Text style={styles.communityError}>{errorText}</Text> : null}

        {tab === "profile" && (
          <View style={styles.communityCard}>
            <Text style={styles.sectionTitle}>הפרופיל שלי</Text>
            <TextInput value={profileForm.name} onChangeText={(value) => updateProfileField("name", value)} placeholder="שם לתצוגה" placeholderTextColor={colors.muted} style={styles.communityInput} />
            {profile.role === "venue" ? (
              <TextInput value={profileForm.venueName} onChangeText={(value) => updateProfileField("venueName", value)} placeholder="שם המקום" placeholderTextColor={colors.muted} style={styles.communityInput} />
            ) : (
              <>
                <TextInput value={profileForm.genres.join(", ")} onChangeText={(value) => updateProfileField("genres", value.split(",").slice(0, 12))} placeholder="סגנונות, מופרדים בפסיקים" placeholderTextColor={colors.muted} style={styles.communityInput} />
                <TextInput value={profileForm.portfolioUrl} onChangeText={(value) => updateProfileField("portfolioUrl", value)} placeholder="קישור לתיק עבודות" placeholderTextColor={colors.muted} autoCapitalize="none" style={styles.communityInput} />
              </>
            )}
            <TextInput value={profileForm.district} onChangeText={(value) => updateProfileField("district", value)} placeholder="שכונה / אזור" placeholderTextColor={colors.muted} style={styles.communityInput} />
            <TextInput value={profileForm.bio} onChangeText={(value) => updateProfileField("bio", value)} placeholder="כמה מילים עליכם" placeholderTextColor={colors.muted} multiline style={[styles.communityInput, styles.communityTextArea]} />
            <Pressable onPress={() => void handleProfileSave()} disabled={busy} style={styles.communityPrimary}><Text style={styles.communityPrimaryText}>{busy ? "שומרים…" : "שמירת הפרופיל"}</Text></Pressable>
          </View>
        )}

        {tab === "opportunities" && (
          <View style={styles.communitySection}>
            <Text style={[styles.sectionTitle, styles.rtlText]}>{profile.role === "artist" ? "הזדמנויות להופיע" : "ההזדמנויות שלי"}</Text>
            {profile.role === "venue" && (
              <View style={styles.communityCard}>
                <TextInput value={opportunityTitle} onChangeText={setOpportunityTitle} placeholder="כותרת ההזדמנות" placeholderTextColor={colors.muted} style={styles.communityInput} />
                <TextInput value={opportunityDescription} onChangeText={setOpportunityDescription} placeholder="סגנון, תאריך, תנאים ופרטים" placeholderTextColor={colors.muted} multiline style={[styles.communityInput, styles.communityTextArea]} />
                <Pressable onPress={() => void handleOpportunityPublish()} disabled={busy} style={styles.communityPrimary}><Text style={styles.communityPrimaryText}>{busy ? "מפרסמים…" : "פרסום הזדמנות"}</Text></Pressable>
              </View>
            )}
            {visibleOpportunities.map((item) => (
              <View key={item.id} style={styles.communityCard}>
                <Text style={styles.communityVenueName}>{item.venueName} · {item.district || "כל הארץ"}</Text>
                <Text style={[styles.communityCardTitle, styles.rtlText]}>{item.title}</Text>
                {!!item.description && <Text style={[styles.mutedText, styles.rtlText]}>{item.description}</Text>}
                {profile.role === "artist" && (
                  <Pressable onPress={() => {
                    const venue = venues.find((candidate) => candidate.uid === item.venueUid);
                    if (venue) void openConversation(profile, venue, item.title);
                    else setErrorText("פרופיל המקום לא זמין.");
                  }} style={styles.communityOutline}><Text style={styles.communityOutlineText}>פנייה למקום · הודעה</Text></Pressable>
                )}
              </View>
            ))}
            {visibleOpportunities.length === 0 && <Text style={[styles.mutedText, styles.rtlText]}>אין עדיין הזדמנויות. מקומות יוכלו לפרסם כאן הצעות.</Text>}
          </View>
        )}

        {tab === "artists" && profile.role === "venue" && (
          <View style={styles.communitySection}>
            <Text style={[styles.sectionTitle, styles.rtlText]}>אמנים ויוצרים ברחבי ישראל</Text>
            {artists.filter((artist) => artist.uid !== user.uid).map((artist) => (
              <View key={artist.uid} style={styles.communityCard}>
                <Text style={[styles.communityCardTitle, styles.rtlText]}>{artist.name}</Text>
                {!!artist.genres.length && <Text style={styles.communityVenueName}>{artist.genres.join(" · ")}</Text>}
                {!!artist.bio && <Text style={[styles.mutedText, styles.rtlText]}>{artist.bio}</Text>}
                {!!artist.portfolioUrl && (
                  <Pressable onPress={() => Linking.openURL(artist.portfolioUrl).catch((linkError: unknown) => {
                    console.error("Portfolio link could not be opened.", linkError);
                    Alert.alert("קישור לא זמין", "לא הצלחנו לפתוח את תיק העבודות.");
                  })}><Text style={styles.communityLink}>תיק עבודות</Text></Pressable>
                )}
                <Pressable onPress={() => void openConversation(artist, profile, "היכרות ושיתוף פעולה")} style={styles.communityOutline}><Text style={styles.communityOutlineText}>יצירת קשר</Text></Pressable>
              </View>
            ))}
            {artists.length === 0 && <Text style={[styles.mutedText, styles.rtlText]}>אמנים שיצטרפו לקהילה יופיעו כאן.</Text>}
          </View>
        )}

        {tab === "inbox" && (
          <View style={styles.communitySection}>
            <Text style={[styles.sectionTitle, styles.rtlText]}>הודעות ושיתופי פעולה</Text>
            {ownConversations.map((conversation) => (
              <Pressable key={conversation.id} onPress={() => setSelectedConversationId(conversation.id)} style={[styles.communityCard, selectedConversationId === conversation.id && styles.communityTabActive]}>
                <Text style={[styles.communityCardTitle, styles.rtlText]}>{otherPartyName(conversation)}</Text>
                <Text style={[styles.mutedText, styles.rtlText]}>{conversation.subject || "שיחה חדשה"}</Text>
                {!!conversation.lastMessage && <Text style={[styles.mutedText, styles.rtlText]}>{conversation.lastMessage}</Text>}
              </Pressable>
            ))}
            {ownConversations.length === 0 && <Text style={[styles.mutedText, styles.rtlText]}>כשיפנו אליכם או כשאתם תפתחו שיחה, היא תופיע כאן.</Text>}
            {!!selectedConversationId && (
              <View style={styles.communityCard}>
                <Text style={[styles.sectionTitle, styles.rtlText]}>השיחה</Text>
                {messages.map((message) => (
                  <View key={message.id} style={[styles.mobileMessage, message.senderId === user.uid && styles.mobileOwnMessage]}>
                    <Text style={styles.mobileMessageSender}>{message.senderName}</Text>
                    <Text style={[styles.mutedText, styles.rtlText]}>{message.text}</Text>
                  </View>
                ))}
                <TextInput value={messageDraft} onChangeText={setMessageDraft} placeholder="כתבו הודעה…" placeholderTextColor={colors.muted} multiline style={[styles.communityInput, styles.communityTextArea]} />
                <Pressable onPress={() => void sendMessage()} disabled={busy || !messageDraft.trim()} style={[styles.communityPrimary, (busy || !messageDraft.trim()) && styles.disabledButton]}><Text style={styles.communityPrimaryText}>{busy ? "שולחים…" : "שליחת הודעה"}</Text></Pressable>
              </View>
            )}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

type DistrictProps = NativeStackScreenProps<RootStackParamList, "District">;

function DistrictScreen({ navigation, route }: DistrictProps) {
  const { lang, setLang, t, theme, toggleTheme } = useApp();
  const { styles } = useAppStyles();
  const [filter, setFilter] = useState<"all" | "today" | "drinks" | "food">("all");
  const district = districts.find((item) => item.id === route.params.districtId);
  const districtBars = getBarsByDistrict(route.params.districtId);
  const filtered = districtBars.filter((bar) => {
    if (filter === "today") return getBarStatus(bar) !== "closed";
    if (filter === "drinks") {
      return bar.tags.some((tag) => /beer|cocktail|wine|whiskey/i.test(tag));
    }
    if (filter === "food") {
      return bar.tags.some((tag) => /food|tapas|gastropub|seafood/i.test(tag));
    }
    return true;
  });

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <FlatList
        data={filtered}
        keyExtractor={(bar) => bar.id}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <View>
            <View style={styles.screenHeader}>
              <Pressable onPress={() => navigation.goBack()} style={styles.backButton}>
                <Text style={styles.backText}>‹ {t("mobile.back")}</Text>
              </Pressable>
              <PreferencesControls
                lang={lang}
                onChangeLanguage={setLang}
                theme={theme}
                onToggleTheme={toggleTheme}
              />
            </View>
            <Text style={[styles.heroTitle, isRtlLanguage(lang) && styles.rtlText]}>
              {district ? districtTitle(district.id, t) : t("notFound.title")}
            </Text>
            <Text style={[styles.heroSubtitle, isRtlLanguage(lang) && styles.rtlText]}>
              {district ? t(`district.${district.id}.desc`) : ""}
              {" · "}
              {districtBars.length} {t("mobile.results")}
            </Text>
            <FilterChips selected={filter} onSelect={setFilter} t={t} />
          </View>
        }
        renderItem={({ item, index }) => (
          <VenueCard
            bar={item}
            index={index}
            onPress={() => navigation.navigate("BarDetails", { barId: item.id })}
          />
        )}
        ListEmptyComponent={<EmptyMessage message={t("district.noResults")} />}
      />
    </SafeAreaView>
  );
}

type BarDetailsProps = NativeStackScreenProps<RootStackParamList, "BarDetails">;

function BarDetailsScreen({ navigation, route }: BarDetailsProps) {
  const { lang, setLang, t, savedBars, toggleSaved, theme, toggleTheme } = useApp();
  const { styles } = useAppStyles();
  const bar = getBarById(route.params.barId);

  if (!bar) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.screenHeader}>
          <Pressable onPress={() => navigation.goBack()} style={styles.backButton}>
            <Text style={styles.backText}>‹ {t("mobile.back")}</Text>
          </Pressable>
          <PreferencesControls
            lang={lang}
            onChangeLanguage={setLang}
            theme={theme}
            onToggleTheme={toggleTheme}
          />
        </View>
        <EmptyMessage message={t("bar.notFound")} />
      </SafeAreaView>
    );
  }

  const saved = savedBars.includes(bar.id);
  const openExternal = async (url: string) => {
    try {
      await Linking.openURL(url);
    } catch (error) {
      console.error("Could not open external link.", error);
      Alert.alert("Unable to open link", "Please try again or open the link manually.");
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <ScrollView contentContainerStyle={styles.detailContent}>
        <View style={styles.screenHeader}>
          <Pressable onPress={() => navigation.goBack()} style={styles.backButton}>
            <Text style={styles.backText}>‹ {t("mobile.back")}</Text>
          </Pressable>
          <PreferencesControls
            lang={lang}
            onChangeLanguage={setLang}
            theme={theme}
            onToggleTheme={toggleTheme}
          />
        </View>
        <Image source={{ uri: bar.image }} style={styles.detailImage} />
        <View style={styles.detailTitleRow}>
          <View style={styles.detailTitleCopy}>
            <Text style={[styles.heroTitle, isRtlLanguage(lang) && styles.rtlText]}>
              {bar.name}
            </Text>
            <Text style={styles.rating}>★ {bar.rating} · {bar.address}</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={saved ? t("mobile.removeSaved") : t("mobile.save")}
            onPress={() => toggleSaved(bar.id)}
            style={styles.favoriteButton}
          >
            <Text style={styles.favoriteIcon}>{saved ? "♥" : "♡"}</Text>
          </Pressable>
        </View>
        <Text style={[styles.bodyText, isRtlLanguage(lang) && styles.rtlText]}>
          {bar.description}
        </Text>
        <View style={styles.tagList}>
          {bar.tags.map((tag) => (
            <Text key={tag} style={styles.tag}>{tag}</Text>
          ))}
        </View>
        <Text style={[styles.sectionTitle, isRtlLanguage(lang) && styles.rtlText]}>
          {t("bar.happyHourSchedule")}
        </Text>
        {bar.happyHours.map((deal, index) => {
          const today = isTodayDeal(deal);
          return (
            <View
              key={`${deal.day}-${index}`}
              style={[styles.dealRow, isActiveNow(deal) && styles.activeDeal]}
            >
              <Text style={[styles.dealDay, today && styles.accentText]}>
                {t(`day.${deal.day}`)}
              </Text>
              <Text style={styles.dealTime}>{deal.startTime}–{deal.endTime}</Text>
              <Text style={[styles.dealDescription, isRtlLanguage(lang) && styles.rtlText]}>
                {deal.description}
              </Text>
            </View>
          );
        })}
        <View style={styles.actionRow}>
          <Pressable
            style={[styles.actionButton, styles.primaryButton]}
            onPress={() =>
              openExternal(
                `https://www.google.com/maps/dir/?api=1&destination=${bar.coordinates.lat},${bar.coordinates.lng}`,
              )
            }
          >
            <Text style={styles.primaryButtonText}>{t("mobile.directions")}</Text>
          </Pressable>
          <Pressable
            style={[styles.actionButton, styles.secondaryButton]}
            onPress={() => openExternal(`tel:${bar.phone}`)}
          >
            <Text style={styles.secondaryButtonText}>{t("mobile.call")}</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

type FilterChipsProps = {
  selected: "all" | "today" | "drinks" | "food";
  onSelect: (filter: "all" | "today" | "drinks" | "food") => void;
  t: AppContextValue["t"];
};

function NearbyAlertsPanel({
  enabled,
  radiusKm,
  busy,
  feedback,
  t,
  rtl,
  onChangeRadius,
  onToggle,
  onRefreshLocation,
}: {
  enabled: boolean;
  radiusKm: number;
  busy: boolean;
  feedback: string;
  t: AppContextValue["t"];
  rtl: boolean;
  onChangeRadius: (radius: number) => void;
  onToggle: () => void;
  onRefreshLocation: () => void;
}) {
  const { styles } = useAppStyles();
  return (
    <View style={styles.nearbyPanel}>
      <Text style={[styles.nearbyTitle, rtl && styles.rtlText]}>
        {t("mobile.nearbyTitle")}
      </Text>
      <Text style={[styles.nearbyDescription, rtl && styles.rtlText]}>
        {t("mobile.nearbyDescription")}
      </Text>
      <Text style={[styles.nearbyRadiusLabel, rtl && styles.rtlText]}>
        {t("mobile.alertRadius")}
      </Text>
      <View style={styles.alertRadiusOptions}>
        {[1, 3, 5, 10, 20].map((radius) => (
          <Pressable
            key={radius}
            onPress={() => onChangeRadius(radius)}
            disabled={busy}
            style={[
              styles.alertRadiusOption,
              radiusKm === radius && styles.alertRadiusSelected,
            ]}
            accessibilityRole="button"
            accessibilityState={{ selected: radiusKm === radius, disabled: busy }}
          >
            <Text
              style={[
                styles.alertRadiusText,
                radiusKm === radius && styles.alertRadiusSelectedText,
              ]}
            >
              {radius} km
            </Text>
          </Pressable>
        ))}
      </View>
      <View style={styles.nearbyActions}>
        <Pressable
          onPress={onToggle}
          disabled={busy}
          style={[styles.nearbyAction, styles.nearbyPrimary, busy && styles.disabledButton]}
          accessibilityRole="button"
        >
          <Text style={styles.nearbyPrimaryText}>
            {busy
              ? "…"
              : enabled
                ? t("mobile.disableAlerts")
                : t("mobile.enableAlerts")}
          </Text>
        </Pressable>
        {enabled && (
          <Pressable
            onPress={onRefreshLocation}
            disabled={busy}
            style={[styles.nearbyAction, styles.nearbySecondary, busy && styles.disabledButton]}
            accessibilityRole="button"
          >
            <Text style={styles.nearbySecondaryText}>{t("mobile.refreshLocation")}</Text>
          </Pressable>
        )}
      </View>
      {!!feedback && (
        <Text style={[styles.nearbyFeedback, rtl && styles.rtlText]} accessibilityLiveRegion="polite">
          {feedback}
        </Text>
      )}
    </View>
  );
}

function FilterChips({ selected, onSelect, t }: FilterChipsProps) {
  const { styles } = useAppStyles();
  const options = [
    { id: "all" as const, label: t("filter.all") },
    { id: "today" as const, label: t("filter.today") },
    { id: "drinks" as const, label: t("filter.drinks") },
    { id: "food" as const, label: t("filter.food") },
  ];

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.filterList}
    >
      {options.map((option) => (
        <Pressable
          key={option.id}
          onPress={() => onSelect(option.id)}
          style={[styles.filterChip, selected === option.id && styles.selectedFilter]}
        >
          <Text style={[styles.filterText, selected === option.id && styles.selectedFilterText]}>
            {option.label}
          </Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

function PreferencesControls({
  lang,
  onChangeLanguage,
  theme,
  onToggleTheme,
}: {
  lang: Lang;
  onChangeLanguage: (lang: Lang) => void;
  theme: "light" | "dark";
  onToggleTheme: () => void;
}) {
  const { t } = useApp();
  const { styles } = useAppStyles();
  return (
    <View style={styles.preferenceControls}>
      <LanguageSelector lang={lang} onChange={onChangeLanguage} />
      <Pressable
        onPress={onToggleTheme}
        style={styles.themeButton}
        accessibilityRole="button"
        accessibilityLabel={t(theme === "dark" ? "mobile.switchToLight" : "mobile.switchToDark")}
        accessibilityState={{ selected: theme === "light" }}
      >
        <Text style={styles.themeButtonText}>{theme === "dark" ? "☀" : "☾"}</Text>
      </Pressable>
    </View>
  );
}

function LanguageSelector({
  lang,
  onChange,
}: {
  lang: Lang;
  onChange: (lang: Lang) => void;
}) {
  const { t } = useApp();
  const { styles } = useAppStyles();
  const [open, setOpen] = useState(false);
  const languageNames: Record<Lang, string> = {
    he: "עברית",
    en: "English",
    ru: "Русский",
    am: "አማርኛ",
    ar: "العربية",
  };

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        style={styles.languageButton}
        accessibilityRole="button"
        accessibilityLabel={t("mobile.chooseLanguage")}
        accessibilityHint={t("mobile.language")}
      >
        <Text style={styles.languageButtonText}>{languageNames[lang]}</Text>
        <Text style={styles.languageChevron}>⌄</Text>
      </Pressable>
      <Modal
        visible={open}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setOpen(false)}
      >
        <View style={styles.modalRoot}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setOpen(false)}
            accessibilityRole="button"
            accessibilityLabel={t("mobile.back")}
          />
          <View style={styles.languageSheet}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>{t("mobile.chooseLanguage")}</Text>
            {(["he", "en", "ru", "am", "ar"] as Lang[]).map((option) => (
              <Pressable
                key={option}
                onPress={() => {
                  onChange(option);
                  setOpen(false);
                }}
                style={[
                  styles.languageChoice,
                  lang === option && styles.selectedLanguageChoice,
                ]}
                accessibilityRole="button"
                accessibilityState={{ selected: lang === option }}
              >
                <Text style={styles.languageChoiceName}>{languageNames[option]}</Text>
                <Text style={styles.languageCode}>{langMeta[option].label}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      </Modal>
    </>
  );
}

function VenueCard({ bar, index, onPress }: { bar: Bar; index: number; onPress: () => void }) {
  const { lang, t, savedBars, toggleSaved } = useApp();
  const { styles } = useAppStyles();
  const deal = getActiveDeal(bar);
  const saved = savedBars.includes(bar.id);
  const status = getBarStatus(bar);
  const statusKey = status === "active" ? "status.active" : status === "later" ? "status.later" : "status.closed";

  return (
    <Pressable onPress={onPress} style={styles.venueCard} accessibilityRole="button">
      <View style={styles.venueImageWrap}>
        <Image source={{ uri: bar.image }} style={styles.venueImage} />
        <View
          style={[
            styles.statusPill,
            status === "active" ? styles.statusActive : status === "later" ? styles.statusLater : styles.statusClosed,
          ]}
        >
          <View style={[styles.statusDot, status === "active" && styles.activeStatusDot]} />
          <Text style={styles.statusText}>{t(statusKey)}</Text>
        </View>
      </View>
      <View style={styles.venueContent}>
        <View style={styles.venueTitleRow}>
          <View style={styles.venueTitleCopy}>
            <Text style={[styles.venueName, isRtlLanguage(lang) && styles.rtlText]}>
              {bar.name}
            </Text>
            <Text style={styles.rating}>★ {bar.rating}</Text>
          </View>
          <Pressable
            onPress={(event) => {
              event.stopPropagation();
              toggleSaved(bar.id);
            }}
            accessibilityRole="button"
            accessibilityLabel={saved ? t("mobile.removeSaved") : t("mobile.save")}
            style={styles.cardFavorite}
          >
            <Text style={[styles.favoriteIcon, saved && styles.accentText]}>
              {saved ? "♥" : "♡"}
            </Text>
          </Pressable>
        </View>
        {deal && (
          <Text numberOfLines={2} style={[styles.dealSummary, isRtlLanguage(lang) && styles.rtlText]}>
            ◷ {deal.startTime}–{deal.endTime}  {deal.description}
          </Text>
        )}
        <Text numberOfLines={1} style={[styles.address, isRtlLanguage(lang) && styles.rtlText]}>
          {bar.address}
        </Text>
        <View style={styles.tagList}>
          {bar.tags.slice(0, 3).map((tag) => (
            <Text key={tag} style={styles.tag}>{tag}</Text>
          ))}
        </View>
        <Text style={styles.cardIndex}>{String(index + 1).padStart(2, "0")} · {t("mobile.openDetails")}</Text>
      </View>
    </Pressable>
  );
}

function EmptyMessage({
  message,
  actionLabel,
  onAction,
}: {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const { lang } = useApp();
  const { styles } = useAppStyles();
  return (
    <View style={styles.emptyState}>
      <Text style={styles.emptyIcon}>🍸</Text>
      <Text style={[styles.emptyText, isRtlLanguage(lang) && styles.rtlText]}>{message}</Text>
      {actionLabel && onAction && (
        <Pressable onPress={onAction} style={styles.emptyAction}>
          <Text style={styles.emptyActionText}>{actionLabel}</Text>
        </Pressable>
      )}
    </View>
  );
}

const palettes = {
  dark: {
    background: "#07110e",
    surface: "#0c1a13",
    surfaceRaised: "#14251b",
    text: "#f5f6ef",
    muted: "#9bab9e",
    accent: "#ffb34e",
    border: "#283a30",
    green: "#43d68a",
    tagText: "#e7d9ca",
    activeDeal: "#123626",
    selectedRole: "#14251b",
    selectedTab: "#2b2519",
    ownMessage: "#302719",
    noticeText: "#ffcb82",
    error: "#ff9f91",
  },
  light: {
    background: "#f4f8f5",
    surface: "#ffffff",
    surfaceRaised: "#e7efe9",
    text: "#1d3025",
    muted: "#5e7164",
    accent: "#a85d0a",
    border: "#d3dfd6",
    green: "#18764b",
    tagText: "#34473a",
    activeDeal: "#e4f4e9",
    selectedRole: "#fff5e6",
    selectedTab: "#fff3df",
    ownMessage: "#fff0d9",
    noticeText: "#79500a",
    error: "#b42318",
  },
};

type AppColors = (typeof palettes)["dark"];

const createStyles = (colors: AppColors) => StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  loading: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.background,
  },
  listContent: { paddingHorizontal: 18, paddingBottom: 28 },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 12,
    marginBottom: 22,
  },
  eyebrow: {
    color: colors.accent,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 2,
  },
  brand: { color: colors.text, fontSize: 21, fontWeight: "900", marginTop: 3 },
  heroTitle: {
    color: colors.text,
    fontSize: 30,
    fontWeight: "900",
    lineHeight: 37,
    marginTop: 4,
  },
  accentText: { color: colors.accent },
  heroSubtitle: {
    color: colors.muted,
    fontSize: 15,
    lineHeight: 23,
    marginTop: 10,
    marginBottom: 18,
  },
  rtlText: { textAlign: "right", writingDirection: "rtl" },
  searchInput: {
    height: 50,
    color: colors.text,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    paddingHorizontal: 15,
    marginBottom: 24,
    fontSize: 14,
  },
  nearbyPanel: {
    gap: 10,
    marginBottom: 20,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    backgroundColor: colors.surface,
  },
  nearbyTitle: { color: colors.text, fontSize: 15, fontWeight: "800" },
  nearbyDescription: { color: colors.muted, fontSize: 12, lineHeight: 18 },
  nearbyRadiusLabel: { color: colors.text, fontSize: 12, fontWeight: "700" },
  alertRadiusOptions: { flexDirection: "row", flexWrap: "wrap", gap: 7 },
  alertRadiusOption: {
    minWidth: 51,
    minHeight: 34,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 9,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 18,
    backgroundColor: colors.surfaceRaised,
  },
  alertRadiusSelected: { borderColor: colors.accent, backgroundColor: colors.accent },
  alertRadiusText: { color: colors.text, fontSize: 11, fontWeight: "700" },
  alertRadiusSelectedText: { color: colors.background },
  nearbyActions: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  nearbyAction: {
    minHeight: 40,
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
    borderRadius: 12,
  },
  nearbyPrimary: { backgroundColor: colors.accent },
  nearbyPrimaryText: { color: colors.background, fontSize: 12, fontWeight: "800" },
  nearbySecondary: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceRaised,
  },
  nearbySecondaryText: { color: colors.text, fontSize: 12, fontWeight: "700" },
  nearbyFeedback: { color: colors.muted, fontSize: 11, lineHeight: 17 },
  sectionTitle: {
    color: colors.text,
    fontSize: 21,
    fontWeight: "800",
    marginTop: 5,
    marginBottom: 12,
  },
  districtList: { gap: 9, paddingBottom: 20 },
  districtChip: {
    backgroundColor: colors.surfaceRaised,
    borderRadius: 22,
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  selectedDistrictChip: { borderColor: colors.accent, backgroundColor: colors.surface },
  districtChipText: { color: colors.text, fontSize: 13, fontWeight: "700" },
  filterList: { gap: 8, paddingBottom: 12 },
  filterChip: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  selectedFilter: { backgroundColor: colors.accent, borderColor: colors.accent },
  filterText: { color: colors.muted, fontSize: 12, fontWeight: "700" },
  selectedFilterText: { color: colors.background },
  resultCount: { color: colors.muted, fontSize: 12, marginBottom: 10 },
  venueCard: {
    overflow: "hidden",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 18,
    marginBottom: 15,
  },
  venueImageWrap: { position: "relative" },
  venueImage: { width: "100%", height: 175, backgroundColor: colors.surfaceRaised },
  statusPill: {
    position: "absolute",
    top: 12,
    right: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 16,
    borderWidth: 1,
  },
  statusActive: { backgroundColor: "rgba(7,17,14,0.9)", borderColor: "rgba(67,214,138,0.46)" },
  statusLater: { backgroundColor: "rgba(7,17,14,0.9)", borderColor: "rgba(255,179,78,0.44)" },
  statusClosed: { backgroundColor: "rgba(7,17,14,0.9)", borderColor: "rgba(220,229,220,0.2)" },
  statusDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.muted },
  activeStatusDot: { backgroundColor: colors.green },
  statusText: { color: colors.text, fontSize: 10, fontWeight: "800" },
  venueContent: { padding: 14 },
  venueTitleRow: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between" },
  venueTitleCopy: { flex: 1, paddingRight: 8 },
  venueName: { color: colors.text, fontSize: 19, fontWeight: "800" },
  rating: { color: colors.muted, fontSize: 12, marginTop: 5 },
  cardFavorite: { width: 35, height: 35, alignItems: "center", justifyContent: "center" },
  favoriteIcon: { color: colors.text, fontSize: 25, lineHeight: 29 },
  dealSummary: { color: colors.text, fontSize: 13, lineHeight: 19, marginTop: 13 },
  address: { color: colors.muted, fontSize: 12, marginTop: 9 },
  tagList: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 10 },
  tag: {
    overflow: "hidden",
    color: colors.tagText,
    backgroundColor: colors.surfaceRaised,
    borderRadius: 12,
    paddingHorizontal: 9,
    paddingVertical: 5,
    fontSize: 10,
  },
  cardIndex: { color: colors.accent, fontSize: 10, fontWeight: "800", marginTop: 10 },
  tabBar: {
    height: 62,
    backgroundColor: colors.surface,
    borderTopColor: colors.border,
    paddingTop: 5,
  },
  tabLabel: { fontSize: 11, fontWeight: "700" },
  tabIcon: { color: colors.text, fontSize: 21, marginTop: -4 },
  tabBadge: {
    backgroundColor: colors.green,
    color: colors.background,
    fontSize: 10,
    fontWeight: "800",
  },
  languageButton: {
    minHeight: 38,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  languageButtonText: { color: colors.text, fontSize: 12, fontWeight: "700" },
  languageChevron: { color: colors.accent, fontSize: 17, marginTop: -4 },
  preferenceControls: { flexDirection: "row", alignItems: "center", gap: 7 },
  themeButton: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  themeButtonText: { color: colors.accent, fontSize: 17, fontWeight: "800" },
  modalRoot: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0,0,0,0.64)",
  },
  languageSheet: {
    paddingHorizontal: 22,
    paddingTop: 12,
    paddingBottom: 34,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  sheetHandle: {
    alignSelf: "center",
    width: 38,
    height: 4,
    marginBottom: 18,
    borderRadius: 2,
    backgroundColor: colors.muted,
    opacity: 0.6,
  },
  sheetTitle: { color: colors.text, fontSize: 18, fontWeight: "800", marginBottom: 12 },
  languageChoice: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    borderRadius: 12,
  },
  selectedLanguageChoice: { backgroundColor: colors.surfaceRaised },
  languageChoiceName: { color: colors.text, fontSize: 15, fontWeight: "700" },
  languageCode: { color: colors.muted, fontSize: 11, fontWeight: "700" },
  emptyState: { alignItems: "center", justifyContent: "center", paddingVertical: 55, gap: 12 },
  emptyIcon: { fontSize: 34 },
  emptyText: { color: colors.muted, fontSize: 15, textAlign: "center" },
  emptyAction: {
    marginTop: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: colors.accent,
  },
  emptyActionText: { color: colors.background, fontSize: 12, fontWeight: "800" },
  backButton: { alignSelf: "flex-start", paddingVertical: 10 },
  screenHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  backText: { color: colors.accent, fontSize: 15, fontWeight: "700" },
  detailContent: { paddingHorizontal: 18, paddingBottom: 32 },
  detailImage: {
    width: "100%",
    height: 245,
    borderRadius: 18,
    marginBottom: 18,
    backgroundColor: colors.surfaceRaised,
  },
  detailTitleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  detailTitleCopy: { flex: 1, paddingRight: 8 },
  favoriteButton: {
    width: 46,
    height: 46,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surfaceRaised,
    borderRadius: 23,
  },
  bodyText: { color: colors.muted, fontSize: 15, lineHeight: 23, marginTop: 18 },
  dealRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    flexWrap: "wrap",
    gap: 9,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    padding: 13,
  },
  activeDeal: { backgroundColor: colors.activeDeal },
  dealDay: { color: colors.text, fontSize: 12, fontWeight: "800", width: 84 },
  dealTime: { color: colors.muted, fontSize: 12, width: 90 },
  dealDescription: { color: colors.text, fontSize: 12, flex: 1, minWidth: 120, lineHeight: 18 },
  actionRow: { flexDirection: "row", gap: 10, marginTop: 22 },
  actionButton: { flex: 1, minHeight: 48, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  primaryButton: { backgroundColor: colors.accent },
  secondaryButton: { backgroundColor: colors.surfaceRaised, borderWidth: 1, borderColor: colors.border },
  primaryButtonText: { color: colors.background, fontWeight: "800", fontSize: 14 },
  secondaryButtonText: { color: colors.text, fontWeight: "800", fontSize: 14 },
  communityContent: { padding: 18, paddingBottom: 36, gap: 12 },
  mobileNotice: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(255,179,78,0.28)",
    backgroundColor: "rgba(255,179,78,0.07)",
  },
  mobileNoticeText: { color: colors.noticeText, textAlign: "right", fontSize: 12, lineHeight: 18 },
  communityCard: {
    gap: 11,
    padding: 15,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  communityInput: {
    minHeight: 47,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 13,
    color: colors.text,
    backgroundColor: colors.background,
    textAlign: "right",
    fontSize: 14,
  },
  communityTextArea: { minHeight: 95, paddingTop: 12, textAlignVertical: "top" },
  communityPrimary: {
    minHeight: 46,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
    borderRadius: 13,
    backgroundColor: colors.accent,
  },
  communityPrimaryText: { color: colors.background, fontSize: 14, fontWeight: "900" },
  disabledButton: { opacity: 0.55 },
  communityLink: { color: colors.accent, fontSize: 13, fontWeight: "800", textAlign: "center", padding: 7 },
  communityError: { color: colors.error, fontSize: 12, textAlign: "right", lineHeight: 18 },
  communityRoleRow: { flexDirection: "row", gap: 9, marginBottom: 4 },
  communityRoleCard: {
    flex: 1,
    gap: 7,
    padding: 13,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 13,
    backgroundColor: colors.surface,
  },
  communityRoleSelected: { borderColor: colors.accent, backgroundColor: colors.selectedRole },
  communityRoleTitle: { color: colors.text, textAlign: "right", fontWeight: "800", fontSize: 14 },
  communityRoleSub: { color: colors.muted, textAlign: "right", fontSize: 10 },
  communityTopline: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  communityTopCopy: { flex: 1 },
  signOutButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
  },
  signOutText: { color: colors.muted, fontWeight: "700", fontSize: 12 },
  communityTabs: { gap: 8, paddingVertical: 4 },
  communityTab: {
    minHeight: 36,
    justifyContent: "center",
    paddingHorizontal: 13,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 20,
    backgroundColor: colors.surface,
  },
  communityTabActive: { borderColor: colors.accent, backgroundColor: colors.selectedTab },
  communityTabText: { color: colors.muted, fontSize: 12, fontWeight: "700" },
  communityTabTextActive: { color: colors.accent },
  communitySection: { gap: 11 },
  communityCardTitle: { color: colors.text, fontSize: 16, fontWeight: "800" },
  communityVenueName: { color: colors.accent, fontSize: 12, textAlign: "right", fontWeight: "700" },
  communityOutline: {
    alignSelf: "flex-start",
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "rgba(255,179,78,0.35)",
  },
  communityOutlineText: { color: colors.accent, fontSize: 12, fontWeight: "800" },
  mutedText: { color: colors.muted, fontSize: 12, lineHeight: 19 },
  mobileMessage: {
    alignSelf: "flex-start",
    maxWidth: "88%",
    gap: 4,
    padding: 11,
    borderRadius: 13,
    backgroundColor: colors.surfaceRaised,
  },
  mobileOwnMessage: { alignSelf: "flex-end", backgroundColor: colors.ownMessage },
  mobileMessageSender: { color: colors.accent, fontSize: 10, fontWeight: "800", textAlign: "right" },
});

export default App;
