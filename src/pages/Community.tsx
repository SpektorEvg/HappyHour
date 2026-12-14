import { type FormEvent, useEffect, useMemo, useState } from "react";
import {
  ArrowUpLeft,
  CalendarDays,
  Check,
  CircleUserRound,
  Inbox,
  MessageCircle,
  Music2,
  Plus,
  Send,
  Store,
  UsersRound,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "@/i18n/AuthContext";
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
} from "@/lib/collaboration";
import { firebaseConfigured } from "@/lib/firebaseConfig";

type CommunitySection = "overview" | "opportunities" | "artists" | "inbox" | "profile";
type ProfileForm = Omit<CollaborationProfile, "uid">;

const initialForm: ProfileForm = {
  name: "",
  role: "artist",
  bio: "",
  genres: [],
  portfolioUrl: "",
  venueName: "",
  district: "",
};

const sections: { id: CommunitySection; label: string; icon: typeof Music2 }[] = [
  { id: "overview", label: "ראשי", icon: CircleUserRound },
  { id: "opportunities", label: "הזדמנויות", icon: CalendarDays },
  { id: "artists", label: "אמנים", icon: UsersRound },
  { id: "inbox", label: "הודעות", icon: Inbox },
  { id: "profile", label: "הפרופיל שלי", icon: Music2 },
];

const formatDate = (date: Opportunity["createdAt"] | Conversation["lastMessageAt"]) => {
  const timestamp = date?.toMillis?.();
  return timestamp ? new Date(timestamp).toLocaleDateString("he-IL") : "";
};

