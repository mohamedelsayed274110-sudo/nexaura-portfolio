import { useCallback, useEffect, useState } from 'react';
import {
  Stethoscope,
  Calendar,
  Users,
  DollarSign,
  ShieldCheck,
  Upload,
  FileCheck2,
  CreditCard,
  Clock,
  CheckCircle2,
  XCircle,
  Plus,
  Trash2,
} from 'lucide-react';
import type {
  MedicationItem,
  VetAppointment,
  VetClinic,
  VetDoctor,
  VetPet,
  VetPlatformSettings,
  VetPrescription,
  VetTransaction,
} from '../../types/vet';
import { apiUrl } from '../../lib/api';

interface VetDoctorPortalProps {
  token: string;
  clinics: VetClinic[];
  onRefreshNotifications: () => void;
}

const WEEKDAYS = [
  'Saturday',
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
];
const ALL_TIME_SLOTS = [
  '09:00',
  '10:00',
  '11:00',
  '12:00',
  '13:00',
  '14:00',
  '15:00',
  '16:00',
  '17:00',
  '18:00',
  '19:00',
  '20:00',
];

export function VetDoctorPortal({
  token,
  clinics,
  onRefreshNotifications,
}: VetDoctorPortalProps) {
  const [tab, setTab] = useState<
    'overview' | 'appointments' | 'patients' | 'profile' | 'earnings'
  >('overview');
  const [doctor, setDoctor] = useState<VetDoctor | null>(null);
  const [settings, setSettings] = useState<VetPlatformSettings | null>(null);
  const [appointments, setAppointments] = useState<VetAppointment[]>([]);
  const [patients, setPatients] = useState<VetPet[]>([]);
  const [prescriptions, setPrescriptions] = useState<VetPrescription[]>([]);
  const [transactions, setTransactions] = useState<VetTransaction[]>([]);
  const [metrics, setMetrics] = useState({
    totalEarningsEgp: 0,
    totalCommissionPaidEgp: 0,
    completedCount: 0,
    pendingCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Profile Editor State
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [clinicId, setClinicId] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [bio, setBio] = useState('');
  const [yearsExp, setYearsExp] = useState('1');
  const [clinicFee, setClinicFee] = useState('250');
  const [onlineFee, setOnlineFee] = useState('250');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [selectedDays, setSelectedDays] = useState<string[]>([]);
  const [selectedSlots, setSelectedSlots] = useState<string[]>([]);
  const [savingProfile, setSavingProfile] = useState(false);

  // Certificate Preview State (loaded via authenticated Bearer fetch)
  const [certPreviewUrl, setCertPreviewUrl] = useState<string | null>(null);
  const [certIsPdf, setCertIsPdf] = useState(false);
  const [uploadingCert, setUploadingCert] = useState(false);

  // Clinical Actions Modal (Notes / Medical History / Prescription)
  const [activeNoteApptId, setActiveNoteApptId] = useState<number | null>(null);
  const [clinicalNoteDraft, setClinicalNoteDraft] = useState('');

  const [recordPet, setRecordPet] = useState<VetPet | null>(null);
  const [recordType, setRecordType] = useState<'history' | 'vaccination'>('history');
  const [recordTitle, setRecordTitle] = useState('');
  const [recordNotes, setRecordNotes] = useState('');
  const [vaccineName, setVaccineName] = useState('');
  const [vaccineNextDue, setVaccineNextDue] = useState('');

  const [rxPet, setRxPet] = useState<VetPet | null>(null);
  const [rxDiagnosis, setRxDiagnosis] = useState('');
  const [rxInstructions, setRxInstructions] = useState('');
  const [rxMeds, setRxMeds] = useState<MedicationItem[]>([
    { name: '', dosage: '', frequency: '', duration: '' },
  ]);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(apiUrl('/api/vet/doctor/dashboard'), {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'err', text: data.error || 'Could not load doctor dashboard.' });
        return;
      }
      const d: VetDoctor = data.doctor;
      setDoctor(d);
      setSettings(data.settings);
      setAppointments(data.appointments || []);
      setPatients(data.patients || []);
      setPrescriptions(data.prescriptions || []);
      setTransactions(data.transactions || []);
      setMetrics(
        data.metrics || {
          totalEarningsEgp: 0,
          totalCommissionPaidEgp: 0,
          completedCount: 0,
          pendingCount: 0,
        },
      );

      setFullName(d.full_name);
      setPhone(d.phone);
      setClinicId(d.clinic_id ? String(d.clinic_id) : '');
      setSpecialty(d.specialty);
      setBio(d.bio);
      setYearsExp(String(d.years_experience));
      setClinicFee(String(d.consultation_fee_egp));
      setOnlineFee(String(d.online_fee_egp));
      setAvatarUrl(d.avatar_url);
      setSelectedDays(d.availability?.days || []);
      setSelectedSlots(d.availability?.slots || []);
      onRefreshNotifications();
    } catch {
      setFeedback({ type: 'err', text: 'Network error loading doctor portal.' });
    } finally {
      setLoading(false);
    }
  }, [token, onRefreshNotifications]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleUploadCertificate = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCert(true);
    setFeedback(null);
    try {
      const form = new FormData();
      form.append('certificate', file);
      const res = await fetch(apiUrl('/api/vet/doctor/certificate'), {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: form,
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'err', text: data.error || 'Certificate upload failed.' });
        return;
      }
      setFeedback({
        type: 'ok',
        text: 'Veterinary license certificate uploaded securely to private storage for Founder verification.',
      });
      loadDashboard();
    } catch {
      setFeedback({ type: 'err', text: 'Failed to upload certificate file.' });
    } finally {
      setUploadingCert(false);
    }
  };

  const handleViewMyCertificate = async (filename: string) => {
    try {
      const res = await fetch(apiUrl(`/api/vet/files/${encodeURIComponent(filename)}`), {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        setFeedback({ type: 'err', text: 'Unable to retrieve stored certificate.' });
        return;
      }
      const blob = await res.blob();
      if (certPreviewUrl) URL.revokeObjectURL(certPreviewUrl);
      setCertIsPdf(filename.toLowerCase().endsWith('.pdf'));
      setCertPreviewUrl(URL.createObjectURL(blob));
    } catch {
      setFeedback({ type: 'err', text: 'Error loading private certificate.' });
    }
  };

  const handleRequestSubscription = async () => {
    setFeedback(null);
    try {
      const res = await fetch(apiUrl('/api/vet/doctor/subscription/request'), {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'err', text: data.error || 'Could not request subscription invoice.' });
        return;
      }
      setFeedback({
        type: 'ok',
        text: data.paymentGatewayConfigured
          ? `Subscription invoice #${data.transactionId} (${data.amount_egp} EGP) generated.`
          : `Monthly subscription invoice #${data.transactionId} (${data.amount_egp} EGP) recorded as Pending Settlement. Automatic card processing requires payment gateway configuration; Platform Founder can verify settlement.`,
      });
      loadDashboard();
    } catch {
      setFeedback({ type: 'err', text: 'Error submitting subscription request.' });
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setFeedback(null);
    try {
      const res = await fetch(apiUrl('/api/vet/doctor/profile'), {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          full_name: fullName,
          phone,
          clinic_id: clinicId ? Number(clinicId) : null,
          specialty,
          bio,
          years_experience: Number(yearsExp || 0),
          consultation_fee_egp: Number(clinicFee || 250),
          online_fee_egp: Number(onlineFee || 250),
          avatar_url: avatarUrl,
          days: selectedDays,
          slots: selectedSlots,
        }),
      });
      if (!res.ok) {
        const d = await res.json();
        setFeedback({ type: 'err', text: d.error || 'Could not update profile.' });
        return;
      }
      setFeedback({ type: 'ok', text: 'Practice profile and schedule updated.' });
      loadDashboard();
    } catch {
      setFeedback({ type: 'err', text: 'Network error saving profile.' });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleUploadAvatar = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const form = new FormData();
    form.append('image', file);
    const res = await fetch(apiUrl('/api/vet/upload-photo'), {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: form,
    });
    const data = await res.json();
    if (res.ok && data.url) setAvatarUrl(data.url);
  };

  const handleAppointmentTransition = async (
    id: number,
    status: 'confirmed' | 'completed' | 'rejected',
    notes = '',
  ) => {
    setFeedback(null);
    try {
      const res = await fetch(apiUrl(`/api/vet/doctor/appointments/${id}`), {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status, doctor_notes: notes }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'err', text: data.error || 'Could not update appointment.' });
        return;
      }
      setActiveNoteApptId(null);
      setClinicalNoteDraft('');
      setFeedback({ type: 'ok', text: `Appointment #${id} marked as ${status}.` });
      loadDashboard();
    } catch {
      setFeedback({ type: 'err', text: 'Error updating appointment.' });
    }
  };

  const handleSubmitMedicalRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recordPet) return;
    setFeedback(null);
    try {
      const res = await fetch(apiUrl(`/api/vet/doctor/pets/${recordPet.id}/records`), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(
          recordType === 'vaccination'
            ? {
                record_type: 'vaccination',
                vaccine: vaccineName,
                next_due: vaccineNextDue,
                notes: recordNotes,
              }
            : {
                record_type: 'history',
                title: recordTitle,
                notes: recordNotes,
              },
        ),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'err', text: data.error || 'Failed to save clinical record.' });
        return;
      }
      setRecordPet(null);
      setRecordTitle('');
      setRecordNotes('');
      setVaccineName('');
      setVaccineNextDue('');
      setFeedback({ type: 'ok', text: `Medical record updated for ${recordPet.name}.` });
      loadDashboard();
    } catch {
      setFeedback({ type: 'err', text: 'Network error saving clinical record.' });
    }
  };

  const handleIssuePrescription = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rxPet) return;
    setFeedback(null);
    try {
      const res = await fetch(apiUrl('/api/vet/doctor/prescriptions'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          pet_id: rxPet.id,
          diagnosis: rxDiagnosis,
          medications: rxMeds,
          instructions: rxInstructions,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'err', text: data.error || 'Could not issue prescription.' });
        return;
      }
      setRxPet(null);
      setRxDiagnosis('');
      setRxInstructions('');
      setRxMeds([{ name: '', dosage: '', frequency: '', duration: '' }]);
      setFeedback({ type: 'ok', text: `Digital prescription issued for ${rxPet.name}.` });
      loadDashboard();
    } catch {
      setFeedback({ type: 'err', text: 'Network error issuing prescription.' });
    }
  };

  if (loading || !doctor) {
    return (
      <div className="p-10 bg-white rounded-2xl border border-[#064E3B]/10 text-center text-sm text-[#0F172A]/60">
        Loading veterinarian workbench...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Verification & Subscription Status Banner */}
      <div className="bg-gradient-to-r from-[#022C22] via-[#064E3B] to-[#065F46] rounded-2xl p-6 text-white border border-[#C6A463]/35 shadow-md flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <p className="text-[11px] uppercase tracking-[0.14em] text-[#E5C98B] font-medium">
            Veterinarian Clinical Portal · License {doctor.license_number}
          </p>
          <h2 className="text-2xl font-semibold">{doctor.full_name}</h2>
          <p className="text-xs text-white/80">
            {doctor.specialty} · {doctor.clinic_name} · Verification:{' '}
            <strong className="uppercase text-[#E5C98B]">{doctor.verification_status}</strong> ·
            Subscription:{' '}
            <strong className="uppercase text-[#E5C98B]">{doctor.subscription_status}</strong>
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <label className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-xs font-medium inline-flex items-center gap-2 cursor-pointer transition-colors">
            <Upload className="w-4 h-4 text-[#E5C98B]" />
            <span>
              {uploadingCert
                ? 'Uploading...'
                : doctor.certificate_file
                  ? 'Replace License Certificate'
                  : 'Upload License Certificate'}
            </span>
            <input
              type="file"
              accept="application/pdf,image/jpeg,image/png,image/webp"
              onChange={handleUploadCertificate}
              className="hidden"
            />
          </label>

          {doctor.subscription_status !== 'active' && (
            <button
              type="button"
              onClick={handleRequestSubscription}
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#C6A463] hover:bg-[#D4B475] text-[#022C22] text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <CreditCard className="w-4 h-4" />
              <span>
                Activate {settings?.monthly_subscription_egp ?? 500} EGP Monthly Subscription
              </span>
            </button>
          )}
        </div>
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
          { id: 'overview' as const, label: 'Practice Overview', Icon: Stethoscope },
          { id: 'appointments' as const, label: `Appointments (${appointments.length})`, Icon: Calendar },
          { id: 'patients' as const, label: `Assigned Pets (${patients.length})`, Icon: Users },
          { id: 'profile' as const, label: 'Profile & Availability', Icon: Clock },
          { id: 'earnings' as const, label: 'Earnings & Commissions', Icon: DollarSign },
        ].map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`min-h-[42px] px-4 py-2 rounded-xl text-xs sm:text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer ${
              tab === id
                ? 'bg-[#064E3B] text-white'
                : 'bg-white text-[#0F172A]/75 border border-[#064E3B]/10 hover:bg-[#064E3B]/5'
            }`}
          >
            <Icon className="w-4 h-4" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* TAB: OVERVIEW */}
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-[#064E3B]/12 rounded-2xl p-5">
              <p className="text-xs text-[#0F172A]/60">Pending Requests</p>
              <p className="text-2xl font-semibold tabular-nums text-[#0F172A] mt-1">
                {metrics.pendingCount}
              </p>
            </div>
            <div className="bg-white border border-[#064E3B]/12 rounded-2xl p-5">
              <p className="text-xs text-[#0F172A]/60">Completed Visits</p>
              <p className="text-2xl font-semibold tabular-nums text-[#064E3B] mt-1">
                {metrics.completedCount}
              </p>
            </div>
            <div className="bg-white border border-[#064E3B]/12 rounded-2xl p-5">
              <p className="text-xs text-[#0F172A]/60">Doctor Net Earnings</p>
              <p className="text-2xl font-semibold tabular-nums text-[#064E3B] mt-1">
                {metrics.totalEarningsEgp} EGP
              </p>
            </div>
            <div className="bg-white border border-[#064E3B]/12 rounded-2xl p-5">
              <p className="text-xs text-[#0F172A]/60">Platform Commissions</p>
              <p className="text-2xl font-semibold tabular-nums text-[#9A7B3E] mt-1">
                {metrics.totalCommissionPaidEgp} EGP
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-[#064E3B]/12 rounded-2xl p-6 space-y-3">
              <h3 className="text-base font-semibold text-[#0F172A] flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#064E3B]" />
                Credential & Public Visibility Checklist
              </h3>
              <ul className="space-y-2.5 text-sm">
                <li className="flex items-center justify-between py-1.5 border-b border-[#064E3B]/8">
                  <span className="text-[#0F172A]/75">License Certificate Uploaded</span>
                  {doctor.certificate_file ? (
                    <button
                      type="button"
                      onClick={() => handleViewMyCertificate(doctor.certificate_file)}
                      className="text-xs font-medium text-[#064E3B] underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <FileCheck2 className="w-3.5 h-3.5" />
                      Preview Document
                    </button>
                  ) : (
                    <span className="text-xs text-amber-700 font-medium">Required</span>
                  )}
                </li>
                <li className="flex items-center justify-between py-1.5 border-b border-[#064E3B]/8">
                  <span className="text-[#0F172A]/75">Founder Verification Status</span>
                  <span className="text-xs font-semibold uppercase text-[#064E3B]">
                    {doctor.verification_status}
                  </span>
                </li>
                <li className="flex items-center justify-between py-1.5">
                  <span className="text-[#0F172A]/75">
                    Monthly Subscription ({settings?.monthly_subscription_egp ?? 500} EGP)
                  </span>
                  <span className="text-xs font-semibold uppercase text-[#064E3B]">
                    {doctor.subscription_status}
                    {doctor.subscription_expires_at
                      ? ` (until ${doctor.subscription_expires_at.slice(0, 10)})`
                      : ''}
                  </span>
                </li>
              </ul>
              <p className="text-xs text-[#0F172A]/60 pt-1">
                Both <strong>Approved Verification</strong> and an <strong>Active Subscription</strong> are required for your profile to appear in public Find a Veterinarian search results.
              </p>
            </div>

            <div className="bg-white border border-[#064E3B]/12 rounded-2xl p-6 space-y-3">
              <h3 className="text-base font-semibold text-[#0F172A]">
                Recent Prescriptions Issued ({prescriptions.length})
              </h3>
              {prescriptions.length === 0 ? (
                <p className="text-xs text-[#0F172A]/60">
                  No digital prescriptions issued yet. Open Assigned Pets to issue one.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {prescriptions.slice(0, 4).map((rx) => (
                    <div
                      key={rx.id}
                      className="p-3 rounded-xl bg-[#FAF7F2] border border-[#064E3B]/10 text-xs flex justify-between gap-3"
                    >
                      <div>
                        <span className="font-semibold text-[#0F172A]">{rx.pet_name}</span> ·{' '}
                        {rx.diagnosis}
                      </div>
                      <span className="tabular-nums text-[#0F172A]/55">
                        {rx.created_at.slice(0, 10)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB: APPOINTMENTS */}
      {tab === 'appointments' && (
        <div className="space-y-4">
          {appointments.length === 0 ? (
            <div className="p-10 bg-white rounded-2xl border border-[#064E3B]/12 text-center text-sm text-[#0F172A]/60">
              No consultation requests assigned yet.
            </div>
          ) : (
            appointments.map((appt) => (
              <div
                key={appt.id}
                className="bg-white border border-[#064E3B]/12 rounded-2xl p-5 space-y-3 shadow-sm"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-semibold tabular-nums text-[#0F172A]/50">
                        #{appt.id}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-md font-medium capitalize ${
                          appt.status === 'completed'
                            ? 'bg-emerald-100 text-emerald-800'
                            : appt.status === 'confirmed'
                              ? 'bg-blue-100 text-blue-800'
                              : appt.status === 'pending'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-gray-100 text-gray-700'
                        }`}
                      >
                        {appt.status}
                      </span>
                      <span className="text-[#0F172A]/65 capitalize">
                        · {appt.consultation_type}
                      </span>
                    </div>
                    <h3 className="text-base font-semibold text-[#0F172A]">
                      {appt.pet_name} ({appt.pet_species}) · Owner: {appt.owner_name}
                    </h3>
                    <p className="text-xs text-[#0F172A]/70">
                      {appt.service_name} ·{' '}
                      <span className="tabular-nums font-medium">
                        {appt.appointment_date} at {appt.time_slot}
                      </span>
                    </p>
                    {appt.reason && (
                      <p className="text-xs text-[#0F172A]/75 pt-1">
                        Client Notes: {appt.reason}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                    <div className="text-left sm:text-right text-xs">
                      <div className="font-semibold tabular-nums text-[#064E3B]">
                        Net: {appt.doctor_earnings_egp} EGP
                      </div>
                      <div className="text-[#0F172A]/55 tabular-nums">
                        Gross {appt.fee_egp} − Comm {appt.commission_egp} EGP
                      </div>
                    </div>

                    {appt.status === 'pending' && (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleAppointmentTransition(appt.id, 'confirmed')}
                          className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#064E3B] text-white text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAppointmentTransition(appt.id, 'rejected')}
                          className="min-h-[40px] px-3.5 py-2 rounded-xl border border-red-200 text-red-700 text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Decline
                        </button>
                      </div>
                    )}

                    {appt.status === 'confirmed' && (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveNoteApptId(appt.id);
                          setClinicalNoteDraft(appt.doctor_notes || '');
                        }}
                        className="min-h-[40px] px-4 py-2 rounded-xl bg-[#064E3B] text-white text-xs font-medium cursor-pointer"
                      >
                        Complete Visit
                      </button>
                    )}
                  </div>
                </div>

                {activeNoteApptId === appt.id && (
                  <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#064E3B]/15 space-y-3">
                    <label className="block text-xs font-medium text-[#0F172A]">
                      Closing Consultation Notes (shared with Pet Owner)
                    </label>
                    <textarea
                      rows={2}
                      value={clinicalNoteDraft}
                      onChange={(e) => setClinicalNoteDraft(e.target.value)}
                      placeholder="Summarize physical findings, treatment recommendations, or follow-up date..."
                      className="w-full px-3 py-2 rounded-xl bg-white border border-[#064E3B]/15 text-xs"
                    />
                    <div className="flex gap-2 justify-end">
                      <button
                        type="button"
                        onClick={() => setActiveNoteApptId(null)}
                        className="min-h-[36px] px-3 rounded-lg border border-[#064E3B]/20 text-xs cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleAppointmentTransition(appt.id, 'completed', clinicalNoteDraft)
                        }
                        className="min-h-[36px] px-4 rounded-lg bg-[#064E3B] text-white text-xs font-medium cursor-pointer"
                      >
                        Mark Completed
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB: ASSIGNED PATIENTS */}
      {tab === 'patients' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {patients.length === 0 ? (
            <div className="lg:col-span-2 p-10 bg-white rounded-2xl border border-[#064E3B]/12 text-center text-sm text-[#0F172A]/60">
              Assigned pet patients will appear here once clients book appointments with you.
            </div>
          ) : (
            patients.map((pet) => (
              <div
                key={pet.id}
                className="bg-white border border-[#064E3B]/12 rounded-2xl p-5 space-y-4 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-semibold text-[#0F172A]">
                      {pet.name} ({pet.species})
                    </h3>
                    <p className="text-xs text-[#0F172A]/65">
                      Owner: {pet.owner_name} · Breed: {pet.breed || 'Mixed'} · Age:{' '}
                      {pet.dob_or_age || 'N/A'} · Weight: {pet.weight_kg || '—'} kg
                    </p>
                    <p className="text-xs text-[#0F172A]/75 mt-1">
                      Allergies: <strong>{pet.allergies || 'None reported'}</strong>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setRecordPet(pet);
                      setRecordType('history');
                    }}
                    className="min-h-[38px] px-3.5 py-2 rounded-xl border border-[#064E3B]/20 text-xs font-medium text-[#064E3B] hover:bg-[#064E3B]/5 cursor-pointer"
                  >
                    + Add Medical Note / Vaccine
                  </button>
                  <button
                    type="button"
                    onClick={() => setRxPet(pet)}
                    className="min-h-[38px] px-3.5 py-2 rounded-xl bg-[#064E3B] text-white text-xs font-medium cursor-pointer"
                  >
                    + Issue Prescription
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB: PROFILE & SCHEDULE */}
      {tab === 'profile' && (
        <form
          onSubmit={handleSaveProfile}
          className="bg-white border border-[#064E3B]/12 rounded-2xl p-6 space-y-5 shadow-sm"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#0F172A]/75 mb-1">
                Full Name
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full min-h-[42px] px-3.5 rounded-xl border border-[#064E3B]/15 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#0F172A]/75 mb-1">
                Phone Number
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full min-h-[42px] px-3.5 rounded-xl border border-[#064E3B]/15 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#0F172A]/75 mb-1">
                Affiliated Clinic
              </label>
              <select
                value={clinicId}
                onChange={(e) => setClinicId(e.target.value)}
                className="w-full min-h-[42px] px-3.5 rounded-xl border border-[#064E3B]/15 text-sm"
              >
                <option value="">Independent Practice</option>
                {clinics.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#0F172A]/75 mb-1">
                Specialty
              </label>
              <input
                type="text"
                value={specialty}
                onChange={(e) => setSpecialty(e.target.value)}
                className="w-full min-h-[42px] px-3.5 rounded-xl border border-[#064E3B]/15 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#0F172A]/75 mb-1">
                Years Experience
              </label>
              <input
                type="number"
                min={0}
                max={60}
                value={yearsExp}
                onChange={(e) => setYearsExp(e.target.value)}
                className="w-full min-h-[42px] px-3.5 rounded-xl border border-[#064E3B]/15 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#0F172A]/75 mb-1">
                In-Clinic Fee (EGP)
              </label>
              <input
                type="number"
                min={100}
                max={5000}
                value={clinicFee}
                onChange={(e) => setClinicFee(e.target.value)}
                className="w-full min-h-[42px] px-3.5 rounded-xl border border-[#064E3B]/15 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#0F172A]/75 mb-1">
                Online Consultation Fee (EGP)
              </label>
              <input
                type="number"
                min={100}
                max={5000}
                value={onlineFee}
                onChange={(e) => setOnlineFee(e.target.value)}
                className="w-full min-h-[42px] px-3.5 rounded-xl border border-[#064E3B]/15 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#0F172A]/75 mb-1">
                Profile Portrait
              </label>
              <label className="min-h-[42px] px-3.5 rounded-xl border border-[#064E3B]/20 text-xs font-medium text-[#064E3B] inline-flex items-center gap-2 cursor-pointer hover:bg-[#064E3B]/5 w-full justify-center">
                <Upload className="w-3.5 h-3.5" />
                <span>{avatarUrl ? 'Change Portrait Photo' : 'Upload Portrait Photo'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleUploadAvatar}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#0F172A]/75 mb-1">
              Professional Bio
            </label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#064E3B]/15 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#0F172A]/75 mb-2">
              Weekly Clinic Days
            </label>
            <div className="flex flex-wrap gap-2">
              {WEEKDAYS.map((day) => {
                const active = selectedDays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() =>
                      setSelectedDays((prev) =>
                        prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day],
                      )
                    }
                    className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                      active
                        ? 'bg-[#064E3B] text-white border-[#064E3B]'
                        : 'bg-[#FAF7F2] text-[#0F172A]/75 border-[#064E3B]/15'
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#0F172A]/75 mb-2">
              Available Time Slots
            </label>
            <div className="flex flex-wrap gap-2">
              {ALL_TIME_SLOTS.map((slot) => {
                const active = selectedSlots.includes(slot);
                return (
                  <button
                    key={slot}
                    type="button"
                    onClick={() =>
                      setSelectedSlots((prev) =>
                        prev.includes(slot) ? prev.filter((s) => s !== slot) : [...prev, slot],
                      )
                    }
                    className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium tabular-nums border cursor-pointer ${
                      active
                        ? 'bg-[#064E3B] text-white border-[#064E3B]'
                        : 'bg-[#FAF7F2] text-[#0F172A]/75 border-[#064E3B]/15'
                    }`}
                  >
                    {slot}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#064E3B] hover:bg-[#022C22] text-white text-sm font-medium cursor-pointer"
          >
            {savingProfile ? 'Saving Changes...' : 'Save Profile & Schedule'}
          </button>
        </form>
      )}

      {/* TAB: EARNINGS & COMMISSIONS */}
      {tab === 'earnings' && (
        <div className="bg-white border border-[#064E3B]/12 rounded-2xl overflow-hidden shadow-sm">
          {transactions.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#0F172A]/60">
              No financial transactions or subscription records yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAF7F2] border-b border-[#064E3B]/10 text-[#0F172A]/70 uppercase">
                  <tr>
                    <th className="px-5 py-3.5 font-semibold">ID</th>
                    <th className="px-5 py-3.5 font-semibold">Type</th>
                    <th className="px-5 py-3.5 font-semibold">Gross</th>
                    <th className="px-5 py-3.5 font-semibold">Commission</th>
                    <th className="px-5 py-3.5 font-semibold">Doctor Net</th>
                    <th className="px-5 py-3.5 font-semibold">Status</th>
                    <th className="px-5 py-3.5 font-semibold">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#064E3B]/8">
                  {transactions.map((t) => (
                    <tr key={t.id}>
                      <td className="px-5 py-3.5 tabular-nums">#{t.id}</td>
                      <td className="px-5 py-3.5 capitalize">{t.type.replace('_', ' ')}</td>
                      <td className="px-5 py-3.5 tabular-nums">{t.gross_amount_egp} EGP</td>
                      <td className="px-5 py-3.5 tabular-nums text-[#9A7B3E]">
                        {t.commission_egp} EGP
                      </td>
                      <td className="px-5 py-3.5 tabular-nums font-semibold text-[#064E3B]">
                        {t.doctor_net_egp} EGP
                      </td>
                      <td className="px-5 py-3.5 capitalize">{t.status}</td>
                      <td className="px-5 py-3.5 text-[#0F172A]/65">{t.reference_note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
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
              <span className="text-sm font-medium">Private License Certificate Preview</span>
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
                  title="Certificate Document"
                  className="w-full h-[65vh] rounded-lg border"
                />
              ) : (
                <img
                  src={certPreviewUrl}
                  alt="Veterinary Certificate"
                  className="max-h-[68vh] rounded-lg object-contain"
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* ADD MEDICAL RECORD MODAL */}
      {recordPet && (
        <div
          className="fixed inset-0 z-50 bg-[#022C22]/70 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-[#FAF7F2] rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl border border-[#C6A463]/30">
            <div className="bg-[#064E3B] px-6 py-4 text-white flex justify-between items-center">
              <h3 className="font-semibold">Update Record for {recordPet.name}</h3>
              <button
                type="button"
                onClick={() => setRecordPet(null)}
                className="text-xs cursor-pointer"
              >
                Close
              </button>
            </div>
            <form onSubmit={handleSubmitMedicalRecord} className="p-6 space-y-4">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setRecordType('history')}
                  className={`flex-1 min-h-[40px] rounded-xl text-xs font-medium cursor-pointer ${
                    recordType === 'history'
                      ? 'bg-[#064E3B] text-white'
                      : 'bg-white border border-[#064E3B]/15'
                  }`}
                >
                  Clinical Note
                </button>
                <button
                  type="button"
                  onClick={() => setRecordType('vaccination')}
                  className={`flex-1 min-h-[40px] rounded-xl text-xs font-medium cursor-pointer ${
                    recordType === 'vaccination'
                      ? 'bg-[#064E3B] text-white'
                      : 'bg-white border border-[#064E3B]/15'
                  }`}
                >
                  Vaccination Entry
                </button>
              </div>

              {recordType === 'vaccination' ? (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium mb-1">Vaccine Name</label>
                    <input
                      type="text"
                      required
                      value={vaccineName}
                      onChange={(e) => setVaccineName(e.target.value)}
                      placeholder="e.g. Rabies / DHPPi"
                      className="w-full min-h-[42px] px-3 rounded-xl bg-white border border-[#064E3B]/15 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Next Booster Due</label>
                    <input
                      type="date"
                      value={vaccineNextDue}
                      onChange={(e) => setVaccineNextDue(e.target.value)}
                      className="w-full min-h-[42px] px-3 rounded-xl bg-white border border-[#064E3B]/15 text-sm"
                    />
                  </div>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-medium mb-1">Clinical Entry Title</label>
                  <input
                    type="text"
                    required
                    value={recordTitle}
                    onChange={(e) => setRecordTitle(e.target.value)}
                    placeholder="e.g. Annual Dermatology Follow-Up"
                    className="w-full min-h-[42px] px-3 rounded-xl bg-white border border-[#064E3B]/15 text-sm"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium mb-1">Clinical Observations</label>
                <textarea
                  rows={3}
                  required={recordType === 'history'}
                  value={recordNotes}
                  onChange={(e) => setRecordNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#064E3B]/15 text-sm"
                />
              </div>

              <button
                type="submit"
                className="w-full min-h-[44px] rounded-xl bg-[#064E3B] text-white text-sm font-medium cursor-pointer"
              >
                Save Clinical Entry
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ISSUE PRESCRIPTION MODAL */}
      {rxPet && (
        <div
          className="fixed inset-0 z-50 bg-[#022C22]/70 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-[#FAF7F2] rounded-2xl max-w-xl w-full overflow-hidden shadow-2xl border border-[#C6A463]/30">
            <div className="bg-[#064E3B] px-6 py-4 text-white flex justify-between items-center">
              <h3 className="font-semibold">Issue Digital Prescription for {rxPet.name}</h3>
              <button type="button" onClick={() => setRxPet(null)} className="text-xs cursor-pointer">
                Close
              </button>
            </div>
            <form
              onSubmit={handleIssuePrescription}
              className="p-6 space-y-4 max-h-[75vh] overflow-y-auto"
            >
              <div>
                <label className="block text-xs font-medium mb-1">Diagnosis</label>
                <input
                  type="text"
                  required
                  value={rxDiagnosis}
                  onChange={(e) => setRxDiagnosis(e.target.value)}
                  placeholder="Primary clinical diagnosis"
                  className="w-full min-h-[42px] px-3 rounded-xl bg-white border border-[#064E3B]/15 text-sm"
                />
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium">Medications</label>
                  <button
                    type="button"
                    onClick={() =>
                      setRxMeds((prev) => [
                        ...prev,
                        { name: '', dosage: '', frequency: '', duration: '' },
                      ])
                    }
                    className="text-xs font-medium text-[#064E3B] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Medication
                  </button>
                </div>
                {rxMeds.map((med, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-1 sm:grid-cols-4 gap-2 p-3 rounded-xl bg-white border border-[#064E3B]/10"
                  >
                    <input
                      type="text"
                      required
                      placeholder="Medication"
                      value={med.name}
                      onChange={(e) =>
                        setRxMeds((prev) =>
                          prev.map((m, i) => (i === idx ? { ...m, name: e.target.value } : m)),
                        )
                      }
                      className="px-2.5 py-2 rounded-lg bg-[#FAF7F2] text-xs"
                    />
                    <input
                      type="text"
                      placeholder="Dosage"
                      value={med.dosage}
                      onChange={(e) =>
                        setRxMeds((prev) =>
                          prev.map((m, i) => (i === idx ? { ...m, dosage: e.target.value } : m)),
                        )
                      }
                      className="px-2.5 py-2 rounded-lg bg-[#FAF7F2] text-xs"
                    />
                    <input
                      type="text"
                      placeholder="Frequency"
                      value={med.frequency}
                      onChange={(e) =>
                        setRxMeds((prev) =>
                          prev.map((m, i) =>
                            i === idx ? { ...m, frequency: e.target.value } : m,
                          ),
                        )
                      }
                      className="px-2.5 py-2 rounded-lg bg-[#FAF7F2] text-xs"
                    />
                    <div className="flex gap-1">
                      <input
                        type="text"
                        placeholder="Duration"
                        value={med.duration}
                        onChange={(e) =>
                          setRxMeds((prev) =>
                            prev.map((m, i) =>
                              i === idx ? { ...m, duration: e.target.value } : m,
                            ),
                          )
                        }
                        className="w-full px-2.5 py-2 rounded-lg bg-[#FAF7F2] text-xs"
                      />
                      {rxMeds.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setRxMeds((prev) => prev.filter((_, i) => i !== idx))}
                          className="p-2 text-red-600 cursor-pointer"
                          aria-label="Remove medication row"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Care Instructions</label>
                <textarea
                  rows={2}
                  value={rxInstructions}
                  onChange={(e) => setRxInstructions(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#064E3B]/15 text-sm"
                />
              </div>

              <button
                type="submit"
                className="w-full min-h-[44px] rounded-xl bg-[#064E3B] text-white text-sm font-medium cursor-pointer"
              >
                Sign & Issue Prescription
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
