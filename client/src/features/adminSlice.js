import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axios from "axios";
import { toast } from "react-hot-toast";
import { getApiBase } from "../utils/apiBase";
import { shouldToastApiMessage } from "../utils/apiToast";

const API_URL = getApiBase();
axios.defaults.withCredentials = true;

/* ----------------- THUNKS ----------------- */

// Get admin dashboard stats
export const getAdminDashboardStats = createAsyncThunk(
  "admin/getDashboardStats",
  async (_, { rejectWithValue }) => {
    try {
      const res = await axios.get(`${API_URL}/api/admin/dashboard-stats`);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || "Failed to fetch dashboard stats");
    }
  }
);

export const getAdminAnalytics = createAsyncThunk(
  "admin/getAnalytics",
  async ({ days = 7, platform = "all", community = "", from = "", to = "" } = {}, { rejectWithValue }) => {
    try {
      const params = new URLSearchParams();
      params.append("days", String(days));
      params.append("platform", platform);
      if (community) params.append("community", community);
      if (from) params.append("from", from);
      if (to) params.append("to", to);
      const res = await axios.get(`${API_URL}/api/analytics/admin?${params.toString()}`);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || "Failed to fetch analytics");
    }
  }
);

// Get all providers (admin) with pagination
export const getAllProvidersAdmin = createAsyncThunk(
  "admin/getAllProviders",
  async ({ page = 1, limit = 10, search = '' } = {}, { rejectWithValue }) => {
    try {
      const params = new URLSearchParams();
      params.append('page', page.toString());
      params.append('limit', limit.toString());
      if (search.trim()) {
        params.append('search', search.trim());
      }
      const res = await axios.get(`${API_URL}/api/admin/all-providers?${params.toString()}`);
      return {
        providers: res.data.providers,
        pagination: res.data.pagination
      };
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || "Failed to fetch providers");
    }
  }
);

// Get all users (admin) with pagination
export const getAllUsersAdmin = createAsyncThunk(
  "admin/getAllUsers",
  async (
    { page = 1, limit = 10, search = '', joinedFrom = '', joinedTo = '', community = '' } = {},
    { rejectWithValue }
  ) => {
    try {
      const params = new URLSearchParams();
      params.append('page', page.toString());
      params.append('limit', limit.toString());
      if (search.trim()) {
        params.append('search', search.trim());
      }
      if (joinedFrom) {
        params.append('joinedFrom', joinedFrom);
      }
      if (joinedTo) {
        params.append('joinedTo', joinedTo);
      }
      if (community) {
        params.append('community', community);
      }
      const res = await axios.get(`${API_URL}/api/admin/all-users?${params.toString()}`);
      return {
        users: res.data.users,
        usersPagination: res.data.pagination
      };
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || "Failed to fetch users");
    }
  }
);

/** Fetch users for Excel export without touching the table list state. */
export const exportUsersAdmin = createAsyncThunk(
  "admin/exportUsers",
  async (
    { limit = 1000, search = '', joinedFrom = '', joinedTo = '', community = '' } = {},
    { rejectWithValue }
  ) => {
    try {
      const params = new URLSearchParams();
      params.append('page', '1');
      params.append('limit', String(Math.min(Math.max(Number(limit) || 1000, 1), 5000)));
      if (search.trim()) params.append('search', search.trim());
      if (joinedFrom) params.append('joinedFrom', joinedFrom);
      if (joinedTo) params.append('joinedTo', joinedTo);
      if (community) params.append('community', community);
      const res = await axios.get(`${API_URL}/api/admin/all-users?${params.toString()}`);
      return {
        users: res.data.users || [],
        totalUsers: res.data.pagination?.totalUsers ?? (res.data.users || []).length,
      };
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || "Failed to export users");
    }
  }
);

// Activate/deactivate user (admin)
export const updateUserStatusAdmin = createAsyncThunk(
  "admin/updateUserStatus",
  async ({ userId, isActive }, { rejectWithValue }) => {
    try {
      const res = await axios.patch(`${API_URL}/api/admin/user-status/${userId}`, { isActive });
      toast.success(res.data?.message || "User status updated.");
      return res.data.user;
    } catch (err) {
      const message = err.response?.data?.message || "Failed to update user status";
      if (shouldToastApiMessage(message, err.response?.status, err.response?.data)) toast.error(message);
      return rejectWithValue(message);
    }
  }
);

// Get one user profile (admin)
export const getUserByIdAdmin = createAsyncThunk(
  "admin/getUserById",
  async (userId, { rejectWithValue }) => {
    try {
      const res = await axios.get(`${API_URL}/api/admin/users/${userId}`);
      return res.data.user;
    } catch (err) {
      const message = err.response?.data?.message || "Failed to load user profile";
      if (shouldToastApiMessage(message, err.response?.status, err.response?.data)) toast.error(message);
      return rejectWithValue(message);
    }
  }
);

