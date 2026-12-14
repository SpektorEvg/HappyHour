export const MAP_RADIUS_OPTIONS = [1, 1.5, 3, 5, 10, 20] as const;
export type MapRadiusKm = (typeof MAP_RADIUS_OPTIONS)[number];
export const DEFAULT_MAP_RADIUS_KM: MapRadiusKm = 1.5;

export const isMapRadiusKm = (value: unknown): value is MapRadiusKm =>
  typeof value === "number" &&
  MAP_RADIUS_OPTIONS.some((option) => option === value);

export async function loadMapRadiusPreference(uid: string): Promise<MapRadiusKm | null> {
  const [{ db }, { doc, getDoc }] = await Promise.all([
    import("@/lib/firebase"),
    import("firebase/firestore"),
  ]);
  if (!db) throw new Error("Firebase is not configured.");
  const snapshot = await getDoc(doc(db, "userPreferences", uid));
  if (!snapshot.exists()) return null;

  const radius = snapshot.data().mapRadiusKm;
  if (radius === undefined) return null;
  if (!isMapRadiusKm(radius)) {
    throw new Error("Stored map radius preference is invalid.");
  }
  return radius;
}

export async function saveMapRadiusPreference(
  uid: string,
  radius: MapRadiusKm,
): Promise<void> {
  const [{ db }, { doc, serverTimestamp, setDoc }] = await Promise.all([
    import("@/lib/firebase"),
    import("firebase/firestore"),
  ]);
  if (!db) throw new Error("Firebase is not configured.");
  await setDoc(
    doc(db, "userPreferences", uid),
    { mapRadiusKm: radius, updatedAt: serverTimestamp() },
    { merge: true },
  );
}
