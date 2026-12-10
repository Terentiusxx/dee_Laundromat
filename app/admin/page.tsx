"use client";
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { BrandLogo } from "../components/BrandLogo";
import Link from "next/link";
import {
  Check,
  ClipboardList,
  Inbox,
  LayoutDashboard,
  LogOut,
  MessageCircle,
  Pencil,
  RefreshCw,
  Send,
  Shirt,
  Users,
  X,
} from "lucide-react";
import {
  api,
  send,
  day,
  money,
  headlineStatus,
  type Profile,
  type LaundryOrder,
  type Service,
  type ChatMessage,
} from "../lib/api";
import styles from "./admin.module.css";

type View = "overview" | "orders" | "messages" | "customers" | "pricing" | "inquiries";
type Thread = { user_id: number; name: string; email: string; message_count: number; unread: number };
type Customer = { id: number; name: string; email: string; phone: string; created_at: string };
type Inquiry = { id: number; name: string; email: string; category: string; message: string; created_at: string };

const NAV: [View, string, typeof LayoutDashboard][] = [
  ["overview", "Overview", LayoutDashboard],
  ["orders", "Orders", ClipboardList],
  ["messages", "Support Inbox", MessageCircle],
  ["customers", "Customers", Users],
  ["pricing", "Service Pricing", Shirt],
  ["inquiries", "Inquiries", Inbox],
];

const allowed: Record<string, Record<string, string[]>> = {
  pickup: {
    booked: ["collected", "cancelled"],
    collected: ["cleaning"],
    cleaning: ["out_for_delivery"],
    out_for_delivery: ["delivered"],
  },
  store: {
    booked: ["received", "cancelled"],
    received: ["cleaning"],
    cleaning: ["ready"],
    ready: ["collected"],
  },
};

function badgeClass(status: string) {
  if (status === "cancelled") return styles.badgeCancelled;
  if (status === "delivered" || status === "collected") return styles.badgeDone;
  if (status === "ready" || status === "out_for_delivery") return styles.badgeReady;
  return styles.badgeActive;
}

