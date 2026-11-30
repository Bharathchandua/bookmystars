import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  Megaphone,
  Plus,
  Search,
  Filter,
  Eye,
  Trash2,
  Edit3,
  CheckCircle2,
  XCircle,
  Users,
  Calendar,
  Sparkles,
  RefreshCw,
  Upload,
  Image as ImageIcon,
  Mail,
  Phone,
  MessageCircle,
  ExternalLink,
  ChevronDown,
  Layers,
  ArrowRight,
  X,
  Download,
  AlertCircle
} from "lucide-react";
import {
  getAdminCampaigns,
  createAdminCampaign,
  updateAdminCampaign,
  toggleAdminCampaign,
  deleteAdminCampaign,
  getCampaignInterests,
  uploadMarketingPoster,
  getMasterCrafts
} from "../../../features/bms/api/admin/adminMarketingApi";

// Standard popular craft categories fallback
const DEFAULT_CRAFTS = [
  "ALL",
  "Anchor / Emcee / Host",
  "Actor / Lead Artist",
  "Model / Commercial",
  "Dancer / Choreographer",
  "Singer / Vocalist",
  "Standup Comedian",
  "Voice Over / Dubbing",
  "Film Director",
  "Cinematographer / DOP",
  "Video Editor",
  "Music Composer",
  "Costume / Stylist",
  "Makeup & Hair Artist",
  "Stunts / Action"
];

