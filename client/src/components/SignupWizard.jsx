import React, { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { toast } from 'react-hot-toast';
import { ArrowLeft } from 'lucide-react';
import { signupWithPhoneOtp } from '../features/authSlice';
import { getApiBase } from '../utils/apiBase';

const inputClass =
  'w-full px-4 py-3 border border-purple-100 rounded-xl bg-white text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none focus:ring-2 focus:ring-[var(--purple-primary)]/30 focus:border-[var(--purple-primary)] transition-all duration-300';

const btnSecondary =
  'flex items-center justify-center gap-2 rounded-xl border border-purple-100 bg-white px-5 py-3.5 text-sm font-semibold text-[var(--text-primary)] transition-all hover:bg-purple-50 disabled:cursor-not-allowed disabled:opacity-60';

const btnAction =
  'inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[var(--purple-primary)] to-[var(--magenta)] px-5 py-3 text-sm font-semibold text-white shadow-md shadow-purple-500/20 transition-all hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50';

const SignupWizard = ({ onBack, onSuccess, onSwitchToLogin, initialPhoneNumber = '' }) => {
  const dispatch = useDispatch();
  const PHONE_DIGITS = 10;
  const RESEND_COOLDOWN = 30;

  const apiBase = getApiBase() || '';

  const [phoneNumber, setPhoneNumber] = useState(
    String(initialPhoneNumber || '').replace(/\D/g, '').slice(0, 10)
  );
  const [otpCode, setOtpCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpSending, setOtpSending] = useState(false);
  const [otpVerifying, setOtpVerifying] = useState(false);
  const [resendSeconds, setResendSeconds] = useState(0);

  useEffect(() => {
    if (resendSeconds <= 0) return undefined;
    const timer = setInterval(() => {
      setResendSeconds((s) => (s <= 1 ? 0 : s - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendSeconds]);

  const sendOtp = async () => {
    if (phoneNumber.length !== PHONE_DIGITS) {
      toast.error(`Enter a valid ${PHONE_DIGITS}-digit phone number.`);
      return;
    }
    setOtpSending(true);
    try {
      const res = await fetch(`${apiBase}/api/user/signup/send-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phoneNumber }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.message || 'Could not send OTP.');
      setOtpSent(true);
      setResendSeconds(RESEND_COOLDOWN);
      toast.success(data?.message || 'OTP sent to your phone.');
    } catch (err) {
      toast.error(err?.message || 'Could not send OTP.');
    } finally {
      setOtpSending(false);
    }
  };

  const verifyAndSignup = async () => {
    if (!otpCode || otpCode.length < 4) {
      toast.error('Enter the OTP sent to your phone.');
      return;
    }
    setOtpVerifying(true);
    try {
      const data = await dispatch(signupWithPhoneOtp({ phoneNumber, code: otpCode })).unwrap();
      toast.success('Signed up. Complete your profile in the panel.');
      onSuccess?.(data);
    } catch (err) {
      toast.error(err || 'Could not verify OTP.');
    } finally {
      setOtpVerifying(false);
    }
  };

  return (
    <div className="flex w-full max-w-md flex-col">
      <button
        type="button"
        onClick={onBack}
        className="mb-4 flex w-full items-center gap-1.5 self-start text-sm font-semibold text-[var(--text-secondary)] transition-colors hover:text-[var(--purple-primary)]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back
      </button>

      <div className="mb-6 w-full self-start">
        <div className="mb-4 inline-block rounded-full bg-gradient-to-r from-purple-100 to-fuchsia-100 px-3 py-1.5">
          <span className="text-xs font-semibold bg-gradient-to-r from-[var(--purple-primary)] to-[var(--magenta)] bg-clip-text text-transparent">
            Join CommuN
          </span>
        </div>
        <h2 className="mb-2 text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
          Sign up with phone
        </h2>
        <p className="text-base text-[var(--text-secondary)]">
          Enter your mobile number and verify with OTP.
        </p>
      </div>

      <div className="w-full space-y-4">
        <input
          type="tel"
          value={phoneNumber}
          onChange={(e) => {
            setPhoneNumber(String(e.target.value || '').replace(/\D/g, '').slice(0, PHONE_DIGITS));
            setOtpSent(false);
            setOtpCode('');
          }}
          placeholder="Phone Number (10 digits)"
          inputMode="numeric"
          maxLength={PHONE_DIGITS}
          className={inputClass}
        />

        <button
          type="button"
          onClick={sendOtp}
          disabled={otpSending || phoneNumber.length !== PHONE_DIGITS}
          className={btnAction}
        >
          {otpSending ? 'Sending…' : otpSent ? 'Resend OTP' : 'Send OTP'}
        </button>

        {otpSent && (
          <>
            <input
              type="text"
              value={otpCode}
              onChange={(e) => setOtpCode(String(e.target.value || '').replace(/\D/g, '').slice(0, 6))}
              placeholder="Enter OTP"
              inputMode="numeric"
              maxLength={6}
              className={inputClass}
            />
            <div className="flex gap-3">
              <button
                type="button"
                onClick={verifyAndSignup}
                disabled={otpVerifying || !otpCode}
                className={btnAction}
              >
                {otpVerifying ? 'Signing up…' : 'Verify & Sign up'}
              </button>
              <button
                type="button"
                onClick={sendOtp}
                disabled={otpSending || resendSeconds > 0}
                className={`${btnSecondary} flex-1 shrink-0 whitespace-nowrap`}
              >
                {resendSeconds > 0 ? `Resend (${resendSeconds}s)` : 'Resend'}
              </button>
            </div>
          </>
        )}
      </div>

      <p className="mt-6 text-center text-sm text-[var(--text-secondary)]">
        Already have an account?{' '}
        <button
          type="button"
          onClick={onSwitchToLogin}
          className="font-semibold text-[var(--purple-primary)] hover:text-[var(--magenta)]"
        >
          Sign in
        </button>
      </p>
    </div>
  );
};

export default SignupWizard;
