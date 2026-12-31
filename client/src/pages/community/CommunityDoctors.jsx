import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Link, useParams } from 'react-router-dom';
import { Phone, Search, Star, Stethoscope } from 'lucide-react';
import { getApiBase } from '../../utils/apiBase';

const API_URL = getApiBase();
axios.defaults.withCredentials = true;

const cardClass =
  'rounded-2xl border border-purple-100/50 bg-white/80 p-5 shadow-sm shadow-purple-500/5 backdrop-blur-sm';

const CommunityDoctors = () => {
  const { specialization } = useParams();
  const [doctors, setDoctors] = useState([]);
  const [specializations, setSpecializations] = useState([]);
  const [selectedSpecialization, setSelectedSpecialization] = useState(specialization || '');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setSelectedSpecialization(specialization || '');
  }, [specialization]);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const params = new URLSearchParams();
        if (selectedSpecialization) params.append('specialization', selectedSpecialization);
        if (search.trim()) params.append('search', search.trim());
        const res = await axios.get(`${API_URL}/api/doctors/community${params.toString() ? `?${params}` : ''}`);
        setDoctors(res.data?.data?.doctors || []);
        setSpecializations(res.data?.data?.specializations || []);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load doctors');
      } finally {
        setLoading(false);
      }
    };
    const timer = setTimeout(load, 250);
    return () => clearTimeout(timer);
  }, [selectedSpecialization, search]);

  const contactDoctor = async (doctor) => {
    try {
      const res = await axios.post(`${API_URL}/api/doctors/community/${doctor._id}/contact`);
      if (res.data?.data?.phone) {
        window.location.href = `tel:${res.data.data.phone}`;
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to start call');
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5 p-4 sm:p-6">
      <div className="rounded-2xl border border-purple-100/50 bg-white/80 p-5 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-100 text-[var(--purple-primary)]">
            <Stethoscope className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-[var(--text-primary)]">Doctors</h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Find doctors and specialists in your community.
            </p>
          </div>
        </div>
      </div>

      <div className={cardClass}>
        <div className="flex flex-col gap-3 md:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search doctor, specialization, hospital..."
              className="w-full rounded-xl border border-purple-100 bg-white py-2.5 pl-9 pr-3 text-sm text-[var(--text-primary)] outline-none focus:border-purple-300 focus:ring-2 focus:ring-purple-100"
            />
          </div>
          <select
            value={selectedSpecialization}
            onChange={(event) => setSelectedSpecialization(event.target.value)}
            className="rounded-xl border border-purple-100 bg-white px-3 py-2.5 text-sm text-[var(--text-primary)]"
          >
            <option value="">All specializations</option>
            {specializations.map((item) => (
              <option key={item._id} value={item.name}>
                {item.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-12 text-center text-sm text-[var(--text-secondary)]">Loading...</div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {doctors.map((doctor) => (
            <article key={doctor._id} className={`${cardClass} flex flex-col`}>
              <div className="flex items-start gap-3">
                {doctor.photoUrl ? (
                  <img
                    src={doctor.photoUrl}
                    alt={doctor.doctorName}
                    className="h-16 w-16 rounded-xl border border-purple-100 object-cover"
                  />
                ) : (
                  <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-purple-50 text-[var(--purple-primary)]">
                    <Stethoscope className="h-6 w-6" />
                  </div>
                )}
                <div className="min-w-0">
                  <h2 className="truncate text-sm font-semibold text-[var(--text-primary)] sm:text-base">
                    {doctor.doctorName}
                  </h2>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">{doctor.specialization}</p>
                  {doctor.designation && (
                    <p className="mt-1 truncate text-xs text-[var(--text-secondary)]">{doctor.designation}</p>
                  )}
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {doctor.practicing && (
                  <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                    Practicing
                  </span>
                )}
                {doctor.homeVisit && (
                  <span className="rounded-full bg-purple-50 px-2.5 py-1 text-xs font-medium text-[var(--purple-primary)]">
                    Home Visit Available
                  </span>
                )}
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  {Number(doctor.averageRating || 0).toFixed(1)} ({doctor.totalReviews || 0})
                </span>
              </div>

              {doctor.hospitalName && (
                <p className="mt-4 text-sm text-[var(--text-secondary)]">
                  {doctor.hospitalName}
                </p>
              )}

              <div className="mt-auto flex flex-wrap gap-2 pt-5">
                <Link
                  to={`/community/doctors/profile/${doctor._id}`}
                  className="inline-flex items-center justify-center rounded-xl border border-purple-100 px-3 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-purple-50"
                >
                  View Profile
                </Link>
                <button
                  type="button"
                  onClick={() => contactDoctor(doctor)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-purple-100 px-3 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-purple-50"
                >
                  <Phone className="h-3.5 w-3.5 text-[var(--purple-primary)]" />
                  Call
                </button>
              </div>
            </article>
          ))}
          {!doctors.length && (
            <div className="col-span-full rounded-2xl border border-dashed border-purple-100 py-12 text-center text-sm text-[var(--text-secondary)]">
              No doctors found.
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default CommunityDoctors;
