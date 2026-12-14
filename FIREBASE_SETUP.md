# Firebase setup

The website and Expo app use Firebase Authentication and Cloud Firestore for accounts, artist/venue profiles, opportunities, and private message threads.

1. Create a Firebase project at [Firebase Console](https://console.firebase.google.com/).
2. Add a Web App and copy its Firebase configuration values. The same Web App values are used by the website and Expo app.
3. In **Authentication → Sign-in method**, enable **Email/Password**.
4. Create a Cloud Firestore database.
5. Copy `.env.example` to `.env.local` for the website and fill in the `VITE_FIREBASE_*` values.
6. Copy `mobile/.env.example` to `mobile/.env` and add the same Firebase values with the `EXPO_PUBLIC_` prefix. Restart Expo after editing environment variables.
7. Publish the included Firestore rules from **Firestore Database → Rules**, or deploy them with the Firebase CLI using `firebase deploy --only firestore:rules`.
8. For the Expo app, run `cd mobile`, install packages with `npm install`, then start Expo with `npm start`.

The website and mobile app provide artist and venue-owner profiles, venue opportunity posts, artist discovery, and real-time two-way conversations. A conversation is visible only to its artist and venue participants; messages cannot be edited or deleted by clients.

The current community is an MVP: users select whether they are an artist or a venue when setting up a profile; venue ownership and artist credentials are not independently verified. In-app conversations update in real time, but email and push notifications are not configured.

The Web App configuration is intended for client-side use. Do not put Firebase Admin credentials or service-account private keys in the frontend, `.env.local`, or `mobile/.env`.

Business requests are stored in the `businessApplications` collection with `status: "pending"`. Firestore rules allow new validated requests but do not allow clients to read, change, or delete them. Review submissions in the Firebase Console; an admin review screen or automatic email notification needs a trusted backend and is not included in this client-only app.

## Appearance, languages, and nearby alerts

The website and mobile app save the selected light/dark appearance and language locally. The available languages are Hebrew, English, Russian, Amharic, and Arabic.

The installed mobile app can schedule local Happy Hour notifications using a one-time precise foreground location and a selectable 1–20 km radius. It does not track location continuously; users should refresh their location after moving. Notifications use the deal schedule bundled with the app, which is sample data and is not updated live. A live offers feed and server-driven push notifications require a trusted backend and are not included.
