"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft, ArrowRight, Bell, CalendarDays, Check, CheckCircle2,
  ChevronLeft, ChevronRight, Clock3, CreditCard, Headphones, House,
  Info, LogOut, MapPin, Menu, Minus, Package, Plus, ShieldCheck,
  Sparkles, Store, Truck, UserRound, Wallet, X, type LucideIcon,
} from "lucide-react";
import { BrandLogo } from "../components/BrandLogo";
import styles from "./booking.module.css";
import { money as formatMoney } from "../lib/business";
import { ContactHelpCard } from "../components/ContactHelpCard";
import {
  api, send,
  type Address as RemoteAddress,
  type Service as RemoteService,
  type LaundryOrder,
  type Profile,
} from "../lib/api";

type CustomerAddress = Omit<RemoteAddress, "id"> & { id: string };
type Method = "pickup" | "store";
type Payment = "online" | "later";
type Speed = "standard" | "express";
type ServiceID = "wash" | "dry" | "iron" | "bedding";
type Service = {
  id: ServiceID;
  title: string;
  caption: string;
  rate: number | null;
  unit: string;
  image: string;
  maximum: number;
};
type Address = { street: string; area: string; landmark: string };

const STEP_LABELS = [
  "Service method",
  "Laundry services",
  "Date & time",
  "Location details",
  "Review & confirm",
];
const initialCounts: Record<ServiceID, number> = { wash: 0, dry: 0, iron: 0, bedding: 0 };
const blankAddress: Address = { street: "", area: "", landmark: "" };

const today = () => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
};
const isoLocal = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const prettyDate = (value: string) =>
  value
    ? new Date(`${value}T12:00:00`).toLocaleDateString("en-GB", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "Not selected";
const isFutureDay = (d: Date) => d.getTime() >= today().getTime();

function nextBusinessDay(fromIso: string, addDays = 2): string {
  const base = new Date(`${fromIso}T12:00:00`);
  const limit = new Date(today().getTime() + 45 * 86400000);
  const next = new Date(base.getTime() + addDays * 86400000);
  if (next.getDay() === 0) next.setDate(next.getDate() + 1);
  if (next.getTime() > limit.getTime()) {
    const fallback = new Date(base);
    if (fallback.getDay() === 0) fallback.setDate(fallback.getDate() + 1);
    return isoLocal(fallback);
  }
  return isoLocal(next);
}

function formatSlot(windowText: string): string {
  const parts = windowText.split("-");
  if (parts.length !== 2) return windowText;
  const fmt = (hhmm: string) => {
    const [hStr, mStr] = hhmm.split(":");
    const h = Number(hStr);
    if (Number.isNaN(h)) return hhmm;
    const suffix = h >= 12 ? "PM" : "AM";
    const hour12 = h % 12 === 0 ? 12 : h % 12;
    return mStr === "00" ? `${hour12} ${suffix}` : `${hour12}:${mStr} ${suffix}`;
  };
  return `${fmt(parts[0])} – ${fmt(parts[1])}`;
}

function BrandMark() {
  return <BrandLogo />;
}
function FormHeader({ number, title, subtitle }: { number: number; title: string; subtitle: string }) {
  return (
    <div className={styles.sectionHeader}>
      <span className={styles.roundNumber}>{number}</span>
      <div>
        <h2>{title}</h2>
        <p>{subtitle}</p>
      </div>
    </div>
  );
}
function IconCircle({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <span className={styles.iconCircle}>
      <Icon size={26} strokeWidth={1.85} />
    </span>
  );
}
function Field({
  label,
  value,
  onChange,
  placeholder,
  required = false,
  multiline = false,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  required?: boolean;
  multiline?: boolean;
}) {
  return (
    <label className={styles.field}>
      <span>
        {label}
        {required && <b aria-hidden="true"> *</b>}
      </span>
      {multiline ? (
        <textarea rows={3} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
      ) : (
        <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} required={required} />
      )}
    </label>
  );
}

function MiniCalendar({
  value,
  onChange,
  month,
  onMonth,
}: {
  value: string;
  onChange: (v: string) => void;
  month: Date;
  onMonth: (d: Date) => void;
}) {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const mondayOffset = (first.getDay() + 6) % 7;
  const endDay = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cellCount = Math.ceil((mondayOffset + endDay) / 7) * 7;
  const nowMonth = today();
  nowMonth.setDate(1);
  return (
    <div className={styles.calendarBox}>
      <div className={styles.calendarTop}>
        <button
          type="button"
          onClick={() => onMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}
          disabled={month.getTime() <= nowMonth.getTime()}
          aria-label="Previous month"
        >
          <ChevronLeft size={18} />
        </button>
        <strong>{month.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</strong>
        <button
          type="button"
          onClick={() => onMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}
          aria-label="Next month"
        >
          <ChevronRight size={18} />
        </button>
      </div>
      <div className={styles.calendarGrid}>
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
          <span key={day} className={styles.weekday}>
            {day}
          </span>
        ))}
        {Array.from({ length: cellCount }, (_, index) => {
          const day = new Date(month.getFullYear(), month.getMonth(), index - mondayOffset + 1);
          const inMonth = day.getMonth() === month.getMonth();
          const dateKey = isoLocal(day);
          const selectable =
            inMonth &&
            isFutureDay(day) &&
            day.getDay() !== 0 &&
            day.getTime() <= today().getTime() + 45 * 86400000;
          return (
            <button
              key={`${index}-${dateKey}`}
              type="button"
              className={`${styles.day} ${value === dateKey ? styles.daySelected : ""} ${!inMonth ? styles.dayOther : ""}`}
              disabled={!selectable}
              onClick={() => onChange(dateKey)}
              aria-label={day.toLocaleDateString("en-GB", { dateStyle: "full" })}
              aria-pressed={value === dateKey}
            >
              {day.getDate()}
            </button>
          );
        })}
      </div>
    </div>
  );
}

