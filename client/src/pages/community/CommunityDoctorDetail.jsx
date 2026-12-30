import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useSelector } from 'react-redux';
import { ArrowLeft, Phone, Star, Stethoscope, Trash2 } from 'lucide-react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { getApiBase } from '../../utils/apiBase';

const API_URL = getApiBase();
axios.defaults.withCredentials = true;

const CommunityDoctorDetail = ({ secretaryMode = false, adminMode = false }) => {
  const { doctorId } = useParams();
  const location = useLocation();
  const currentUser = useSelector((state) => state.auth.user);
  const isSecretary = Boolean(secretaryMode || adminMode || ['secretary', 'admin'].includes(currentUser?.role));
  const fallbackDoctor = location.state?.doctor || null;
  const [doctor, setDoctor] = useState(fallbackDoctor);
  const [loading, setLoading] = useState(!fallbackDoctor);
  const [error, setError] = useState('');

  const [reviews, setReviews] = useState([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [ratingInput, setRatingInput] = useState(0);
  const [commentInput, setCommentInput] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState('');

  const loadReviews = async () => {
    if (!doctorId) return;
    setReviewsLoading(true);
    try {
      const res = await axios.get(`${API_URL}/api/doctors/community/${doctorId}/reviews`);
      const data = res.data?.data || {};
      setReviews(data.reviews || []);
      setDoctor((prev) =>
        prev
          ? {
              ...prev,
              averageRating: data.averageRating ?? prev.averageRating,
              totalReviews: data.totalReviews ?? prev.totalReviews,
            }
          : prev
      );
    } catch {
      // Non-blocking
    } finally {
      setReviewsLoading(false);
    }
  };

  useEffect(() => {
    const load = async () => {
      if (!fallbackDoctor) setLoading(true);
      setError('');
      try {
        const res = await axios.get(`${API_URL}/api/doctors/community/${doctorId}`);
        if (res.data?.data?.doctor) {
          setDoctor(res.data.data.doctor);
        }
      } catch (err) {
        if (!fallbackDoctor) {
          setError(err.response?.data?.message || 'Failed to load doctor');
        }
      } finally {
        setLoading(false);
      }
    };
    if (doctorId) {
      load();
      loadReviews();
    }
  }, [doctorId]);

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    setReviewError('');
    if (!ratingInput && !commentInput.trim()) {
      setReviewError('Please select a star rating or write a review.');
      return;
    }
    setSubmittingReview(true);
    try {
      const res = await axios.post(`${API_URL}/api/doctors/community/${doctorId}/reviews`, {
        rating: ratingInput || null,
        comment: commentInput.trim(),
      });
      const data = res.data?.data || {};
      setDoctor((prev) =>
        prev
          ? {
              ...prev,
              averageRating: data.averageRating ?? prev.averageRating,
              totalReviews: data.totalReviews ?? prev.totalReviews,
            }
          : prev
      );
      setRatingInput(0);
      setCommentInput('');
      await loadReviews();
    } catch (err) {
      setReviewError(err.response?.data?.message || 'Failed to save review.');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleDeleteReview = async (reviewId) => {
    try {
      const res = await axios.delete(`${API_URL}/api/doctors/community/${doctorId}/reviews/${reviewId}`);
      const data = res.data?.data || {};
      setReviews((prev) => prev.filter((r) => r._id !== reviewId));
      setDoctor((prev) =>
        prev
          ? {
              ...prev,
              averageRating: data.averageRating ?? 0,
              totalReviews: data.totalReviews ?? 0,
            }
          : prev
      );
    } catch (err) {
      setReviewError(err.response?.data?.message || 'Unable to delete review.');
    }
  };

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
        to={
          location.state?.backTo ||
          (adminMode
            ? '/admin/doctor-specializations'
            : secretaryMode
              ? '/secretary/doctors'
              : '/community/doctors')
        }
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
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                {Number(doctor.averageRating || 0).toFixed(1)} ({doctor.totalReviews || 0})
              </span>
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

      <section className="rounded-2xl border border-purple-100/50 bg-white/80 p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Ratings & Reviews
          </h2>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            <span>{Number(doctor.averageRating || 0).toFixed(1)}</span>
            <span>({doctor.totalReviews || 0} {doctor.totalReviews === 1 ? 'review' : 'reviews'})</span>
          </div>
        </div>

        {!isSecretary && (
          <form onSubmit={handleSubmitReview} className="mt-4 space-y-3 rounded-xl border border-purple-100/70 bg-purple-50/30 p-4">
            <div className="flex items-center gap-1.5">
              <span className="mr-2 text-xs font-medium text-[var(--text-secondary)]">Your Rating:</span>
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRatingInput(star)}
                  className="p-0.5 transition-transform hover:scale-110"
                >
                  <Star
                    className={`h-5 w-5 ${star <= ratingInput ? 'fill-amber-400 text-amber-400' : 'text-gray-300'}`}
                  />
                </button>
              ))}
            </div>

            <textarea
              rows={3}
              value={commentInput}
              onChange={(e) => setCommentInput(e.target.value)}
              placeholder="Share your experience with this doctor..."
              maxLength={1500}
              className="w-full rounded-xl border border-purple-100 bg-white px-3.5 py-2.5 text-sm text-[var(--text-primary)] outline-none focus:border-purple-300 focus:ring-2 focus:ring-purple-100"
            />

            {reviewError && (
              <p className="text-xs font-medium text-red-600">{reviewError}</p>
            )}

            <button
              type="submit"
              disabled={submittingReview}
              className="inline-flex items-center justify-center rounded-xl bg-[var(--purple-primary)] px-4 py-2 text-xs font-semibold text-white transition hover:opacity-95 disabled:opacity-60"
            >
              {submittingReview ? 'Saving...' : 'Submit Review'}
            </button>
          </form>
        )}

        <div className="mt-5 space-y-3">
          {reviewsLoading ? (
            <p className="text-xs text-[var(--text-secondary)]">Loading reviews...</p>
          ) : reviews.length === 0 ? (
            <p className="text-xs text-[var(--text-secondary)]">No reviews yet. Be the first to review!</p>
          ) : (
            reviews.map((rev) => {
              const authorName = [rev.user?.firstName, rev.user?.lastName].filter(Boolean).join(' ') || 'Resident';
              const canDelete =
                String(rev.user?._id || rev.user) === String(currentUser?._id) ||
                ['admin', 'secretary'].includes(currentUser?.role);
              return (
                <div key={rev._id} className="rounded-xl border border-purple-100/70 bg-white p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-[var(--text-primary)]">
                        {authorName}
                        {rev.user?.flatNumber ? ` • ${rev.user.flatNumber}` : ''}
                      </p>
                      <div className="mt-1 flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`h-3.5 w-3.5 ${
                              star <= (rev.rating || 0) ? 'fill-amber-400 text-amber-400' : 'text-gray-300'
                            }`}
                          />
                        ))}
                        <span className="ml-2 text-[11px] text-[var(--text-secondary)]">
                          {rev.createdAt ? new Date(rev.createdAt).toLocaleDateString() : ''}
                        </span>
                      </div>
                    </div>
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => handleDeleteReview(rev._id)}
                        className="rounded-lg p-1.5 text-red-500 hover:bg-red-50"
                        title="Delete review"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  {!!rev.comment && (
                    <p className="mt-2 whitespace-pre-line text-sm text-[var(--text-secondary)]">
                      {rev.comment}
                    </p>
                  )}
                </div>
              );
            })
          )}
        </div>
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