// Change user community (admin)
export const updateUserCommunityAdmin = createAsyncThunk(
  "admin/updateUserCommunity",
  async ({ userId, mode, communityCommunName, requestedCommunityName, accountStatus }, { rejectWithValue }) => {
    try {
      const res = await axios.patch(`${API_URL}/api/admin/users/${userId}/community`, {
        mode,
        communityCommunName,
        requestedCommunityName,
        accountStatus,
      });
      toast.success(res.data?.message || "User community updated.");
      return res.data.user;
    } catch (err) {
      const message = err.response?.data?.message || "Failed to update user community";
      if (shouldToastApiMessage(message, err.response?.status, err.response?.data)) toast.error(message);
      return rejectWithValue(message);
    }
  }
);

// Update provider details (admin)
export const updateProviderDetails = createAsyncThunk(
  "admin/updateProviderDetails",
  async ({ providerId, bio }, { rejectWithValue }) => {
    try {
      const res = await axios.put(`${API_URL}/api/admin/update-provider/${providerId}`, { bio });
      return res.data.provider;
    } catch (err) {
      const message = err.response?.data?.message || "Failed to update provider";
      if (shouldToastApiMessage(message, err.response?.status, err.response?.data)) toast.error(message);
      return rejectWithValue(err.response?.data?.message || "Failed to update provider");
    }
  }
);

// Update provider user details (admin)
export const updateProviderUserDetails = createAsyncThunk(
  "admin/updateProviderUserDetails",
  async ({ providerId, firstName, lastName, email, phoneNumber, addressLine1, addressLine2, city, state, zip }, { rejectWithValue }) => {
    try {
      const res = await axios.put(`${API_URL}/api/admin/update-provider-user/${providerId}`, {
        firstName,
        lastName,
        email,
        phoneNumber,
        addressLine1,
        addressLine2,
        city,
        state,
        zip
      });
      toast.success("Provider updated successfully");
      return res.data.provider;
    } catch (err) {
      const message = err.response?.data?.message || "Failed to update provider";
      if (shouldToastApiMessage(message, err.response?.status, err.response?.data)) toast.error(message);
      return rejectWithValue(err.response?.data?.message || "Failed to update provider");
    }
  }
);

// Get all services (admin) with pagination
export const getAllServicesAdmin = createAsyncThunk(
  "admin/getAllServices",
  async ({ page = 1, limit = 10, search = '' } = {}, { rejectWithValue }) => {
    try {
      const params = new URLSearchParams();
      params.append('page', page.toString());
      params.append('limit', limit.toString());
      if (search.trim()) {
        params.append('search', search.trim());
      }
      const res = await axios.get(`${API_URL}/api/admin/all-services?${params.toString()}`);
      return {
        services: res.data.services,
        pagination: res.data.pagination
      };
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || "Failed to fetch services");
    }
  }
);

// Update service details (admin)
export const updateServiceDetails = createAsyncThunk(
  "admin/updateServiceDetails",
  async ({ serviceId, formData }, { rejectWithValue }) => {
    try {
      const res = await axios.put(`${API_URL}/api/admin/update-service/${serviceId}`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      toast.success("Service updated successfully");
      return res.data.service;
    } catch (err) {
      const message = err.response?.data?.message || "Failed to update service";
      if (shouldToastApiMessage(message, err.response?.status, err.response?.data)) toast.error(message);
      return rejectWithValue(err.response?.data?.message || "Failed to update service");
    }
  }
);

// Set service cover image (admin) — first image is shown on service cards
export const setServiceCoverImage = createAsyncThunk(
  "admin/setServiceCoverImage",
  async ({ serviceId, publicId }, { rejectWithValue }) => {
    try {
      const res = await axios.patch(`${API_URL}/api/admin/service/${serviceId}/cover-image`, {
        publicId,
      });
      toast.success(res.data?.message || "Cover image updated");
      return { serviceId, service: res.data.service };
    } catch (err) {
      const message = err.response?.data?.message || "Failed to update cover image";
      if (shouldToastApiMessage(message, err.response?.status, err.response?.data)) toast.error(message);
      return rejectWithValue(err.response?.data?.message || "Failed to update cover image");
    }
  }
);

// Delete service image (admin)
export const deleteServiceImage = createAsyncThunk(
  "admin/deleteServiceImage",
  async ({ serviceId, imagePublicId }, { rejectWithValue }) => {
    try {
      // Use query parameter to handle public_id with forward slashes
      const encodedPublicId = encodeURIComponent(imagePublicId);
      const res = await axios.delete(`${API_URL}/api/admin/service/${serviceId}/image?publicId=${encodedPublicId}`);
      toast.success("Image deleted successfully");
      return { serviceId, service: res.data.service };
    } catch (err) {
      const message = err.response?.data?.message || "Failed to delete image";
      if (shouldToastApiMessage(message, err.response?.status, err.response?.data)) toast.error(message);
      return rejectWithValue(err.response?.data?.message || "Failed to delete image");
    }
  }
);

// Delete service PDF (admin)
export const deleteServicePDF = createAsyncThunk(
  "admin/deleteServicePDF",
  async ({ serviceId, pdfPublicId }, { rejectWithValue }) => {
    try {
      // Use query parameter to handle public_id with forward slashes
      const encodedPublicId = encodeURIComponent(pdfPublicId);
      const res = await axios.delete(`${API_URL}/api/admin/service/${serviceId}/pdf?publicId=${encodedPublicId}`);
      toast.success("PDF deleted successfully");
      return { serviceId, service: res.data.service };
    } catch (err) {
      const message = err.response?.data?.message || "Failed to delete PDF";
      if (shouldToastApiMessage(message, err.response?.status, err.response?.data)) toast.error(message);
      return rejectWithValue(err.response?.data?.message || "Failed to delete PDF");
    }
  }
);

// Get category clicks (admin)
export const getCategoryClicks = createAsyncThunk(
  "admin/getCategoryClicks",
  async ({ page = 1, limit = 10 } = {}, { rejectWithValue }) => {
    try {
      const params = new URLSearchParams();
      params.append("page", page.toString());
      params.append("limit", limit.toString());
      const res = await axios.get(`${API_URL}/api/admin/category-clicks?${params.toString()}`);
      return {
        categoryClicks: res.data.data,
        categoryClicksPagination: res.data.pagination,
      };
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || "Failed to fetch category clicks");
    }
  }
);