const Community = () => {
  const { user, loading } = useAuth();
  const [profile, setProfile] = useState<CollaborationProfile | null>(null);
  const [form, setForm] = useState<ProfileForm>(initialForm);
  const [section, setSection] = useState<CommunitySection>("overview");
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [artists, setArtists] = useState<CollaborationProfile[]>([]);
  const [venues, setVenues] = useState<CollaborationProfile[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [selectedConversationId, setSelectedConversationId] = useState("");
  const [messageDraft, setMessageDraft] = useState("");
  const [opportunityForm, setOpportunityForm] = useState({
    title: "",
    description: "",
    district: "",
    eventDate: "",
  });
  const [setupComplete, setSetupComplete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!user || !firebaseConfigured) {
      setProfile(null);
      setSetupComplete(false);
      return;
    }

    let active = true;
    setSetupComplete(false);
    getProfile(user.uid)
      .then((savedProfile) => {
        if (!active) return;
        if (savedProfile) {
          setProfile(savedProfile);
          setForm({
            name: savedProfile.name,
            role: savedProfile.role,
            bio: savedProfile.bio,
            genres: savedProfile.genres,
            portfolioUrl: savedProfile.portfolioUrl,
            venueName: savedProfile.venueName,
            district: savedProfile.district,
          });
        }
      })
      .catch((profileError: unknown) => {
        console.error("Could not load collaboration profile.", profileError);
        if (active) setError("לא הצלחנו לטעון את הפרופיל. בדקו את החיבור ונסו שוב.");
      })
      .finally(() => {
        if (active) setSetupComplete(true);
      });

    return () => {
      active = false;
    };
  }, [user]);

  useEffect(() => {
    if (!user || !profile) return;
    const reportError = (readError: Error) => {
      console.error("Collaboration data could not be loaded.", readError);
      setError("לא הצלחנו לטעון את נתוני הקהילה. נסו לרענן את העמוד.");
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
  }, [user, profile]);

  useEffect(() => {
    if (!selectedConversationId) {
      setMessages([]);
      return;
    }
    return listenMessages(
      selectedConversationId,
      setMessages,
      (readError) => {
        console.error("Conversation messages could not be loaded.", readError);
        setError("לא הצלחנו לטעון את השיחה.");
      },
    );
  }, [selectedConversationId]);

  const currentConversation = useMemo(
    () => conversations.find((item) => item.id === selectedConversationId),
    [conversations, selectedConversationId],
  );

  const updateForm = <K extends keyof ProfileForm>(key: K, value: ProfileForm[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const saveCurrentProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!user) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const cleanProfile: ProfileForm = {
        ...form,
        name: form.name.trim(),
        bio: form.bio.trim(),
        genres: form.genres.map((genre) => genre.trim()).filter(Boolean).slice(0, 12),
        portfolioUrl: form.portfolioUrl.trim(),
        venueName: form.venueName.trim(),
        district: form.district.trim(),
      };
      if (cleanProfile.role === "venue" && !cleanProfile.venueName) {
        throw new Error("צריך למלא את שם המקום.");
      }
      await saveProfile(cleanProfile, user.uid);
      const saved = { ...cleanProfile, uid: user.uid };
      setProfile(saved);
      setForm(cleanProfile);
      setNotice("הפרופיל נשמר.");
      setSection("overview");
    } catch (saveError) {
      console.error("Collaboration profile could not be saved.", saveError);
      setError(saveError instanceof Error ? saveError.message : "לא הצלחנו לשמור את הפרופיל.");
    } finally {
      setBusy(false);
    }
  };

  const createOpportunity = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!user || !profile || profile.role !== "venue") return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await publishOpportunity(
        {
          ...opportunityForm,
          venueName: profile.venueName || profile.name,
          title: opportunityForm.title.trim(),
          description: opportunityForm.description.trim(),
          district: opportunityForm.district.trim(),
          eventDate: opportunityForm.eventDate.trim(),
        },
        user.uid,
      );
      setOpportunityForm({ title: "", description: "", district: "", eventDate: "" });
      setNotice("ההזדמנות פורסמה לאמנים.");
    } catch (publishError) {
      console.error("Venue opportunity could not be published.", publishError);
      setError("לא הצלחנו לפרסם את ההזדמנות. ודאו שהפרופיל שמור ונסו שוב.");
    } finally {
      setBusy(false);
    }
  };

  const openConversation = async (
    artist: CollaborationProfile,
    venue: CollaborationProfile,
    subject: string,
  ) => {
    setError("");
    try {
      const conversationId = await startConversation({ artist, venue, subject });
      setSelectedConversationId(conversationId);
      setSection("inbox");
    } catch (startError) {
      console.error("Conversation could not be started.", startError);
      setError("לא הצלחנו לפתוח שיחה. בדקו את הפרופילים ונסו שוב.");
    }
  };

  const contactOpportunity = (opportunity: Opportunity) => {
    if (!profile || profile.role !== "artist") return;
    const venue = venues.find((candidate) => candidate.uid === opportunity.venueUid);
    if (!venue) {
      setError("פרופיל המקום לא זמין כרגע. נסו שוב בעוד רגע.");
      return;
    }
    void openConversation(profile, venue, opportunity.title);
  };

  const sendMessage = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!user || !profile || !selectedConversationId || !messageDraft.trim()) return;
    setBusy(true);
    setError("");
    try {
      await sendConversationMessage({
        conversationId: selectedConversationId,
        senderId: user.uid,
        senderName: profile.name,
        text: messageDraft,
      });
      setMessageDraft("");
    } catch (sendError) {
      console.error("Message could not be sent.", sendError);
      setError("ההודעה לא נשלחה. בדקו את החיבור ונסו שוב.");
    } finally {
      setBusy(false);
    }
  };

  if (loading || (user && firebaseConfigured && !setupComplete)) {
    return <main className="community-page"><div className="community-loading">טוענים את אזור הקהילה…</div></main>;
  }

  if (!user) {
    return (
      <main className="community-page">
        <section className="community-gate">
          <span className="community-hero-icon"><Music2 size={26} /></span>
          <span className="community-kicker">AFTERWORK COMMUNITY</span>
          <h1>הבמה שלכם, המקום שלהם.</h1>
          <p>פותחים פרופיל לאמן או למקום, מגלים הזדמנויות ומנהלים שיחה ישירה — הכל במקום אחד.</p>
          {!firebaseConfigured && (
            <p className="community-alert">כדי להצטרף, צריך להגדיר Firebase לפי הוראות ההתקנה.</p>
          )}
          {firebaseConfigured && (
            <Link to="/account" className="community-primary-button">הרשמה או התחברות <ArrowUpLeft size={17} /></Link>
          )}
          <Link to="/for-business" className="community-secondary-link">מידע לבעלי מקומות</Link>
        </section>
      </main>
    );
  }

  if (!profile) {
    return (
      <main className="community-page">
        <section className="community-profile-setup">
          <span className="community-kicker">הצעד הראשון</span>
          <h1>איך נציג אתכם בקהילה?</h1>
          <p>בחרו סוג חשבון. תוכלו לערוך את הפרופיל בכל עת.</p>
          <div className="community-role-picker">
            {(["artist", "venue"] as CollaborationRole[]).map((role) => (
              <button
                type="button"
                key={role}
                className={`community-role-option${form.role === role ? " selected" : ""}`}
                onClick={() => updateForm("role", role)}
              >
                {role === "artist" ? <Music2 size={19} /> : <Store size={19} />}
                <strong>{role === "artist" ? "אני אמן/ית" : "אני בעל/ת מקום"}</strong>
                <small>{role === "artist" ? "מוזיקה, במה והופעות" : "מקום שמחפש יוצרים"}</small>
              </button>
            ))}
          </div>
          <form className="community-form" onSubmit={saveCurrentProfile}>
            <label>
              {form.role === "artist" ? "שם במה או שם מלא" : "שם איש/אשת קשר"}
              <input value={form.name} onChange={(event) => updateForm("name", event.target.value)} required maxLength={100} />
            </label>
            {form.role === "venue" && (
              <label>
                שם המקום
                <input value={form.venueName} onChange={(event) => updateForm("venueName", event.target.value)} required maxLength={120} />
              </label>
            )}
            <button type="submit" className="community-primary-button" disabled={busy}>
              {busy ? "שומרים…" : "יצירת פרופיל"} <ArrowUpLeft size={17} />
            </button>
          </form>
        </section>
      </main>
    );
  }

  const visibleConversations = conversations;
  const otherPartyName = (conversation: Conversation) =>
    profile.role === "artist" ? conversation.venueName : conversation.artistName;

  return (
    <main className="community-page">
      <div className="community-shell">
        <header className="community-header">
          <div>
            <span className="community-kicker">AFTERWORK COMMUNITY</span>
            <h1>{profile.role === "artist" ? "האזור של האמנים" : "המרחב של המקומות"}</h1>
            <p>שלום {profile.name}, כאן מתחילים שיתופי פעולה.</p>
          </div>
          <span className="community-role-badge">
            {profile.role === "artist" ? <Music2 size={14} /> : <Store size={14} />}
            {profile.role === "artist" ? "אמן/ית" : profile.venueName || "מקום"}
          </span>
        </header>

        <nav className="community-nav" aria-label="ניווט באזור הקהילה">
          {sections
            .filter((item) => item.id !== "artists" || profile.role === "venue")
            .map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                className={section === id ? "active" : ""}
                onClick={() => setSection(id)}
              >
                <Icon size={16} />
                {label}
                {id === "inbox" && conversations.length > 0 && (
                  <span className="community-nav-count">{conversations.length}</span>
                )}
              </button>
            ))}
        </nav>

        {(error || notice) && (
          <div className={`community-feedback${error ? " error" : " success"}`} role={error ? "alert" : "status"}>
            {error || notice}
            <button type="button" onClick={() => { setError(""); setNotice(""); }} aria-label="סגירה">×</button>
          </div>
        )}

        {section === "overview" && (
          <section className="community-overview">
            <div className="community-welcome-card">
              <div className="community-welcome-icon">{profile.role === "artist" ? <Music2 /> : <Store />}</div>
              <span className="community-kicker">{profile.role === "artist" ? "ליצור, להופיע, להתחבר" : "לגלות יוצרים מקומיים"}</span>
              <h2>{profile.role === "artist" ? "ההופעה הבאה מתחילה כאן." : "היוצרים הבאים שלכם מחכים כאן."}</h2>
              <p>
                {profile.role === "artist"
                  ? "עיינו בהזדמנויות, הציגו את העבודה שלכם ופנו ישירות למקומות ברחבי ישראל."
                  : "פרסמו הזדמנות, גלו אמנים מקומיים ותאמו את כל הפרטים בשיחה פרטית."}
              </p>
              <button type="button" className="community-primary-button" onClick={() => setSection(profile.role === "artist" ? "opportunities" : "artists")}>
                {profile.role === "artist" ? "לצפייה בהזדמנויות" : "למציאת אמנים"}
                <ArrowUpLeft size={17} />
              </button>
            </div>
            <div className="community-shortcuts">
              <button type="button" onClick={() => setSection("inbox")}>
                <span><MessageCircle size={18} /></span>
                <strong>תיבת הודעות</strong>
                <small>{conversations.length ? `${conversations.length} שיחות פעילות` : "כל השיחות במקום אחד"}</small>
              </button>
              <button type="button" onClick={() => setSection("profile")}>
                <span><CircleUserRound size={18} /></span>
                <strong>הפרופיל שלי</strong>
                <small>ספרו לאחרים מי אתם</small>
              </button>
            </div>
          </section>
        )}

        {section === "profile" && (
          <section className="community-panel">
            <div className="community-panel-heading">
              <div><h2>הפרופיל שלי</h2><p>הפרטים האלו יוצגו לאמנים או למקומות רשומים.</p></div>
            </div>
            <form className="community-form community-form-grid" onSubmit={saveCurrentProfile}>
              <label>שם לתצוגה<input value={form.name} onChange={(event) => updateForm("name", event.target.value)} required maxLength={100} /></label>
              {profile.role === "venue" && <label>שם המקום<input value={form.venueName} onChange={(event) => updateForm("venueName", event.target.value)} required maxLength={120} /></label>}
              <label className="community-wide">
                {profile.role === "artist" ? "כמה מילים עליכם ועל המוזיקה שלכם" : "ספרו על המקום"}
                <textarea value={form.bio} onChange={(event) => updateForm("bio", event.target.value)} rows={4} maxLength={1200} />
              </label>
              {profile.role === "artist" ? (
                <>
                  <label>סגנונות מוזיקליים<input value={form.genres.join(", ")} onChange={(event) => updateForm("genres", event.target.value.split(",").slice(0, 12))} placeholder="ג׳אז, אינדי, רוק" /></label>
                  <label>קישור לתיק עבודות<input type="url" value={form.portfolioUrl} onChange={(event) => updateForm("portfolioUrl", event.target.value)} placeholder="https://" maxLength={500} /></label>
                </>
              ) : (
                <label>שכונה<input value={form.district} onChange={(event) => updateForm("district", event.target.value)} placeholder="העיר התחתית" maxLength={80} /></label>
              )}
              <button type="submit" className="community-primary-button" disabled={busy}>
                <Check size={16} /> {busy ? "שומרים…" : "שמירת הפרופיל"}
              </button>
            </form>
          </section>
        )}

        {section === "opportunities" && (
          <section className="community-panel">
            <div className="community-panel-heading">
              <div>
                <h2>{profile.role === "venue" ? "ההזדמנויות שלי" : "הזדמנויות להופיע"}</h2>
                <p>{profile.role === "venue" ? "פרסמו הופעה או חיפוש לאמן." : "מקומות ברחבי ישראל שמחפשים אמנים ויוצרים."}</p>
              </div>
            </div>
            {profile.role === "venue" && (
              <form className="community-form community-form-grid community-create-opportunity" onSubmit={createOpportunity}>
                <label>כותרת ההזדמנות<input value={opportunityForm.title} onChange={(event) => setOpportunityForm({ ...opportunityForm, title: event.target.value })} required maxLength={120} placeholder="למשל: הופעת ג׳אז ביום חמישי" /></label>
                <label>תאריך<input type="date" value={opportunityForm.eventDate} onChange={(event) => setOpportunityForm({ ...opportunityForm, eventDate: event.target.value })} /></label>
                <label className="community-wide">פרטים<textarea value={opportunityForm.description} onChange={(event) => setOpportunityForm({ ...opportunityForm, description: event.target.value })} rows={3} maxLength={1500} placeholder="סגנון, משך, תנאים וכל פרט שכדאי לדעת" /></label>
                <label>שכונה<input value={opportunityForm.district} onChange={(event) => setOpportunityForm({ ...opportunityForm, district: event.target.value })} maxLength={80} /></label>
                <button type="submit" className="community-primary-button" disabled={busy}><Plus size={16} /> פרסום הזדמנות</button>
              </form>
            )}
            <div className="community-list">
              {opportunities
                .filter((item) => profile.role === "artist" || item.venueUid === user.uid)
                .map((item) => (
                  <article className="community-opportunity-card" key={item.id}>
                    <div className="community-card-topline">
                      <span className="community-tag">{item.district || "כל הארץ"}</span>
                      {item.eventDate && <span className="community-date"><CalendarDays size={13} /> {item.eventDate}</span>}
                    </div>
                    <h3>{item.title}</h3>
                    <p className="community-venue-line"><Store size={14} /> {item.venueName}</p>
                    {item.description && <p className="community-description">{item.description}</p>}
                    <div className="community-card-footer">
                      <small>פורסם {formatDate(item.createdAt)}</small>
                      {profile.role === "artist" && (
                        <button type="button" className="community-outline-button" onClick={() => contactOpportunity(item)}>
                          פנייה למקום <MessageCircle size={15} />
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              {opportunities.filter((item) => profile.role === "artist" || item.venueUid === user.uid).length === 0 && (
                <div className="community-empty"><CalendarDays size={25} /><strong>אין עדיין הזדמנויות</strong><span>{profile.role === "venue" ? "פרסמו את ההזדמנות הראשונה שלכם." : "מקומות יוכלו לפרסם כאן הצעות חדשות."}</span></div>
              )}
            </div>
          </section>
        )}

        {section === "artists" && profile.role === "venue" && (
          <section className="community-panel">
            <div className="community-panel-heading">
              <div><h2>אמנים ויוצרים ברחבי ישראל</h2><p>מצאו יוצרים שמתאימים למקום שלכם ושלחו הודעה.</p></div>
              <span className="community-count">{artists.length} פרופילים</span>
            </div>
            <div className="community-list community-artist-grid">
              {artists.filter((artist) => artist.uid !== user.uid).map((artist) => (
                <article className="community-artist-card" key={artist.uid}>
                  <span className="community-avatar"><Music2 size={20} /></span>
                  <div className="community-artist-copy">
                    <h3>{artist.name}</h3>
                    {artist.genres.length > 0 && <p className="community-genre-line">{artist.genres.join(" · ")}</p>}
                    {artist.bio && <p className="community-description">{artist.bio}</p>}
                    {artist.portfolioUrl && <a className="community-portfolio" href={artist.portfolioUrl} target="_blank" rel="noreferrer">לתיק העבודות <ArrowUpLeft size={13} /></a>}
                  </div>
                  <button type="button" className="community-outline-button" onClick={() => void openConversation(artist, profile, "היכרות ושיתוף פעולה")}>
                    יצירת קשר <MessageCircle size={15} />
                  </button>
                </article>
              ))}
              {artists.length === 0 && <div className="community-empty"><UsersRound size={25} /><strong>עוד אין פרופילי אמנים</strong><span>אמנים שיצטרפו לקהילה יופיעו כאן.</span></div>}
            </div>
          </section>
        )}

        {section === "inbox" && (
          <section className="community-panel">
            <div className="community-panel-heading">
              <div><h2>הודעות ושיתופי פעולה</h2><p>כל ההודעות פרטיות ונגישות רק למשתתפי השיחה.</p></div>
            </div>
            <div className="community-inbox">
              <div className="community-thread-list">
                {visibleConversations.map((conversation) => (
                  <button
                    type="button"
                    key={conversation.id}
                    className={`community-thread-preview${selectedConversationId === conversation.id ? " selected" : ""}`}
                    onClick={() => setSelectedConversationId(conversation.id)}
                  >
                    <span className="community-thread-avatar"><MessageCircle size={16} /></span>
                    <span className="community-thread-copy">
                      <strong>{otherPartyName(conversation)}</strong>
                      <small>{conversation.subject || "שיחה חדשה"}</small>
                      {conversation.lastMessage && <small className="community-last-message">{conversation.lastMessage}</small>}
                    </span>
                    <small className="community-thread-date">{formatDate(conversation.lastMessageAt)}</small>
                  </button>
                ))}
                {conversations.length === 0 && <div className="community-inbox-empty">כשתפנו לאמן או למקום, השיחה תופיע כאן.</div>}
              </div>
              <div className="community-chat">
                {currentConversation ? (
                  <>
                    <div className="community-chat-heading">
                      <span className="community-thread-avatar"><MessageCircle size={16} /></span>
                      <div><strong>{otherPartyName(currentConversation)}</strong><small>{currentConversation.subject || "שיחה"}</small></div>
                    </div>
                    <div className="community-message-list">
                      {messages.map((message) => (
                        <div className={`community-message${message.senderId === user.uid ? " own" : ""}`} key={message.id}>
                          <small>{message.senderName} · {formatDate(message.createdAt)}</small>
                          <p>{message.text}</p>
                        </div>
                      ))}
                      {messages.length === 0 && <div className="community-inbox-empty">השיחה נפתחה. כתבו הודעה כדי להתחיל.</div>}
                    </div>
                    <form className="community-message-form" onSubmit={sendMessage}>
                      <input value={messageDraft} onChange={(event) => setMessageDraft(event.target.value)} maxLength={2000} placeholder="כתבו הודעה…" aria-label="כתיבת הודעה" />
                      <button type="submit" aria-label="שליחת הודעה" disabled={busy || !messageDraft.trim()}><Send size={17} /></button>
                    </form>
                  </>
                ) : (
                  <div className="community-chat-placeholder"><MessageCircle size={28} /><strong>בחרו שיחה</strong><span>השיבו כאן לאמנים ולמקומות שפנו אליכם.</span></div>
                )}
              </div>
            </div>
          </section>
        )}

        <footer className="community-footer-note">
          <span>הודעות פרטיות בין חשבונות מחוברים בלבד.</span>
          <Link to="/for-business">מידע לבעלי מקומות</Link>
        </footer>
      </div>
    </main>
  );
};

export default Community;
