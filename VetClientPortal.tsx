import { useCallback, useEffect, useState } from 'react';
import {
  PawPrint,
  Calendar,
  FileText,
  CreditCard,
  Plus,
  Edit3,
  Upload,
  CheckCircle2,
  XCircle,
  Clock,
  Syringe,
  Stethoscope,
} from 'lucide-react';
import type {
  VetAppointment,
  VetNotification,
  VetPet,
  VetPrescription,
  VetTransaction,
  VetUser,
} from '../../types/vet';
import { apiUrl } from '../../lib/api';
import { ResilientImage } from '../ResilientImage';

interface VetClientPortalProps {
  token: string;
  user: VetUser;
  notifications: VetNotification[];
  onBookNew: () => void;
  onRefreshNotifications: () => void;
}

export function VetClientPortal({
  token,
  user,
  notifications,
  onBookNew,
  onRefreshNotifications,
}: VetClientPortalProps) {
  const [activeTab, setActiveTab] = useState<
    'pets' | 'appointments' | 'prescriptions' | 'billing'
  >('pets');
  const [pets, setPets] = useState<VetPet[]>([]);
  const [appointments, setAppointments] = useState<VetAppointment[]>([]);
  const [prescriptions, setPrescriptions] = useState<VetPrescription[]>([]);
  const [transactions, setTransactions] = useState<VetTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Add / Edit Pet Modal State
  const [editingPet, setEditingPet] = useState<VetPet | null>(null);
  const [showPetForm, setShowPetForm] = useState(false);
  const [petName, setPetName] = useState('');
  const [petSpecies, setPetSpecies] = useState('Dog');
  const [petBreed, setPetBreed] = useState('');
  const [petAge, setPetAge] = useState('');
  const [petGender, setPetGender] = useState('Male');
  const [petWeight, setPetWeight] = useState('8');
  const [petAllergies, setPetAllergies] = useState('None reported');
  const [petPhotoUrl, setPetPhotoUrl] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [savingPet, setSavingPet] = useState(false);

  // Reschedule State
  const [rescheduleTarget, setRescheduleTarget] = useState<VetAppointment | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleSlot, setRescheduleSlot] = useState('11:00');
  const [confirmCancelId, setConfirmCancelId] = useState<number | null>(null);

  const loadClientData = useCallback(async () => {
    setLoading(true);
    try {
      const [petsRes, apptsRes] = await Promise.all([
        fetch(apiUrl('/api/vet/client/pets'), {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(apiUrl('/api/vet/client/appointments'), {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);
      if (petsRes.ok) {
        const pData = await petsRes.json();
        setPets(pData.pets || []);
      }
      if (apptsRes.ok) {
        const aData = await apptsRes.json();
        setAppointments(aData.appointments || []);
        setPrescriptions(aData.prescriptions || []);
        setTransactions(aData.transactions || []);
      }
      onRefreshNotifications();
    } catch {
      setFeedback({ type: 'err', text: 'Failed to sync your pet care portal.' });
    } finally {
      setLoading(false);
    }
  }, [token, onRefreshNotifications]);

  useEffect(() => {
    loadClientData();
  }, [loadClientData]);

  const openCreatePet = () => {
    setEditingPet(null);
    setPetName('');
    setPetSpecies('Dog');
    setPetBreed('');
    setPetAge('');
    setPetGender('Male');
    setPetWeight('8');
    setPetAllergies('None reported');
    setPetPhotoUrl('/src/assets/images/egyptian_vet_wellness_1796869452319.jpg');
    setShowPetForm(true);
  };

  const openEditPet = (pet: VetPet) => {
    setEditingPet(pet);
    setPetName(pet.name);
    setPetSpecies(pet.species);
    setPetBreed(pet.breed);
    setPetAge(pet.dob_or_age);
    setPetGender(pet.gender || 'Male');
    setPetWeight(String(pet.weight_kg || ''));
    setPetAllergies(pet.allergies || 'None reported');
    setPetPhotoUrl(pet.photo_url);
    setShowPetForm(true);
  };

  const handleUploadPetPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    try {
      const form = new FormData();
      form.append('image', file);
      const res = await fetch(apiUrl('/api/vet/upload-photo'), {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: form,
      });
      const data = await res.json();
      if (res.ok && data.url) {
        setPetPhotoUrl(data.url);
      } else {
        setFeedback({ type: 'err', text: data.error || 'Image upload failed.' });
      }
    } catch {
      setFeedback({ type: 'err', text: 'Error uploading pet image.' });
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSavePet = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPet(true);
    setFeedback(null);
    try {
      const url = editingPet
        ? apiUrl(`/api/vet/client/pets/${editingPet.id}`)
        : apiUrl('/api/vet/client/pets');
      const res = await fetch(url, {
        method: editingPet ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: petName,
          species: petSpecies,
          breed: petBreed,
          dob_or_age: petAge,
          gender: petGender,
          weight_kg: Number(petWeight || 0),
          allergies: petAllergies,
          photo_url: petPhotoUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'err', text: data.error || 'Could not save pet profile.' });
        return;
      }
      setShowPetForm(false);
      setFeedback({
        type: 'ok',
        text: editingPet ? `${petName}'s record updated.` : `${petName} added to your pet family.`,
      });
      loadClientData();
    } catch {
      setFeedback({ type: 'err', text: 'Network error saving pet profile.' });
    } finally {
      setSavingPet(false);
    }
  };

  const handleCancelAppointment = async (id: number) => {
    setFeedback(null);
    try {
      const res = await fetch(apiUrl(`/api/vet/client/appointments/${id}/cancel`), {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'err', text: data.error || 'Could not cancel appointment.' });
        return;
      }
      setConfirmCancelId(null);
      setFeedback({ type: 'ok', text: `Appointment #${id} cancelled.` });
      loadClientData();
    } catch {
      setFeedback({ type: 'err', text: 'Network error cancelling appointment.' });
    }
  };

  const handleRescheduleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rescheduleTarget) return;
    setFeedback(null);
    try {
      const res = await fetch(
        apiUrl(`/api/vet/client/appointments/${rescheduleTarget.id}/reschedule`),
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            appointment_date: rescheduleDate,
            time_slot: rescheduleSlot,
          }),
        },
      );
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'err', text: data.error || 'Could not reschedule appointment.' });
        return;
      }
      setRescheduleTarget(null);
      setFeedback({ type: 'ok', text: 'Appointment rescheduled and awaiting doctor confirmation.' });
      loadClientData();
    } catch {
      setFeedback({ type: 'err', text: 'Network error rescheduling appointment.' });
    }
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  return (
    <div className="space-y-6">
      {/* Header Summary */}
      <div className="bg-white border border-[#064E3B]/12 rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.12em] text-[#9A7B3E]">
            Pet Owner Care Portal
          </p>
          <h2 className="text-2xl font-semibold text-[#0F172A] mt-1">
            Welcome back, {user.full_name}
          </h2>
          <p className="text-sm text-[#0F172A]/65 mt-1">
            {pets.length} registered {pets.length === 1 ? 'pet' : 'pets'} ·{' '}
            {appointments.filter((a) => ['pending', 'confirmed'].includes(a.status)).length}{' '}
            active {appointments.filter((a) => ['pending', 'confirmed'].includes(a.status)).length === 1 ? 'appointment' : 'appointments'} ·{' '}
            {unreadCount} unread notifications
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={openCreatePet}
            className="min-h-[44px] px-4 py-2.5 rounded-xl border border-[#064E3B]/20 bg-[#FAF7F2] hover:bg-[#064E3B]/5 text-sm font-medium text-[#064E3B] inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Pet Profile
          </button>
          <button
            type="button"
            onClick={onBookNew}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#064E3B] hover:bg-[#022C22] text-white text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            <Calendar className="w-4 h-4" />
            Book Consultation
          </button>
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
          { id: 'pets' as const, label: `My Pets & Health Records (${pets.length})`, Icon: PawPrint },
          { id: 'appointments' as const, label: `Appointments (${appointments.length})`, Icon: Calendar },
          { id: 'prescriptions' as const, label: `Prescriptions (${prescriptions.length})`, Icon: FileText },
          { id: 'billing' as const, label: `Payments & History (${transactions.length})`, Icon: CreditCard },
        ].map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={`min-h-[42px] px-4 py-2 rounded-xl text-xs sm:text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer ${
              activeTab === id
                ? 'bg-[#064E3B] text-white'
                : 'bg-white text-[#0F172A]/75 border border-[#064E3B]/10 hover:bg-[#064E3B]/5'
            }`}
          >
            <Icon className="w-4 h-4" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {loading ? (
        <div className="p-10 bg-white rounded-2xl border border-[#064E3B]/10 text-center text-sm text-[#0F172A]/60">
          Loading veterinary records...
        </div>
      ) : (
        <>
          {/* TAB: PET HEALTH RECORDS */}
          {activeTab === 'pets' && (
            <div className="space-y-6">
              {pets.length === 0 ? (
                <div className="p-12 bg-white rounded-2xl border border-[#064E3B]/12 text-center space-y-3">
                  <PawPrint className="w-8 h-8 text-[#064E3B]/50 mx-auto" />
                  <h3 className="text-lg font-semibold text-[#0F172A]">
                    No Pet Profiles Yet
                  </h3>
                  <p className="text-sm text-[#0F172A]/65 max-w-md mx-auto">
                    Create a dedicated digital health profile for your dog, cat, or companion animal to store vaccinations, allergies, clinical visits, and prescriptions.
                  </p>
                  <button
                    type="button"
                    onClick={openCreatePet}
                    className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#064E3B] text-white text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    Register Your First Pet
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {pets.map((pet) => (
                    <div
                      key={pet.id}
                      className="bg-white border border-[#064E3B]/12 rounded-2xl overflow-hidden shadow-sm flex flex-col"
                    >
                      <div className="p-5 flex items-start gap-4 border-b border-[#064E3B]/8">
                        <div className="w-20 h-20 rounded-xl overflow-hidden shrink-0 border border-[#C6A463]/30">
                          <ResilientImage
                            src={
                              pet.photo_url ||
                              '/src/assets/images/egyptian_vet_wellness_1796869452319.jpg'
                            }
                            alt={pet.name}
                            fallbackTitle={pet.name}
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h3 className="text-lg font-semibold text-[#0F172A]">
                                {pet.name}
                              </h3>
                              <p className="text-xs text-[#0F172A]/65 mt-0.5">
                                {pet.species}
                                {pet.breed ? ` · ${pet.breed}` : ''}
                                {pet.gender ? ` · ${pet.gender}` : ''}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => openEditPet(pet)}
                              className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[#064E3B]/15 text-xs font-medium text-[#064E3B] hover:bg-[#064E3B]/5 inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              Edit
                            </button>
                          </div>
                          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-[#0F172A]/75 tabular-nums">
                            <span>Age: {pet.dob_or_age || 'Not set'}</span>
                            <span>Weight: {pet.weight_kg ? `${pet.weight_kg} kg` : 'Not recorded'}</span>
                          </div>
                          <p className="mt-1.5 text-xs text-[#0F172A]/70">
                            <span className="font-medium text-[#0F172A]">Allergies:</span>{' '}
                            {pet.allergies || 'None reported'}
                          </p>
                        </div>
                      </div>

                      <div className="p-5 space-y-4 bg-[#FAF7F2]/60 flex-1">
                        {/* Vaccinations */}
                        <div>
                          <h4 className="text-xs font-semibold text-[#064E3B] uppercase tracking-wider flex items-center gap-1.5 mb-2">
                            <Syringe className="w-3.5 h-3.5" />
                            Vaccination Ledger ({pet.vaccinations.length})
                          </h4>
                          {pet.vaccinations.length === 0 ? (
                            <p className="text-xs text-[#0F172A]/55">
                              No vaccinations logged yet. Veterinarians update this after each visit.
                            </p>
                          ) : (
                            <div className="space-y-2">
                              {pet.vaccinations.map((v, idx) => (
                                <div
                                  key={idx}
                                  className="p-2.5 rounded-lg bg-white border border-[#064E3B]/10 text-xs flex justify-between gap-3"
                                >
                                  <div>
                                    <div className="font-medium text-[#0F172A]">{v.vaccine}</div>
                                    {v.notes && (
                                      <div className="text-[#0F172A]/60 mt-0.5">{v.notes}</div>
                                    )}
                                  </div>
                                  <div className="text-right tabular-nums text-[#0F172A]/65 shrink-0">
                                    <div>Given: {v.date}</div>
                                    {v.next_due && <div>Due: {v.next_due}</div>}
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Clinical History */}
                        <div>
                          <h4 className="text-xs font-semibold text-[#064E3B] uppercase tracking-wider flex items-center gap-1.5 mb-2">
                            <Stethoscope className="w-3.5 h-3.5" />
                            Medical History ({pet.medical_history.length})
                          </h4>
                          {pet.medical_history.length === 0 ? (
                            <p className="text-xs text-[#0F172A]/55">
                              No clinical consultation notes recorded yet.
                            </p>
                          ) : (
                            <div className="space-y-2">
                              {pet.medical_history.map((m, idx) => (
                                <div
                                  key={idx}
                                  className="p-2.5 rounded-lg bg-white border border-[#064E3B]/10 text-xs"
                                >
                                  <div className="flex justify-between gap-2 font-medium text-[#0F172A]">
                                    <span>{m.title}</span>
                                    <span className="tabular-nums text-[#0F172A]/60">{m.date}</span>
                                  </div>
                                  <p className="text-[#0F172A]/70 mt-1">{m.notes}</p>
                                  <p className="text-[11px] text-[#064E3B] mt-1">
                                    Recorded by {m.doctor_name}
                                  </p>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB: APPOINTMENTS */}
          {activeTab === 'appointments' && (
            <div className="space-y-4">
              {appointments.length === 0 ? (
                <div className="p-10 bg-white rounded-2xl border border-[#064E3B]/12 text-center space-y-3">
                  <Calendar className="w-8 h-8 text-[#064E3B]/50 mx-auto" />
                  <p className="text-sm text-[#0F172A]/65">
                    You have not booked any appointments yet.
                  </p>
                  <button
                    type="button"
                    onClick={onBookNew}
                    className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#064E3B] text-white text-sm font-medium cursor-pointer"
                  >
                    Schedule First Appointment
                  </button>
                </div>
              ) : (
                appointments.map((appt) => (
                  <div
                    key={appt.id}
                    className="bg-white border border-[#064E3B]/12 rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-sm"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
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
                          · {appt.consultation_type} Consultation
                        </span>
                      </div>
                      <h3 className="text-base font-semibold text-[#0F172A]">
                        {appt.service_name} for {appt.pet_name}
                      </h3>
                      <p className="text-xs text-[#0F172A]/70">
                        With {appt.doctor_name} ({appt.doctor_specialty}) ·{' '}
                        <span className="tabular-nums font-medium text-[#0F172A]">
                          {appt.appointment_date} at {appt.time_slot}
                        </span>
                      </p>
                      {appt.doctor_notes && (
                        <p className="text-xs text-[#064E3B] bg-[#064E3B]/5 px-3 py-2 rounded-lg mt-2">
                          Doctor Note: {appt.doctor_notes}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center gap-3 shrink-0">
                      <div className="text-left sm:text-right mr-2">
                        <div className="text-sm font-semibold tabular-nums text-[#0F172A]">
                          {appt.fee_egp} EGP
                        </div>
                        <div className="text-[11px] text-[#0F172A]/60 capitalize">
                          Payment: {appt.payment_status}
                        </div>
                      </div>

                      {['pending', 'confirmed'].includes(appt.status) && (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setRescheduleTarget(appt);
                              setRescheduleDate(appt.appointment_date);
                              setRescheduleSlot(appt.time_slot);
                            }}
                            className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[#064E3B]/20 text-xs font-medium text-[#064E3B] hover:bg-[#064E3B]/5 cursor-pointer"
                          >
                            Reschedule
                          </button>

                          {confirmCancelId === appt.id ? (
                            <button
                              type="button"
                              onClick={() => handleCancelAppointment(appt.id)}
                              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-red-600 text-white text-xs font-medium cursor-pointer"
                            >
                              Confirm Cancel
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmCancelId(appt.id)}
                              className="min-h-[40px] px-3.5 py-2 rounded-xl border border-red-200 text-xs font-medium text-red-700 hover:bg-red-50 cursor-pointer"
                            >
                              Cancel
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* TAB: PRESCRIPTIONS */}
          {activeTab === 'prescriptions' && (
            <div className="space-y-4">
              {prescriptions.length === 0 ? (
                <div className="p-10 bg-white rounded-2xl border border-[#064E3B]/12 text-center text-sm text-[#0F172A]/60">
                  No digital prescriptions have been issued for your pets yet.
                </div>
              ) : (
                prescriptions.map((rx) => (
                  <div
                    key={rx.id}
                    className="bg-white border border-[#C6A463]/30 rounded-2xl p-6 space-y-4 shadow-sm"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#064E3B]/10 pb-3">
                      <div>
                        <p className="text-[11px] uppercase tracking-wider text-[#9A7B3E] font-medium">
                          Digital Veterinary Prescription #{rx.id}
                        </p>
                        <h3 className="text-lg font-semibold text-[#0F172A] mt-0.5">
                          Patient: {rx.pet_name} · Diagnosis: {rx.diagnosis}
                        </h3>
                        <p className="text-xs text-[#0F172A]/65 mt-0.5">
                          Prescribed by {rx.doctor_name}
                        </p>
                      </div>
                      <span className="text-xs tabular-nums text-[#0F172A]/60">
                        {rx.created_at.slice(0, 10)}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {rx.medications.map((med, i) => (
                        <div
                          key={i}
                          className="p-3 rounded-xl bg-[#FAF7F2] border border-[#064E3B]/10 text-xs space-y-1"
                        >
                          <div className="font-semibold text-[#064E3B]">{med.name}</div>
                          <div className="text-[#0F172A]/75">
                            Dosage: {med.dosage || 'As directed'} · Frequency:{' '}
                            {med.frequency || 'Daily'}
                          </div>
                          {med.duration && (
                            <div className="text-[#0F172A]/60">Duration: {med.duration}</div>
                          )}
                        </div>
                      ))}
                    </div>

                    {rx.instructions && (
                      <p className="text-xs text-[#0F172A]/80 leading-relaxed">
                        <span className="font-semibold">Clinical Instructions:</span>{' '}
                        {rx.instructions}
                      </p>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {/* TAB: BILLING & TRANSACTIONS */}
          {activeTab === 'billing' && (
            <div className="bg-white border border-[#064E3B]/12 rounded-2xl overflow-hidden shadow-sm">
              {transactions.length === 0 ? (
                <div className="p-10 text-center text-sm text-[#0F172A]/60">
                  No billing transactions recorded yet.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#FAF7F2] border-b border-[#064E3B]/10 text-[#0F172A]/70 uppercase">
                      <tr>
                        <th className="px-5 py-3.5 font-semibold">Ref</th>
                        <th className="px-5 py-3.5 font-semibold">Description</th>
                        <th className="px-5 py-3.5 font-semibold">Doctor</th>
                        <th className="px-5 py-3.5 font-semibold">Amount</th>
                        <th className="px-5 py-3.5 font-semibold">Status</th>
                        <th className="px-5 py-3.5 font-semibold">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#064E3B]/8">
                      {transactions.map((tx) => (
                        <tr key={tx.id} className="hover:bg-[#FAF7F2]/50">
                          <td className="px-5 py-3.5 tabular-nums font-medium">#{tx.id}</td>
                          <td className="px-5 py-3.5 text-[#0F172A]">{tx.reference_note}</td>
                          <td className="px-5 py-3.5 text-[#0F172A]/75">
                            {tx.doctor_name || '—'}
                          </td>
                          <td className="px-5 py-3.5 tabular-nums font-semibold text-[#064E3B]">
                            {tx.gross_amount_egp} EGP
                          </td>
                          <td className="px-5 py-3.5">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-medium capitalize ${
                                tx.status === 'paid' || tx.status === 'completed'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : tx.status === 'pending'
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-gray-100 text-gray-700'
                              }`}
                            >
                              {tx.status === 'paid' || tx.status === 'completed' ? (
                                <CheckCircle2 className="w-3 h-3" />
                              ) : tx.status === 'pending' ? (
                                <Clock className="w-3 h-3" />
                              ) : (
                                <XCircle className="w-3 h-3" />
                              )}
                              {tx.status}
                            </span>
                          </td>
                          <td className="px-5 py-3.5 tabular-nums text-[#0F172A]/60">
                            {tx.created_at.slice(0, 10)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* ADD / EDIT PET MODAL */}
      {showPetForm && (
        <div
          className="fixed inset-0 z-50 bg-[#022C22]/70 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-[#FAF7F2] border border-[#C6A463]/35 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl">
            <div className="bg-[#064E3B] px-6 py-4 text-white flex items-center justify-between">
              <h3 className="text-lg font-semibold">
                {editingPet ? `Edit ${editingPet.name}` : 'Create Pet Health Profile'}
              </h3>
              <button
                type="button"
                onClick={() => setShowPetForm(false)}
                className="text-white/80 hover:text-white text-xs cursor-pointer"
              >
                Close
              </button>
            </div>
            <form onSubmit={handleSavePet} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#0F172A]/75 mb-1">
                    Pet Name
                  </label>
                  <input
                    type="text"
                    required
                    value={petName}
                    onChange={(e) => setPetName(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl bg-white border border-[#064E3B]/15 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#0F172A]/75 mb-1">
                    Species
                  </label>
                  <select
                    value={petSpecies}
                    onChange={(e) => setPetSpecies(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl bg-white border border-[#064E3B]/15 text-sm"
                  >
                    <option value="Dog">Dog</option>
                    <option value="Cat">Cat</option>
                    <option value="Bird">Bird</option>
                    <option value="Rabbit">Rabbit</option>
                    <option value="Exotic">Exotic</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#0F172A]/75 mb-1">
                    Breed
                  </label>
                  <input
                    type="text"
                    value={petBreed}
                    onChange={(e) => setPetBreed(e.target.value)}
                    placeholder="e.g. Golden Retriever"
                    className="w-full min-h-[42px] px-3 rounded-xl bg-white border border-[#064E3B]/15 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#0F172A]/75 mb-1">
                    Age or Date of Birth
                  </label>
                  <input
                    type="text"
                    value={petAge}
                    onChange={(e) => setPetAge(e.target.value)}
                    placeholder="e.g. 3 years"
                    className="w-full min-h-[42px] px-3 rounded-xl bg-white border border-[#064E3B]/15 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#0F172A]/75 mb-1">
                    Gender
                  </label>
                  <select
                    value={petGender}
                    onChange={(e) => setPetGender(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl bg-white border border-[#064E3B]/15 text-sm"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#0F172A]/75 mb-1">
                    Weight (kg)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={petWeight}
                    onChange={(e) => setPetWeight(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl bg-white border border-[#064E3B]/15 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#0F172A]/75 mb-1">
                  Known Allergies & Sensitivities
                </label>
                <input
                  type="text"
                  value={petAllergies}
                  onChange={(e) => setPetAllergies(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-white border border-[#064E3B]/15 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#0F172A]/75 mb-1">
                  Pet Photo
                </label>
                <div className="flex items-center gap-3">
                  <label className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[#064E3B]/20 bg-white text-xs font-medium text-[#064E3B] inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#064E3B]/5">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingPhoto ? 'Uploading...' : 'Upload Photo'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleUploadPetPhoto}
                      className="hidden"
                    />
                  </label>
                  {petPhotoUrl && (
                    <span className="text-[11px] text-[#0F172A]/60 truncate">
                      Image attached
                    </span>
                  )}
                </div>
              </div>

              <button
                type="submit"
                disabled={savingPet}
                className="w-full min-h-[44px] px-5 py-2.5 rounded-xl bg-[#064E3B] hover:bg-[#022C22] text-white text-sm font-medium cursor-pointer"
              >
                {savingPet ? 'Saving Profile...' : 'Save Pet Profile'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* RESCHEDULE MODAL */}
      {rescheduleTarget && (
        <div
          className="fixed inset-0 z-50 bg-[#022C22]/70 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-[#064E3B]/20 rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl">
            <h3 className="text-lg font-semibold text-[#0F172A]">
              Reschedule Booking #{rescheduleTarget.id}
            </h3>
            <form onSubmit={handleRescheduleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#0F172A]/75 mb-1">
                  New Date
                </label>
                <input
                  type="date"
                  required
                  min={new Date().toISOString().slice(0, 10)}
                  value={rescheduleDate}
                  onChange={(e) => setRescheduleDate(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#064E3B]/20 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#0F172A]/75 mb-1">
                  New Time Slot
                </label>
                <select
                  value={rescheduleSlot}
                  onChange={(e) => setRescheduleSlot(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#064E3B]/20 text-sm"
                >
                  {['10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '18:00', '19:00'].map(
                    (s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ),
                  )}
                </select>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setRescheduleTarget(null)}
                  className="flex-1 min-h-[42px] rounded-xl border border-[#064E3B]/20 text-sm font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 min-h-[42px] rounded-xl bg-[#064E3B] text-white text-sm font-medium cursor-pointer"
                >
                  Save New Time
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
