import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { ArrowLeft, Phone, Stethoscope } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { getApiBase } from '../../utils/apiBase';

const API_URL = getApiBase();
axios.defaults.withCredentials = true;

const CommunityDoctorDetail = () => {
  const { doctorId } = useParams();
  const [doctor, setDoctor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await axios.get(`${API_URL}/api/doctors/community/${doctorId}`);
        setDoctor(res.data?.data?.doctor || null);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load doctor');
      } finally {
        setLoading(false);
      }
    };
    if (doctorId) load();
  }, [doctorId]);

  const contactDoctor = async () => {
    try {
      const res = await axios.post(`${API_URL}/api/doctors/community/${doctorId}/contact`);
      if (res.data?.data?.phone) {
        window.location.href = `tel:${res.data.data.phone}`;
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to start call');
    }
  };

  if (loading) {
    return <div className="p-6 text-center text-sm text-[var(--text-secondary)]">Loading doctor...</div>;
  }
  if (error || !doctor) {
    return (
      <div className="mx-auto max-w-3xl p-4 sm:p-6">
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error || 'Doctor not found.'}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5 p-4 sm:p-6">
      <Link
        to="/community/doctors"
        className="inline-flex items-center gap-2 rounded-xl border border-purple-100 bg-white px-4 py-2 text-sm font-semibold text-[var(--text-primary)]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Doctors
      </Link>

      <section className="rounded-2xl border border-purple-100/50 bg-white/80 p-5 shadow-sm sm:p-6">
        <div className="flex items-start gap-4">
          {doctor.photoUrl ? (
            <img
              src={doctor.photoUrl}
              alt={doctor.doctorName}
              className="h-20 w-20 rounded-2xl border border-purple-100 object-cover"
            />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-purple-50 text-[var(--purple-primary)]">
              <Stethoscope className="h-7 w-7" />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <h1 className="text-xl font-semibold text-[var(--text-primary)]">{doctor.doctorName}</h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">{doctor.specialization}</p>
            {doctor.designation && (
              <p className="mt-1 text-sm text-[var(--text-secondary)]">{doctor.designation}</p>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              {doctor.practicing && (
                <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                  Practicing
                </span>
              )}
              {doctor.homeVisit && (
                <span className="rounded-full bg-purple-50 px-2.5 py-1 text-xs font-medium text-[var(--purple-primary)]">
                  Home Visit
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Info label="Address" value={doctor.address} />
          <Info label="Hospital" value={doctor.hospitalName} />
          <Info label="Hospital Address" value={doctor.hospitalAddress} />
          <Info label="Clinic" value={doctor.clinicName} />
          <Info label="Clinic Address" value={doctor.clinicAddress} />
          <Info label="Other Contact Details" value={doctor.otherContactDetails} />
          <Info label="Accolades" value={doctor.accolades} />
          <Info label="Additional Information" value={doctor.additionalInformation} />
        </div>

        <button
          type="button"
          onClick={contactDoctor}
          className="mt-5 inline-flex items-center gap-2 rounded-xl border border-purple-100 bg-white px-4 py-2.5 text-sm font-semibold text-[var(--text-primary)]"
        >
          <Phone className="h-4 w-4 text-[var(--purple-primary)]" />
          Call Doctor
        </button>
      </section>
    </div>
  );
};

const Info = ({ label, value }) => (
  <div className="rounded-xl border border-purple-100/70 p-3">
    <p className="text-[11px] font-semibold text-[var(--text-secondary)]">{label}</p>
    <p className="mt-1 text-sm font-medium text-[var(--text-primary)]">{value || '—'}</p>
  </div>
);

export default CommunityDoctorDetail;
