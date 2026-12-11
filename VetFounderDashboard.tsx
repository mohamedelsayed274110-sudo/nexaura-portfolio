import { useCallback, useEffect, useState } from 'react';
import {
  Shield,
  Users,
  Stethoscope,
  Calendar,
  CreditCard,
  Settings,
  LifeBuoy,
  CheckCircle2,
  FileText,
  TrendingUp,
  Info,
} from 'lucide-react';
import type {
  VetAppointment,
  VetDoctor,
  VetFounderOverview,
  VetPlatformSettings,
  VetSupportTicket,
  VetTransaction,
} from '../../types/vet';
import { apiUrl } from '../../lib/api';

interface FounderClientRow {
  id: number;
  email: string;
  full_name: string;
  phone: string;
  account_status: string;
  created_at: string;
  pet_count: number;
  appointment_count: number;
}

interface VetFounderDashboardProps {
  token: string;
  onPlatformUpdated: () => void;
}

export function VetFounderDashboard({
  token,
  onPlatformUpdated,
}: VetFounderDashboardProps) {
  const [tab, setTab] = useState<
    'overview' | 'doctors' | 'clients' | 'appointments' | 'transactions' | 'support' | 'settings'
  >('overview');
  const [overview, setOverview] = useState<VetFounderOverview | null>(null);
  const [doctors, setDoctors] = useState<VetDoctor[]>([]);
  const [clients, setClients] = useState<FounderClientRow[]>([]);
  const [appointments, setAppointments] = useState<VetAppointment[]>([]);
  const [transactions, setTransactions] = useState<VetTransaction[]>([]);
  const [tickets, setTickets] = useState<VetSupportTicket[]>([]);
  const [settings, setSettings] = useState<VetPlatformSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Settings Draft
  const [subFee, setSubFee] = useState('500');
  const [commFee, setCommFee] = useState('50');
  const [allowDocReg, setAllowDocReg] = useState(true);
  const [cancelWindow, setCancelWindow] = useState('12');

  // Certificate Preview (authenticated fetch)
  const [certPreviewUrl, setCertPreviewUrl] = useState<string | null>(null);
  const [certIsPdf, setCertIsPdf] = useState(false);

  const loadFounderData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(apiUrl('/api/vet/founder/overview'), {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'err', text: data.error || 'Could not load Founder metrics.' });
        return;
      }
      setOverview(data.overview);
      setDoctors(data.doctors || []);
      setClients(data.clients || []);
      setAppointments(data.appointments || []);
      setTransactions(data.transactions || []);
      setTickets(data.tickets || []);
      setSettings(data.settings);
      if (data.settings) {
        setSubFee(String(data.settings.monthly_subscription_egp));
        setCommFee(String(data.settings.booking_commission_egp));
        setAllowDocReg(Boolean(data.settings.allow_new_doctor_registrations));
        setCancelWindow(String(data.settings.cancellation_window_hours));
      }
    } catch {
      setFeedback({ type: 'err', text: 'Network error loading Founder analytics.' });
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadFounderData();
  }, [loadFounderData]);

  const handleDoctorStatus = async (
    doctorId: number,
    verificationStatus: 'approved' | 'rejected' | 'suspended' | 'pending',
  ) => {
    setFeedback(null);
    const res = await fetch(apiUrl(`/api/vet/founder/doctors/${doctorId}/status`), {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ verification_status: verificationStatus }),
    });
    if (res.ok) {
      setFeedback({
        type: 'ok',
        text: `Veterinarian #${doctorId} updated to ${verificationStatus}.`,
      });
      loadFounderData();
      onPlatformUpdated();
    }
  };

  const handleSubscriptionAction = async (doctorId: number, action: 'activate' | 'expire') => {
    setFeedback(null);
    const res = await fetch(apiUrl(`/api/vet/founder/subscriptions/${doctorId}/${action}`), {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      setFeedback({
        type: 'ok',
        text:
          action === 'activate'
            ? `30-day subscription activated for Doctor #${doctorId}.`
            : `Subscription expired for Doctor #${doctorId}.`,
      });
      loadFounderData();
      onPlatformUpdated();
    }
  };

  const handleViewDoctorCert = async (filename: string) => {
    const res = await fetch(apiUrl(`/api/vet/files/${encodeURIComponent(filename)}`), {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      setFeedback({ type: 'err', text: 'Could not open certificate document.' });
      return;
    }
    const blob = await res.blob();
    if (certPreviewUrl) URL.revokeObjectURL(certPreviewUrl);
    setCertIsPdf(filename.toLowerCase().endsWith('.pdf'));
    setCertPreviewUrl(URL.createObjectURL(blob));
  };

  const handleClientStatus = async (clientId: number, status: 'active' | 'suspended') => {
    const res = await fetch(apiUrl(`/api/vet/founder/clients/${clientId}/status`), {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ account_status: status }),
    });
    if (res.ok) {
      setFeedback({ type: 'ok', text: `Client #${clientId} status set to ${status}.` });
      loadFounderData();
    }
  };

  const handleTransactionStatus = async (
    txId: number,
    status: 'paid' | 'refunded' | 'failed',
  ) => {
    const res = await fetch(apiUrl(`/api/vet/founder/transactions/${txId}`), {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setFeedback({ type: 'ok', text: `Transaction #${txId} marked as ${status}.` });
      loadFounderData();
    }
  };

  const handleResolveTicket = async (id: number, status: 'open' | 'resolved') => {
    const res = await fetch(apiUrl(`/api/vet/founder/support/${id}`), {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ status }),
    });
    if (res.ok) loadFounderData();
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch(apiUrl('/api/vet/founder/settings'), {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        monthly_subscription_egp: Number(subFee || 500),
        booking_commission_egp: Number(commFee || 50),
        allow_new_doctor_registrations: allowDocReg,
        cancellation_window_hours: Number(cancelWindow || 12),
      }),
    });
    if (res.ok) {
      setFeedback({ type: 'ok', text: 'Platform governance & pricing rules updated.' });
      loadFounderData();
      onPlatformUpdated();
    }
  };

  if (loading || !overview) {
    return (
      <div className="p-10 bg-white rounded-2xl border border-[#064E3B]/10 text-center text-sm text-[#0F172A]/60">
        Loading Founder Control Center...
      </div>
    );
  }

  const maxStatusCount = Math.max(
    1,
    ...overview.appointmentsByStatus.map((s) => s.count),
  );
  const maxRevAmount = Math.max(
    1,
    ...overview.revenueBreakdown.map((r) => r.amount_egp),
  );

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-[#022C22] via-[#064E3B] to-[#065F46] rounded-2xl p-6 text-white border border-[#C6A463]/35 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.14em] text-[#E5C98B] font-medium">
            Founder & Super Admin Control Center
          </p>
          <h2 className="text-2xl font-semibold mt-0.5">
            Veridian Platform Governance
          </h2>
          <p className="text-xs text-white/75 mt-1">
            Subscription Rate: {settings?.monthly_subscription_egp ?? 500} EGP/mo · Booking Commission:{' '}
            {settings?.booking_commission_egp ?? 50} EGP/booking
          </p>
        </div>
        {!settings?.payment_gateway_configured && (
          <div className="px-3.5 py-2 rounded-xl bg-white/10 border border-[#C6A463]/40 text-[11px] text-[#FAF7F2] flex items-center gap-2 max-w-sm">
            <Info className="w-4 h-4 text-[#E5C98B] shrink-0" />
            <span>
              Gateway keys not configured — transactions remain Pending until manual Founder verification.
            </span>
          </div>
        )}
      </div>

      {feedback && (
        <div
          className={`p-4 rounded-xl border text-sm flex items-center justify-between ${
            feedback.type === 'ok'
              ? 'bg-[#064E3B]/8 border-[#064E3B]/20 text-[#064E3B]'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs underline ml-4 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#064E3B]/10 pb-3">
        {[
          { id: 'overview' as const, label: 'Executive Analytics', Icon: TrendingUp },
          { id: 'doctors' as const, label: `Doctors (${doctors.length})`, Icon: Stethoscope },
          { id: 'clients' as const, label: `Pet Owners (${clients.length})`, Icon: Users },
          { id: 'appointments' as const, label: `Bookings (${appointments.length})`, Icon: Calendar },
          { id: 'transactions' as const, label: `Transactions (${transactions.length})`, Icon: CreditCard },
          { id: 'support' as const, label: `Support (${tickets.filter((t) => t.status === 'open').length})`, Icon: LifeBuoy },
          { id: 'settings' as const, label: 'Platform Rules', Icon: Settings },
        ].map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              tab === id
                ? 'bg-[#064E3B] text-white'
                : 'bg-white text-[#0F172A]/75 border border-[#064E3B]/10 hover:bg-[#064E3B]/5'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* TAB: OVERVIEW */}
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-[#064E3B]/12 rounded-2xl p-5">
              <p className="text-xs text-[#0F172A]/60">Platform Revenue (Paid)</p>
              <p className="text-2xl font-semibold tabular-nums text-[#064E3B] mt-1">
                {overview.monthlyRevenueEgp} EGP
              </p>
              <p className="text-[11px] text-[#0F172A]/55 mt-1 tabular-nums">
                Commissions + Subs: {overview.platformCommissionsEgp} EGP
              </p>
            </div>
            <div className="bg-white border border-[#064E3B]/12 rounded-2xl p-5">
              <p className="text-xs text-[#0F172A]/60">Verified Doctors</p>
              <p className="text-2xl font-semibold tabular-nums text-[#0F172A] mt-1">
                {overview.totalVerifiedDoctors}
              </p>
              <p className="text-[11px] text-[#9A7B3E] mt-1 tabular-nums">
                {overview.pendingDoctorApplications} pending approval
              </p>
            </div>
            <div className="bg-white border border-[#064E3B]/12 rounded-2xl p-5">
              <p className="text-xs text-[#0F172A]/60">Active Subscriptions</p>
              <p className="text-2xl font-semibold tabular-nums text-[#064E3B] mt-1">
                {overview.activeSubscriptions}
              </p>
              <p className="text-[11px] text-[#0F172A]/55 mt-1 tabular-nums">
                {overview.expiredSubscriptions} inactive / expired
              </p>
            </div>
            <div className="bg-white border border-[#064E3B]/12 rounded-2xl p-5">
              <p className="text-xs text-[#0F172A]/60">Total Appointments</p>
              <p className="text-2xl font-semibold tabular-nums text-[#0F172A] mt-1">
                {overview.totalAppointments}
              </p>
              <p className="text-[11px] text-[#064E3B] mt-1 tabular-nums">
                {overview.completedAppointments} completed · {overview.totalClients} owners
              </p>
            </div>
          </div>

          {/* Data Visualizations */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-[#064E3B]/12 rounded-2xl p-6 space-y-4">
              <h3 className="text-sm font-semibold text-[#0F172A]">
                Revenue Breakdown (Verified Settlements)
              </h3>
              <div className="space-y-3">
                {overview.revenueBreakdown.map((item) => {
                  const pct = Math.round((item.amount_egp / maxRevAmount) * 100);
                  return (
                    <div key={item.label} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-[#0F172A]/75">{item.label}</span>
                        <span className="font-semibold tabular-nums text-[#064E3B]">
                          {item.amount_egp} EGP
                        </span>
                      </div>
                      <div className="h-2.5 rounded-full bg-[#FAF7F2] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#064E3B]"
                          style={{ width: `${Math.max(4, pct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-white border border-[#064E3B]/12 rounded-2xl p-6 space-y-4">
              <h3 className="text-sm font-semibold text-[#0F172A]">
                Appointment Status Distribution
              </h3>
              {overview.appointmentsByStatus.length === 0 ? (
                <p className="text-xs text-[#0F172A]/55">
                  Appointment distribution metrics will populate as pet owners book visits.
                </p>
              ) : (
                <div className="space-y-3">
                  {overview.appointmentsByStatus.map((row) => {
                    const pct = Math.round((row.count / maxStatusCount) * 100);
                    return (
                      <div key={row.status} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="capitalize text-[#0F172A]/75">{row.status}</span>
                          <span className="font-semibold tabular-nums">{row.count}</span>
                        </div>
                        <div className="h-2.5 rounded-full bg-[#FAF7F2] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#C6A463]"
                            style={{ width: `${Math.max(5, pct)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Activity Log */}
          <div className="bg-white border border-[#064E3B]/12 rounded-2xl p-6 space-y-3">
            <h3 className="text-sm font-semibold text-[#0F172A]">Recent Platform Audit Log</h3>
            {overview.recentActivities.length === 0 ? (
              <p className="text-xs text-[#0F172A]/55">No recorded activity events yet.</p>
            ) : (
              <div className="divide-y divide-[#064E3B]/8 text-xs">
                {overview.recentActivities.map((act) => (
                  <div key={act.id} className="py-2.5 flex flex-wrap justify-between gap-2">
                    <div>
                      <span className="font-semibold text-[#064E3B]">{act.action}</span> ·{' '}
                      <span className="text-[#0F172A]">{act.actor_name}</span>{' '}
                      <span className="text-[#0F172A]/55">({act.actor_role})</span>
                      {act.details && (
                        <span className="text-[#0F172A]/70"> — {act.details}</span>
                      )}
                    </div>
                    <span className="tabular-nums text-[#0F172A]/50">{act.created_at}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB: DOCTORS */}
      {tab === 'doctors' && (
        <div className="space-y-4">
          {doctors.map((doc) => (
            <div
              key={doc.id}
              className="bg-white border border-[#064E3B]/12 rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-sm"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-semibold tabular-nums text-[#0F172A]/50">
                    Doctor #{doc.id}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-[#FAF7F2] border border-[#064E3B]/15 font-medium capitalize">
                    Verification: {doc.verification_status}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-md font-medium capitalize ${
                      doc.subscription_status === 'active'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    Subscription: {doc.subscription_status}
                  </span>
                </div>
                <h3 className="text-base font-semibold text-[#0F172A]">
                  {doc.full_name} · License {doc.license_number}
                </h3>
                <p className="text-xs text-[#0F172A]/70">
                  {doc.specialty} · {doc.clinic_name} · {doc.email}
                </p>
                <p className="text-xs text-[#064E3B] tabular-nums">
                  Clinic Fee: {doc.consultation_fee_egp} EGP · Online Fee: {doc.online_fee_egp} EGP
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {doc.certificate_file && (
                  <button
                    type="button"
                    onClick={() => handleViewDoctorCert(doc.certificate_file)}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl border border-[#064E3B]/20 text-xs font-medium text-[#064E3B] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    View Certificate
                  </button>
                )}

                {doc.verification_status !== 'approved' && (
                  <button
                    type="button"
                    onClick={() => handleDoctorStatus(doc.id, 'approved')}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#064E3B] text-white text-xs font-medium cursor-pointer"
                  >
                    Approve
                  </button>
                )}
                {doc.verification_status !== 'rejected' && doc.verification_status === 'pending' && (
                  <button
                    type="button"
                    onClick={() => handleDoctorStatus(doc.id, 'rejected')}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl border border-red-200 text-red-700 text-xs font-medium cursor-pointer"
                  >
                    Reject
                  </button>
                )}
                {doc.verification_status !== 'suspended' ? (
                  <button
                    type="button"
                    onClick={() => handleDoctorStatus(doc.id, 'suspended')}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl border border-amber-300 text-amber-800 text-xs font-medium cursor-pointer"
                  >
                    Suspend
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleDoctorStatus(doc.id, 'approved')}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#064E3B] text-white text-xs font-medium cursor-pointer"
                  >
                    Reactivate
                  </button>
                )}

                {doc.subscription_status !== 'active' ? (
                  <button
                    type="button"
                    onClick={() => handleSubscriptionAction(doc.id, 'activate')}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#C6A463] text-[#022C22] text-xs font-semibold cursor-pointer"
                  >
                    Activate 500 EGP Sub
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleSubscriptionAction(doc.id, 'expire')}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl border border-gray-300 text-gray-700 text-xs font-medium cursor-pointer"
                  >
                    Expire Sub
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB: CLIENTS */}
      {tab === 'clients' && (
        <div className="bg-white border border-[#064E3B]/12 rounded-2xl overflow-hidden shadow-sm">
          {clients.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#0F172A]/60">
              No pet owners registered yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAF7F2] border-b border-[#064E3B]/10 text-[#0F172A]/70 uppercase">
                  <tr>
                    <th className="px-5 py-3.5 font-semibold">Owner</th>
                    <th className="px-5 py-3.5 font-semibold">Email & Phone</th>
                    <th className="px-5 py-3.5 font-semibold">Pets</th>
                    <th className="px-5 py-3.5 font-semibold">Bookings</th>
                    <th className="px-5 py-3.5 font-semibold">Status</th>
                    <th className="px-5 py-3.5 font-semibold">Control</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#064E3B]/8">
                  {clients.map((c) => (
                    <tr key={c.id}>
                      <td className="px-5 py-3.5 font-medium">{c.full_name}</td>
                      <td className="px-5 py-3.5 text-[#0F172A]/70">
                        {c.email} {c.phone ? `· ${c.phone}` : ''}
                      </td>
                      <td className="px-5 py-3.5 tabular-nums">{c.pet_count}</td>
                      <td className="px-5 py-3.5 tabular-nums">{c.appointment_count}</td>
                      <td className="px-5 py-3.5 capitalize">{c.account_status}</td>
                      <td className="px-5 py-3.5">
                        {c.account_status === 'active' ? (
                          <button
                            type="button"
                            onClick={() => handleClientStatus(c.id, 'suspended')}
                            className="text-red-700 hover:underline cursor-pointer"
                          >
                            Suspend
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleClientStatus(c.id, 'active')}
                            className="text-[#064E3B] hover:underline cursor-pointer"
                          >
                            Reactivate
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB: APPOINTMENTS */}
      {tab === 'appointments' && (
        <div className="bg-white border border-[#064E3B]/12 rounded-2xl overflow-hidden shadow-sm">
          {appointments.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#0F172A]/60">
              No platform appointments recorded yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAF7F2] border-b border-[#064E3B]/10 text-[#0F172A]/70 uppercase">
                  <tr>
                    <th className="px-5 py-3.5 font-semibold">ID</th>
                    <th className="px-5 py-3.5 font-semibold">Pet & Owner</th>
                    <th className="px-5 py-3.5 font-semibold">Veterinarian</th>
                    <th className="px-5 py-3.5 font-semibold">Schedule</th>
                    <th className="px-5 py-3.5 font-semibold">Fee / Comm / Net</th>
                    <th className="px-5 py-3.5 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#064E3B]/8">
                  {appointments.map((a) => (
                    <tr key={a.id}>
                      <td className="px-5 py-3.5 tabular-nums">#{a.id}</td>
                      <td className="px-5 py-3.5">
                        {a.pet_name} · {a.owner_name}
                      </td>
                      <td className="px-5 py-3.5">{a.doctor_name}</td>
                      <td className="px-5 py-3.5 tabular-nums">
                        {a.appointment_date} {a.time_slot}
                      </td>
                      <td className="px-5 py-3.5 tabular-nums">
                        {a.fee_egp} / {a.commission_egp} / {a.doctor_earnings_egp} EGP
                      </td>
                      <td className="px-5 py-3.5 capitalize">{a.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB: TRANSACTIONS */}
      {tab === 'transactions' && (
        <div className="bg-white border border-[#064E3B]/12 rounded-2xl overflow-hidden shadow-sm">
          {transactions.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#0F172A]/60">
              No financial ledger records yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAF7F2] border-b border-[#064E3B]/10 text-[#0F172A]/70 uppercase">
                  <tr>
                    <th className="px-5 py-3.5 font-semibold">Ref</th>
                    <th className="px-5 py-3.5 font-semibold">Type</th>
                    <th className="px-5 py-3.5 font-semibold">Party</th>
                    <th className="px-5 py-3.5 font-semibold">Gross / Comm / Net</th>
                    <th className="px-5 py-3.5 font-semibold">Status</th>
                    <th className="px-5 py-3.5 font-semibold">Settlement</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#064E3B]/8">
                  {transactions.map((t) => (
                    <tr key={t.id}>
                      <td className="px-5 py-3.5 tabular-nums">#{t.id}</td>
                      <td className="px-5 py-3.5 capitalize">{t.type.replace('_', ' ')}</td>
                      <td className="px-5 py-3.5">
                        {t.user_name || t.doctor_name || 'Platform'}
                      </td>
                      <td className="px-5 py-3.5 tabular-nums">
                        {t.gross_amount_egp} / {t.commission_egp} / {t.doctor_net_egp} EGP
                      </td>
                      <td className="px-5 py-3.5 capitalize font-medium">{t.status}</td>
                      <td className="px-5 py-3.5 flex gap-2">
                        {t.status === 'pending' && (
                          <button
                            type="button"
                            onClick={() => handleTransactionStatus(t.id, 'paid')}
                            className="text-[#064E3B] font-medium hover:underline cursor-pointer"
                          >
                            Mark Paid
                          </button>
                        )}
                        {['paid', 'completed'].includes(t.status) && (
                          <button
                            type="button"
                            onClick={() => handleTransactionStatus(t.id, 'refunded')}
                            className="text-amber-800 hover:underline cursor-pointer"
                          >
                            Refund
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB: SUPPORT TICKETS */}
      {tab === 'support' && (
        <div className="space-y-3">
          {tickets.length === 0 ? (
            <div className="p-10 bg-white rounded-2xl border border-[#064E3B]/12 text-center text-sm text-[#0F172A]/60">
              No customer support inquiries submitted yet.
            </div>
          ) : (
            tickets.map((tk) => (
              <div
                key={tk.id}
                className="bg-white border border-[#064E3B]/12 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-semibold text-[#0F172A]">{tk.subject}</span>
                    <span
                      className={`px-2 py-0.5 rounded-md capitalize font-medium ${
                        tk.status === 'resolved'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {tk.status}
                    </span>
                  </div>
                  <p className="text-xs text-[#0F172A]/75">{tk.message}</p>
                  <p className="text-[11px] text-[#0F172A]/55">
                    From {tk.name} ({tk.email}) · {tk.created_at}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    handleResolveTicket(tk.id, tk.status === 'open' ? 'resolved' : 'open')
                  }
                  className="min-h-[38px] px-4 py-2 rounded-xl border border-[#064E3B]/20 text-xs font-medium text-[#064E3B] shrink-0 cursor-pointer"
                >
                  {tk.status === 'open' ? 'Mark Resolved' : 'Reopen'}
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB: SETTINGS */}
      {tab === 'settings' && (
        <form
          onSubmit={handleSaveSettings}
          className="bg-white border border-[#064E3B]/12 rounded-2xl p-6 space-y-5 max-w-2xl shadow-sm"
        >
          <h3 className="text-base font-semibold text-[#0F172A] flex items-center gap-2">
            <Shield className="w-4 h-4 text-[#064E3B]" />
            Subscription, Commission & Registration Controls
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#0F172A]/75 mb-1">
                Monthly Doctor Sub (EGP)
              </label>
              <input
                type="number"
                min={50}
                value={subFee}
                onChange={(e) => setSubFee(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#064E3B]/15 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#0F172A]/75 mb-1">
                Booking Commission (EGP)
              </label>
              <input
                type="number"
                min={0}
                value={commFee}
                onChange={(e) => setCommFee(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#064E3B]/15 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#0F172A]/75 mb-1">
                Cancellation Window (hrs)
              </label>
              <input
                type="number"
                min={1}
                max={168}
                value={cancelWindow}
                onChange={(e) => setCancelWindow(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#064E3B]/15 text-sm tabular-nums"
              />
            </div>
          </div>

          <label className="flex items-center gap-3 text-sm text-[#0F172A] cursor-pointer">
            <input
              type="checkbox"
              checked={allowDocReg}
              onChange={(e) => setAllowDocReg(e.target.checked)}
              className="w-4 h-4 accent-[#064E3B]"
            />
            Allow new Veterinarian professional registrations
          </label>

          <button
            type="submit"
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#064E3B] hover:bg-[#022C22] text-white text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            Save Platform Settings
          </button>
        </form>
      )}

      {/* PRIVATE CERTIFICATE PREVIEW MODAL */}
      {certPreviewUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl max-w-3xl w-full overflow-hidden shadow-2xl">
            <div className="px-5 py-3 bg-[#064E3B] text-white flex justify-between items-center">
              <span className="text-sm font-medium">Veterinarian Credential Verification</span>
              <button
                type="button"
                onClick={() => {
                  URL.revokeObjectURL(certPreviewUrl);
                  setCertPreviewUrl(null);
                }}
                className="text-xs underline cursor-pointer"
              >
                Close
              </button>
            </div>
            <div className="p-4 max-h-[75vh] overflow-auto flex justify-center bg-[#FAF7F2]">
              {certIsPdf ? (
                <iframe
                  src={certPreviewUrl}
                  title="Veterinarian License Certificate"
                  className="w-full h-[65vh] rounded-lg border"
                />
              ) : (
                <img
                  src={certPreviewUrl}
                  alt="Veterinarian License Certificate"
                  className="max-h-[68vh] rounded-lg object-contain"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
