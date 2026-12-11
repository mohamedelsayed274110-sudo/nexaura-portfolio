import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  HeartPulse,
  LifeBuoy,
  LogOut,
  MapPin,
  PawPrint,
  Phone,
  Search,
  ShieldCheck,
  Stethoscope,
  UserCheck,
  Video,
  X,
} from 'lucide-react';
import type {
  ConsultationType,
  VetClinic,
  VetDoctor,
  VetNotification,
  VetPlatformSettings,
  VetRole,
  VetServiceItem,
  VetUser,
} from '../../types/vet';
import { apiUrl } from '../../lib/api';
import { ResilientImage } from '../ResilientImage';
import { VetAuthModal } from './VetAuthModal';
import { VetBookingModal } from './VetBookingModal';
import { VetClientPortal } from './VetClientPortal';
import { VetDoctorPortal } from './VetDoctorPortal';
import { VetFounderDashboard } from './VetFounderDashboard';

interface VetPlatformProps {
  onBackToNexaura: () => void;
}

type VetSection =
  | 'home'
  | 'doctors'
  | 'clinics'
  | 'services'
  | 'online'
  | 'support'
  | 'portal';

export function VetPlatform({ onBackToNexaura }: VetPlatformProps) {
  const [section, setSection] = useState<VetSection>('home');

  // Public Catalog
  const [clinics, setClinics] = useState<VetClinic[]>([]);
  const [services, setServices] = useState<VetServiceItem[]>([]);
  const [doctors, setDoctors] = useState<VetDoctor[]>([]);
  const [settings, setSettings] = useState<VetPlatformSettings>({
    monthly_subscription_egp: 500,
    booking_commission_egp: 50,
    allow_new_doctor_registrations: true,
    cancellation_window_hours: 12,
    payment_gateway_configured: false,
  });
  const [catalogLoading, setCatalogLoading] = useState(true);

  // Filters
  const [doctorSearch, setDoctorSearch] = useState('');
  const [selectedClinicFilter, setSelectedClinicFilter] = useState<string>('all');

  // Auth State (stored strictly in React memory)
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<VetUser | null>(null);
  const [notifications, setNotifications] = useState<VetNotification[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);

  // Modals & Drawers
  const [authModal, setAuthModal] = useState<{
    open: boolean;
    mode: 'login' | 'register_client' | 'register_doctor';
    role: VetRole;
  }>({ open: false, mode: 'login', role: 'client' });

  const [profileDoctor, setProfileDoctor] = useState<VetDoctor | null>(null);
  const [bookingContext, setBookingContext] = useState<{
    doctor: VetDoctor;
    type: ConsultationType;
    serviceName?: string;
  } | null>(null);

  // Support Form
  const [supportName, setSupportName] = useState('');
  const [supportEmail, setSupportEmail] = useState('');
  const [supportSubject, setSupportSubject] = useState('');
  const [supportMessage, setSupportMessage] = useState('');
  const [supportSent, setSupportSent] = useState(false);
  const [supportError, setSupportError] = useState('');
  const [sendingSupport, setSendingSupport] = useState(false);

  const loadCatalog = useCallback(async () => {
    setCatalogLoading(true);
    try {
      const res = await fetch(apiUrl('/api/vet/catalog'));
      if (res.ok) {
        const data = await res.json();
        setClinics(data.clinics || []);
        setServices(data.services || []);
        setDoctors(data.doctors || []);
        if (data.settings) setSettings(data.settings);
      }
    } catch {
      // ignore network error
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  const loadNotifications = useCallback(async () => {
    if (!token) {
      setNotifications([]);
      return;
    }
    try {
      const res = await fetch(apiUrl('/api/vet/notifications'), {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setNotifications(data.notifications || []);
      }
    } catch {
      // ignore
    }
  }, [token]);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleMarkAllRead = async () => {
    if (!token) return;
    await fetch(apiUrl('/api/vet/notifications/read-all'), {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` },
    });
    loadNotifications();
  };

  const handleAuthenticated = (newToken: string, newUser: VetUser) => {
    setToken(newToken);
    setUser(newUser);
    setAuthModal((prev) => ({ ...prev, open: false }));
    setSupportName(newUser.full_name);
    setSupportEmail(newUser.email);
    if (!bookingContext) {
      setSection('portal');
    }
  };

  const handleLogout = async () => {
    if (token) {
      await fetch(apiUrl('/api/vet/auth/logout'), {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
    }
    setToken(null);
    setUser(null);
    setNotifications([]);
    setShowNotifications(false);
    setSection('home');
  };

  const handleStartBooking = (
    doctor: VetDoctor,
    type: ConsultationType = 'clinic',
    serviceName?: string,
  ) => {
    setProfileDoctor(null);
    setBookingContext({ doctor, type, serviceName });
  };

  const handleSupportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSupportError('');
    setSendingSupport(true);
    try {
      const res = await fetch(apiUrl('/api/vet/support'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          name: supportName,
          email: supportEmail,
          subject: supportSubject,
          message: supportMessage,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSupportError(data.error || 'Could not submit support request.');
        return;
      }
      setSupportSent(true);
      setSupportSubject('');
      setSupportMessage('');
    } catch {
      setSupportError('Network error submitting inquiry.');
    } finally {
      setSendingSupport(false);
    }
  };

  const filteredDoctors = doctors.filter((doc) => {
    const matchesClinic =
      selectedClinicFilter === 'all' || String(doc.clinic_id) === selectedClinicFilter;
    const q = doctorSearch.trim().toLowerCase();
    const matchesSearch =
      !q ||
      doc.full_name.toLowerCase().includes(q) ||
      doc.specialty.toLowerCase().includes(q) ||
      doc.clinic_name.toLowerCase().includes(q);
    return matchesClinic && matchesSearch;
  });

  const unreadNotifications = notifications.filter((n) => !n.is_read).length;

  return (
    <div dir="ltr" lang="en" className="min-h-screen bg-[#FAF7F2] text-[#0F172A] flex flex-col">
      {/* TOP NAVIGATION BAR */}
      <header className="sticky top-0 z-40 bg-[#022C22]/95 backdrop-blur-md text-white border-b border-[#C6A463]/25">
        <div className="max-w-[1260px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
          {/* Left: Brand & Back */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onBackToNexaura}
              className="min-h-[38px] px-2.5 py-1.5 rounded-lg bg-white/8 hover:bg-white/15 text-xs font-medium text-white/85 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Return to NEXAURA"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">NEXAURA</span>
            </button>
            <button
              type="button"
              onClick={() => setSection('home')}
              className="flex items-center gap-2 text-left cursor-pointer"
            >
              <span className="w-8 h-8 rounded-lg bg-[#C6A463] text-[#022C22] flex items-center justify-center shrink-0">
                <Stethoscope className="w-4 h-4" />
              </span>
              <span className="leading-tight">
                <span className="block text-sm font-semibold tracking-[0.06em] uppercase text-white">
                  VERIDIAN
                </span>
                <span className="block text-[10px] tracking-[0.14em] uppercase text-[#E5C98B]">
                  Veterinary Care
                </span>
              </span>
            </button>
          </div>

          {/* Center: Single-Line Navigation */}
          <nav className="hidden lg:flex items-center gap-5 text-xs font-medium text-white/80">
            {[
              { id: 'home' as const, label: 'Overview' },
              { id: 'doctors' as const, label: 'Find a Veterinarian' },
              { id: 'clinics' as const, label: 'Clinics' },
              { id: 'services' as const, label: 'Services' },
              { id: 'online' as const, label: 'Online Consultation' },
              { id: 'support' as const, label: 'Support' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`py-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                  section === item.id
                    ? 'text-[#E5C98B] border-b border-[#C6A463]'
                    : 'hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Right: Notifications & Portal / Sign In */}
          <div className="flex items-center gap-2.5 shrink-0">
            {user ? (
              <>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setShowNotifications((prev) => !prev)}
                    aria-label="Notifications"
                    className="min-h-[40px] min-w-[40px] rounded-xl bg-white/10 hover:bg-white/15 inline-flex items-center justify-center relative cursor-pointer"
                  >
                    <Bell className="w-4 h-4 text-[#E5C98B]" />
                    {unreadNotifications > 0 && (
                      <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#C6A463] text-[#022C22] text-[10px] font-bold flex items-center justify-center tabular-nums">
                        {unreadNotifications}
                      </span>
                    )}
                  </button>

                  {showNotifications && (
                    <div className="absolute right-0 mt-2 w-80 bg-white text-[#0F172A] rounded-2xl shadow-2xl border border-[#064E3B]/15 overflow-hidden z-50">
                      <div className="px-4 py-3 bg-[#064E3B] text-white flex items-center justify-between text-xs">
                        <span className="font-semibold">Care Notifications</span>
                        {notifications.length > 0 && (
                          <button
                            type="button"
                            onClick={handleMarkAllRead}
                            className="underline text-[#E5C98B] cursor-pointer"
                          >
                            Mark all read
                          </button>
                        )}
                      </div>
                      <div className="max-h-72 overflow-y-auto divide-y divide-[#064E3B]/10">
                        {notifications.length === 0 ? (
                          <div className="p-4 text-xs text-[#0F172A]/60 text-center">
                            No notifications yet.
                          </div>
                        ) : (
                          notifications.map((n) => (
                            <div
                              key={n.id}
                              className={`p-3.5 text-xs ${n.is_read ? 'bg-white' : 'bg-[#FAF7F2]'}`}
                            >
                              <div className="font-semibold text-[#064E3B]">{n.title}</div>
                              <p className="text-[#0F172A]/75 mt-0.5 leading-relaxed">
                                {n.message}
                              </p>
                              <div className="text-[10px] text-[#0F172A]/45 mt-1 tabular-nums">
                                {n.created_at}
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setSection('portal')}
                  className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                    section === 'portal'
                      ? 'bg-[#C6A463] text-[#022C22]'
                      : 'bg-white/12 hover:bg-white/20 text-white'
                  }`}
                >
                  {user.role === 'founder'
                    ? 'Founder Console'
                    : user.role === 'doctor'
                      ? 'Doctor Portal'
                      : 'My Care Portal'}
                </button>

                <button
                  type="button"
                  onClick={handleLogout}
                  aria-label="Sign out"
                  className="min-h-[40px] min-w-[40px] rounded-xl bg-white/8 hover:bg-white/15 inline-flex items-center justify-center text-white/80 hover:text-white cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setAuthModal({ open: true, mode: 'register_doctor', role: 'doctor' })
                  }
                  className="hidden sm:inline-flex min-h-[40px] px-3 py-2 rounded-xl border border-[#C6A463]/45 text-xs font-medium text-[#E5C98B] hover:bg-white/8 transition-colors cursor-pointer"
                >
                  For Veterinarians
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setAuthModal({ open: true, mode: 'login', role: 'client' })
                  }
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-[#C6A463] hover:bg-[#D4B475] text-[#022C22] text-xs font-semibold transition-colors cursor-pointer"
                >
                  Sign In
                </button>
              </>
            )}
          </div>
        </div>

        {/* Mobile Secondary Section Bar */}
        <div className="lg:hidden border-t border-white/10 px-4 py-2 flex items-center gap-2 overflow-x-auto text-xs">
          {[
            { id: 'home' as const, label: 'Overview' },
            { id: 'doctors' as const, label: 'Doctors' },
            { id: 'clinics' as const, label: 'Clinics' },
            { id: 'services' as const, label: 'Services' },
            { id: 'online' as const, label: 'Online Care' },
            { id: 'support' as const, label: 'Support' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(item.id)}
              className={`px-3 py-1.5 rounded-lg whitespace-nowrap cursor-pointer ${
                section === item.id
                  ? 'bg-[#C6A463] text-[#022C22] font-semibold'
                  : 'text-white/80 hover:bg-white/10'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="flex-1 max-w-[1260px] w-full mx-auto px-4 sm:px-8 py-8 sm:py-10 space-y-12">
        {/* PORTAL VIEW WHEN SIGNED IN */}
        {section === 'portal' && user && token && (
          <section>
            {user.role === 'client' && (
              <VetClientPortal
                token={token}
                user={user}
                notifications={notifications}
                onBookNew={() => setSection('doctors')}
                onRefreshNotifications={loadNotifications}
              />
            )}
            {user.role === 'doctor' && (
              <VetDoctorPortal
                token={token}
                clinics={clinics}
                onRefreshNotifications={loadNotifications}
              />
            )}
            {user.role === 'founder' && (
              <VetFounderDashboard token={token} onPlatformUpdated={loadCatalog} />
            )}
          </section>
        )}

        {/* HOME DASHBOARD VIEW */}
        {section === 'home' && (
          <>
            {/* Luxury Split Editorial Hero */}
            <section className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-[#022C22] via-[#064E3B] to-[#0B3B2E] text-white border border-[#C6A463]/30 shadow-xl">
              <div className="grid grid-cols-1 lg:grid-cols-12 items-center">
                <div className="lg:col-span-7 p-7 sm:p-11 lg:p-12 space-y-6">
                  <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#E5C98B]">
                    Veridian Digital Veterinary Healthcare
                  </p>
                  <h1 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold leading-[1.15] tracking-tight">
                    Private-grade veterinary medicine, records, and consultations
                  </h1>
                  <p className="text-sm sm:text-base text-white/80 leading-relaxed max-w-xl">
                    Connect with licensed veterinarians in clinic or online, maintain lifelong digital pet medical histories and immunization records, and receive structured prescriptions in one calm healthcare workspace.
                  </p>
                  <div className="flex flex-wrap gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => setSection('doctors')}
                      className="min-h-[46px] px-6 py-3 rounded-xl bg-[#C6A463] hover:bg-[#D4B475] text-[#022C22] text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
                    >
                      <Search className="w-4 h-4" />
                      Find a Veterinarian
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        user
                          ? setSection('portal')
                          : setAuthModal({
                              open: true,
                              mode: 'register_client',
                              role: 'client',
                            })
                      }
                      className="min-h-[46px] px-6 py-3 rounded-xl bg-white/10 hover:bg-white/16 border border-white/25 text-white text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer"
                    >
                      <PawPrint className="w-4 h-4 text-[#E5C98B]" />
                      {user ? 'Open Care Portal' : 'Create Pet Health Record'}
                    </button>
                  </div>

                  {/* Verified Catalog Facts */}
                  <div className="pt-4 border-t border-white/15 grid grid-cols-3 gap-4 text-xs">
                    <div>
                      <div className="text-lg font-semibold tabular-nums text-[#E5C98B]">
                        {doctors.length}
                      </div>
                      <div className="text-white/70">Verified Veterinarians</div>
                    </div>
                    <div>
                      <div className="text-lg font-semibold tabular-nums text-[#E5C98B]">
                        {clinics.length}
                      </div>
                      <div className="text-white/70">Partner Clinics</div>
                    </div>
                    <div>
                      <div className="text-lg font-semibold tabular-nums text-[#E5C98B]">
                        {services.length}
                      </div>
                      <div className="text-white/70">Care Specialties</div>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-5 h-72 sm:h-96 lg:h-full min-h-[340px] relative">
                  <ResilientImage
                    src="/src/assets/images/egyptian_vet_hero_1796869453802.jpg"
                    alt="Egyptian Veterinarian Caring for Companion Pet in Cairo"
                    className="w-full h-full object-cover"
                  />
                  <div className="hidden lg:block absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-[#064E3B] to-transparent pointer-events-none" />
                </div>
              </div>
            </section>

            {/* Quick Care Ecosystem Modules */}
            <section className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                <div>
                  <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#9A7B3E]">
                    Integrated Ecosystem
                  </p>
                  <h2 className="text-2xl font-semibold text-[#0F172A] mt-1">
                    Everything Your Companion Needs
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setAuthModal({ open: true, mode: 'login', role: 'founder' })
                  }
                  className="text-xs font-medium text-[#064E3B] hover:underline self-start sm:self-auto cursor-pointer"
                >
                  Founder & Super Admin Access
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {[
                  {
                    title: 'Pet Health Records & History',
                    desc: 'Permanent vaccination ledgers, allergy alerts, weight tracking, and clinical consultation notes per pet.',
                    Icon: HeartPulse,
                    action: 'Open Pet Records',
                    onClick: () =>
                      user
                        ? setSection('portal')
                        : setAuthModal({ open: true, mode: 'login', role: 'client' }),
                  },
                  {
                    title: 'Online Video & Triage Care',
                    desc: 'Book real-time telemedicine visits with verified doctors for guidance, chronic follow-up, and prescriptions.',
                    Icon: Video,
                    action: 'Explore Online Care',
                    onClick: () => setSection('online'),
                  },
                  {
                    title: 'Digital Prescriptions',
                    desc: 'Receive clear dosage, frequency, and duration medication instructions directly in your client portal.',
                    Icon: FileText,
                    action: 'View Prescriptions',
                    onClick: () =>
                      user
                        ? setSection('portal')
                        : setAuthModal({ open: true, mode: 'login', role: 'client' }),
                  },
                  {
                    title: 'Partner Veterinary Clinics',
                    desc: 'Visit accredited surgical and preventive medical centers equipped for diagnostics and inpatient care.',
                    Icon: Building2,
                    action: 'Browse Clinics',
                    onClick: () => setSection('clinics'),
                  },
                  {
                    title: 'For Licensed Veterinarians',
                    desc: `Practice on Veridian with verified credential badges, live scheduling, and a transparent ${settings.monthly_subscription_egp} EGP monthly plan.`,
                    Icon: UserCheck,
                    action: 'Join Medical Staff',
                    onClick: () =>
                      setAuthModal({
                        open: true,
                        mode: 'register_doctor',
                        role: 'doctor',
                      }),
                  },
                  {
                    title: '24/7 Care Support Desk',
                    desc: 'Submit direct appointment, billing, or medical record support inquiries tracked by platform administrators.',
                    Icon: LifeBuoy,
                    action: 'Contact Support',
                    onClick: () => setSection('support'),
                  },
                ].map((card) => (
                  <div
                    key={card.title}
                    className="bg-white border border-[#064E3B]/10 rounded-2xl p-6 flex flex-col justify-between gap-4 hover:border-[#C6A463]/60 hover:shadow-md transition-all"
                  >
                    <div className="space-y-3">
                      <div className="w-10 h-10 rounded-xl bg-[#064E3B]/8 text-[#064E3B] flex items-center justify-center">
                        <card.Icon className="w-5 h-5" />
                      </div>
                      <h3 className="text-base font-semibold text-[#0F172A]">{card.title}</h3>
                      <p className="text-xs text-[#0F172A]/70 leading-relaxed">{card.desc}</p>
                    </div>
                    <button
                      type="button"
                      onClick={card.onClick}
                      className="text-xs font-semibold text-[#064E3B] hover:text-[#022C22] inline-flex items-center gap-1 w-fit cursor-pointer"
                    >
                      <span>{card.action}</span>
                      <span>→</span>
                    </button>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}

        {/* FIND A VETERINARIAN */}
        {(section === 'doctors' || section === 'home') && (
          <section className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#9A7B3E]">
                  Verified Medical Specialists
                </p>
                <h2 className="text-2xl font-semibold text-[#0F172A] mt-1">
                  Find a Veterinarian
                </h2>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative">
                  <Search className="w-4 h-4 text-[#064E3B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={doctorSearch}
                    onChange={(e) => setDoctorSearch(e.target.value)}
                    placeholder="Search doctor or specialty..."
                    className="min-h-[42px] pl-10 pr-4 rounded-xl bg-white border border-[#064E3B]/15 text-xs w-full sm:w-60 focus:outline-none focus:border-[#064E3B]"
                  />
                </div>
                <select
                  value={selectedClinicFilter}
                  onChange={(e) => setSelectedClinicFilter(e.target.value)}
                  className="min-h-[42px] px-3.5 rounded-xl bg-white border border-[#064E3B]/15 text-xs focus:outline-none focus:border-[#064E3B]"
                >
                  <option value="all">All Partner Clinics</option>
                  {clinics.map((c) => (
                    <option key={c.id} value={String(c.id)}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {catalogLoading ? (
              <div className="p-10 bg-white rounded-2xl border border-[#064E3B]/10 text-center text-xs text-[#0F172A]/60">
                Loading verified veterinarians...
              </div>
            ) : filteredDoctors.length === 0 ? (
              <div className="p-10 bg-white rounded-2xl border border-[#064E3B]/10 text-center text-sm text-[#0F172A]/60">
                No verified veterinarians matched your search filters.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {filteredDoctors.map((doc) => (
                  <div
                    key={doc.id}
                    className="bg-white border border-[#064E3B]/12 rounded-2xl p-6 flex flex-col justify-between gap-5 shadow-sm hover:border-[#C6A463]/65 transition-all"
                  >
                    <div className="flex items-start gap-4">
                      <div className="w-20 h-20 rounded-2xl overflow-hidden shrink-0 border border-[#C6A463]/40">
                        <ResilientImage
                          src={
                            doc.avatar_url ||
                            '/src/assets/images/egyptian_vet_doctor_1_1796869452369.jpg'
                          }
                          alt={doc.full_name}
                          fallbackTitle={doc.full_name}
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="inline-flex items-center gap-1 text-[11px] font-medium text-[#064E3B] mb-1">
                          <ShieldCheck className="w-3.5 h-3.5" />
                          <span>Verified License {doc.license_number}</span>
                        </div>
                        <h3 className="text-lg font-semibold text-[#0F172A]">
                          {doc.full_name}
                        </h3>
                        <p className="text-xs text-[#0F172A]/70 mt-0.5">
                          {doc.specialty} · {doc.years_experience} yrs experience ·{' '}
                          {doc.clinic_name}
                        </p>
                      </div>
                    </div>

                    <p className="text-xs text-[#0F172A]/75 leading-relaxed line-clamp-2">
                      {doc.bio}
                    </p>

                    <div className="pt-4 border-t border-[#064E3B]/10 flex flex-wrap items-center justify-between gap-3">
                      <div className="text-xs space-y-0.5">
                        <div className="text-[#0F172A]/65">
                          Clinic:{' '}
                          <span className="font-semibold tabular-nums text-[#064E3B]">
                            {doc.consultation_fee_egp} EGP
                          </span>{' '}
                          · Online:{' '}
                          <span className="font-semibold tabular-nums text-[#064E3B]">
                            {doc.online_fee_egp} EGP
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setProfileDoctor(doc)}
                          className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[#064E3B]/20 text-xs font-medium text-[#064E3B] hover:bg-[#064E3B]/5 cursor-pointer"
                        >
                          View Profile
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStartBooking(doc, 'clinic')}
                          className="min-h-[40px] px-4 py-2 rounded-xl bg-[#064E3B] hover:bg-[#022C22] text-white text-xs font-medium cursor-pointer"
                        >
                          Book Visit
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* VETERINARY CLINICS */}
        {section === 'clinics' && (
          <section className="space-y-6">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#9A7B3E]">
                Accredited Medical Centers
              </p>
              <h2 className="text-2xl font-semibold text-[#0F172A] mt-1">
                Veterinary Clinics
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {clinics.map((clinic) => (
                <div
                  key={clinic.id}
                  className="bg-white border border-[#064E3B]/12 rounded-2xl overflow-hidden shadow-sm flex flex-col"
                >
                  <div className="h-56 overflow-hidden">
                    <ResilientImage
                      src={clinic.image_url}
                      alt={clinic.name}
                      fallbackTitle={clinic.name}
                    />
                  </div>
                  <div className="p-6 space-y-4 flex-1 flex flex-col justify-between">
                    <div className="space-y-2">
                      <p className="text-xs font-medium text-[#9A7B3E]">{clinic.city}</p>
                      <h3 className="text-xl font-semibold text-[#0F172A]">{clinic.name}</h3>
                      <p className="text-xs text-[#0F172A]/70 inline-flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#064E3B]" />
                        {clinic.address}
                      </p>
                      <div className="flex flex-wrap gap-4 text-xs text-[#0F172A]/75 pt-1">
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-[#064E3B]" />
                          {clinic.hours}
                        </span>
                        <span className="inline-flex items-center gap-1.5 tabular-nums">
                          <Phone className="w-3.5 h-3.5 text-[#064E3B]" />
                          {clinic.phone}
                        </span>
                      </div>
                      <p className="text-xs text-[#064E3B] pt-1">
                        {clinic.specialties.join(' · ')}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setSelectedClinicFilter(String(clinic.id));
                        setSection('doctors');
                      }}
                      className="min-h-[42px] px-4 py-2 rounded-xl bg-[#064E3B] hover:bg-[#022C22] text-white text-xs font-medium w-fit cursor-pointer"
                    >
                      View Clinic Veterinarians
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* VETERINARY SERVICES */}
        {section === 'services' && (
          <section className="space-y-6">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#9A7B3E]">
                Clinical Care Menu
              </p>
              <h2 className="text-2xl font-semibold text-[#0F172A] mt-1">
                Veterinary Services
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {services.map((svc) => (
                <div
                  key={svc.id}
                  className="bg-white border border-[#064E3B]/12 rounded-2xl p-6 flex flex-col justify-between gap-4 shadow-sm"
                >
                  <div className="space-y-2">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-[#9A7B3E]">
                      {svc.category} · {svc.duration_minutes} min
                    </p>
                    <h3 className="text-lg font-semibold text-[#0F172A]">{svc.title}</h3>
                    <p className="text-xs text-[#0F172A]/70 leading-relaxed">
                      {svc.description}
                    </p>
                  </div>
                  <div className="pt-3 border-t border-[#064E3B]/10 flex items-center justify-between">
                    <span className="text-sm font-semibold tabular-nums text-[#064E3B]">
                      From {svc.base_fee_egp} EGP
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        if (doctors[0]) {
                          handleStartBooking(
                            doctors[0],
                            svc.is_online_available ? 'online' : 'clinic',
                            svc.title,
                          );
                        } else {
                          setSection('doctors');
                        }
                      }}
                      className="min-h-[38px] px-3.5 py-2 rounded-xl bg-[#064E3B] text-white text-xs font-medium cursor-pointer"
                    >
                      Book Service
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ONLINE CONSULTATION */}
        {section === 'online' && (
          <section className="space-y-6">
            <div className="bg-white border border-[#C6A463]/35 rounded-3xl p-7 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center shadow-sm">
              <div className="lg:col-span-7 space-y-4">
                <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#9A7B3E]">
                  Digital Telemedicine
                </p>
                <h2 className="text-2xl sm:text-3xl font-semibold text-[#0F172A]">
                  Online Veterinary Consultation
                </h2>
                <p className="text-sm text-[#0F172A]/75 leading-relaxed">
                  Consult directly with board-verified veterinarians for symptom evaluation, post-surgery checkups, dietary assessments, and medication renewals without stressful clinic transit.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-[#0F172A]/80 pt-1">
                  <div className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#064E3B]/10">
                    <strong className="block text-[#064E3B] mb-0.5">
                      Same-Day Slot Reservations
                    </strong>
                    Real-time schedule availability with automatic double-booking prevention.
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#064E3B]/10">
                    <strong className="block text-[#064E3B] mb-0.5">
                      Written Clinical Notes & Rx
                    </strong>
                    Every completed session logs medical notes and digital prescriptions directly into your pet’s record.
                  </div>
                </div>
              </div>
              <div className="lg:col-span-5 h-64 rounded-2xl overflow-hidden border border-[#064E3B]/10">
                <ResilientImage
                  src="/src/assets/images/egyptian_vet_wellness_1796869452319.jpg"
                  alt="Egyptian Pet Owner Consulting Veterinarian"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {doctors.map((doc) => (
                <div
                  key={doc.id}
                  className="bg-white border border-[#064E3B]/12 rounded-2xl p-5 flex items-center justify-between gap-4"
                >
                  <div>
                    <h3 className="font-semibold text-[#0F172A]">{doc.full_name}</h3>
                    <p className="text-xs text-[#0F172A]/65">{doc.specialty}</p>
                    <p className="text-xs font-semibold tabular-nums text-[#064E3B] mt-1">
                      Online Consultation: {doc.online_fee_egp} EGP
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleStartBooking(doc, 'online', 'Online Video Consultation')}
                    className="min-h-[42px] px-4 py-2 rounded-xl bg-[#064E3B] hover:bg-[#022C22] text-white text-xs font-medium inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <Video className="w-4 h-4" />
                    Book Online
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* CUSTOMER SUPPORT */}
        {section === 'support' && (
          <section className="max-w-2xl mx-auto bg-white border border-[#064E3B]/12 rounded-3xl p-7 sm:p-9 space-y-6 shadow-sm">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#9A7B3E]">
                Customer Care Desk
              </p>
              <h2 className="text-2xl font-semibold text-[#0F172A] mt-1">
                Veterinary Customer Support
              </h2>
              <p className="text-sm text-[#0F172A]/70 mt-1">
                Need help with an appointment, pet medical history, or doctor verification? Send an inquiry directly to our platform administrators.
              </p>
            </div>

            {supportSent ? (
              <div className="p-6 rounded-2xl bg-[#064E3B]/8 border border-[#064E3B]/20 text-center space-y-3">
                <CheckCircle2 className="w-8 h-8 text-[#064E3B] mx-auto" />
                <h3 className="font-semibold text-[#0F172A]">Support Inquiry Received</h3>
                <p className="text-xs text-[#0F172A]/75">
                  Your support ticket has been logged and assigned to the Veridian customer care team.
                </p>
                <button
                  type="button"
                  onClick={() => setSupportSent(false)}
                  className="text-xs font-medium text-[#064E3B] underline cursor-pointer"
                >
                  Submit Another Request
                </button>
              </div>
            ) : (
              <form onSubmit={handleSupportSubmit} className="space-y-4">
                {supportError && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">
                    {supportError}
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#0F172A]/75 mb-1">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={supportName}
                      onChange={(e) => setSupportName(e.target.value)}
                      className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#FAF7F2] border border-[#064E3B]/15 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#0F172A]/75 mb-1">
                      Email Address
                    </label>
                    <input
                      type="email"
                      required
                      value={supportEmail}
                      onChange={(e) => setSupportEmail(e.target.value)}
                      className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#FAF7F2] border border-[#064E3B]/15 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#0F172A]/75 mb-1">
                    Subject
                  </label>
                  <input
                    type="text"
                    required
                    value={supportSubject}
                    onChange={(e) => setSupportSubject(e.target.value)}
                    placeholder="Appointment, Medical Records, or Verification Inquiry"
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#FAF7F2] border border-[#064E3B]/15 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#0F172A]/75 mb-1">
                    Message
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={supportMessage}
                    onChange={(e) => setSupportMessage(e.target.value)}
                    placeholder="Provide details so our support team can assist promptly..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#064E3B]/15 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={sendingSupport}
                  className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#064E3B] hover:bg-[#022C22] text-white text-sm font-medium cursor-pointer"
                >
                  {sendingSupport ? 'Submitting Ticket...' : 'Submit Support Inquiry'}
                </button>
              </form>
            )}
          </section>
        )}
      </main>

      {/* LUXURY FOOTER */}
      <footer className="bg-[#022C22] text-white/80 border-t border-[#C6A463]/25 mt-12">
        <div className="max-w-[1260px] mx-auto px-4 sm:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs">
          <div>
            <span className="font-semibold text-white tracking-wide">
              VERIDIAN VETERINARY HEALTHCARE
            </span>{' '}
            · Engineered by NEXAURA
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <span>
              Doctor Plan: {settings.monthly_subscription_egp} EGP/mo · Platform Fee:{' '}
              {settings.booking_commission_egp} EGP/booking
            </span>
            <button
              type="button"
              onClick={onBackToNexaura}
              className="text-[#E5C98B] hover:underline cursor-pointer"
            >
              Return to NEXAURA
            </button>
          </div>
        </div>
      </footer>

      {/* DOCTOR PROFILE DETAIL MODAL */}
      {profileDoctor && (
        <div
          className="fixed inset-0 z-50 bg-[#022C22]/75 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-[#FAF7F2] border border-[#C6A463]/35 rounded-2xl max-w-xl w-full overflow-hidden shadow-2xl">
            <div className="bg-[#064E3B] px-6 py-4 text-white flex items-center justify-between">
              <span className="text-xs uppercase tracking-[0.14em] text-[#E5C98B] font-medium">
                Verified Veterinarian Profile
              </span>
              <button
                type="button"
                onClick={() => setProfileDoctor(null)}
                aria-label="Close profile"
                className="text-white/80 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-5">
              <div className="flex items-start gap-4">
                <div className="w-24 h-24 rounded-2xl overflow-hidden shrink-0 border border-[#C6A463]/40">
                  <ResilientImage
                    src={profileDoctor.avatar_url}
                    alt={profileDoctor.full_name}
                  />
                </div>
                <div>
                  <h3 className="text-xl font-semibold text-[#0F172A]">
                    {profileDoctor.full_name}
                  </h3>
                  <p className="text-xs text-[#064E3B] font-medium mt-0.5">
                    {profileDoctor.specialty}
                  </p>
                  <p className="text-xs text-[#0F172A]/65 mt-1">
                    {profileDoctor.clinic_name} · License {profileDoctor.license_number} ·{' '}
                    {profileDoctor.years_experience} years experience
                  </p>
                </div>
              </div>

              <p className="text-sm text-[#0F172A]/80 leading-relaxed">{profileDoctor.bio}</p>

              <div className="p-4 rounded-xl bg-white border border-[#064E3B]/10 space-y-2 text-xs">
                <div>
                  <strong className="text-[#0F172A]">Clinic Days:</strong>{' '}
                  {profileDoctor.availability.days.join(', ')}
                </div>
                <div>
                  <strong className="text-[#0F172A]">Available Hours:</strong>{' '}
                  {profileDoctor.availability.slots.join(' · ')}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => handleStartBooking(profileDoctor, 'clinic')}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#064E3B] hover:bg-[#022C22] text-white text-xs font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Calendar className="w-4 h-4" />
                  Book Clinic ({profileDoctor.consultation_fee_egp} EGP)
                </button>
                <button
                  type="button"
                  onClick={() => handleStartBooking(profileDoctor, 'online')}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl border border-[#064E3B]/25 bg-white hover:bg-[#064E3B]/5 text-[#064E3B] text-xs font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Video className="w-4 h-4" />
                  Book Online ({profileDoctor.online_fee_egp} EGP)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* AUTH MODAL */}
      {authModal.open && (
        <VetAuthModal
          initialMode={authModal.mode}
          initialRole={authModal.role}
          clinics={clinics}
          allowDoctorRegistration={settings.allow_new_doctor_registrations}
          onClose={() => setAuthModal((prev) => ({ ...prev, open: false }))}
          onAuthenticated={handleAuthenticated}
        />
      )}

      {/* BOOKING MODAL */}
      {bookingContext && (
        <VetBookingModal
          doctor={bookingContext.doctor}
          services={services}
          settings={settings}
          user={user}
          token={token}
          initialConsultationType={bookingContext.type}
          initialServiceName={bookingContext.serviceName}
          onClose={() => setBookingContext(null)}
          onRequireAuth={() =>
            setAuthModal({ open: true, mode: 'login', role: 'client' })
          }
          onBooked={() => {
            loadNotifications();
          }}
        />
      )}
    </div>
  );
}