// Get provider clicks (admin)
export const getProviderClicks = createAsyncThunk(
  "admin/getProviderClicks",
  async ({ page = 1, limit = 10 } = {}, { rejectWithValue }) => {
    try {
      const params = new URLSearchParams();
      params.append("page", page.toString());
      params.append("limit", limit.toString());
      const res = await axios.get(`${API_URL}/api/admin/provider-clicks?${params.toString()}`);
      return {
        providerClicks: res.data.data,
        providerClicksPagination: res.data.pagination,
      };
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || "Failed to fetch provider clicks");
    }
  }
);

// ========================== CATEGORIES (Public) ==========================
export const getActiveCategories = createAsyncThunk(
  "admin/getActiveCategories",
  async (_, { rejectWithValue }) => {
    try {
      const res = await axios.get(`${API_URL}/api/categories`);
      return res.data.categories;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || "Failed to fetch categories");
    }
  },
  {
    condition: (_, { getState }) => {
      const status = getState().admin.activeCategoriesStatus;
      return status !== "loading" && status !== "succeeded";
    },
  }
);

// ========================== CATEGORIES (Admin) ==========================
export const getAllCategoriesAdmin = createAsyncThunk(
  "admin/getAllCategories",
  async ({ page = 1, limit = 50, search = "" } = {}, { rejectWithValue }) => {
    try {
      const params = new URLSearchParams();
      params.append("page", page.toString());
      params.append("limit", limit.toString());
      if (search.trim()) params.append("search", search.trim());
      const res = await axios.get(`${API_URL}/api/admin/categories?${params.toString()}`);
      return { categories: res.data.categories, pagination: res.data.pagination };
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || "Failed to fetch categories");
    }
  }
);

export const createCategoryAdmin = createAsyncThunk(
  "admin/createCategory",
  async ({ name, subCategories = [], keywords = [], icon, isActive = true }, { rejectWithValue }) => {
    try {
      const res = await axios.post(`${API_URL}/api/admin/categories`, {
        name,
        subCategories,
        keywords,
        icon,
        isActive: Boolean(isActive),
      });
      toast.success(res.data?.message || "Category created.");
      return res.data.category;
    } catch (err) {
      const message = err.response?.data?.message || "Failed to create category";
      if (shouldToastApiMessage(message, err.response?.status, err.response?.data)) toast.error(message);
      return rejectWithValue(message);
    }
  }
);

export const updateCategoryAdmin = createAsyncThunk(
  "admin/updateCategory",
  async ({ categoryId, patch }, { rejectWithValue }) => {
    try {
      const res = await axios.put(`${API_URL}/api/admin/categories/${categoryId}`, patch);
      toast.success(res.data?.message || "Category updated.");
      return res.data.category;
    } catch (err) {
      const message = err.response?.data?.message || "Failed to update category";
      if (shouldToastApiMessage(message, err.response?.status, err.response?.data)) toast.error(message);
      return rejectWithValue(message);
    }
  }
);

export const updateCategoryStatusAdmin = createAsyncThunk(
  "admin/updateCategoryStatus",
  async ({ categoryId, isActive }, { rejectWithValue }) => {
    try {
      const res = await axios.patch(`${API_URL}/api/admin/categories/${categoryId}/status`, { isActive });
      toast.success(res.data?.message || "Category status updated.");
      return res.data.category;
    } catch (err) {
      const message = err.response?.data?.message || "Failed to update category status";
      if (shouldToastApiMessage(message, err.response?.status, err.response?.data)) toast.error(message);
      return rejectWithValue(message);
    }
  }
);

export const getSecretariesAdmin = createAsyncThunk(
  "admin/getSecretaries",
  async (_, { rejectWithValue }) => {
    try {
      const res = await axios.get(`${API_URL}/api/admin/secretaries`);
      return res.data?.data?.secretaries || [];
    } catch (err) {
      const message = err.response?.data?.message || "Failed to load secretaries";
      if (shouldToastApiMessage(message, err.response?.status, err.response?.data)) toast.error(message);
      return rejectWithValue(message);
    }
  }
);

export const createSecretaryAdmin = createAsyncThunk(
  "admin/createSecretary",
  async (payload, { rejectWithValue }) => {
    try {
      const res = await axios.post(`${API_URL}/api/admin/secretaries`, payload);
      toast.success(res.data?.message || "Secretary created.");
      return res.data.user;
    } catch (err) {
      const message = err.response?.data?.message || "Failed to create secretary";
      if (shouldToastApiMessage(message, err.response?.status, err.response?.data)) toast.error(message);
      return rejectWithValue(message);
    }
  }
);

