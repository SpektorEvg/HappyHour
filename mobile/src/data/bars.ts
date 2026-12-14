export interface HappyHourDeal {
  day: string;
  startTime: string;
  endTime: string;
  description: string;
}

export interface Bar {
  id: string;
  cityId: string;
  name: string;
  district: string;
  description: string;
  image: string;
  address: string;
  phone: string;
  happyHours: HappyHourDeal[];
  tags: string[];
  rating: number;
  coordinates: { lat: number; lng: number };
}

const bars: Bar[] = [
  {
    id: "libira",
    cityId: "haifa",
    name: "Libira",
    district: "downtown",
    description: "Craft beer haven with rotating taps and a lively terrace overlooking the Wadi. Known for generous pours and a chill after-work vibe.",
    image: "https://images.unsplash.com/photo-1514933651103-005eec06c04b?w=800&q=80",
    address: "12 HaNamal St, Downtown Haifa",
    phone: "+972-4-123-4567",
    happyHours: [
      { day: "Sunday", startTime: "17:00", endTime: "20:00", description: "1+1 on all draft beers" },
      { day: "Monday", startTime: "17:00", endTime: "20:00", description: "1+1 on all draft beers" },
      { day: "Tuesday", startTime: "17:00", endTime: "20:00", description: "1+1 on all draft beers" },
      { day: "Wednesday", startTime: "17:00", endTime: "20:00", description: "1+1 on all draft beers" },
      { day: "Thursday", startTime: "17:00", endTime: "21:00", description: "1+1 on all draft beers + free appetizer" },
      { day: "Friday", startTime: "12:00", endTime: "16:00", description: "30% off all cocktails" },
      { day: "Saturday", startTime: "19:00", endTime: "22:00", description: "House wine ₪25" },
    ],
    tags: ["Craft Beer", "Terrace", "Live Music"],
    rating: 4.6,
    coordinates: { lat: 32.8191, lng: 34.9983 },
  },
  {
    id: "sinta-bar",
    cityId: "haifa",
    name: "Sinta Bar",
    district: "downtown",
    description: "Sophisticated cocktail bar with dim lighting, exposed brick, and expert mixologists crafting seasonal drinks.",
    image: "https://images.unsplash.com/photo-1572116469696-31de0f17cc34?w=800&q=80",
    address: "5 Khayat Square, Downtown Haifa",
    phone: "+972-4-234-5678",
    happyHours: [
      { day: "Sunday", startTime: "18:00", endTime: "21:00", description: "Signature cocktails ₪35" },
      { day: "Monday", startTime: "18:00", endTime: "21:00", description: "Signature cocktails ₪35" },
      { day: "Tuesday", startTime: "18:00", endTime: "21:00", description: "Signature cocktails ₪35" },
      { day: "Wednesday", startTime: "17:00", endTime: "20:00", description: "2-for-1 house cocktails" },
      { day: "Thursday", startTime: "17:00", endTime: "21:00", description: "All drinks 30% off" },
    ],
    tags: ["Cocktails", "Intimate", "Date Night"],
    rating: 4.8,
    coordinates: { lat: 32.8185, lng: 34.9990 },
  },
  {
    id: "fat-fish",
    cityId: "haifa",
    name: "Fat Fish Brewery",
    district: "downtown",
    description: "Microbrewery and gastropub serving house-brewed ales alongside elevated bar bites. Industrial-chic interior with waterfront views.",
    image: "https://images.unsplash.com/photo-1572116469696-31de0f17cc34?w=800&q=80",
    address: "22 HaNamal St, Downtown Haifa",
    phone: "+972-4-345-6789",
    happyHours: [
      { day: "Sunday", startTime: "16:00", endTime: "19:00", description: "House pints ₪22 + free chips" },
      { day: "Tuesday", startTime: "16:00", endTime: "19:00", description: "House pints ₪22" },
      { day: "Wednesday", startTime: "16:00", endTime: "19:00", description: "House pints ₪22" },
      { day: "Thursday", startTime: "16:00", endTime: "20:00", description: "All taps 40% off" },
      { day: "Friday", startTime: "11:00", endTime: "15:00", description: "Brunch + beer combo ₪55" },
    ],
    tags: ["Brewery", "Gastropub", "Waterfront"],
    rating: 4.5,
    coordinates: { lat: 32.8198, lng: 34.9975 },
  },
  {
    id: "elika",
    cityId: "haifa",
    name: "Elika",
    district: "downtown",
    description: "Sleek rooftop lounge offering panoramic city views, artisan cocktails, and a vibrant weekend DJ scene.",
    image: "https://images.unsplash.com/photo-1566417713940-fe7c737a9ef2?w=800&q=80",
    address: "8 Palmer Gate, Downtown Haifa",
    phone: "+972-4-456-7890",
    happyHours: [
      { day: "Sunday", startTime: "17:00", endTime: "19:30", description: "Aperol Spritz ₪30" },
      { day: "Wednesday", startTime: "17:00", endTime: "19:30", description: "Wine by the glass ₪28" },
      { day: "Thursday", startTime: "17:00", endTime: "20:00", description: "All cocktails 25% off" },
      { day: "Saturday", startTime: "20:00", endTime: "22:00", description: "DJ night — shots ₪15" },
    ],
    tags: ["Rooftop", "DJ", "Views"],
    rating: 4.7,
    coordinates: { lat: 32.8178, lng: 34.9995 },
  },
  {
    id: "dukes",
    cityId: "haifa",
    name: "Duke's",
    district: "downtown",
    description: "Classic whiskey bar with over 200 labels, leather seating, and live jazz on Thursday nights.",
    image: "https://images.unsplash.com/photo-1525268323446-0505b6fe7778?w=800&q=80",
    address: "3 Yafe Nof St, Downtown Haifa",
    phone: "+972-4-567-8901",
    happyHours: [
      { day: "Monday", startTime: "18:00", endTime: "21:00", description: "Whiskey flights ₪45" },
      { day: "Tuesday", startTime: "18:00", endTime: "21:00", description: "Old Fashioned ₪32" },
      { day: "Thursday", startTime: "18:00", endTime: "22:00", description: "Live jazz + 20% off all drinks" },
    ],
    tags: ["Whiskey", "Jazz", "Classic"],
    rating: 4.4,
    coordinates: { lat: 32.8172, lng: 34.9988 },
  },
  {
    id: "kabareet",
    cityId: "haifa",
    name: "Kabareet",
    district: "german-colony",
    description: "Eclectic wine bar in the heart of the German Colony. Mediterranean tapas and an extensive natural wine list.",
    image: "https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?w=800&q=80",
    address: "36 Ben Gurion Blvd, German Colony",
    phone: "+972-4-678-9012",
    happyHours: [
      { day: "Sunday", startTime: "17:00", endTime: "19:00", description: "Natural wine ₪30/glass" },
      { day: "Wednesday", startTime: "17:00", endTime: "19:00", description: "Tapas + wine combo ₪55" },
      { day: "Thursday", startTime: "16:00", endTime: "19:00", description: "All wines 30% off" },
    ],
    tags: ["Wine", "Tapas", "Cozy"],
    rating: 4.6,
    coordinates: { lat: 32.8120, lng: 34.9878 },
  },
  {
    id: "rak-dagim",
    cityId: "haifa",
    name: "Rak Dagim Lounge",
    district: "carmel",
    description: "Laid-back mountaintop bar combining fresh seafood bites with strong cocktails and sunset views over the Mediterranean.",
    image: "https://images.unsplash.com/photo-1470337458703-46ad1756a187?w=800&q=80",
    address: "14 Panorama Rd, Carmel",
    phone: "+972-4-789-0123",
    happyHours: [
      { day: "Sunday", startTime: "16:00", endTime: "19:00", description: "Margaritas ₪28" },
      { day: "Tuesday", startTime: "16:00", endTime: "19:00", description: "1+1 on beers" },
      { day: "Thursday", startTime: "17:00", endTime: "20:00", description: "Sunset cocktails 25% off" },
      { day: "Friday", startTime: "13:00", endTime: "16:00", description: "Daytime deals — all drinks ₪25" },
    ],
    tags: ["Seafood", "Sunset", "Cocktails"],
    rating: 4.3,
    coordinates: { lat: 32.7942, lng: 34.9780 },
  },
];

