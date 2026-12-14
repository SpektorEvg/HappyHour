import type { Lang } from "../i18n/translations";

export interface City {
  id: string;
  name: Record<Lang, string>;
  coordinates: { lat: number; lng: number };
  mapLabel?: boolean;
}

export const cities: City[] = [
  {
    id: "kiriyat-shmona",
    name: { he: "קריית שמונה", en: "Kiryat Shmona", ru: "Кирьят-Шмона", am: "ኪርያት ሽሞና", ar: "كريات شمونة" },
    coordinates: { lat: 33.207, lng: 35.570 },
    mapLabel: true,
  },
  {
    id: "nahariya",
    name: { he: "נהריה", en: "Nahariya", ru: "Нагария", am: "ናሃሪያ", ar: "نهاريا" },
    coordinates: { lat: 33.006, lng: 35.094 },
  },
  {
    id: "acre",
    name: { he: "עכו", en: "Acre", ru: "Акко", am: "አኮ", ar: "عكا" },
    coordinates: { lat: 32.928, lng: 35.082 },
  },
  {
    id: "haifa",
    name: { he: "חיפה", en: "Haifa", ru: "Хайфа", am: "ሃይፋ", ar: "حيفا" },
    coordinates: { lat: 32.794, lng: 34.989 },
    mapLabel: true,
  },
  {
    id: "tiberias",
    name: { he: "טבריה", en: "Tiberias", ru: "Тверия", am: "ጢባርያ", ar: "طبريا" },
    coordinates: { lat: 32.793, lng: 35.531 },
    mapLabel: true,
  },
  {
    id: "nazareth",
    name: { he: "נצרת", en: "Nazareth", ru: "Назарет", am: "ናዝሬት", ar: "الناصرة" },
    coordinates: { lat: 32.699, lng: 35.303 },
  },
  {
    id: "hadera",
    name: { he: "חדרה", en: "Hadera", ru: "Хадера", am: "ሃዴራ", ar: "الخضيرة" },
    coordinates: { lat: 32.435, lng: 34.919 },
  },
  {
    id: "netanya",
    name: { he: "נתניה", en: "Netanya", ru: "Нетания", am: "ኔታንያ", ar: "نتانيا" },
    coordinates: { lat: 32.332, lng: 34.860 },
    mapLabel: true,
  },
  {
    id: "herzliya",
    name: { he: "הרצליה", en: "Herzliya", ru: "Герцлия", am: "ሄርዝሊያ", ar: "هرتسليا" },
    coordinates: { lat: 32.162, lng: 34.844 },
  },
  {
    id: "tel-aviv",
    name: { he: "תל אביב-יפו", en: "Tel Aviv–Yafo", ru: "Тель-Авив — Яффо", am: "ቴል አቪቭ-ያፎ", ar: "تل أبيب - يافا" },
    coordinates: { lat: 32.085, lng: 34.781 },
    mapLabel: true,
  },
  {
    id: "rishon-lezion",
    name: { he: "ראשון לציון", en: "Rishon LeZion", ru: "Ришон-ле-Цион", am: "ሪሾን ሌዚዮን", ar: "ريشون لتسيون" },
    coordinates: { lat: 31.973, lng: 34.792 },
  },
  {
    id: "jerusalem",
    name: { he: "ירושלים", en: "Jerusalem", ru: "Иерусалим", am: "ኢየሩሳሌም", ar: "القدس" },
    coordinates: { lat: 31.768, lng: 35.214 },
    mapLabel: true,
  },
  {
    id: "ashdod",
    name: { he: "אשדוד", en: "Ashdod", ru: "Ашдод", am: "አሽዶድ", ar: "أشدود" },
    coordinates: { lat: 31.804, lng: 34.655 },
    mapLabel: true,
  },
  {
    id: "ashkelon",
    name: { he: "אשקלון", en: "Ashkelon", ru: "Ашкелон", am: "አሽቀሎን", ar: "عسقلان" },
    coordinates: { lat: 31.668, lng: 34.574 },
  },
  {
    id: "beersheba",
    name: { he: "באר שבע", en: "Be'er Sheva", ru: "Беэр-Шева", am: "ቤር ሸቫ", ar: "بئر السبع" },
    coordinates: { lat: 31.252, lng: 34.791 },
    mapLabel: true,
  },
  {
    id: "eilat",
    name: { he: "אילת", en: "Eilat", ru: "Эйлат", am: "ኤላት", ar: "إيلات" },
    coordinates: { lat: 29.558, lng: 34.949 },
    mapLabel: true,
  },
];

export const getCityById = (cityId: string): City | undefined =>
  cities.find((city) => city.id === cityId);