export const updateSecretaryDetailsAdmin = createAsyncThunk(
  "admin/updateSecretaryDetails",
  async ({ userId, email, firstName, lastName }, { rejectWithValue }) => {
    try {
      const res = await axios.patch(`${API_URL}/api/admin/secretaries/${userId}`, {
        email,
        firstName,
        lastName,
      });
      toast.success(res.data?.message || "Secretary updated.");
      return res.data?.data?.user;
    } catch (err) {
      const message = err.response?.data?.message || "Failed to update secretary";
      if (shouldToastApiMessage(message, err.response?.status, err.response?.data)) toast.error(message);
      return rejectWithValue(message);
    }
  }
);

export const fetchAdminReviews = createAsyncThunk(
  "admin/fetchReviews",
  async ({ page = 1, limit = 10, search = "" } = {}, { rejectWithValue }) => {
    try {
      const params = new URLSearchParams();
      params.append("page", String(page));
      params.append("limit", String(limit));
      if (search.trim()) params.append("search", search.trim());
      const res = await axios.get(`${API_URL}/api/admin/reviews?${params.toString()}`);
      return {
        reviews: res.data?.reviews || [],
        pagination: res.data?.pagination || null,
      };
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || "Failed to load reviews");
    }
  }
);

export const updateAdminReview = createAsyncThunk(
  "admin/updateReview",
  async ({ commentId, comment, rating }, { rejectWithValue }) => {
    try {
      const res = await axios.put(`${API_URL}/api/admin/reviews/${commentId}`, { comment, rating });
      toast.success(res.data?.message || "Review updated.");
      return res.data?.review;
    } catch (err) {
      const message = err.response?.data?.message || "Failed to update review";
      if (shouldToastApiMessage(message, err.response?.status, err.response?.data)) toast.error(message);
      return rejectWithValue(message);
    }
  }
);

export const deleteAdminReview = createAsyncThunk(
  "admin/deleteReview",
  async (commentId, { rejectWithValue }) => {
    try {
      const res = await axios.delete(`${API_URL}/api/admin/reviews/${commentId}`);
      toast.success(res.data?.message || "Review deleted.");
      return commentId;
    } catch (err) {
      const message = err.response?.data?.message || "Failed to delete review";
      if (shouldToastApiMessage(message, err.response?.status, err.response?.data)) toast.error(message);
      return rejectWithValue(message);
    }
  }
);

export const fetchAdminBanners = createAsyncThunk(
  "admin/fetchBanners",
  async (_, { rejectWithValue }) => {
    try {
      const res = await axios.get(`${API_URL}/api/admin/banners`);
      return res.data?.banners || [];
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || "Failed to load banners");
    }
  }
);

export const createAdminBanner = createAsyncThunk(
  "admin/createBanner",
  async (file, { rejectWithValue }) => {
    try {
      const formData = new FormData();
      formData.append("image", file);
      const res = await axios.post(`${API_URL}/api/admin/banners`, formData);
      toast.success(res.data?.message || "Banner uploaded.");
      return res.data?.banner;
    } catch (err) {
      const message = err.response?.data?.message || "Failed to upload banner";
      if (shouldToastApiMessage(message, err.response?.status, err.response?.data)) toast.error(message);
      return rejectWithValue(message);
    }
  }
);

export const updateAdminBannerStatus = createAsyncThunk(
  "admin/updateBannerStatus",
  async ({ bannerId, isActive }, { rejectWithValue }) => {
    try {
      const res = await axios.patch(`${API_URL}/api/admin/banners/${bannerId}/status`, { isActive });
      toast.success(res.data?.message || "Banner status updated.");
      return res.data?.banner;
    } catch (err) {
      const message = err.response?.data?.message || "Failed to update banner status";
      if (shouldToastApiMessage(message, err.response?.status, err.response?.data)) toast.error(message);
      return rejectWithValue(message);
    }
  }
);

export const deleteAdminBanner = createAsyncThunk(
  "admin/deleteBanner",
  async (bannerId, { rejectWithValue }) => {
    try {
      const res = await axios.delete(`${API_URL}/api/admin/banners/${bannerId}`);
      toast.success(res.data?.message || "Banner deleted.");
      return bannerId;
    } catch (err) {
      const message = err.response?.data?.message || "Failed to delete banner";
      if (shouldToastApiMessage(message, err.response?.status, err.response?.data)) toast.error(message);
      return rejectWithValue(message);
    }
  }
);

export const fetchAdminLocalities = createAsyncThunk(
  "admin/fetchLocalities",
  async (_, { rejectWithValue }) => {
    try {
      const res = await axios.get(`${API_URL}/api/admin/localities`);
      return res.data?.localities || [];
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || "Failed to load localities");
    }
  }
);

export const createAdminLocality = createAsyncThunk(
  "admin/createLocality",
  async (payload, { rejectWithValue }) => {
    try {
      const res = await axios.post(`${API_URL}/api/admin/localities`, payload);
      toast.success(res.data?.message || "Locality created.");
      return res.data?.locality;
    } catch (err) {
      const message = err.response?.data?.message || "Failed to create locality";
      if (shouldToastApiMessage(message, err.response?.status, err.response?.data)) toast.error(message);
      return rejectWithValue(message);
    }
  }
);