export default function AdminDashboard() {
  const router = useRouter();
  const [view, setView] = useState<View>("overview");
  const [user, setUser] = useState<Profile | null>(null);
  const [stats, setStats] = useState({ orders: 0, active: 0, customers: 0, unreadMessages: 0 });
  const [orders, setOrders] = useState<LaundryOrder[]>([]);
  const [threads, setThreads] = useState<Thread[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [editingService, setEditingService] = useState<string | null>(null);
  const [editRate, setEditRate] = useState("");
  const [editUnit, setEditUnit] = useState<"kg" | "item">("kg");
  const [savingRate, setSavingRate] = useState(false);

  async function reload() {
    try {
      const [st, od, th, cu, sv] = await Promise.all([
        api<typeof stats>("/admin/overview"),
        api<LaundryOrder[]>("/admin/orders"),
        api<Thread[]>("/admin/support"),
        api<Customer[]>("/admin/customers"),
        api<Service[]>("/services"),
      ]);
      setStats(st);
      setOrders(od);
      setThreads(th);
      setCustomers(cu);
      setServices(sv);
      api<Inquiry[]>("/admin/inquiries").then(setInquiries).catch(() => {});
      setError("");
    } catch (e) {
      setError((e as Error).message);
    }
  }

  useEffect(() => {
    api<Profile>("/me")
      .then((u) => {
        if (u.role !== "admin") {
          router.replace("/dashboard");
          return;
        }
        setUser(u);
        void reload();
      })
      .catch(() => router.replace("/login"));
  }, [router]);

  useEffect(() => {
    if (view !== "messages") return;
    const id = setInterval(() => void reload(), 7000);
    return () => clearInterval(id);
  }, [view]);

  useEffect(() => {
    if (view !== "messages" || !selected) return;
    let active = true;
    const timer = setInterval(() => {
      api<ChatMessage[]>(`/admin/support/${selected}`)
        .then((rows) => {
          if (active) setMessages(rows);
        })
        .catch(() => {});
    }, 5000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [view, selected]);

  async function openThread(id: number) {
    setSelected(id);
    try {
      setMessages(await api<ChatMessage[]>(`/admin/support/${id}`));
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function sendReply(e: FormEvent) {
    e.preventDefault();
    if (!selected || !draft.trim()) return;
    try {
      await send(`/admin/support/${selected}`, "POST", { body: draft.trim() });
      setDraft("");
      await openThread(selected);
      await reload();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function setStatus(o: LaundryOrder, next: string) {
    try {
      await send(`/admin/orders/${o.reference}/status`, "PATCH", {
        status: next,
        note: "Status updated by laundry staff",
      });
      setNote(`${o.reference} updated to ${headlineStatus(next)}.`);
      await reload();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  function startEditPrice(s: Service) {
    setEditingService(s.id);
    setEditRate(s.rate === null ? "" : String(s.rate));
    setEditUnit(s.unit);
    setError("");
    setNote("");
  }

  async function savePrice(sid: string) {
    const rate = Number(editRate);
    if (!(rate > 0)) {
      setError("Enter a valid positive amount in NGN.");
      return;
    }
    setSavingRate(true);
    try {
      await send(`/admin/services/${sid}`, "PATCH", { rate, unit: editUnit });
      setEditingService(null);
      setNote("Service pricing updated.");
      await reload();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSavingRate(false);
    }
  }

  async function logout() {
    try {
      await send("/auth/logout", "POST");
    } finally {
      router.replace("/login");
    }
  }

  const panel = (
    <>
      {NAV.map(([key, label, Icon]) => (
        <button
          key={key}
          type="button"
          className={`${styles.nav} ${view === key ? styles.active : ""}`}
          onClick={() => {
            setView(key);
            setError("");
            setNote("");
          }}
        >
          <Icon size={19} />
          {label}
          {key === "messages" && stats.unreadMessages > 0 && (
            <span className={styles.navPill}>{stats.unreadMessages}</span>
          )}
        </button>
      ))}
    </>
  );

  return (
    <div className={styles.shell}>
      <aside className={styles.sidebar}>
        <Link href="/admin" className={styles.brand}>
          <BrandLogo />
          <span>STAFF MANAGEMENT</span>
        </Link>
        {panel}
        <button type="button" className={styles.logout} onClick={() => void logout()}>
          <LogOut size={19} /> Log out
        </button>
      </aside>
      <div className={styles.main}>
        <div className={styles.topbar}>
          <span className={styles.adminRole}>Administrator</span>
          <strong>{user?.name || "Loading…"}</strong>
          <button
            type="button"
            title="Refresh data"
            aria-label="Refresh data"
            onClick={() => void reload()}
            className={`${styles.btn} ${styles.outline}`}
          >
            <RefreshCw size={16} />
          </button>
        </div>
        <nav className={styles.mobileNav}>
          {NAV.map(([key, label]) => (
            <button
              type="button"
              className={view === key ? styles.mobileNavActive : ""}
              onClick={() => setView(key)}
              key={key}
            >
              {label}
            </button>
          ))}
          <button type="button" onClick={() => void logout()}>
            Log out
          </button>
        </nav>
        <div className={styles.content}>
          <h1 className={styles.title}>{NAV.find((x) => x[0] === view)?.[1]}</h1>
          <p className={styles.muted}>Pressly Laundry · Abuja Operations</p>
          {error && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}
          {note && (
            <p className={styles.notice} role="status">
              {note}
            </p>
          )}

          {view === "overview" && (
            <>
              <div className={styles.metrics}>
                {[
                  ["Total orders", stats.orders],
                  ["Active orders", stats.active],
                  ["Customers", stats.customers],
                  ["Unread messages", stats.unreadMessages],
                ].map(([label, value]) => (
                  <div className={styles.metric} key={label}>
                    <strong>{value}</strong>
                    <span>{label}</span>
                  </div>
                ))}
              </div>
              <section className={styles.panel}>
                <div className={styles.panelHead}>
                  <h2>Recent bookings</h2>
                  <button
                    type="button"
                    className={`${styles.btn} ${styles.outline}`}
                    onClick={() => setView("orders")}
                  >
                    Manage all orders
                  </button>
                </div>
                {orders.length === 0 ? (
                  <p className={styles.emptyText}>No bookings yet.</p>
                ) : (
                  <div className={styles.tableWrap}>
                    <table className={styles.table}>
                      <thead>
                        <tr>
                          <th>Reference</th>
                          <th>Customer</th>
                          <th>Pickup / Visit</th>
                          <th>Status</th>
                          <th>Estimate</th>
                        </tr>
                      </thead>
                      <tbody>
                        {orders.slice(0, 8).map((o) => (
                          <tr key={o.id}>
                            <td>
                              <strong>{o.reference}</strong>
                            </td>
                            <td>{o.customer_name}</td>
                            <td>
                              {day(o.pickup_date)} · {o.pickup_slot}
                            </td>
                            <td>
                              <span className={`${styles.badge} ${badgeClass(o.status)}`}>
                                {headlineStatus(o.status)}
                              </span>
                            </td>
                            <td>
                              <strong>{money(o.total, o.currency)}</strong>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </>
          )}

          {view === "orders" && (
            <section className={styles.panel}>
              <h2>Manage orders</h2>
              {orders.length === 0 ? (
                <p className={styles.emptyText}>No customer bookings yet.</p>
              ) : (
                <div className={styles.tableWrap}>
                  <table className={styles.table}>
                    <thead>
                      <tr>
                        <th>Reference</th>
                        <th>Customer</th>
                        <th>Services</th>
                        <th>Method</th>
                        <th>Schedule</th>
                        <th>Total</th>
                        <th>Status &amp; next step</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.map((o) => (
                        <tr key={o.id}>
                          <td>
                            <strong>{o.reference}</strong>
                          </td>
                          <td>
                            {o.customer_name}
                            <br />
                            <small className={styles.subText}>{o.contact_phone}</small>
                          </td>
                          <td>{o.items.map((x) => `${x.title} × ${x.qty}`).join(", ")}</td>
                          <td>{o.method === "pickup" ? "Pickup & Delivery" : "In-Store"}</td>
                          <td>
                            {day(o.pickup_date)}
                            <br />
                            <small className={styles.subText}>{o.pickup_slot}</small>
                            {o.delivery_date && (
                              <small className={styles.subText}>
                                <br />
                                Return: {day(o.delivery_date)} · {o.delivery_slot}
                              </small>
                            )}
                          </td>
                          <td>
                            <strong>{money(o.total, o.currency)}</strong>
                            <br />
                            <small className={styles.subText}>{o.payment_status}</small>
                          </td>
                          <td>
                            <span className={`${styles.badge} ${badgeClass(o.status)}`}>
                              {headlineStatus(o.status)}
                            </span>
                            <div className={styles.actionGroup}>
                              {(allowed[o.method]?.[o.status] || []).map((next) => (
                                <button
                                  type="button"
                                  className={`${styles.btn} ${styles.outline} ${styles.smallBtn}`}
                                  key={next}
                                  onClick={() => void setStatus(o, next)}
                                >
                                  Mark {headlineStatus(next)}
                                </button>
                              ))}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {view === "messages" && (
            <div className={styles.split}>
              <section className={styles.panel}>
                <h2>Conversations</h2>
                {threads.length === 0 && <p className={styles.emptyText}>No support conversations yet.</p>}
                {threads.map((t) => (
                  <button
                    type="button"
                    key={t.user_id}
                    className={`${styles.thread} ${selected === t.user_id ? styles.threadActive : ""}`}
                    onClick={() => void openThread(t.user_id)}
                  >
                    <strong>{t.name}</strong>
                    {t.unread > 0 && <span className={styles.unreadCount}>{t.unread} new</span>}
                    <div className={styles.subText} style={{ marginTop: 4 }}>
                      {t.email}
                    </div>
                  </button>
                ))}
              </section>
              <section className={styles.panel}>
                <h2>{selected ? threads.find((t) => t.user_id === selected)?.name : "Select a conversation"}</h2>
                <div className={styles.chat}>
                  <div className={styles.messages}>
                    {!selected && (
                      <p className={styles.emptyText}>Select a customer conversation on the left to reply.</p>
                    )}
                    {messages.map((m) => (
                      <div className={`${styles.bubble} ${m.sender === "admin" ? styles.fromAdmin : ""}`} key={m.id}>
                        {m.body}
                        <div style={{ opacity: 0.65, fontSize: 11, marginTop: 5 }}>{day(m.created_at)}</div>
                      </div>
                    ))}
                  </div>
                  {selected && (
                    <form className={styles.composer} onSubmit={sendReply}>
                      <input
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        placeholder="Reply to customer…"
                        aria-label="Reply to customer"
                      />
                      <button type="submit" className={styles.btn}>
                        <Send size={17} />
                      </button>
                    </form>
                  )}
                </div>
              </section>
            </div>
          )}

          {view === "customers" && (
            <section className={styles.panel}>
              <h2>Registered customers</h2>
              {customers.length === 0 ? (
                <p className={styles.emptyText}>No registered customers yet.</p>
              ) : (
                <div className={styles.tableWrap}>
                  <table className={styles.table}>
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Phone</th>
                        <th>Joined</th>
                      </tr>
                    </thead>
                    <tbody>
                      {customers.map((u) => (
                        <tr key={u.id}>
                          <td>
                            <strong>{u.name}</strong>
                          </td>
                          <td>{u.email}</td>
                          <td>{u.phone}</td>
                          <td>{day(u.created_at)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {view === "inquiries" && (
            <section className={styles.panel}>
              <h2>Contact &amp; corporate inquiries</h2>
              {inquiries.length === 0 ? (
                <p className={styles.emptyText}>No inquiries submitted yet.</p>
              ) : (
                <div className={styles.tableWrap}>
                  <table className={styles.table}>
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Category</th>
                        <th>Message</th>
                      </tr>
                    </thead>
                    <tbody>
                      {inquiries.map((i) => (
                        <tr key={i.id}>
                          <td>{day(i.created_at)}</td>
                          <td>
                            <strong>{i.name}</strong>
                          </td>
                          <td>{i.email}</td>
                          <td>
                            <span className={`${styles.badge} ${styles.badgeActive}`}>{i.category}</span>
                          </td>
                          <td>{i.message}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {view === "pricing" && (
            <section className={styles.panel}>
              <h2>Service pricing (NGN)</h2>
              <p className={styles.panelIntro}>
                Update rates and billing units for new bookings. Existing orders retain their original amounts.
              </p>
              <div className={styles.tableWrap}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Service</th>
                      <th>Description</th>
                      <th>Current rate</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {services.map((s) => {
                      const isEditing = editingService === s.id;
                      return (
                        <tr key={s.id}>
                          <td>
                            <strong>{s.name}</strong>
                          </td>
                          <td>{s.description}</td>
                          <td>
                            {isEditing ? (
                              <div className={styles.inlineEdit}>
                                <input
                                  type="number"
                                  min="1"
                                  step="50"
                                  value={editRate}
                                  onChange={(e) => setEditRate(e.target.value)}
                                  aria-label={`Rate in NGN for ${s.name}`}
                                />
                                <select
                                  value={editUnit}
                                  onChange={(e) => setEditUnit(e.target.value as "kg" | "item")}
                                  aria-label={`Unit for ${s.name}`}
                                >
                                  <option value="kg">per kg</option>
                                  <option value="item">per item</option>
                                </select>
                              </div>
                            ) : (
                              <strong>
                                {s.rate === null ? "Not set" : `${money(s.rate)} / ${s.unit}`}
                              </strong>
                            )}
                          </td>
                          <td>
                            {isEditing ? (
                              <div className={styles.actionGroup} style={{ marginTop: 0 }}>
                                <button
                                  type="button"
                                  className={styles.btn}
                                  disabled={savingRate}
                                  onClick={() => void savePrice(s.id)}
                                >
                                  <Check size={15} /> {savingRate ? "Saving…" : "Save"}
                                </button>
                                <button
                                  type="button"
                                  className={`${styles.btn} ${styles.outline}`}
                                  onClick={() => setEditingService(null)}
                                >
                                  <X size={15} /> Cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                className={`${styles.btn} ${styles.outline}`}
                                onClick={() => startEditPrice(s)}
                              >
                                <Pencil size={14} /> Edit rate
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