export default function MarketingDesk() {
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  // Crafts list
  const [craftsList, setCraftsList] = useState(DEFAULT_CRAFTS);

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [currentId, setCurrentId] = useState(null);

  // Leads modal state
  const [leadsModalOpen, setLeadsModalOpen] = useState(false);
  const [selectedCampaign, setSelectedCampaign] = useState(null);
  const [leads, setLeads] = useState([]);
  const [leadsLoading, setLeadsLoading] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    targetRole: "TALENT",
    targetCraft: "Anchor / Emcee / Host",
    bannerUrl: "",
    contactEmail: "casting@bookmystars.com",
    contactPhone: "+91 98860 12345",
    contactWhatsapp: "+91 98860 12345",
    ctaTitle: "I'm Interested",
    ctaLink: "",
    isActive: true
  });
  const [uploadingPoster, setUploadingPoster] = useState(false);
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const fileInputRef = useRef(null);

  useEffect(() => {
    loadData();
    loadCrafts();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await getAdminCampaigns();
      setCampaigns(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const loadCrafts = async () => {
    try {
      const crafts = await getMasterCrafts();
      if (crafts && crafts.length > 0) {
        const names = crafts.map(c => c.name);
        const combined = Array.from(new Set(["ALL", "Anchor / Emcee / Host", ...names, ...DEFAULT_CRAFTS]));
        setCraftsList(combined);
      }
    } catch (e) {
      console.warn("Using default crafts list");
    }
  };

  const handleOpenCreateModal = () => {
    setIsEditing(false);
    setCurrentId(null);
    setFormError("");
    setFormData({
      title: "",
      description: "",
      targetRole: "TALENT",
      targetCraft: "Anchor / Emcee / Host",
      bannerUrl: "",
      contactEmail: "casting@bookmystars.com",
      contactPhone: "+91 98860 12345",
      contactWhatsapp: "+91 98860 12345",
      ctaTitle: "I'm Interested",
      ctaLink: "",
      isActive: true
    });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (c) => {
    setIsEditing(true);
    setCurrentId(c.id);
    setFormError("");
    setFormData({
      title: c.title || "",
      description: c.description || "",
      targetRole: c.targetRole || "TALENT",
      targetCraft: c.targetCraft || "ALL",
      bannerUrl: c.bannerUrl || "",
      contactEmail: c.contactEmail || "",
      contactPhone: c.contactPhone || "",
      contactWhatsapp: c.contactWhatsapp || "",
      ctaTitle: c.ctaTitle || "I'm Interested",
      ctaLink: c.ctaLink || "",
      isActive: c.isActive !== false
    });
    setIsModalOpen(true);
  };

  const handlePosterUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingPoster(true);
    try {
      const url = await uploadMarketingPoster(file);
      if (url) {
        setFormData(prev => ({ ...prev, bannerUrl: url }));
      }
    } catch (err) {
      // Fallback: Read as data URL for instant zero-config preview
      const reader = new FileReader();
      reader.onload = () => {
        setFormData(prev => ({ ...prev, bannerUrl: reader.result }));
      };
      reader.readAsDataURL(file);
    } finally {
      setUploadingPoster(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      setFormError("Please enter a campaign title");
      return;
    }

    setSubmitting(true);
    setFormError("");
    try {
      if (isEditing && currentId) {
        await updateAdminCampaign(currentId, formData);
      } else {
        await createAdminCampaign(formData);
      }
      setIsModalOpen(false);
      await loadData();
    } catch (err) {
      setFormError(err.message || "Failed to save campaign");
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (id) => {
    try {
      await toggleAdminCampaign(id);
      setCampaigns(prev => prev.map(c => c.id === id ? { ...c, isActive: !c.isActive } : c));
    } catch (err) {
      alert("Failed to toggle status: " + err.message);
    }
  };

  const handleDelete = async (id, title) => {
    if (!window.confirm(`Are you sure you want to delete campaign "${title}"?`)) return;
    try {
      await deleteAdminCampaign(id);
      setCampaigns(prev => prev.filter(c => c.id !== id));
    } catch (err) {
      alert("Failed to delete campaign: " + err.message);
    }
  };

  const handleOpenLeads = async (campaign) => {
    setSelectedCampaign(campaign);
    setLeadsModalOpen(true);
    setLeadsLoading(true);
    try {
      const list = await getCampaignInterests(campaign.id);
      setLeads(list);
    } catch (err) {
      console.error(err);
      setLeads([]);
    } finally {
      setLeadsLoading(false);
    }
  };

  const exportLeadsToCsv = () => {
    if (!leads.length) return;
    const headers = ["Name", "Role", "Craft", "Email", "Phone", "Message", "Date"];
    const rows = leads.map(l => [
      `"${l.userName || ""}"`,
      `"${l.userRole || ""}"`,
      `"${l.userCraft || ""}"`,
      `"${l.userEmail || ""}"`,
      `"${l.userPhone || ""}"`,
      `"${(l.message || "").replace(/"/g, '""')}"`,
      `"${l.createdAt ? new Date(l.createdAt).toLocaleString() : ""}"`
    ]);
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map(r => r.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Leads_${selectedCampaign?.title?.replace(/\s+/g, "_") || "Campaign"}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Filtered campaigns
  const filteredCampaigns = useMemo(() => {
    return campaigns.filter(c => {
      const matchesSearch = !searchTerm.trim() ||
        c.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.targetCraft?.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesRole = roleFilter === "ALL" || c.targetRole === roleFilter;
      const matchesStatus = statusFilter === "ALL" ||
        (statusFilter === "ACTIVE" && c.isActive) ||
        (statusFilter === "INACTIVE" && !c.isActive);

      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [campaigns, searchTerm, roleFilter, statusFilter]);

  // Summary Metrics
  const metrics = useMemo(() => {
    const total = campaigns.length;
    const active = campaigns.filter(c => c.isActive).length;
    const totalLeads = campaigns.reduce((acc, c) => acc + (Number(c.interestedCount) || 0), 0);
    return { total, active, totalLeads };
  }, [campaigns]);

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* 1. Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-purple-950 to-slate-900 rounded-2xl p-6 sm:p-8 border border-purple-800/30 shadow-xl relative overflow-hidden">
        <div className="absolute -right-10 -bottom-10 w-64 h-64 bg-pink-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-pink-500/10 border border-pink-500/20 text-pink-400 text-xs font-semibold tracking-wide uppercase">
              <Megaphone size={14} className="animate-pulse" /> Targeted Broadcast System
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Marketing & Community Broadcasts
            </h1>
            <p className="text-slate-300 text-sm max-w-2xl leading-relaxed">
              Create and broadcast targeted opportunities, promotional casting ads, and community notices.
              Target specifically by craft (e.g. <span className="text-pink-400 font-semibold">Anchors</span>, <span className="text-pink-400 font-semibold">Dancers</span>, <span className="text-pink-400 font-semibold">Actors</span>) or user role.
            </p>
          </div>

          <button
            onClick={handleOpenCreateModal}
            className="flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white font-semibold shadow-lg shadow-pink-600/30 transition-all hover:scale-[1.02] active:scale-[0.98] shrink-0"
          >
            <Plus size={18} /> Create Broadcast Ad
          </button>
        </div>
      </div>

      {/* 2. Scorecard Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-wider text-slate-500 font-semibold">Total Campaigns</p>
            <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{metrics.total}</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-purple-50 dark:bg-purple-900/30 border border-purple-200 dark:border-purple-800/40 flex items-center justify-center text-purple-600 dark:text-purple-400">
            <Layers size={22} />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-wider text-slate-500 font-semibold">Active Broadcasts</p>
            <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">{metrics.active}</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-900/30 border border-emerald-200 dark:border-emerald-800/40 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 size={22} />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-wider text-slate-500 font-semibold">Interested Leads</p>
            <p className="text-2xl font-bold text-pink-600 dark:text-pink-400 mt-1">{metrics.totalLeads}</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-pink-50 dark:bg-pink-900/30 border border-pink-200 dark:border-pink-800/40 flex items-center justify-center text-pink-600 dark:text-pink-400">
            <Users size={22} />
          </div>
        </div>
      </div>

      {/* 3. Filter & Search Controls */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Search */}
        <div className="relative w-full md:w-80">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by title, craft, keywords..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-pink-500"
          />
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          {/* Role Filter */}
          <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800/70 p-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs">
            {["ALL", "TALENT", "CLIENT", "PARTNER"].map(role => (
              <button
                key={role}
                onClick={() => setRoleFilter(role)}
                className={`px-3 py-1.5 rounded-md font-medium transition-all ${
                  roleFilter === role
                    ? "bg-white dark:bg-slate-700 text-pink-600 dark:text-pink-400 shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                {role === "ALL" ? "All Roles" : role}
              </button>
            ))}
          </div>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-pink-500"
          >
            <option value="ALL">All Statuses</option>
            <option value="ACTIVE">Active Only</option>
            <option value="INACTIVE">Inactive Only</option>
          </select>

          <button
            onClick={loadData}
            title="Refresh Data"
            className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:text-pink-600 dark:hover:text-pink-400 transition"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          </button>
        </div>
      </div>

      {/* 4. Campaigns Cards Grid */}
      {loading ? (
        <div className="py-20 text-center">
          <RefreshCw size={32} className="animate-spin text-pink-500 mx-auto mb-3" />
          <p className="text-slate-500 text-sm">Loading marketing campaigns...</p>
        </div>
      ) : filteredCampaigns.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-800 rounded-2xl p-12 text-center">
          <Megaphone size={48} className="text-slate-300 dark:text-slate-600 mx-auto mb-4" />
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">No Broadcast Campaigns Found</h3>
          <p className="text-slate-500 text-sm mt-1 max-w-md mx-auto">
            {searchTerm || roleFilter !== "ALL" || statusFilter !== "ALL"
              ? "No campaigns matched your current filters. Try resetting the search or filter parameters."
              : "No marketing campaigns have been created yet. Click 'Create Broadcast Ad' to publish your first targeted opportunity."}
          </p>
          <button
            onClick={handleOpenCreateModal}
            className="mt-5 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-pink-600 hover:bg-pink-500 text-white font-medium text-sm transition"
          >
            <Plus size={16} /> Create First Broadcast
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCampaigns.map(c => (
            <div
              key={c.id}
              className={`bg-white dark:bg-slate-900 border rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col justify-between ${
                c.isActive
                  ? "border-slate-200 dark:border-slate-800"
                  : "border-slate-200 dark:border-slate-800 opacity-60"
              }`}
            >
              <div>
                {/* Poster / Banner Header */}
                <div className="relative h-44 bg-slate-800 overflow-hidden">
                  {c.bannerUrl ? (
                    <img
                      src={c.bannerUrl}
                      alt={c.title}
                      className="w-full h-full object-cover"
                      onError={(e) => { e.target.style.display = 'none'; }}
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-purple-900/60 to-pink-900/40 text-slate-300">
                      <Megaphone size={36} className="text-pink-400 mb-2 opacity-80" />
                      <span className="text-xs font-semibold tracking-wider uppercase text-pink-200">
                        Targeted Broadcast
                      </span>
                    </div>
                  )}

                  {/* Status Badge */}
                  <div className="absolute top-3 right-3 flex items-center gap-1.5">
                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wide backdrop-blur-md shadow-md ${
                        c.isActive
                          ? "bg-emerald-500/90 text-white"
                          : "bg-slate-700/90 text-slate-300"
                      }`}
                    >
                      {c.isActive ? "Active" : "Inactive"}
                    </span>
                  </div>

                  {/* Target Audience Badge */}
                  <div className="absolute bottom-3 left-3 flex flex-wrap gap-1.5">
                    <span className="px-2.5 py-0.5 rounded-md text-xs font-bold uppercase tracking-wide bg-slate-900/80 backdrop-blur-sm text-pink-400 border border-pink-500/30">
                      {c.targetRole}
                    </span>
                    {c.targetCraft && c.targetCraft !== "ALL" && (
                      <span className="px-2.5 py-0.5 rounded-md text-xs font-semibold bg-purple-900/80 backdrop-blur-sm text-purple-200 border border-purple-500/30">
                        {c.targetCraft}
                      </span>
                    )}
                  </div>
                </div>

                {/* Body Content */}
                <div className="p-5 space-y-3">
                  <h3 className="font-bold text-lg text-slate-900 dark:text-white line-clamp-1">
                    {c.title}
                  </h3>
                  <p className="text-slate-600 dark:text-slate-300 text-xs line-clamp-3 leading-relaxed">
                    {c.description || "No description provided."}
                  </p>

                  {/* Contact Preview */}
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1 text-xs text-slate-500 dark:text-slate-400">
                    {c.contactEmail && (
                      <div className="flex items-center gap-2">
                        <Mail size={13} className="text-pink-500" />
                        <span className="truncate">{c.contactEmail}</span>
                      </div>
                    )}
                    {c.contactPhone && (
                      <div className="flex items-center gap-2">
                        <Phone size={13} className="text-emerald-500" />
                        <span>{c.contactPhone}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Card Footer Actions */}
              <div className="p-4 bg-slate-50/70 dark:bg-slate-800/40 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                <button
                  onClick={() => handleOpenLeads(c)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-pink-50 dark:bg-pink-900/30 border border-pink-200 dark:border-pink-800/40 text-pink-700 dark:text-pink-300 text-xs font-bold hover:bg-pink-100 transition"
                >
                  <Users size={14} /> Leads ({c.interestedCount || 0})
                </button>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleToggleActive(c.id)}
                    title={c.isActive ? "Deactivate" : "Activate"}
                    className={`p-1.5 rounded-lg border transition ${
                      c.isActive
                        ? "border-emerald-200 dark:border-emerald-800 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/20"
                        : "border-slate-300 dark:border-slate-700 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                    }`}
                  >
                    <CheckCircle2 size={16} />
                  </button>
                  <button
                    onClick={() => handleOpenEditModal(c)}
                    title="Edit Campaign"
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                  >
                    <Edit3 size={16} />
                  </button>
                  <button
                    onClick={() => handleDelete(c.id, c.title)}
                    title="Delete Campaign"
                    className="p-1.5 rounded-lg border border-red-200 dark:border-red-800/50 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 5. CREATE / EDIT CAMPAIGN MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="sticky top-0 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between z-10">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-pink-500/10 text-pink-600 flex items-center justify-center font-bold">
                  <Megaphone size={18} />
                </div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  {isEditing ? "Edit Marketing Broadcast" : "Create New Broadcast Campaign"}
                </h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white transition"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              {formError && (
                <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/40 text-red-600 dark:text-red-400 text-xs flex items-center gap-2">
                  <AlertCircle size={16} className="shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Title */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                  Campaign Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Urgent Casting: Anchors Wanted for Celebrity Film Festival"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-pink-500"
                />
              </div>

              {/* Targeting Options */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Target Audience Role */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                    Target Role Audience *
                  </label>
                  <select
                    value={formData.targetRole}
                    onChange={(e) => setFormData({ ...formData, targetRole: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-pink-500"
                  >
                    <option value="ALL">All Users (Talents + Clients + Partners)</option>
                    <option value="TALENT">Talent Only</option>
                    <option value="CLIENT">Clients Only (Brands & Agencies)</option>
                    <option value="PARTNER">Partners Only (Academies & Studios)</option>
                  </select>
                </div>

                {/* Target Craft (When Role is TALENT or ALL) */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                    Target Craft (Community) *
                  </label>
                  <select
                    value={formData.targetCraft}
                    onChange={(e) => setFormData({ ...formData, targetCraft: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-pink-500"
                  >
                    <option value="ALL">All Crafts / All Specializations</option>
                    {craftsList.filter(c => c !== "ALL").map(craft => (
                      <option key={craft} value={craft}>{craft}</option>
                    ))}
                  </select>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Only users registered with this craft will see this broadcast.
                  </p>
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                  Ad / Opportunity Description *
                </label>
                <textarea
                  rows={4}
                  required
                  placeholder="Provide full opportunity details, compensation, dates, location, requirements, or offer..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-pink-500 resize-y"
                />
              </div>

              {/* Poster / Banner Upload or URL */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                  Poster Banner Image
                </label>
                <div className="flex gap-3 items-center">
                  <input
                    type="text"
                    placeholder="Paste banner image URL or upload file..."
                    value={formData.bannerUrl}
                    onChange={(e) => setFormData({ ...formData, bannerUrl: e.target.value })}
                    className="flex-1 px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-pink-500"
                  />
                  <input
                    type="file"
                    ref={fileInputRef}
                    accept="image/*"
                    onChange={handlePosterUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={uploadingPoster}
                    onClick={() => fileInputRef.current?.click()}
                    className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition flex items-center gap-1.5 shrink-0"
                  >
                    <Upload size={14} className={uploadingPoster ? "animate-spin" : ""} />
                    {uploadingPoster ? "Uploading..." : "Upload File"}
                  </button>
                </div>
                {formData.bannerUrl && (
                  <div className="mt-2 relative h-28 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-950">
                    <img src={formData.bannerUrl} alt="Preview" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, bannerUrl: "" })}
                      className="absolute top-2 right-2 p-1 rounded-full bg-slate-900/80 text-white hover:bg-red-600 transition"
                    >
                      <X size={14} />
                    </button>
                  </div>
                )}
              </div>

              {/* Contact Information (For Option C: Direct contact info + Chat) */}
              <div className="bg-slate-50 dark:bg-slate-800/40 p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                <p className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                  Contact Us Details (Visible to users)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">Email</label>
                    <input
                      type="email"
                      value={formData.contactEmail}
                      onChange={(e) => setFormData({ ...formData, contactEmail: e.target.value })}
                      placeholder="admin@bookmystars.com"
                      className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">Phone</label>
                    <input
                      type="text"
                      value={formData.contactPhone}
                      onChange={(e) => setFormData({ ...formData, contactPhone: e.target.value })}
                      placeholder="+91 98860 12345"
                      className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">WhatsApp</label>
                    <input
                      type="text"
                      value={formData.contactWhatsapp}
                      onChange={(e) => setFormData({ ...formData, contactWhatsapp: e.target.value })}
                      placeholder="+91 98860 12345"
                      className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                </div>
              </div>

              {/* CTA Title and Status */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                    Button Action Text
                  </label>
                  <input
                    type="text"
                    value={formData.ctaTitle}
                    onChange={(e) => setFormData({ ...formData, ctaTitle: e.target.value })}
                    placeholder="I'm Interested"
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                  />
                </div>

                <div className="flex items-center gap-3 pt-6">
                  <input
                    type="checkbox"
                    id="isActiveCheckbox"
                    checked={formData.isActive}
                    onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                    className="w-4 h-4 rounded text-pink-600 focus:ring-pink-500 border-slate-300 dark:border-slate-700"
                  />
                  <label htmlFor="isActiveCheckbox" className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    Publish as Active (Visible immediately in user feeds)
                  </label>
                </div>
              </div>

              {/* Form Buttons */}
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-sm font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white font-semibold text-sm shadow-md transition disabled:opacity-50"
                >
                  {submitting ? "Saving..." : isEditing ? "Update Broadcast" : "Publish & Broadcast Now"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 6. VIEW INTERESTED LEADS MODAL */}
      {leadsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-4xl max-h-[85vh] overflow-hidden shadow-2xl flex flex-col">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Users size={18} className="text-pink-500" />
                  Interested Leads: {selectedCampaign?.title}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Target: {selectedCampaign?.targetRole} {selectedCampaign?.targetCraft ? `• ${selectedCampaign.targetCraft}` : ""}
                </p>
              </div>

              <div className="flex items-center gap-2">
                {leads.length > 0 && (
                  <button
                    onClick={exportLeadsToCsv}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-200 transition"
                  >
                    <Download size={13} /> Export CSV
                  </button>
                )}
                <button
                  onClick={() => setLeadsModalOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white transition"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              {leadsLoading ? (
                <div className="py-16 text-center">
                  <RefreshCw size={28} className="animate-spin text-pink-500 mx-auto mb-2" />
                  <p className="text-xs text-slate-500">Loading respondents...</p>
                </div>
              ) : leads.length === 0 ? (
                <div className="py-16 text-center">
                  <Users size={36} className="text-slate-300 dark:text-slate-600 mx-auto mb-3" />
                  <h4 className="font-bold text-slate-700 dark:text-slate-300 text-sm">No Interested Leads Yet</h4>
                  <p className="text-xs text-slate-500 mt-1">
                    When targeted users click "I'm Interested" on this broadcast in their portal, they will appear here.
                  </p>
                </div>
              ) : (
                <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 font-semibold border-b border-slate-200 dark:border-slate-800 uppercase tracking-wider">
                      <tr>
                        <th className="py-3 px-4">User</th>
                        <th className="py-3 px-4">Role / Craft</th>
                        <th className="py-3 px-4">Contact</th>
                        <th className="py-3 px-4">Response Date</th>
                        <th className="py-3 px-4 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {leads.map((l, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition">
                          <td className="py-3 px-4">
                            <div className="font-bold text-slate-900 dark:text-slate-100 text-sm">{l.userName || "Registered User"}</div>
                            <div className="text-[11px] text-slate-400">ID: #{l.userId || "N/A"}</div>
                          </td>
                          <td className="py-3 px-4">
                            <span className="inline-block px-2 py-0.5 rounded text-[11px] font-semibold bg-pink-50 dark:bg-pink-900/30 text-pink-600 dark:text-pink-400 border border-pink-200 dark:border-pink-800/40">
                              {l.userRole || "TALENT"}
                            </span>
                            {l.userCraft && (
                              <div className="text-[11px] text-slate-500 font-medium mt-0.5">{l.userCraft}</div>
                            )}
                          </td>
                          <td className="py-3 px-4 space-y-0.5">
                            <div className="text-slate-700 dark:text-slate-300">{l.userEmail || "No email"}</div>
                            <div className="text-slate-400">{l.userPhone || "No phone"}</div>
                          </td>
                          <td className="py-3 px-4 text-slate-500">
                            {l.createdAt ? new Date(l.createdAt).toLocaleDateString() + " " + new Date(l.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : "Recently"}
                          </td>
                          <td className="py-3 px-4 text-right">
                            {l.userEmail && (
                              <a
                                href={`mailto:${l.userEmail}?subject=Regarding BookMyStars Opportunity: ${encodeURIComponent(selectedCampaign?.title || "")}`}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-pink-600 hover:text-white text-slate-700 dark:text-slate-300 font-semibold transition"
                              >
                                <Mail size={12} /> Contact
                              </a>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