export const updateAdminLocality = createAsyncThunk(
  "admin/updateLocality",
  async ({ localityId, data }, { rejectWithValue }) => {
    try {
      const res = await axios.patch(`${API_URL}/api/admin/localities/${localityId}`, data);
      return res.data?.locality;
    } catch (err) {
      const message = err.response?.data?.message || "Failed to update locality";
      if (shouldToastApiMessage(message, err.response?.status, err.response?.data)) toast.error(message);
      return rejectWithValue(message);
    }
  }
);

export const deleteAdminLocality = createAsyncThunk(
  "admin/deleteLocality",
  async (localityId, { rejectWithValue }) => {
    try {
      await axios.delete(`${API_URL}/api/admin/localities/${localityId}`);
      toast.success("Locality deleted.");
      return localityId;
    } catch (err) {
      const message = err.response?.data?.message || "Failed to delete locality";
      if (shouldToastApiMessage(message, err.response?.status, err.response?.data)) toast.error(message);
      return rejectWithValue(message);
    }
  }
);

export const fetchAdminBusinessCategories = createAsyncThunk(
  "admin/fetchBusinessCategories",
  async ({ search = "" } = {}, { rejectWithValue }) => {
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.append("search", search.trim());
      const qs = params.toString();
      const res = await axios.get(`${API_URL}/api/admin/business-categories${qs ? `?${qs}` : ""}`);
      return res.data?.data?.categories || [];
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || "Failed to load business categories");
    }
  }
);

export const createAdminBusinessCategory = createAsyncThunk(
  "admin/createBusinessCategory",
  async ({ name, subCategories, sortOrder, isActive }, { rejectWithValue }) => {
    try {
      const res = await axios.post(`${API_URL}/api/admin/business-categories`, {
        name,
        subCategories,
        sortOrder,
        isActive,
      });
      toast.success(res.data?.message || "Business category created.");
      return res.data?.data?.category;
    } catch (err) {
      const message = err.response?.data?.message || "Failed to create business category";
      if (shouldToastApiMessage(message, err.response?.status, err.response?.data)) toast.error(message);
      return rejectWithValue(message);
    }
  }
);

export const updateAdminBusinessCategory = createAsyncThunk(
  "admin/updateBusinessCategory",
  async ({ categoryId, name, subCategories, sortOrder, isActive }, { rejectWithValue }) => {
    try {
      const res = await axios.put(`${API_URL}/api/admin/business-categories/${categoryId}`, {
        name,
        subCategories,
        sortOrder,
        isActive,
      });
      toast.success(res.data?.message || "Business category updated.");
      return res.data?.data?.category;
    } catch (err) {
      const message = err.response?.data?.message || "Failed to update business category";
      if (shouldToastApiMessage(message, err.response?.status, err.response?.data)) toast.error(message);
      return rejectWithValue(message);
    }
  }
);

export const updateAdminBusinessCategoryStatus = createAsyncThunk(
  "admin/updateBusinessCategoryStatus",
  async ({ categoryId, isActive }, { rejectWithValue }) => {
    try {
      const res = await axios.patch(`${API_URL}/api/admin/business-categories/${categoryId}/status`, {
        isActive,
      });
      toast.success(res.data?.message || "Business category status updated.");
      return res.data?.data?.category;
    } catch (err) {
      const message = err.response?.data?.message || "Failed to update category status";
      if (shouldToastApiMessage(message, err.response?.status, err.response?.data)) toast.error(message);
      return rejectWithValue(message);
    }
  }
);

/* ----------------- SLICE ----------------- */