const SIDEBAR: { label: string; icon: LucideIcon; href: string; active?: boolean }[] = [
  { label: "Dashboard", icon: House, href: "/dashboard" },
  { label: "Book a Pickup", icon: Truck, href: "/book-a-pickup", active: true },
  { label: "My Orders", icon: Package, href: "/my-orders" },
  { label: "Saved Addresses", icon: MapPin, href: "/saved-addresses" },
  { label: "Payments", icon: CreditCard, href: "/payments" },
  { label: "Account Settings", icon: UserRound, href: "/account-settings" },
  { label: "Support", icon: Headphones, href: "/support" },
];

export default function BookPickupPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [method, setMethod] = useState<Method>("pickup");
  const [quantities, setQuantities] = useState<Record<ServiceID, number>>(initialCounts);
  const [selectedDate, setSelectedDate] = useState("");
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [slot, setSlot] = useState("");
  const [phone, setPhone] = useState("");
  const [pickupAddress, setPickupAddress] = useState<Address>(blankAddress);
  const [deliveryAddress, setDeliveryAddress] = useState<Address>(blankAddress);
  const [sameAddress, setSameAddress] = useState(true);
  const [savedAddresses, setSavedAddresses] = useState<CustomerAddress[]>([]);
  const [addressesReady, setAddressesReady] = useState(false);
  const [catalog, setCatalog] = useState<Service[]>([]);
  const [availableSlots, setAvailableSlots] = useState<string[]>([]);
  const [setup, setSetup] = useState<{
    bookingEnabled: boolean;
    blockers: string[];
    slots: string[];
    payLaterEnabled: boolean;
  } | null>(null);
  const [deliveryDate, setDeliveryDate] = useState("");
  const [deliverySlot, setDeliverySlot] = useState("");
  const [customerName, setCustomerName] = useState("Customer");
  const [processing, setProcessing] = useState(false);
  const [selectedPickupId, setSelectedPickupId] = useState("");
  const [selectedDeliveryId, setSelectedDeliveryId] = useState("");
  const [saveNewPickup, setSaveNewPickup] = useState(true);
  const [saveNewDelivery, setSaveNewDelivery] = useState(true);
  const [storeChoice, setStoreChoice] = useState("pressly-store");
  const [speed, setSpeed] = useState<Speed>("standard");
  const [instructions, setInstructions] = useState("");
  const [payment, setPayment] = useState<Payment>("later");
  const [errors, setErrors] = useState<string[]>([]);
  const [orderReference, setOrderReference] = useState("");

  async function logout() {
    try {
      await send("/auth/logout", "POST");
    } finally {
      router.replace("/login");
    }
  }

  useEffect(() => {
    api<Profile>("/me")
      .then((u) => {
        if (u.role !== "customer") router.replace("/admin");
        else {
          setPhone((v) => v || u.phone);
          setCustomerName(u.name);
        }
      })
      .catch(() => router.replace("/login"));
    api<NonNullable<typeof setup>>("/setup")
      .then(setSetup)
      .catch(() => setSetup(null));
    api<RemoteAddress[]>("/addresses")
      .then((a) => setSavedAddresses(a.map((x) => ({ ...x, id: String(x.id) }))))
      .catch(() => {})
      .finally(() => setAddressesReady(true));
    api<RemoteService[]>("/services")
      .then((s) =>
        setCatalog(
          s.map((x) => ({
            id: x.id as ServiceID,
            title: x.name,
            caption: x.description,
            rate: x.rate,
            unit: x.unit,
            image: x.image,
            maximum: 40,
          }))
        )
      )
      .catch(() => {});
  }, [router]);

  useEffect(() => {
    setSlot("");
    setAvailableSlots([]);
    if (!selectedDate) return;
    api<{ slot: string; available: boolean }[]>(
      `/availability?day=${encodeURIComponent(selectedDate)}&method=${method}`
    )
      .then((rows) => {
        const open = rows.filter((r) => r.available).map((r) => r.slot);
        setAvailableSlots(open);
        if (open.length) setSlot((prev) => (prev && open.includes(prev) ? prev : open[0]));
      })
      .catch(() => setAvailableSlots([]));
    if (method === "pickup") {
      setDeliveryDate((prev) => {
        if (!prev || prev < selectedDate || new Date(`${prev}T12:00:00`).getDay() === 0) {
          return nextBusinessDay(selectedDate, 2);
        }
        return prev;
      });
    }
  }, [selectedDate, method]);

  useEffect(() => {
    if (method === "pickup" && deliveryDate && setup?.slots?.length && !deliverySlot) {
      setDeliverySlot(setup.slots[0]);
    }
  }, [method, deliveryDate, setup, deliverySlot]);

  useEffect(() => {
    if (!addressesReady || selectedPickupId) return;
    if (savedAddresses.length) {
      const a = savedAddresses.find((x) => x.isDefault) || savedAddresses[0];
      setSelectedPickupId(a.id);
      setPickupAddress({ street: a.street, area: a.area, landmark: a.instructions });
      setPhone((v) => a.phone || v);
    } else {
      setSelectedPickupId("new");
    }
  }, [addressesReady, savedAddresses, selectedPickupId]);

  useEffect(() => {
    if (sameAddress || selectedDeliveryId) return;
    if (savedAddresses.length > 1) {
      const other = savedAddresses.find((x) => x.id !== selectedPickupId) || savedAddresses[0];
      setSelectedDeliveryId(other.id);
      setDeliveryAddress({ street: other.street, area: other.area, landmark: other.instructions });
    } else {
      setSelectedDeliveryId("new");
    }
  }, [sameAddress, selectedDeliveryId, savedAddresses, selectedPickupId]);

  function chooseSaved(which: "pickup" | "delivery", id: string) {
    const a = savedAddresses.find((x) => x.id === id);
    const next = a ? { street: a.street, area: a.area, landmark: a.instructions } : { ...blankAddress };
    if (which === "pickup") {
      setSelectedPickupId(id);
      setPickupAddress(next);
      if (a) setPhone(a.phone);
    } else {
      setSelectedDeliveryId(id);
      setDeliveryAddress(next);
    }
  }

  async function createOptionalAddress(which: "pickup" | "delivery") {
    const selected = which === "pickup" ? selectedPickupId : selectedDeliveryId;
    if (selected !== "new") return selected ? Number(selected) : null;
    const model = which === "pickup" ? pickupAddress : deliveryAddress;
    const save = which === "pickup" ? saveNewPickup : saveNewDelivery;
    if (!save) return null;
    const created = await send<RemoteAddress>("/addresses", "POST", {
      label: which === "pickup" ? "Pickup address" : "Delivery address",
      street: model.street,
      area: model.area,
      region: "Federal Capital Territory",
      phone,
      instructions: model.landmark,
      isDefault: savedAddresses.length === 0,
    });
    return created.id;
  }

  function inlineAddress(which: "pickup" | "delivery") {
    const selected = which === "pickup" ? selectedPickupId : selectedDeliveryId;
    const save = which === "pickup" ? saveNewPickup : saveNewDelivery;
    if (selected !== "new" || save) return null;
    const a = which === "pickup" ? pickupAddress : deliveryAddress;
    return {
      label: which === "pickup" ? "One-time pickup" : "One-time delivery",
      street: a.street,
      area: a.area,
      region: "Federal Capital Territory",
      phone,
      instructions: a.landmark,
      isDefault: false,
    };
  }

  const selections = catalog.filter((s) => quantities[s.id] > 0);
  const itemCount = selections.reduce((sum, s) => sum + quantities[s.id], 0);
  const subtotal = selections.reduce((sum, s) => sum + quantities[s.id] * (s.rate ?? 0), 0);
  const total = subtotal;
  const methodName = method === "pickup" ? "Pickup & Delivery" : "In-Store Drop-off";
  const completion = step === 6;

  const validDeliverySlots = useMemo(() => {
    const all = setup?.slots ?? [];
    if (!selectedDate || !deliveryDate || deliveryDate !== selectedDate || !slot) return all;
    const pickupEnd = slot.split("-")[1] || "";
    return all.filter((s) => (s.split("-")[0] || "") >= pickupEnd);
  }, [setup, selectedDate, deliveryDate, slot]);

  useEffect(() => {
    if (method !== "pickup" || !deliveryDate) return;
    if (deliverySlot && !validDeliverySlots.includes(deliverySlot)) {
      setDeliverySlot(validDeliverySlots[0] || "");
    }
  }, [method, deliveryDate, deliverySlot, validDeliverySlots]);

  function validateCurrentStep(): string[] {
    if (setup && !setup.bookingEnabled) {
      return setup.blockers.length ? setup.blockers : ["Online booking is temporarily unavailable."];
    }
    if (step === 2) {
      if (itemCount === 0) return ["Add at least one laundry service to continue."];
      if (selections.some((s) => s.rate === null)) return ["Selected service pricing is unavailable right now."];
    }
    if (step === 3) {
      if (!selectedDate) return ["Choose a date to continue."];
      if (!slot) return ["Choose a time window to continue."];
      if (method === "pickup") {
        if (!deliveryDate || !deliverySlot) return ["Select a return delivery date and time window."];
        if (deliveryDate < selectedDate || new Date(`${deliveryDate}T12:00:00`).getDay() === 0) {
          return ["Choose a return delivery date on or after pickup (Monday–Saturday)."];
        }
        if (deliveryDate === selectedDate && deliverySlot.split("-")[0] < slot.split("-")[1]) {
          return ["Same-day return delivery must be in a window after pickup."];
        }
      }
    }
    if (step === 4) {
      const messages: string[] = [];
      if (!phone.trim() || phone.replace(/\D/g, "").length < 9) {
        messages.push("Enter a valid contact phone number.");
      }
      if (method === "pickup") {
        if (!pickupAddress.street.trim() || !pickupAddress.area.trim()) {
          messages.push("Enter the pickup street and area.");
        }
        if (!sameAddress && (!deliveryAddress.street.trim() || !deliveryAddress.area.trim())) {
          messages.push("Enter your return delivery street and area.");
        }
      }
      return messages;
    }
    return [];
  }

  function nextStep() {
    const faults = validateCurrentStep();
    if (faults.length) {
      setErrors(faults);
      return;
    }
    setErrors([]);
    setStep((v) => Math.min(5, v + 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function previous() {
    setErrors([]);
    setStep((v) => Math.max(1, v - 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function finish() {
    if (processing) return;
    if (setup && !setup.bookingEnabled) {
      setErrors(setup.blockers.length ? setup.blockers : ["Online booking is currently paused."]);
      return;
    }
    setErrors([]);
    setProcessing(true);
    try {
      const pickupId = method === "pickup" ? await createOptionalAddress("pickup") : null;
      const deliveryId = method === "pickup" ? (sameAddress ? pickupId : await createOptionalAddress("delivery")) : null;
      const pickupNew = method === "pickup" ? inlineAddress("pickup") : null;
      const deliveryNew = method === "pickup" ? (sameAddress ? pickupNew : inlineAddress("delivery")) : null;
      const result = await send<LaundryOrder>("/orders", "POST", {
        method,
        items: selections.map((s) => ({ serviceId: s.id, qty: quantities[s.id] })),
        pickupDate: selectedDate,
        pickupSlot: slot,
        deliveryDate: method === "pickup" ? deliveryDate : null,
        deliverySlot: method === "pickup" ? deliverySlot : null,
        pickupAddressId: pickupId,
        deliveryAddressId: deliveryId,
        pickupNew,
        deliveryNew,
        contactPhone: phone,
        speed,
        instructions,
        paymentChoice: "later",
        paymentMethodId: null,
      });
      setOrderReference(result.reference);
      setStep(6);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      setErrors([(e as Error).message]);
    } finally {
      setProcessing(false);
    }
  }

  function updateCount(id: ServiceID, delta: number) {
    const svc = catalog.find((s) => s.id === id);
    if (!svc) return;
    setQuantities((q) => ({ ...q, [id]: Math.min(svc.maximum, Math.max(0, q[id] + delta)) }));
    setErrors([]);
  }

  function updateAddress(which: "pickup" | "delivery", key: keyof Address, value: string) {
    const setter = which === "pickup" ? setPickupAddress : setDeliveryAddress;
    setter((prev) => ({ ...prev, [key]: value }));
  }

  return (
    <div className={styles.shell}>
      <aside className={`${styles.sidebar} ${mobileOpen ? styles.sidebarOpen : ""}`}>
        <Link href="/dashboard" className={styles.brand}>
          <BrandMark />
        </Link>
        <button className={styles.closeSidebar} onClick={() => setMobileOpen(false)} aria-label="Close menu">
          <X size={21} />
        </button>
        <nav className={styles.nav}>
          {SIDEBAR.map(({ label, icon: Icon, href, active }) => (
            <Link
              key={label}
              href={href}
              onClick={() => setMobileOpen(false)}
              className={`${styles.navItem} ${active ? styles.navActive : ""}`}
              aria-current={active ? "page" : undefined}
            >
              <Icon size={20} strokeWidth={2.05} />
              {label}
            </Link>
          ))}
        </nav>
        <button type="button" className={styles.logout} onClick={() => void logout()}>
          <LogOut size={21} /> Log out
        </button>
      </aside>
      {mobileOpen && <button className={styles.scrim} onClick={() => setMobileOpen(false)} aria-label="Close navigation" />}
      <div className={styles.main}>
        <header className={styles.topbar}>
          <button className={styles.menuButton} onClick={() => setMobileOpen(true)} aria-label="Open navigation">
            <Menu size={23} />
          </button>
          <Link className={styles.backDashboard} href="/dashboard">
            <ArrowLeft size={17} /> Back to Dashboard
          </Link>
          <div className={styles.userControls}>
            <button type="button" aria-label="Notifications" title="Order notifications">
              <Bell size={22} />
            </button>
            <span className={styles.avatar}>{customerName.slice(0, 1).toUpperCase()}</span>
            <span className={styles.userName}>{customerName}</span>
          </div>
        </header>
        <div className={styles.container}>
          {!completion ? (
            <>
              <div className={styles.pageHeading}>
                <div>
                  <span className={styles.eyebrow}>BOOK A PICKUP</span>
                  <h1>Book a Pickup</h1>
                  <p>A few simple steps to fresher laundry across Abuja.</p>
                </div>
                <div className={styles.progressWrap} aria-label={`Step ${step} of 5`}>
                  <span>
                    <strong>Step {step}</strong> of 5
                  </span>
                  <div className={styles.progressTrack}>
                    {STEP_LABELS.map((label, i) => (
                      <div
                        title={label}
                        key={label}
                        className={`${styles.progressSegment} ${i < step ? styles.progressFilled : ""}`}
                      />
                    ))}
                  </div>
                </div>
              </div>
              {setup && !setup.bookingEnabled && (
                <div className={styles.bookingAvailability} role="status">
                  <Info size={19} />
                  <div>
                    <strong>Online booking is temporarily paused</strong>
                    <p>Please reach out to our team if you need immediate assistance with a pickup.</p>
                  </div>
                  <Link href="/support">
                    Contact support <ArrowRight size={15} />
                  </Link>
                </div>
              )}
              <div className={styles.columns}>
                <section className={styles.formCard}>
                  {step === 1 && (
                    <>
                      <FormHeader
                        number={1}
                        title="How would you like to use our service?"
                        subtitle="Choose one option to begin your laundry booking."
                      />
                      <div className={styles.methodGrid}>
                        <button
                          type="button"
                          onClick={() => setMethod("pickup")}
                          aria-pressed={method === "pickup"}
                          className={`${styles.methodCard} ${method === "pickup" ? styles.selectedCard : ""}`}
                        >
                          <span className={styles.customRadio} />
                          <IconCircle icon={Truck} />
                          <div>
                            <h3>Pickup &amp; Delivery</h3>
                            <span className={styles.recommended}>Free in Abuja</span>
                            <p>We collect your laundry from your door, care for it, and deliver it fresh back to you.</p>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => setMethod("store")}
                          aria-pressed={method === "store"}
                          className={`${styles.methodCard} ${method === "store" ? styles.selectedCard : ""}`}
                        >
                          <span className={styles.customRadio} />
                          <IconCircle icon={Store} />
                          <div>
                            <h3>In-Store Drop-off</h3>
                            <p>Prefer to bring your clothes in person? Drop them off at our Galadimawa store and collect when ready.</p>
                          </div>
                        </button>
                      </div>
                      <div className={styles.notice}>
                        <ShieldCheck size={21} />
                        <div>
                          <strong>Every garment deserves thoughtful care.</strong>
                          <span>Select your laundry services, preferred schedule, and location in the next steps.</span>
                        </div>
                      </div>
                    </>
                  )}
                  {step === 2 && (
                    <>
                      <FormHeader
                        number={2}
                        title="What would you like us to clean?"
                        subtitle="Add washing, ironing, or both with your estimated quantities."
                      />
                      <div className={styles.serviceGrid}>
                        {catalog.map((service) => (
                          <div
                            key={service.id}
                            className={`${styles.serviceCard} ${quantities[service.id] > 0 ? styles.serviceSelected : ""}`}
                          >
                            <img src={service.image} alt="" />
                            <div className={styles.serviceInfo}>
                              <h3>{service.title}</h3>
                              <p>{service.caption}</p>
                              <strong>
                                {service.rate === null ? "Custom quote" : formatMoney(service.rate)}{" "}
                                <span>{service.rate !== null ? `/ ${service.unit}` : ""}</span>
                              </strong>
                            </div>
                            {quantities[service.id] > 0 ? (
                              <div className={styles.quantityControl}>
                                <button
                                  type="button"
                                  onClick={() => updateCount(service.id, -1)}
                                  aria-label={`Remove one ${service.unit} of ${service.title}`}
                                >
                                  <Minus size={15} />
                                </button>
                                <span>
                                  {quantities[service.id]} {service.unit}
                                  {service.unit === "item" && quantities[service.id] > 1 ? "s" : ""}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => updateCount(service.id, 1)}
                                  aria-label={`Add one ${service.unit} of ${service.title}`}
                                >
                                  <Plus size={15} />
                                </button>
                              </div>
                            ) : (
                              <button type="button" className={styles.addButton} onClick={() => updateCount(service.id, 1)}>
                                <Plus size={15} /> Add
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                      <div className={styles.notice}>
                        <Info size={21} />
                        <div>
                          <strong>Complimentary pickup &amp; delivery across Abuja.</strong>
                          <span>Final weight and item counts are verified upon collection so you only pay for what we clean.</span>
                        </div>
                      </div>
                    </>
                  )}
                  {step === 3 && (
                    <>
                      <FormHeader
                        number={3}
                        title={method === "pickup" ? "When should we collect your laundry?" : "When do you plan to drop off?"}
                        subtitle={
                          method === "pickup"
                            ? "Choose your preferred collection date and time window (Monday–Saturday, 8:00 AM–5:00 PM)."
                            : "Choose your preferred drop-off date and time window (Monday–Saturday, 8:00 AM–5:00 PM)."
                        }
                      />
                      <div className={styles.calendarLayout}>
                        <MiniCalendar value={selectedDate} onChange={setSelectedDate} month={month} onMonth={setMonth} />
                        <div className={styles.slotsBox}>
                          <div className={styles.slotsTop}>
                            <strong>{method === "pickup" ? "Pickup time window" : "Drop-off time window"}</strong>
                            <small>{selectedDate ? prettyDate(selectedDate) : "Select a date first"}</small>
                          </div>
                          <div className={styles.slotGrid}>
                            {(selectedDate ? availableSlots : setup?.slots ?? []).map((s) => (
                              <button
                                type="button"
                                key={s}
                                disabled={!selectedDate || !availableSlots.includes(s)}
                                className={`${styles.timeSlot} ${slot === s ? styles.timeSelected : ""}`}
                                onClick={() => {
                                  setSlot(s);
                                  setErrors([]);
                                }}
                                aria-pressed={slot === s}
                              >
                                {formatSlot(s)}
                              </button>
                            ))}
                          </div>
                          {selectedDate && !availableSlots.length && (
                            <p className={styles.emptySlotNote}>No slots available on this date. Please choose another day.</p>
                          )}
                          <p className={styles.timeNote}>
                            <Clock3 size={16} /> Abuja time (WAT). Open Monday–Saturday, 8:00 AM–5:00 PM. Closed Sundays.
                          </p>
                        </div>
                      </div>
                      {method === "pickup" && (
                        <div className={styles.deliveryScheduleBox}>
                          <div className={styles.deliveryScheduleHead}>
                            <Truck size={18} />
                            <div>
                              <h3>Preferred return delivery</h3>
                              <p>We suggest 48 hours after pickup, or choose any Monday–Saturday date that suits you.</p>
                            </div>
                          </div>
                          <div className={styles.formGrid}>
                            <label className={styles.field}>
                              <span>
                                Delivery date<b aria-hidden="true"> *</b>
                              </span>
                              <input
                                type="date"
                                min={selectedDate || isoLocal(today())}
                                max={isoLocal(new Date(today().getTime() + 45 * 86400000))}
                                value={deliveryDate}
                                onChange={(e) => {
                                  setDeliveryDate(e.target.value);
                                  setErrors([]);
                                }}
                              />
                            </label>
                            <label className={styles.field}>
                              <span>
                                Delivery window<b aria-hidden="true"> *</b>
                              </span>
                              <select
                                value={deliverySlot}
                                onChange={(e) => {
                                  setDeliverySlot(e.target.value);
                                  setErrors([]);
                                }}
                              >
                                <option value="">Select delivery window</option>
                                {validDeliverySlots.map((s) => (
                                  <option key={s} value={s}>
                                    {formatSlot(s)}
                                  </option>
                                ))}
                              </select>
                            </label>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                  {step === 4 && (
                    <>
                      <FormHeader
                        number={4}
                        title={method === "pickup" ? "Where should we collect your laundry?" : "Confirm drop-off store"}
                        subtitle={
                          method === "pickup"
                            ? "Select a saved address or enter a new Abuja location for our rider."
                            : "Review our Galadimawa store location and add any garment care notes."
                        }
                      />
                      {method === "pickup" ? (
                        <div className={styles.addressForm}>
                          <div className={styles.subsectionTitle}>
                            <MapPin size={18} />
                            <h3>Pickup address</h3>
                          </div>
                          <div className={styles.savedAddressGrid}>
                            {savedAddresses.map((a) => (
                              <button
                                key={a.id}
                                type="button"
                                aria-pressed={selectedPickupId === a.id}
                                className={`${styles.savedAddress} ${selectedPickupId === a.id ? styles.savedSelected : ""}`}
                                onClick={() => chooseSaved("pickup", a.id)}
                              >
                                <House size={20} />
                                <span>
                                  <strong>
                                    {a.label} {a.isDefault ? "· Default" : ""}
                                  </strong>
                                  <small>
                                    {a.street}, {a.area}
                                  </small>
                                </span>
                                {selectedPickupId === a.id && <CheckCircle2 size={18} />}
                              </button>
                            ))}
                            <button
                              type="button"
                              aria-pressed={selectedPickupId === "new"}
                              className={`${styles.savedAddress} ${selectedPickupId === "new" ? styles.savedSelected : ""}`}
                              onClick={() => chooseSaved("pickup", "new")}
                            >
                              <Plus size={20} />
                              <span>
                                <strong>Use a new pickup address</strong>
                                <small>Enter an Abuja address and optionally save it</small>
                              </span>
                            </button>
                          </div>
                          {selectedPickupId === "new" && (
                            <>
                              <div className={styles.formGrid}>
                                <Field
                                  label="Street / estate / house number"
                                  value={pickupAddress.street}
                                  onChange={(v) => updateAddress("pickup", "street", v)}
                                  placeholder="e.g. No. 14 Aminu Kano Crescent"
                                  required
                                />
                                <Field
                                  label="District / area"
                                  value={pickupAddress.area}
                                  onChange={(v) => updateAddress("pickup", "area", v)}
                                  placeholder="e.g. Wuse II, Gwarinpa, Galadimawa"
                                  required
                                />
                                <Field
                                  label="Landmark / gate directions"
                                  value={pickupAddress.landmark}
                                  onChange={(v) => updateAddress("pickup", "landmark", v)}
                                  placeholder="Estate gate, floor, or nearby landmark"
                                />
                              </div>
                              <label className={styles.checkboxLine}>
                                <input
                                  type="checkbox"
                                  checked={saveNewPickup}
                                  onChange={(e) => setSaveNewPickup(e.target.checked)}
                                />
                                Save this address for future pickups
                              </label>
                            </>
                          )}
                          <div className={styles.formGrid}>
                            <Field
                              label="Contact phone"
                              value={phone}
                              onChange={setPhone}
                              placeholder="e.g. +234 816 360 0694"
                              required
                            />
                          </div>
                          <label className={styles.checkboxLine}>
                            <input
                              type="checkbox"
                              checked={sameAddress}
                              onChange={(e) => setSameAddress(e.target.checked)}
                            />
                            <span>Deliver my clean clothes back to the same address</span>
                          </label>
                          {!sameAddress && (
                            <>
                              <div className={styles.subsectionTitle}>
                                <Truck size={18} />
                                <h3>Return delivery address</h3>
                              </div>
                              <div className={styles.savedAddressGrid}>
                                {savedAddresses.map((a) => (
                                  <button
                                    key={a.id}
                                    type="button"
                                    aria-pressed={selectedDeliveryId === a.id}
                                    className={`${styles.savedAddress} ${selectedDeliveryId === a.id ? styles.savedSelected : ""}`}
                                    onClick={() => chooseSaved("delivery", a.id)}
                                  >
                                    <MapPin size={20} />
                                    <span>
                                      <strong>{a.label}</strong>
                                      <small>
                                        {a.street}, {a.area}
                                      </small>
                                    </span>
                                    {selectedDeliveryId === a.id && <CheckCircle2 size={18} />}
                                  </button>
                                ))}
                                <button
                                  type="button"
                                  aria-pressed={selectedDeliveryId === "new"}
                                  className={`${styles.savedAddress} ${selectedDeliveryId === "new" ? styles.savedSelected : ""}`}
                                  onClick={() => chooseSaved("delivery", "new")}
                                >
                                  <Plus size={20} />
                                  <span>
                                    <strong>New delivery location</strong>
                                    <small>Enter another Abuja address</small>
                                  </span>
                                </button>
                              </div>
                              {selectedDeliveryId === "new" && (
                                <>
                                  <div className={styles.formGrid}>
                                    <Field
                                      label="Street / estate / building"
                                      required
                                      value={deliveryAddress.street}
                                      onChange={(v) => updateAddress("delivery", "street", v)}
                                      placeholder="Delivery street or estate"
                                    />
                                    <Field
                                      label="District / area"
                                      required
                                      value={deliveryAddress.area}
                                      onChange={(v) => updateAddress("delivery", "area", v)}
                                      placeholder="e.g. Maitama, Wuse II, Garki"
                                    />
                                    <Field
                                      label="Landmark (optional)"
                                      value={deliveryAddress.landmark}
                                      onChange={(v) => updateAddress("delivery", "landmark", v)}
                                      placeholder="Directions for the rider"
                                    />
                                  </div>
                                  <label className={styles.checkboxLine}>
                                    <input
                                      type="checkbox"
                                      checked={saveNewDelivery}
                                      onChange={(e) => setSaveNewDelivery(e.target.checked)}
                                    />
                                    Save this delivery address for future orders
                                  </label>
                                </>
                              )}
                            </>
                          )}
                        </div>
                      ) : (
                        <div className={styles.storeOptions}>
                          <button
                            type="button"
                            className={`${styles.storeCard} ${storeChoice === "pressly-store" ? styles.selectedCard : ""}`}
                            onClick={() => setStoreChoice("pressly-store")}
                          >
                            <IconCircle icon={Store} />
                            <div>
                              <h3>Pressly Laundry — Galadimawa</h3>
                              <p>
                                No. 4 Lemon Close, Lavisa Court Estate, Galadimawa District, Abuja. Monday–Saturday,
                                8:00 AM–5:00 PM.
                              </p>
                              <span className={styles.recommended}>Abuja Flagship</span>
                            </div>
                            <CheckCircle2 size={19} />
                          </button>
                          <div className={styles.formGrid} style={{ marginTop: 18 }}>
                            <Field
                              label="Contact phone"
                              value={phone}
                              onChange={setPhone}
                              placeholder="e.g. +234 816 360 0694"
                              required
                            />
                          </div>
                        </div>
                      )}
                      <Field
                        label="Special care instructions (optional)"
                        multiline
                        value={instructions}
                        onChange={setInstructions}
                        placeholder="Delicate fabrics, stain notes, hanger preferences, or gate instructions"
                      />
                    </>
                  )}
                  {step === 5 && (
                    <>
                      <FormHeader
                        number={5}
                        title="Review & confirm your booking"
                        subtitle="Check your details below and confirm your laundry booking."
                      />
                      <div className={styles.reviewGrid}>
                        <div>
                          <h3>Care speed</h3>
                          <div className={styles.choiceGroup}>
                            <button
                              type="button"
                              className={`${styles.choice} ${speed === "standard" ? styles.choiceSelected : ""}`}
                              onClick={() => setSpeed("standard")}
                            >
                              <Clock3 size={22} />
                              <div>
                                <strong>Standard care</strong>
                                <span>Careful wash, press &amp; fold on your chosen schedule</span>
                              </div>
                              {speed === "standard" && <CheckCircle2 size={19} />}
                            </button>
                            <button
                              type="button"
                              className={`${styles.choice} ${styles.choiceDisabled}`}
                              disabled
                              title="Express same-day turnaround coming soon"
                            >
                              <Sparkles size={22} />
                              <div>
                                <strong>
                                  Express care <em className={styles.soonBadge}>Coming soon</em>
                                </strong>
                                <span>Priority turnaround option launching soon</span>
                              </div>
                            </button>
                          </div>
                        </div>
                        <div>
                          <h3>Payment method</h3>
                          <div className={styles.choiceGroup}>
                            <button
                              type="button"
                              className={`${styles.choice} ${payment === "later" ? styles.choiceSelected : ""}`}
                              onClick={() => setPayment("later")}
                            >
                              <Wallet size={22} />
                              <div>
                                <strong>Pay on Pickup / Delivery</strong>
                                <span>Pay via transfer or cash after garment count is confirmed</span>
                              </div>
                              {payment === "later" && <CheckCircle2 size={19} />}
                            </button>
                            <button
                              type="button"
                              className={`${styles.choice} ${styles.choiceDisabled}`}
                              disabled
                              title="Online card & transfer payments coming soon"
                            >
                              <CreditCard size={22} />
                              <div>
                                <strong>
                                  Pay online <em className={styles.soonBadge}>Coming soon</em>
                                </strong>
                                <span>Card &amp; instant bank checkout launching soon</span>
                              </div>
                            </button>
                          </div>
                        </div>
                      </div>
                      <div className={styles.reviewBox}>
                        <h3>Booking summary</h3>
                        <div>
                          <span>Service method</span>
                          <strong>{methodName}</strong>
                        </div>
                        <div>
                          <span>Services</span>
                          <strong>{selections.map((s) => `${s.title} × ${quantities[s.id]} ${s.unit}`).join(", ")}</strong>
                        </div>
                        <div>
                          <span>{method === "pickup" ? "Pickup window" : "Drop-off window"}</span>
                          <strong>
                            {prettyDate(selectedDate)} · {formatSlot(slot)}
                          </strong>
                        </div>
                        {method === "pickup" && (
                          <div>
                            <span>Return delivery</span>
                            <strong>
                              {prettyDate(deliveryDate)} · {formatSlot(deliverySlot)}
                            </strong>
                          </div>
                        )}
                        <div>
                          <span>{method === "pickup" ? "Pickup address" : "Store"}</span>
                          <strong>
                            {method === "pickup"
                              ? `${pickupAddress.street}, ${pickupAddress.area}`
                              : "Pressly Laundry, Galadimawa, Abuja"}
                          </strong>
                        </div>
                        {method === "pickup" && !sameAddress && (
                          <div>
                            <span>Delivery address</span>
                            <strong>
                              {deliveryAddress.street}, {deliveryAddress.area}
                            </strong>
                          </div>
                        )}
                        <div>
                          <span>Contact phone</span>
                          <strong>{phone}</strong>
                        </div>
                        <div>
                          <span>Pickup &amp; delivery fee</span>
                          <strong>{formatMoney(0)} (Free)</strong>
                        </div>
                        <div>
                          <span>Estimated total</span>
                          <strong>{formatMoney(total)}</strong>
                        </div>
                      </div>
                      <div className={styles.notice}>
                        <ShieldCheck size={21} />
                        <div>
                          <strong>Ready to schedule your laundry.</strong>
                          <span>Your booking will appear immediately in My Orders so you can track every step.</span>
                        </div>
                      </div>
                    </>
                  )}
                  {errors.length > 0 && (
                    <div className={styles.errors} role="alert">
                      {errors.map((error) => (
                        <p key={error}>{error}</p>
                      ))}
                    </div>
                  )}
                  <div className={styles.actionRow}>
                    {step > 1 ? (
                      <button type="button" className={styles.secondaryBtn} onClick={previous}>
                        <ArrowLeft size={17} /> Previous
                      </button>
                    ) : (
                      <span className={styles.tip}>You can adjust any step before confirming.</span>
                    )}
                    {step < 5 ? (
                      <button type="button" className={styles.primaryBtn} onClick={nextStep}>
                        Continue to{" "}
                        {step === 1
                          ? "Laundry Services"
                          : step === 2
                          ? "Date & Time"
                          : step === 3
                          ? "Location Details"
                          : "Review & Confirm"}
                        <ArrowRight size={18} />
                      </button>
                    ) : (
                      <button type="button" className={styles.primaryBtn} disabled={processing} onClick={finish}>
                        {processing ? "Confirming booking…" : "Confirm Booking"} <Check size={18} />
                      </button>
                    )}
                  </div>
                </section>
                <aside className={styles.summaryCard}>
                  <div className={styles.summaryTop}>
                    <h2>Your Order</h2>
                    <span>
                      {itemCount} {itemCount === 1 ? "unit" : "units"}
                    </span>
                  </div>
                  {itemCount === 0 ? (
                    <div className={styles.emptyState}>
                      <span>
                        <Package size={46} strokeWidth={1.45} />
                      </span>
                      <strong>No items added yet</strong>
                      <p>Your selected laundry services will appear here.</p>
                    </div>
                  ) : (
                    <div className={styles.orderItems}>
                      {selections.map((s) => (
                        <div key={s.id} className={styles.orderLine}>
                          <img src={s.image} alt="" />
                          <div>
                            <strong>{s.title}</strong>
                            <small>
                              {quantities[s.id]} {s.unit}
                              {s.unit === "item" && quantities[s.id] > 1 ? "s" : ""}
                            </small>
                          </div>
                          <b>{s.rate === null ? "TBD" : formatMoney(quantities[s.id] * s.rate)}</b>
                        </div>
                      ))}
                    </div>
                  )}
                  <div className={styles.summaryRule} />
                  <h3>Booking Details</h3>
                  <div className={styles.summaryDetail}>
                    <Truck size={18} />
                    <div>
                      <strong>Service method</strong>
                      <span>{methodName}</span>
                    </div>
                  </div>
                  <div className={styles.summaryDetail}>
                    <CalendarDays size={18} />
                    <div>
                      <strong>{method === "pickup" ? "Pickup schedule" : "Drop-off schedule"}</strong>
                      <span>
                        {selectedDate ? `${prettyDate(selectedDate)}${slot ? ` · ${formatSlot(slot)}` : ""}` : "Not selected"}
                      </span>
                    </div>
                  </div>
                  {method === "pickup" && deliveryDate && (
                    <div className={styles.summaryDetail}>
                      <Clock3 size={18} />
                      <div>
                        <strong>Return delivery</strong>
                        <span>
                          {prettyDate(deliveryDate)}
                          {deliverySlot ? ` · ${formatSlot(deliverySlot)}` : ""}
                        </span>
                      </div>
                    </div>
                  )}
                  <div className={styles.summaryDetail}>
                    <MapPin size={18} />
                    <div>
                      <strong>{method === "pickup" ? "Pickup address" : "Store location"}</strong>
                      <span>
                        {method === "store"
                          ? "Pressly Laundry, Galadimawa, Abuja"
                          : pickupAddress.street
                          ? `${pickupAddress.street}, ${pickupAddress.area}`
                          : "Not selected"}
                      </span>
                    </div>
                  </div>
                  <div className={styles.summaryRule} />
                  <div className={styles.totalRow}>
                    <span>Estimated total</span>
                    <strong>{formatMoney(total)}</strong>
                  </div>
                  <p className={styles.summaryDisclaimer}>
                    Free pickup &amp; delivery across Abuja. Final count verified on collection.
                  </p>
                  {step < 5 && (
                    <div className={styles.summaryTip}>
                      <Info size={18} />
                      <span>
                        Step {step} of 5 · {STEP_LABELS[step - 1]}
                      </span>
                    </div>
                  )}
                  <ContactHelpCard compact />
                </aside>
              </div>
            </>
          ) : (
            <section className={styles.confirmation}>
              <span className={styles.confirmIcon}>
                <CheckCircle2 size={50} />
              </span>
              <span className={styles.eyebrow}>BOOKING CONFIRMED</span>
              <h1>Your laundry pickup is booked.</h1>
              <p>We&apos;ve received your order. Track live progress or message our team anytime from My Orders.</p>
              <div className={styles.confirmDetails}>
                <div>
                  <span>Order reference</span>
                  <strong>{orderReference}</strong>
                </div>
                <div>
                  <span>Booking method</span>
                  <strong>{methodName}</strong>
                </div>
                <div>
                  <span>{method === "pickup" ? "Collection window" : "Drop-off window"}</span>
                  <strong>
                    {prettyDate(selectedDate)} · {formatSlot(slot)}
                  </strong>
                </div>
                {method === "pickup" && deliveryDate && (
                  <div>
                    <span>Return delivery</span>
                    <strong>
                      {prettyDate(deliveryDate)} · {formatSlot(deliverySlot)}
                    </strong>
                  </div>
                )}
                <div>
                  <span>Estimated total</span>
                  <strong>{formatMoney(total)}</strong>
                </div>
              </div>
              <div className={styles.confirmInfo}>
                <ShieldCheck size={20} />
                <span>Pay conveniently via transfer or cash at pickup or delivery once final garment counts are confirmed.</span>
              </div>
              <div className={styles.confirmActions}>
                <Link className={styles.primaryBtn} href={`/my-orders/${encodeURIComponent(orderReference)}`}>
                  Track Order <ArrowRight size={17} />
                </Link>
                <Link className={styles.secondaryBtn} href="/dashboard">
                  View Dashboard
                </Link>
                <button
                  type="button"
                  className={styles.secondaryBtn}
                  onClick={() => {
                    setStep(1);
                    setOrderReference("");
                    setQuantities(initialCounts);
                  }}
                >
                  Book Another
                </button>
              </div>
            </section>
          )}
          <footer className={styles.prototypeFoot}>Pressly Laundry · Washing &amp; ironing in Abuja</footer>
        </div>
      </div>
    </div>
  );
}
