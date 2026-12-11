import { useState } from 'react';
import { X, Shield, Stethoscope, PawPrint, Eye, EyeOff, Lock, ArrowRight } from 'lucide-react';
import type { VetClinic, VetRole, VetUser } from '../../types/vet';
import { apiUrl } from '../../lib/api';

interface VetAuthModalProps {
  initialMode?: 'login' | 'register_client' | 'register_doctor';
  initialRole?: VetRole;
  clinics: VetClinic[];
  allowDoctorRegistration: boolean;
  onClose: () => void;
  onAuthenticated: (token: string, user: VetUser) => void;
}

export function VetAuthModal({
  initialMode = 'login',
  initialRole = 'client',
  clinics,
  allowDoctorRegistration,
  onClose,
  onAuthenticated,
}: VetAuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register_client' | 'register_doctor'>(initialMode);
  const [loginRole, setLoginRole] = useState<VetRole>(initialRole);
  const [showPassword, setShowPassword] = useState(false);

  // Shared credentials
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');

  // Doctor registration specifics
  const [clinicId, setClinicId] = useState<string>(clinics[0] ? String(clinics[0].id) : '');
  const [specialty, setSpecialty] = useState('Small Animal Internal Medicine');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [yearsExperience, setYearsExperience] = useState('4');
  const [clinicFee, setClinicFee] = useState('250');
  const [onlineFee, setOnlineFee] = useState('250');
  const [bio, setBio] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch(apiUrl('/api/vet/auth/login'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: loginRole,
          email: loginRole === 'founder' ? undefined : email,
          password,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Unable to sign in. Please verify your credentials.');
        return;
      }
      onAuthenticated(data.token, data.user);
    } catch {
      setError('Network error while connecting to the veterinary service.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const role: 'client' | 'doctor' = mode === 'register_doctor' ? 'doctor' : 'client';
    setSubmitting(true);
    try {
      const payload =
        role === 'doctor'
          ? {
              role,
              email,
              password,
              full_name: fullName,
              phone,
              clinic_id: clinicId ? Number(clinicId) : null,
              specialty,
              license_number: licenseNumber,
              years_experience: Number(yearsExperience || 1),
              consultation_fee_egp: Number(clinicFee || 250),
              online_fee_egp: Number(onlineFee || 250),
              bio,
            }
          : {
              role,
              email,
              password,
              full_name: fullName,
              phone,
            };

      const res = await fetch(apiUrl('/api/vet/auth/register'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Registration could not be completed.');
        return;
      }
      onAuthenticated(data.token, data.user);
    } catch {
      setError('Network error while creating your account.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#022C22]/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Veridian Veterinary Access"
    >
      <div className="bg-[#FAF7F2] border border-[#C6A463]/30 rounded-2xl shadow-2xl w-full max-w-xl overflow-hidden my-6">
        {/* Emerald Top Banner */}
        <div className="bg-gradient-to-r from-[#022C22] via-[#064E3B] to-[#065F46] px-6 py-5 flex items-center justify-between text-white border-b border-[#C6A463]/30">
          <div>
            <p className="text-[11px] font-medium tracking-[0.14em] uppercase text-[#E5C98B]">
              Veridian Veterinary Healthcare
            </p>
            <h2 className="text-xl font-semibold mt-0.5 tracking-tight">
              {mode === 'login'
                ? 'Sign In to Your Care Portal'
                : mode === 'register_client'
                  ? 'Create Pet Owner Account'
                  : 'Veterinarian Professional Application'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in dialog"
            className="min-h-[44px] min-w-[44px] rounded-lg inline-flex items-center justify-center text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="px-6 pt-5 flex flex-wrap gap-2 border-b border-[#064E3B]/10 pb-4 bg-white">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
              mode === 'login'
                ? 'bg-[#064E3B] text-white'
                : 'bg-[#FAF7F2] text-[#0F172A]/75 hover:bg-[#064E3B]/10'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register_client');
              setError('');
            }}
            className={`min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
              mode === 'register_client'
                ? 'bg-[#064E3B] text-white'
                : 'bg-[#FAF7F2] text-[#0F172A]/75 hover:bg-[#064E3B]/10'
            }`}
          >
            New Pet Owner
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register_doctor');
              setError('');
            }}
            className={`min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
              mode === 'register_doctor'
                ? 'bg-[#064E3B] text-white'
                : 'bg-[#FAF7F2] text-[#0F172A]/75 hover:bg-[#064E3B]/10'
            }`}
          >
            Join as Veterinarian
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {error && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">
              {error}
            </div>
          )}

          {mode === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#0F172A]/70 mb-2">
                  Select Portal Role
                </label>
                <div className="grid grid-cols-3 gap-2.5">
                  {[
                    { id: 'client' as const, label: 'Pet Owner', Icon: PawPrint },
                    { id: 'doctor' as const, label: 'Veterinarian', Icon: Stethoscope },
                    { id: 'founder' as const, label: 'Founder Admin', Icon: Shield },
                  ].map(({ id, label, Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        setLoginRole(id);
                        setError('');
                      }}
                      className={`min-h-[44px] px-3 py-2.5 rounded-xl border text-xs font-medium flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer ${
                        loginRole === id
                          ? 'bg-[#064E3B] text-white border-[#064E3B] shadow-sm'
                          : 'bg-white text-[#0F172A]/75 border-[#064E3B]/15 hover:border-[#064E3B]/40'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {loginRole === 'founder' ? (
                <div className="p-3.5 rounded-xl bg-[#064E3B]/6 border border-[#C6A463]/35 text-xs text-[#0F172A]/80 flex items-start gap-2.5">
                  <Lock className="w-4 h-4 text-[#064E3B] shrink-0 mt-0.5" />
                  <span>
                    Founder Super Admin uses the platform owner password configured on the NEXAURA server.
                  </span>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-medium text-[#0F172A]/75 mb-1.5">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-white border border-[#064E3B]/15 text-sm text-[#0F172A] focus:outline-none focus:border-[#064E3B]"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#0F172A]/75 mb-1.5">
                  {loginRole === 'founder' ? 'Owner / Founder Password' : 'Password'}
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full min-h-[44px] pl-3.5 pr-11 py-2.5 rounded-xl bg-white border border-[#064E3B]/15 text-sm text-[#0F172A] focus:outline-none focus:border-[#064E3B]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] inline-flex items-center justify-center text-[#0F172A]/50 hover:text-[#0F172A] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[46px] px-5 py-3 rounded-xl bg-[#064E3B] hover:bg-[#022C22] text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
              >
                <span>{submitting ? 'Signing In...' : 'Sign In to Portal'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          ) : mode === 'register_doctor' && !allowDoctorRegistration ? (
            <div className="p-5 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-900">
              New veterinarian registrations are currently paused by the platform founder. Please check back later or submit a support inquiry.
            </div>
          ) : (
            <form onSubmit={handleRegister} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#0F172A]/75 mb-1.5">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={mode === 'register_doctor' ? 'Dr. Elena Carter, DVM' : 'Alex Morgan'}
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-white border border-[#064E3B]/15 text-sm text-[#0F172A] focus:outline-none focus:border-[#064E3B]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#0F172A]/75 mb-1.5">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+20 100 000 0000"
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-white border border-[#064E3B]/15 text-sm text-[#0F172A] focus:outline-none focus:border-[#064E3B]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#0F172A]/75 mb-1.5">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-white border border-[#064E3B]/15 text-sm text-[#0F172A] focus:outline-none focus:border-[#064E3B]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#0F172A]/75 mb-1.5">
                    Password (min 6 chars)
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Create a secure password"
                      className="w-full min-h-[44px] pl-3.5 pr-11 py-2.5 rounded-xl bg-white border border-[#064E3B]/15 text-sm text-[#0F172A] focus:outline-none focus:border-[#064E3B]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] inline-flex items-center justify-center text-[#0F172A]/50 hover:text-[#0F172A] cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>

              {mode === 'register_doctor' && (
                <>
                  <div className="p-3.5 rounded-xl bg-[#064E3B]/6 border border-[#C6A463]/35 text-xs text-[#0F172A]/80 leading-relaxed">
                    New veterinarians start in Pending Verification. After registering, upload your veterinary license certificate and activate the 500 EGP monthly subscription to accept client bookings.
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#0F172A]/75 mb-1.5">
                        Clinical Specialty
                      </label>
                      <input
                        type="text"
                        required
                        value={specialty}
                        onChange={(e) => setSpecialty(e.target.value)}
                        placeholder="e.g. Small Animal Surgery"
                        className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-white border border-[#064E3B]/15 text-sm text-[#0F172A] focus:outline-none focus:border-[#064E3B]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#0F172A]/75 mb-1.5">
                        Veterinary License Number
                      </label>
                      <input
                        type="text"
                        required
                        value={licenseNumber}
                        onChange={(e) => setLicenseNumber(e.target.value)}
                        placeholder="e.g. VET-EG-55190"
                        className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-white border border-[#064E3B]/15 text-sm text-[#0F172A] focus:outline-none focus:border-[#064E3B]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-[#0F172A]/75 mb-1.5">
                        Primary Clinic
                      </label>
                      <select
                        value={clinicId}
                        onChange={(e) => setClinicId(e.target.value)}
                        className="w-full min-h-[44px] px-3 py-2.5 rounded-xl bg-white border border-[#064E3B]/15 text-sm text-[#0F172A] focus:outline-none focus:border-[#064E3B]"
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
                      <label className="block text-xs font-medium text-[#0F172A]/75 mb-1.5">
                        Clinic Fee (EGP)
                      </label>
                      <input
                        type="number"
                        min={100}
                        max={5000}
                        value={clinicFee}
                        onChange={(e) => setClinicFee(e.target.value)}
                        className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-white border border-[#064E3B]/15 text-sm text-[#0F172A] focus:outline-none focus:border-[#064E3B]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#0F172A]/75 mb-1.5">
                        Online Fee (EGP)
                      </label>
                      <input
                        type="number"
                        min={100}
                        max={5000}
                        value={onlineFee}
                        onChange={(e) => setOnlineFee(e.target.value)}
                        className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-white border border-[#064E3B]/15 text-sm text-[#0F172A] focus:outline-none focus:border-[#064E3B]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-[#0F172A]/75 mb-1.5">
                        Years Experience
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={60}
                        value={yearsExperience}
                        onChange={(e) => setYearsExperience(e.target.value)}
                        className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-white border border-[#064E3B]/15 text-sm text-[#0F172A] focus:outline-none focus:border-[#064E3B]"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium text-[#0F172A]/75 mb-1.5">
                        Professional Biography
                      </label>
                      <input
                        type="text"
                        value={bio}
                        onChange={(e) => setBio(e.target.value)}
                        placeholder="Education, clinical background, species expertise"
                        className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-white border border-[#064E3B]/15 text-sm text-[#0F172A] focus:outline-none focus:border-[#064E3B]"
                      />
                    </div>
                  </div>
                </>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[46px] px-5 py-3 rounded-xl bg-[#064E3B] hover:bg-[#022C22] text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
              >
                <span>
                  {submitting
                    ? 'Creating Account...'
                    : mode === 'register_doctor'
                      ? 'Submit Veterinarian Application'
                      : 'Create Pet Owner Account'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
