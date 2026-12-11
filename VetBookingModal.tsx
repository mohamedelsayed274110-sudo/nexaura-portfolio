import { useEffect, useState } from 'react';
import { X, Calendar, Clock, Video, Building2, PawPrint, CheckCircle2, Info, Plus } from 'lucide-react';
import type {
  ConsultationType,
  VetDoctor,
  VetPet,
  VetPlatformSettings,
  VetServiceItem,
  VetUser,
} from '../../types/vet';
import { apiUrl } from '../../lib/api';

interface VetBookingModalProps {
  doctor: VetDoctor;
  services: VetServiceItem[];
  settings: VetPlatformSettings;
  user: VetUser | null;
  token: string | null;
  initialConsultationType?: ConsultationType;
  initialServiceName?: string;
  onClose: () => void;
  onRequireAuth: () => void;
  onBooked: () => void;
}

export function VetBookingModal({
  doctor,
  services,
  settings,
  user,
  token,
  initialConsultationType = 'clinic',
  initialServiceName = '',
  onClose,
  onRequireAuth,
  onBooked,
}: VetBookingModalProps) {
  const [consultationType, setConsultationType] = useState<ConsultationType>(
    initialConsultationType,
  );
  const [serviceName, setServiceName] = useState<string>(
    initialServiceName || services[0]?.title || 'Comprehensive Wellness Exam',
  );
  const [appointmentDate, setAppointmentDate] = useState<string>(() => {
    const d = new Date(Date.now() + 86400000);
    return d.toISOString().slice(0, 10);
  });
  const [slots, setSlots] = useState<Array<{ time: string; available: boolean }>>([]);
  const [unavailableDay, setUnavailableDay] = useState(false);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState('');

  const [pets, setPets] = useState<VetPet[]>([]);
  const [selectedPetId, setSelectedPetId] = useState<string>('');
  const [showNewPetForm, setShowNewPetForm] = useState(false);
  const [newPetName, setNewPetName] = useState('');
  const [newPetSpecies, setNewPetSpecies] = useState('Dog');
  const [newPetBreed, setNewPetBreed] = useState('');
  const [newPetAge, setNewPetAge] = useState('');
  const [newPetWeight, setNewPetWeight] = useState('');
  const [creatingPet, setCreatingPet] = useState(false);

  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState<{
    appointmentId: number;
    paymentGatewayConfigured: boolean;
    total_egp: number;
    commission_egp: number;
    doctor_earnings_egp: number;
  } | null>(null);

  // Fetch doctor availability slots whenever date changes
  useEffect(() => {
    let active = true;
    const loadSlots = async () => {
      setLoadingSlots(true);
      setSelectedSlot('');
      try {
        const res = await fetch(
          apiUrl(`/api/vet/doctors/${doctor.id}/slots?date=${encodeURIComponent(appointmentDate)}`),
        );
        const data = await res.json();
        if (!active) return;
        if (res.ok) {
          setSlots(data.slots || []);
          setUnavailableDay(Boolean(data.unavailableDay));
          const firstAvail = (data.slots || []).find(
            (s: { time: string; available: boolean }) => s.available,
          );
          if (firstAvail) setSelectedSlot(firstAvail.time);
        }
      } catch {
        // ignore network hiccup
      } finally {
        if (active) setLoadingSlots(false);
      }
    };
    loadSlots();
    return () => {
      active = false;
    };
  }, [doctor.id, appointmentDate]);

  // Load client's pet profiles when signed in as client
  useEffect(() => {
    if (!token || user?.role !== 'client') return;
    fetch(apiUrl('/api/vet/client/pets'), {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.pets) {
          setPets(data.pets);
          if (data.pets.length > 0) {
            setSelectedPetId(String(data.pets[0].id));
          } else {
            setShowNewPetForm(true);
          }
        }
      })
      .catch(() => {});
  }, [token, user]);

  const totalFeeEgp =
    consultationType === 'online' ? doctor.online_fee_egp : doctor.consultation_fee_egp;
  const commissionEgp = Math.min(totalFeeEgp, settings.booking_commission_egp);
  const doctorNetEgp = Math.max(0, totalFeeEgp - commissionEgp);

  const handleQuickCreatePet = async () => {
    if (!token || !newPetName.trim()) return;
    setCreatingPet(true);
    setError('');
    try {
      const res = await fetch(apiUrl('/api/vet/client/pets'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: newPetName.trim(),
          species: newPetSpecies,
          breed: newPetBreed.trim(),
          dob_or_age: newPetAge.trim(),
          weight_kg: Number(newPetWeight || 0),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not create pet profile.');
        return;
      }
      setPets((prev) => [data.pet, ...prev]);
      setSelectedPetId(String(data.pet.id));
      setShowNewPetForm(false);
      setNewPetName('');
      setNewPetBreed('');
      setNewPetAge('');
      setNewPetWeight('');
    } catch {
      setError('Failed to save pet profile.');
    } finally {
      setCreatingPet(false);
    }
  };

  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !token) {
      onRequireAuth();
      return;
    }
    if (user.role !== 'client') {
      setError('Please sign in with a Pet Owner account to book an appointment.');
      return;
    }
    if (!selectedPetId) {
      setError('Please select or register a pet profile first.');
      return;
    }
    if (!selectedSlot) {
      setError('Please select an available time slot.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const res = await fetch(apiUrl('/api/vet/appointments'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          pet_id: Number(selectedPetId),
          doctor_id: doctor.id,
          consultation_type: consultationType,
          service_name: serviceName,
          appointment_date: appointmentDate,
          time_slot: selectedSlot,
          reason,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Unable to reserve this appointment slot.');
        return;
      }
      setConfirmation({
        appointmentId: data.appointmentId,
        paymentGatewayConfigured: Boolean(data.paymentGatewayConfigured),
        total_egp: data.feeBreakdown.total_egp,
        commission_egp: data.feeBreakdown.commission_egp,
        doctor_earnings_egp: data.feeBreakdown.doctor_earnings_egp,
      });
      onBooked();
    } catch {
      setError('Network error while submitting appointment request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#022C22]/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Schedule Veterinary Appointment"
    >
      <div className="bg-[#FAF7F2] border border-[#C6A463]/35 rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden my-6">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#022C22] via-[#064E3B] to-[#065F46] px-6 py-5 text-white flex items-center justify-between border-b border-[#C6A463]/30">
          <div>
            <p className="text-[11px] font-medium tracking-[0.14em] uppercase text-[#E5C98B]">
              Consultation Booking
            </p>
            <h2 className="text-xl font-semibold mt-0.5">{doctor.full_name}</h2>
            <p className="text-xs text-white/75 mt-0.5">
              {doctor.specialty} · {doctor.clinic_name}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking dialog"
            className="min-h-[44px] min-w-[44px] rounded-lg inline-flex items-center justify-center text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 max-h-[78vh] overflow-y-auto">
          {confirmation ? (
            <div className="space-y-5">
              <div className="p-5 rounded-2xl bg-white border border-[#064E3B]/15 text-center space-y-2.5">
                <div className="w-12 h-12 rounded-full bg-[#064E3B]/10 text-[#064E3B] flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-semibold text-[#0F172A]">
                  Appointment Request Submitted
                </h3>
                <p className="text-sm text-[#0F172A]/70">
                  Booking #{confirmation.appointmentId} for {appointmentDate} at {selectedSlot} has been sent to {doctor.full_name}.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-white border border-[#064E3B]/12 space-y-2 text-sm">
                <div className="flex justify-between text-[#0F172A]/75">
                  <span>Consultation Fee</span>
                  <span className="font-semibold tabular-nums text-[#0F172A]">
                    {confirmation.total_egp} EGP
                  </span>
                </div>
                <div className="flex justify-between text-[#0F172A]/75">
                  <span>Platform Commission ({settings.booking_commission_egp} EGP)</span>
                  <span className="tabular-nums">{confirmation.commission_egp} EGP</span>
                </div>
                <div className="flex justify-between text-[#0F172A]/75">
                  <span>Doctor Net Earnings</span>
                  <span className="tabular-nums">{confirmation.doctor_earnings_egp} EGP</span>
                </div>
                <div className="pt-2 border-t border-[#064E3B]/10 flex justify-between items-center">
                  <span className="text-xs font-medium text-[#0F172A]/65">Payment Status</span>
                  <span className="text-xs font-semibold text-amber-800 bg-amber-100 px-2.5 py-1 rounded-md">
                    Pending Settlement
                  </span>
                </div>
              </div>

              {!confirmation.paymentGatewayConfigured && (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2.5 leading-relaxed">
                  <Info className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
                  <span>
                    Online card payment processing is not configured on this server (missing payment provider keys). This booking is recorded with status <strong>Pending</strong> for pay-at-clinic or manual settlement.
                  </span>
                </div>
              )}

              <button
                type="button"
                onClick={onClose}
                className="w-full min-h-[44px] px-5 py-2.5 rounded-xl bg-[#064E3B] hover:bg-[#022C22] text-white text-sm font-medium transition-colors cursor-pointer"
              >
                Done
              </button>
            </div>
          ) : (
            <form onSubmit={handleConfirmBooking} className="space-y-5">
              {error && (
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">
                  {error}
                </div>
              )}

              {!user && (
                <div className="p-4 rounded-xl bg-[#064E3B]/8 border border-[#C6A463]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <p className="text-xs text-[#0F172A]/80 leading-relaxed">
                    Sign in or create a Pet Owner account to attach your pet’s medical profile and finalize this booking.
                  </p>
                  <button
                    type="button"
                    onClick={onRequireAuth}
                    className="min-h-[40px] px-4 py-2 rounded-lg bg-[#064E3B] text-white text-xs font-medium shrink-0 cursor-pointer hover:bg-[#022C22]"
                  >
                    Sign In / Register
                  </button>
                </div>
              )}

              {/* Consultation Type */}
              <div>
                <label className="block text-xs font-medium text-[#0F172A]/75 mb-2">
                  Consultation Format
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setConsultationType('clinic')}
                    className={`min-h-[52px] p-3.5 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between ${
                      consultationType === 'clinic'
                        ? 'bg-[#064E3B] text-white border-[#064E3B]'
                        : 'bg-white text-[#0F172A] border-[#064E3B]/15 hover:border-[#064E3B]/40'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2 text-xs font-medium">
                      <Building2 className="w-4 h-4" />
                      In-Clinic Visit
                    </span>
                    <span className="text-xs font-semibold tabular-nums">
                      {doctor.consultation_fee_egp} EGP
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setConsultationType('online')}
                    className={`min-h-[52px] p-3.5 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between ${
                      consultationType === 'online'
                        ? 'bg-[#064E3B] text-white border-[#064E3B]'
                        : 'bg-white text-[#0F172A] border-[#064E3B]/15 hover:border-[#064E3B]/40'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2 text-xs font-medium">
                      <Video className="w-4 h-4" />
                      Online Consultation
                    </span>
                    <span className="text-xs font-semibold tabular-nums">
                      {doctor.online_fee_egp} EGP
                    </span>
                  </button>
                </div>
              </div>

              {/* Service & Date */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#0F172A]/75 mb-1.5">
                    Veterinary Service
                  </label>
                  <select
                    value={serviceName}
                    onChange={(e) => setServiceName(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-white border border-[#064E3B]/15 text-sm text-[#0F172A] focus:outline-none focus:border-[#064E3B]"
                  >
                    {services.map((s) => (
                      <option key={s.id} value={s.title}>
                        {s.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#0F172A]/75 mb-1.5">
                    Appointment Date
                  </label>
                  <div className="relative">
                    <Calendar className="w-4 h-4 text-[#064E3B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="date"
                      required
                      min={new Date().toISOString().slice(0, 10)}
                      value={appointmentDate}
                      onChange={(e) => setAppointmentDate(e.target.value)}
                      className="w-full min-h-[44px] pl-10 pr-3.5 py-2.5 rounded-xl bg-white border border-[#064E3B]/15 text-sm text-[#0F172A] focus:outline-none focus:border-[#064E3B]"
                    />
                  </div>
                </div>
              </div>

              {/* Live Time Slots */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-medium text-[#0F172A]/75 inline-flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#064E3B]" />
                    Available Time Slots
                  </label>
                  <span className="text-[11px] text-[#0F172A]/55">
                    Double-booking protection enabled
                  </span>
                </div>
                {loadingSlots ? (
                  <div className="text-xs text-[#0F172A]/60 py-3">Checking schedule...</div>
                ) : unavailableDay || slots.length === 0 ? (
                  <div className="p-3.5 rounded-xl bg-white border border-[#064E3B]/12 text-xs text-[#0F172A]/65">
                    The veterinarian does not have clinic hours on this day. Please pick another date.
                  </div>
                ) : (
                  <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                    {slots.map((slot) => (
                      <button
                        key={slot.time}
                        type="button"
                        disabled={!slot.available}
                        onClick={() => setSelectedSlot(slot.time)}
                        className={`min-h-[40px] px-2 py-2 rounded-lg text-xs font-medium tabular-nums border transition-all ${
                          !slot.available
                            ? 'bg-gray-100 text-gray-400 border-gray-200 line-through cursor-not-allowed'
                            : selectedSlot === slot.time
                              ? 'bg-[#064E3B] text-white border-[#064E3B] cursor-pointer'
                              : 'bg-white text-[#0F172A] border-[#064E3B]/15 hover:border-[#064E3B] cursor-pointer'
                        }`}
                      >
                        {slot.time}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Pet Selection (when logged in as Client) */}
              {user?.role === 'client' && (
                <div className="p-4 rounded-xl bg-white border border-[#064E3B]/15 space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-medium text-[#0F172A] inline-flex items-center gap-1.5">
                      <PawPrint className="w-3.5 h-3.5 text-[#064E3B]" />
                      Select Patient Pet
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowNewPetForm((prev) => !prev)}
                      className="text-xs font-medium text-[#064E3B] hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      {showNewPetForm ? 'Choose Existing' : 'Add New Pet'}
                    </button>
                  </div>

                  {!showNewPetForm && pets.length > 0 ? (
                    <select
                      value={selectedPetId}
                      onChange={(e) => setSelectedPetId(e.target.value)}
                      className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#064E3B]/15 text-sm text-[#0F172A]"
                    >
                      {pets.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.species}
                          {p.breed ? ` · ${p.breed}` : ''})
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div className="space-y-3 pt-1">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <input
                          type="text"
                          value={newPetName}
                          onChange={(e) => setNewPetName(e.target.value)}
                          placeholder="Pet Name (e.g. Milo)"
                          className="min-h-[40px] px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#064E3B]/15 text-xs"
                        />
                        <select
                          value={newPetSpecies}
                          onChange={(e) => setNewPetSpecies(e.target.value)}
                          className="min-h-[40px] px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#064E3B]/15 text-xs"
                        >
                          <option value="Dog">Dog</option>
                          <option value="Cat">Cat</option>
                          <option value="Bird">Bird</option>
                          <option value="Rabbit">Rabbit</option>
                          <option value="Exotic">Exotic</option>
                        </select>
                        <input
                          type="text"
                          value={newPetBreed}
                          onChange={(e) => setNewPetBreed(e.target.value)}
                          placeholder="Breed"
                          className="min-h-[40px] px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#064E3B]/15 text-xs"
                        />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <input
                          type="text"
                          value={newPetAge}
                          onChange={(e) => setNewPetAge(e.target.value)}
                          placeholder="Age / DOB (e.g. 2 years)"
                          className="min-h-[40px] px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#064E3B]/15 text-xs"
                        />
                        <input
                          type="number"
                          step="0.1"
                          value={newPetWeight}
                          onChange={(e) => setNewPetWeight(e.target.value)}
                          placeholder="Weight (kg)"
                          className="min-h-[40px] px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#064E3B]/15 text-xs"
                        />
                        <button
                          type="button"
                          disabled={creatingPet || !newPetName.trim()}
                          onClick={handleQuickCreatePet}
                          className="min-h-[40px] px-3 py-2 rounded-lg bg-[#064E3B] text-white text-xs font-medium disabled:opacity-50 cursor-pointer"
                        >
                          {creatingPet ? 'Saving Pet...' : 'Save Pet Profile'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Clinical Reason */}
              <div>
                <label className="block text-xs font-medium text-[#0F172A]/75 mb-1.5">
                  Symptoms or Visit Notes
                </label>
                <textarea
                  rows={2}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Describe symptoms, vaccination needs, or questions for the doctor..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#064E3B]/15 text-sm text-[#0F172A] focus:outline-none focus:border-[#064E3B]"
                />
              </div>

              {/* Financial Breakdown */}
              <div className="p-4 rounded-xl bg-white border border-[#C6A463]/40 space-y-1.5 text-xs">
                <div className="flex justify-between font-medium text-[#0F172A]">
                  <span>Total Consultation Fee</span>
                  <span className="text-sm font-semibold tabular-nums text-[#064E3B]">
                    {totalFeeEgp} EGP
                  </span>
                </div>
                <div className="flex justify-between text-[#0F172A]/65">
                  <span>Platform Commission ({settings.booking_commission_egp} EGP fixed)</span>
                  <span className="tabular-nums">{commissionEgp} EGP</span>
                </div>
                <div className="flex justify-between text-[#0F172A]/65">
                  <span>Doctor Net Earnings</span>
                  <span className="tabular-nums">{doctorNetEgp} EGP</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting || !selectedSlot}
                className="w-full min-h-[46px] px-5 py-3 rounded-xl bg-[#064E3B] hover:bg-[#022C22] text-white text-sm font-medium transition-colors disabled:opacity-50 cursor-pointer"
              >
                {submitting
                  ? 'Confirming Reservation...'
                  : user
                    ? `Confirm Booking (${totalFeeEgp} EGP)`
                    : 'Sign In to Complete Booking'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