export const districts = [
  { id: "downtown", name: "Downtown", description: "Port area & city center", barCount: 5 },
  { id: "german-colony", name: "German Colony", description: "Ben Gurion Boulevard", barCount: 1 },
  { id: "carmel", name: "Carmel", description: "Mountaintop neighborhood", barCount: 1 },
];

export function getBarsByDistrict(districtId: string): Bar[] {
  return bars.filter(b => b.district === districtId);
}

export function getBarById(barId: string): Bar | undefined {
  return bars.find(b => b.id === barId);
}

export function isActiveNow(deal: HappyHourDeal): boolean {
  const now = new Date();
  const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const today = days[now.getDay()];
  if (deal.day !== today) return false;

  const [startH, startM] = deal.startTime.split(":").map(Number);
  const [endH, endM] = deal.endTime.split(":").map(Number);
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const startMinutes = startH * 60 + startM;
  const endMinutes = endH * 60 + endM;

  return currentMinutes >= startMinutes && currentMinutes <= endMinutes;
}

export function isTodayDeal(deal: HappyHourDeal): boolean {
  const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  return deal.day === days[new Date().getDay()];
}

export function getBarStatus(bar: Bar): "active" | "later" | "closed" {
  const hasActive = bar.happyHours.some(isActiveNow);
  if (hasActive) return "active";
  const hasToday = bar.happyHours.some(isTodayDeal);
  if (hasToday) return "later";
  return "closed";
}

export function getActiveDeal(bar: Bar): HappyHourDeal | undefined {
  return bar.happyHours.find(isActiveNow) || bar.happyHours.find(isTodayDeal);
}

export default bars;
