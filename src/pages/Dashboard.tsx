import { useState } from "react";
import { Link } from "react-router-dom";
import { api, Channel, OutboundMessage } from "../api";
import MessageList from "../components/MessageList";
import { plural, useLoad } from "../util";

const COLLAPSED_KEY = "vkc-admin-recent-collapsed";
const PER_CHANNEL = 5;

const GROUPS: { channel: Channel; title: string; noun: string }[] = [
  { channel: "push", title: "Push notifications", noun: "push notifications" },
  { channel: "email", title: "Emails", noun: "emails" },
  { channel: "sms", title: "Text messages", noun: "texts" },
];

function readCollapsed() {
  try {
    return localStorage.getItem(COLLAPSED_KEY) === "1";
  } catch {
    return false;
  }
}

export default function Dashboard() {
  // One extra per channel tells us whether there are more to see on the History page.
  const { data, error } = useLoad(() =>
    Promise.all([api.stats(), ...GROUPS.map((g) => api.messages(g.channel, PER_CHANNEL + 1))] as const),
  );
  const stats = data?.[0] ?? null;
  const [removed, setRemoved] = useState<Set<string>>(new Set());
  const byChannel = (i: number): OutboundMessage[] =>
    ((data?.[i + 1] as OutboundMessage[] | undefined) ?? []).filter((m) => !removed.has(m.id));
  const shownCount = GROUPS.reduce((n, _, i) => n + Math.min(byChannel(i).length, PER_CHANNEL), 0);
  const [collapsed, setCollapsed] = useState(readCollapsed);

  const toggleCollapsed = () => {
    const next = !collapsed;
    setCollapsed(next);
    try {
      localStorage.setItem(COLLAPSED_KEY, next ? "1" : "0");
    } catch {
      // storage blocked: the choice just won't be remembered
    }
  };

  const removeMessage = (id: string) => setRemoved((prev) => new Set(prev).add(id));

  return (
    <div className="page">
      <h1>Dashboard</h1>
      {error && <div className="alert error">{error}</div>}

      {stats && (
        <>
          <div className="tiles">
            <Tile label="Volunteers" value={stats.volunteers} to="/volunteers" />
            <Tile label="Upcoming opportunities" value={stats.upcoming_events} to="/opportunities" />
            <Tile label="iPhones with the app" value={stats.ios_devices} to="/volunteers?device=ios" />
            <Tile label="Android phones with the app" value={stats.android_devices} to="/volunteers?device=android" />
          </div>

          <div className="row wrap">
            <Status ok={stats.push_configured} label="Push notifications" />
            <Status ok={stats.sms_configured} label="Text messages" />
            <Status ok={!!stats.email_configured} label="Email" />
          </div>
        </>
      )}

      <div className="row wrap actions">
        <Link className="button" to="/notifications">Send a push notification</Link>
        <Link className="button" to="/texts">Send a text</Link>
        <Link className="button" to="/emails">Send an email</Link>
        <Link className="button" to="/send">Send on several channels</Link>
        <Link className="button" to="/opportunities">See signups and check-ins</Link>
      </div>

      <div className="section-head">
        <h2>Recently sent</h2>
        <button className="small-btn" onClick={toggleCollapsed} aria-expanded={!collapsed}>
          {collapsed ? `Show${shownCount ? ` (${plural(shownCount, "message")})` : ""}` : "Hide"}
        </button>
      </div>
      {!collapsed && (
        <div className="recent-groups">
          {GROUPS.map((g, i) => {
            const list = byChannel(i);
            return (
              <section key={g.channel} className="recent-group">
                <div className="row between wrap">
                  <h3>{g.title}</h3>
                  {list.length > 0 && (
                    <Link className="small-btn button" to={`/history?channel=${g.channel}`}>
                      {list.length > PER_CHANNEL ? `View more ${g.noun}` : `View in history`}
                    </Link>
                  )}
                </div>
                {data && list.length === 0 ? (
                  <p className="muted small">No {g.noun} sent yet.</p>
                ) : (
                  <MessageList messages={list.slice(0, PER_CHANNEL)} onDeleted={removeMessage} />
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Tile({ label, value, to }: { label: string; value: number; to: string }) {
  return (
    <Link className="tile link-tile" to={to}>
      <div className="tile-value">{value.toLocaleString()}</div>
      <div className="muted small">{label}</div>
    </Link>
  );
}

function Status({ ok, label }: { ok: boolean; label: string }) {
  return (
    <span className={`status ${ok ? "ok" : "off"}`}>
      <span className="dot" /> {label}: {ok ? "ready" : "not set up on the server"}
    </span>
  );
}
