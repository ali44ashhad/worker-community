import React, { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { Link, useLocation, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { ArrowLeft, FileText, Mail, Phone, Star, Trash2, Users2 } from 'lucide-react';
import { fetchSecretaryVendors } from '../../features/secretarySlice';
import { fetchCommunityVendors } from '../../features/communitySlice';
import { getApiBase } from '../../utils/apiBase';

const API_URL = getApiBase();
axios.defaults.withCredentials = true;

const VendorDetail = ({ secretaryMode = false }) => {
  const { vendorId } = useParams();
  const location = useLocation();
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const isSecretary = Boolean(secretaryMode || ['secretary', 'admin'].includes(user?.role));
  const rawSecretaryVendors = useSelector((state) => state.secretary.vendors);
  const rawCommunityVendors = useSelector((state) => state.community.vendors);

  const [reviews, setReviews] = useState([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [ratingStats, setRatingStats] = useState({ averageRating: null, totalReviews: null });
  const [ratingInput, setRatingInput] = useState(0);
  const [commentInput, setCommentInput] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState('');

  const loadReviews = async () => {
    if (!vendorId) return;
    setReviewsLoading(true);
    try {
      const res = await axios.get(`${API_URL}/api/vendors/community/${vendorId}/reviews`);
      const data = res.data?.data || {};
      setReviews(data.reviews || []);
      setRatingStats({
        averageRating: data.averageRating ?? null,
        totalReviews: data.totalReviews ?? null,
      });
    } catch {
      // Non-blocking
    } finally {
      setReviewsLoading(false);
    }
  };

  useEffect(() => {
    loadReviews();
  }, [vendorId]);

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    setReviewError('');
    if (!ratingInput && !commentInput.trim()) {
      setReviewError('Please select a star rating or write a review.');
      return;
    }
    setSubmittingReview(true);
    try {
      const res = await axios.post(`${API_URL}/api/vendors/community/${vendorId}/reviews`, {
        rating: ratingInput || null,
        comment: commentInput.trim(),
      });
      const data = res.data?.data || {};
      setRatingStats({
        averageRating: data.averageRating ?? 0,
        totalReviews: data.totalReviews ?? 0,
      });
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
      const res = await axios.delete(`${API_URL}/api/vendors/community/${vendorId}/reviews/${reviewId}`);
      const data = res.data?.data || {};
      setReviews((prev) => prev.filter((r) => r._id !== reviewId));
      setRatingStats({
        averageRating: data.averageRating ?? 0,
        totalReviews: data.totalReviews ?? 0,
      });
    } catch (err) {
      setReviewError(err.response?.data?.message || 'Unable to delete review.');
    }
  };

  const secretaryVendors = useMemo(
    () => (Array.isArray(rawSecretaryVendors) ? rawSecretaryVendors : []),
    [rawSecretaryVendors]
  );

  const communityVendors = useMemo(() => {
    if (Array.isArray(rawCommunityVendors)) return rawCommunityVendors;
    const byCat = rawCommunityVendors?.vendorsByCategory || {};
    return Object.values(byCat).flat().filter(Boolean);
  }, [rawCommunityVendors]);

  const stateVendor = location.state?.vendor || null;
  const listMatch =
    (secretaryMode ? secretaryVendors : communityVendors).find((v) => v._id === vendorId) ||
    secretaryVendors.find((v) => v._id === vendorId) ||
    communityVendors.find((v) => v._id === vendorId) ||
    null;
  const vendor = stateVendor || listMatch;

  useEffect(() => {
    if (vendor) return;
    if (secretaryMode || user?.role === 'secretary') {
      dispatch(fetchSecretaryVendors());
    } else if (user?.communityCommunName) {
      dispatch(fetchCommunityVendors({}));
    }
  }, [vendor, secretaryMode, user?.role, user?.communityCommunName, dispatch]);

  const backPath = secretaryMode ? '/secretary/vendors' : '/community/vendors';

  if (!vendor) {
    return (
      <div className="mx-auto max-w-3xl space-y-4 p-4 sm:p-6">
        <Link
          to={backPath}
          className="inline-flex items-center gap-2 rounded-xl border border-purple-100 bg-white px-4 py-2 text-sm font-semibold text-[var(--text-primary)]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Vendors
        </Link>
        <div className="rounded-2xl border border-purple-100/50 bg-white/80 p-8 text-center text-sm text-[var(--text-secondary)]">
          Vendor details not found.
        </div>
      </div>
    );
  }

  const phoneHref = vendor.phone ? `tel:${vendor.phone}` : null;
  const mailHref = vendor.email ? `mailto:${vendor.email}` : null;

  return (
    <div className="mx-auto max-w-3xl space-y-5 p-4 sm:p-6">
      <Link
        to={backPath}
        className="inline-flex items-center gap-2 rounded-xl border border-purple-100 bg-white px-4 py-2 text-sm font-semibold text-[var(--text-primary)]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Vendors
      </Link>

      <section className="overflow-hidden rounded-2xl border border-purple-100/50 bg-white/80 p-5 shadow-sm sm:p-6">
        <div className="flex items-start gap-4">
          {vendor.profileImageUrl ? (
            <img
              src={vendor.profileImageUrl}
              alt={vendor.name}
              className="h-20 w-20 rounded-2xl border border-purple-100 object-cover"
            />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-purple-50 text-[var(--purple-primary)]">
              <Users2 className="h-7 w-7" />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <h1 className="text-xl font-semibold text-[var(--text-primary)]">{vendor.name}</h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              {vendor.service || vendor.category}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {!!vendor.category && (
                <span className="inline-block rounded-full bg-purple-50 px-2.5 py-1 text-xs font-medium text-[var(--purple-primary)]">
                  {vendor.category}
                </span>
              )}
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                {Number(ratingStats.averageRating ?? vendor.averageRating ?? 0).toFixed(1)} (
                {ratingStats.totalReviews ?? vendor.totalReviews ?? 0})
              </span>
            </div>
          </div>
        </div>

        {vendor.description && (
          <div
            className="mt-5 min-w-0 max-w-full overflow-hidden whitespace-normal break-words text-sm leading-relaxed text-[var(--text-secondary)] [overflow-wrap:anywhere] [&_*]:max-w-full [&_*]:!whitespace-normal [&_p]:mb-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5"
            dangerouslySetInnerHTML={{
              __html: String(vendor.description).replace(/&nbsp;|\u00A0/gi, ' '),
            }}
          />
        )}

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-purple-100/70 p-3">
            <p className="text-[11px] font-semibold text-[var(--text-secondary)]">Phone</p>
            <p className="mt-1 text-sm font-medium text-[var(--text-primary)]">{vendor.phone || '—'}</p>
          </div>
          <div className="rounded-xl border border-purple-100/70 p-3">
            <p className="text-[11px] font-semibold text-[var(--text-secondary)]">Email</p>
            <p className="mt-1 text-sm font-medium text-[var(--text-primary)]">{vendor.email || '—'}</p>
          </div>
        </div>

        {(vendor.documents || []).length > 0 && (
          <div className="mt-5">
            <p className="mb-2 text-xs font-semibold text-[var(--text-secondary)]">
              Uploaded Documents ({vendor.documents.length})
            </p>
            <div className="flex flex-wrap gap-2">
              {vendor.documents.map((doc) => (
                <a
                  key={doc.publicId || doc._id || doc.url}
                  href={doc.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border border-purple-100 bg-white px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-purple-50"
                >
                  <FileText className="h-4 w-4 text-[var(--purple-primary)]" />
                  {doc.name || 'Document'}
                </a>
              ))}
            </div>
          </div>
        )}

        <div className="mt-5 flex flex-wrap gap-2">
          <a
            href={phoneHref || undefined}
            className={`inline-flex items-center gap-2 rounded-xl border border-purple-100 bg-white px-4 py-2.5 text-sm font-semibold text-[var(--text-primary)] hover:bg-purple-50 ${
              phoneHref ? '' : 'pointer-events-none opacity-50'
            }`}
          >
            <Phone className="h-4 w-4 text-[var(--purple-primary)]" />
            Call
          </a>
          <a
            href={mailHref || undefined}
            className={`inline-flex items-center gap-2 rounded-xl border border-purple-100 bg-white px-4 py-2.5 text-sm font-semibold text-[var(--text-primary)] hover:bg-purple-50 ${
              mailHref ? '' : 'pointer-events-none opacity-50'
            }`}
          >
            <Mail className="h-4 w-4 text-[var(--purple-primary)]" />
            Email
          </a>
        </div>
      </section>

      <section className="rounded-2xl border border-purple-100/50 bg-white/80 p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Ratings & Reviews
          </h2>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            <span>{Number(ratingStats.averageRating ?? vendor.averageRating ?? 0).toFixed(1)}</span>
            <span>
              ({ratingStats.totalReviews ?? vendor.totalReviews ?? 0}{' '}
              {(ratingStats.totalReviews ?? vendor.totalReviews ?? 0) === 1 ? 'review' : 'reviews'})
            </span>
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
              placeholder="Share your experience with this vendor..."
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
                String(rev.user?._id || rev.user) === String(user?._id) ||
                ['admin', 'secretary'].includes(user?.role);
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

export default VendorDetail;