const adminSlice = createSlice({
  name: "admin",
  initialState: {
    dashboardStats: null,
    analytics: null,
    analyticsLoading: false,
    analyticsError: null,
    providers: [],
    users: [],
    pagination: {
      currentPage: 1,
      totalPages: 1,
      totalProviders: 0,
      hasNextPage: false,
      hasPrevPage: false,
      limit: 10
    },
    services: [],
    usersPagination: {
      currentPage: 1,
      totalPages: 1,
      totalUsers: 0,
      hasNextPage: false,
      hasPrevPage: false,
      limit: 10
    },
    servicesPagination: {
      currentPage: 1,
      totalPages: 1,
      totalServices: 0,
      hasNextPage: false,
      hasPrevPage: false,
      limit: 10
    },
    activeCategories: [],
    activeCategoriesStatus: "idle",
    categoriesAdmin: [],
    categoriesAdminPagination: {
      currentPage: 1,
      totalPages: 1,
      totalCategories: 0,
      hasNextPage: false,
      hasPrevPage: false,
      limit: 50,
    },
    categoryClicks: [],
    categoryClicksPagination: {
      currentPage: 1,
      totalPages: 1,
      totalCategories: 0,
      hasNextPage: false,
      hasPrevPage: false,
      limit: 10,
    },
    providerClicks: [],
    providerClicksPagination: {
      currentPage: 1,
      totalPages: 1,
      totalProviders: 0,
      hasNextPage: false,
      hasPrevPage: false,
      limit: 10,
    },
    secretaries: [],
    secretariesLoading: false,
    reviews: [],
    reviewsLoading: false,
    reviewsError: null,
    reviewsPagination: null,
    reviewsRequestId: null,
    reviewUpdating: false,
    reviewDeletingId: null,
    banners: [],
    bannersLoading: false,
    bannersError: null,
    bannerUploading: false,
    bannerDeletingId: null,
    localities: [],
    localitiesLoading: false,
    localitiesError: null,
    localitySaving: false,
    businessCategoriesAdmin: [],
    businessCategoriesAdminLoading: false,
    businessCategoriesAdminError: null,
    businessCategorySaving: false,
    isLoading: false,
    error: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(getAdminAnalytics.pending, (state) => {
        state.analyticsLoading = true;
        state.analyticsError = null;
      })
      .addCase(getAdminAnalytics.fulfilled, (state, action) => {
        state.analyticsLoading = false;
        state.analytics = action.payload;
      })
      .addCase(getAdminAnalytics.rejected, (state, action) => {
        state.analyticsLoading = false;
        state.analyticsError = action.payload;
      })
      // Get dashboard stats
      .addCase(getAdminDashboardStats.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(getAdminDashboardStats.fulfilled, (state, action) => {
        state.isLoading = false;
        state.dashboardStats = action.payload;
      })
      .addCase(getAdminDashboardStats.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })
      // Get all providers
      .addCase(getAllProvidersAdmin.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(getAllProvidersAdmin.fulfilled, (state, action) => {
        state.isLoading = false;
        state.providers = action.payload.providers;
        state.pagination = action.payload.pagination;
      })
      .addCase(getAllProvidersAdmin.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })
      // Get all users
      .addCase(getAllUsersAdmin.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(getAllUsersAdmin.fulfilled, (state, action) => {
        state.isLoading = false;
        state.users = action.payload.users;
        state.usersPagination = action.payload.usersPagination;
      })
      .addCase(getAllUsersAdmin.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })
      // Update user status
      .addCase(updateUserStatusAdmin.fulfilled, (state, action) => {
        const updatedUser = action.payload;
        const index = state.users.findIndex((u) => u._id === updatedUser._id);
        if (index !== -1) {
          state.users[index] = { ...state.users[index], ...updatedUser };
        }
      })
      // Update user community
      .addCase(updateUserCommunityAdmin.fulfilled, (state, action) => {
        const updatedUser = action.payload;
        const index = state.users.findIndex((u) => u._id === updatedUser._id);
        if (index !== -1) {
          state.users[index] = { ...state.users[index], ...updatedUser };
        }
      })
      // Update provider details
      .addCase(updateProviderDetails.fulfilled, (state, action) => {
        const updatedProvider = action.payload;
        const index = state.providers.findIndex((p) => p._id === updatedProvider._id);
        if (index !== -1) {
          state.providers[index] = updatedProvider;
        }
      })
      // Update provider user details
      .addCase(updateProviderUserDetails.fulfilled, (state, action) => {
        const updatedProvider = action.payload;
        const index = state.providers.findIndex((p) => p._id === updatedProvider._id);
        if (index !== -1) {
          state.providers[index] = updatedProvider;
        }
      })
      // Get all services
      .addCase(getAllServicesAdmin.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(getAllServicesAdmin.fulfilled, (state, action) => {
        state.isLoading = false;
        state.services = action.payload.services;
        state.servicesPagination = action.payload.pagination;
      })
      .addCase(getAllServicesAdmin.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })
      // Update service details
      .addCase(updateServiceDetails.fulfilled, (state, action) => {
        const updatedService = action.payload;
        const index = state.services.findIndex((s) => s._id === updatedService._id);
        if (index !== -1) {
          state.services[index] = updatedService;
        }
      })
      // Delete service image
      .addCase(deleteServiceImage.fulfilled, (state, action) => {
        const { serviceId, service } = action.payload;
        const index = state.services.findIndex((s) => s._id === serviceId);
        if (index !== -1) {
          state.services[index] = service;
        }
      })
      // Set service cover image
      .addCase(setServiceCoverImage.fulfilled, (state, action) => {
        const { serviceId, service } = action.payload;
        const index = state.services.findIndex((s) => s._id === serviceId);
        if (index !== -1) {
          state.services[index] = service;
        }
        state.providers = (state.providers || []).map((provider) => {
          if (!provider.serviceOfferings?.length) return provider;
          const offeringIndex = provider.serviceOfferings.findIndex((o) => o._id === serviceId);
          if (offeringIndex === -1) return provider;
          const nextOfferings = [...provider.serviceOfferings];
          nextOfferings[offeringIndex] = service;
          return { ...provider, serviceOfferings: nextOfferings };
        });
      })
      // Delete service PDF
      .addCase(deleteServicePDF.fulfilled, (state, action) => {
        const { serviceId, service } = action.payload;
        const index = state.services.findIndex((s) => s._id === serviceId);
        if (index !== -1) {
          state.services[index] = service;
        }
      })
      // Get category clicks
      .addCase(getCategoryClicks.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(getCategoryClicks.fulfilled, (state, action) => {
        state.isLoading = false;
        state.categoryClicks = action.payload.categoryClicks;
        state.categoryClicksPagination = action.payload.categoryClicksPagination;
      })
      .addCase(getCategoryClicks.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })
      // Get provider clicks
      .addCase(getProviderClicks.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(getProviderClicks.fulfilled, (state, action) => {
        state.isLoading = false;
        state.providerClicks = action.payload.providerClicks;
        state.providerClicksPagination = action.payload.providerClicksPagination;
      })
      .addCase(getProviderClicks.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      // Get active categories (public)
      .addCase(getActiveCategories.pending, (state) => {
        state.isLoading = true;
        state.error = null;
        state.activeCategoriesStatus = "loading";
      })
      .addCase(getActiveCategories.fulfilled, (state, action) => {
        state.isLoading = false;
        state.activeCategories = action.payload || [];
        state.activeCategoriesStatus = "succeeded";
      })
      .addCase(getActiveCategories.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
        state.activeCategoriesStatus = "failed";
      })

      // Admin categories list
      .addCase(getAllCategoriesAdmin.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(getAllCategoriesAdmin.fulfilled, (state, action) => {
        state.isLoading = false;
        state.categoriesAdmin = action.payload.categories || [];
        state.categoriesAdminPagination = action.payload.pagination || state.categoriesAdminPagination;
      })
      .addCase(getAllCategoriesAdmin.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      // Create category
      .addCase(createCategoryAdmin.fulfilled, (state, action) => {
        // Prepend so user sees it immediately
        state.categoriesAdmin = [action.payload, ...state.categoriesAdmin];
      })

      // Update category
      .addCase(updateCategoryAdmin.fulfilled, (state, action) => {
        const updated = action.payload;
        const idx = state.categoriesAdmin.findIndex((c) => c._id === updated._id);
        if (idx !== -1) state.categoriesAdmin[idx] = updated;
      })

      // Update category status
      .addCase(updateCategoryStatusAdmin.fulfilled, (state, action) => {
        const updated = action.payload;
        const idx = state.categoriesAdmin.findIndex((c) => c._id === updated._id);
        if (idx !== -1) state.categoriesAdmin[idx] = updated;
      })

      .addCase(getSecretariesAdmin.pending, (state) => {
        state.secretariesLoading = true;
        state.error = null;
      })
      .addCase(getSecretariesAdmin.fulfilled, (state, action) => {
        state.secretariesLoading = false;
        state.secretaries = action.payload;
      })
      .addCase(getSecretariesAdmin.rejected, (state, action) => {
        state.secretariesLoading = false;
        state.error = action.payload;
      })
      .addCase(createSecretaryAdmin.pending, (state) => {
        state.secretariesLoading = true;
        state.error = null;
      })
      .addCase(createSecretaryAdmin.fulfilled, (state, action) => {
        state.secretariesLoading = false;
        if (action.payload) {
          state.secretaries = [action.payload, ...state.secretaries];
        }
      })
      .addCase(createSecretaryAdmin.rejected, (state, action) => {
        state.secretariesLoading = false;
        state.error = action.payload;
      })
      .addCase(updateSecretaryDetailsAdmin.fulfilled, (state, action) => {
        const updated = action.payload;
        if (!updated?._id) return;
        state.secretaries = (state.secretaries || []).map((u) => (u._id === updated._id ? updated : u));
      })
      .addCase(fetchAdminReviews.pending, (state, action) => {
        state.reviewsLoading = true;
        state.reviewsError = null;
        state.reviewsRequestId = action.meta.requestId;
      })
      .addCase(fetchAdminReviews.fulfilled, (state, action) => {
        if (state.reviewsRequestId !== action.meta.requestId) return;
        state.reviewsLoading = false;
        state.reviews = action.payload.reviews || [];
        state.reviewsPagination = action.payload.pagination;
      })
      .addCase(fetchAdminReviews.rejected, (state, action) => {
        if (state.reviewsRequestId !== action.meta.requestId) return;
        state.reviewsLoading = false;
        state.reviewsError = action.payload;
      })
      .addCase(updateAdminReview.pending, (state) => {
        state.reviewUpdating = true;
      })
      .addCase(updateAdminReview.fulfilled, (state, action) => {
        state.reviewUpdating = false;
        const updated = action.payload;
        if (!updated?._id) return;
        state.reviews = state.reviews.map((r) => (r._id === updated._id ? updated : r));
      })
      .addCase(updateAdminReview.rejected, (state) => {
        state.reviewUpdating = false;
      })
      .addCase(deleteAdminReview.pending, (state, action) => {
        state.reviewDeletingId = action.meta.arg;
      })
      .addCase(deleteAdminReview.fulfilled, (state, action) => {
        state.reviewDeletingId = null;
        state.reviews = state.reviews.filter((r) => r._id !== action.payload);
        if (state.reviewsPagination) {
          state.reviewsPagination = {
            ...state.reviewsPagination,
            totalReviews: Math.max(0, (state.reviewsPagination.totalReviews || 1) - 1),
          };
        }
      })
      .addCase(deleteAdminReview.rejected, (state) => {
        state.reviewDeletingId = null;
      })
      .addCase(fetchAdminBanners.pending, (state) => {
        state.bannersLoading = true;
        state.bannersError = null;
      })
      .addCase(fetchAdminBanners.fulfilled, (state, action) => {
        state.bannersLoading = false;
        state.banners = action.payload || [];
      })
      .addCase(fetchAdminBanners.rejected, (state, action) => {
        state.bannersLoading = false;
        state.bannersError = action.payload;
      })
      .addCase(createAdminBanner.pending, (state) => {
        state.bannerUploading = true;
      })
      .addCase(createAdminBanner.fulfilled, (state, action) => {
        state.bannerUploading = false;
        if (action.payload) state.banners = [action.payload, ...state.banners];
      })
      .addCase(createAdminBanner.rejected, (state) => {
        state.bannerUploading = false;
      })
      .addCase(updateAdminBannerStatus.fulfilled, (state, action) => {
        const updated = action.payload;
        if (!updated?._id) return;
        state.banners = state.banners.map((b) => (b._id === updated._id ? updated : b));
      })
      .addCase(deleteAdminBanner.pending, (state, action) => {
        state.bannerDeletingId = action.meta.arg;
      })
      .addCase(deleteAdminBanner.fulfilled, (state, action) => {
        state.bannerDeletingId = null;
        state.banners = state.banners.filter((b) => b._id !== action.payload);
      })
      .addCase(deleteAdminBanner.rejected, (state) => {
        state.bannerDeletingId = null;
      })
      .addCase(fetchAdminLocalities.pending, (state) => {
        state.localitiesLoading = true;
        state.localitiesError = null;
      })
      .addCase(fetchAdminLocalities.fulfilled, (state, action) => {
        state.localitiesLoading = false;
        state.localities = action.payload || [];
      })
      .addCase(fetchAdminLocalities.rejected, (state, action) => {
        state.localitiesLoading = false;
        state.localitiesError = action.payload;
      })
      .addCase(createAdminLocality.pending, (state) => {
        state.localitySaving = true;
      })
      .addCase(createAdminLocality.fulfilled, (state, action) => {
        state.localitySaving = false;
        if (action.payload) {
          state.localities = [...state.localities, action.payload].sort(
            (a, b) => (a.sortOrder || 0) - (b.sortOrder || 0)
          );
        }
      })
      .addCase(createAdminLocality.rejected, (state) => {
        state.localitySaving = false;
      })
      .addCase(updateAdminLocality.pending, (state) => {
        state.localitySaving = true;
      })
      .addCase(updateAdminLocality.fulfilled, (state, action) => {
        state.localitySaving = false;
        const updated = action.payload;
        if (!updated?._id) return;
        state.localities = state.localities.map((l) => (l._id === updated._id ? updated : l));
      })
      .addCase(updateAdminLocality.rejected, (state) => {
        state.localitySaving = false;
      })
      .addCase(deleteAdminLocality.pending, (state) => {
        state.localitySaving = true;
      })
      .addCase(deleteAdminLocality.fulfilled, (state, action) => {
        state.localitySaving = false;
        state.localities = state.localities.filter((l) => l._id !== action.payload);
      })
      .addCase(deleteAdminLocality.rejected, (state) => {
        state.localitySaving = false;
      })
      .addCase(fetchAdminBusinessCategories.pending, (state) => {
        state.businessCategoriesAdminLoading = true;
        state.businessCategoriesAdminError = null;
      })
      .addCase(fetchAdminBusinessCategories.fulfilled, (state, action) => {
        state.businessCategoriesAdminLoading = false;
        state.businessCategoriesAdmin = action.payload || [];
      })
      .addCase(fetchAdminBusinessCategories.rejected, (state, action) => {
        state.businessCategoriesAdminLoading = false;
        state.businessCategoriesAdminError = action.payload;
      })
      .addCase(createAdminBusinessCategory.pending, (state) => {
        state.businessCategorySaving = true;
      })
      .addCase(createAdminBusinessCategory.fulfilled, (state, action) => {
        state.businessCategorySaving = false;
        if (action.payload) {
          state.businessCategoriesAdmin = [...state.businessCategoriesAdmin, action.payload].sort(
            (a, b) => (a.sortOrder || 0) - (b.sortOrder || 0) || String(a.name).localeCompare(String(b.name))
          );
        }
      })
      .addCase(createAdminBusinessCategory.rejected, (state) => {
        state.businessCategorySaving = false;
      })
      .addCase(updateAdminBusinessCategory.pending, (state) => {
        state.businessCategorySaving = true;
      })
      .addCase(updateAdminBusinessCategory.fulfilled, (state, action) => {
        state.businessCategorySaving = false;
        const updated = action.payload;
        if (!updated?._id) return;
        state.businessCategoriesAdmin = state.businessCategoriesAdmin
          .map((c) => (c._id === updated._id ? updated : c))
          .sort(
            (a, b) => (a.sortOrder || 0) - (b.sortOrder || 0) || String(a.name).localeCompare(String(b.name))
          );
      })
      .addCase(updateAdminBusinessCategory.rejected, (state) => {
        state.businessCategorySaving = false;
      })
      .addCase(updateAdminBusinessCategoryStatus.fulfilled, (state, action) => {
        const updated = action.payload;
        if (!updated?._id) return;
        state.businessCategoriesAdmin = state.businessCategoriesAdmin.map((c) =>
          c._id === updated._id ? updated : c
        );
      });
  },
});

export default adminSlice.reducer;

