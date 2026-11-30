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
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  // Leads modal state
  const [leadsModalOpen, setLeadsModalOpen] = useState(false);
  const [selectedCampaign, setSelectedCampaign] = useState(null);
  const [leads, setLeads] = useState([]);
  const [leadsLoading, setLeadsLoading] = useState(false);

  // Poster upload state
  const [uploadingPoster, setUploadingPoster] = useState(false);
  const fileInputRef = useRef(null);

  // Form State
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    targetRole: "TALENT",
    targetCraft: "ALL",
    bannerUrl: "",
    contactEmail: "admin@bookmystars.com",
    contactPhone: "+91 98860 12345",
    contactWhatsapp: "+91 98860 12345",
    ctaTitle: "I'm Interested",
    ctaLink: "",
    isActive: true
  });

  useEffect(() => {
    loadData();
    loadMasterCrafts();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await getAdminCampaigns();
      setCampaigns(data);
    } catch (err) {
      console.error("Error loading campaigns:", err);
    } finally {
      setLoading(false);
    }
  };

  const loadMasterCrafts = async () => {
    try {
      const crafts = await getMasterCrafts();
      if (crafts && crafts.length > 0) {
        const names = crafts.map(c => typeof c === "string" ? c : c.name).filter(Boolean);
        setCraftsList(["ALL", ...names]);
      }
    } catch (err) {
      console.warn("Could not load dynamic crafts from backend, using standard cinema crafts:", err);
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
    setFormError("");

    if (!formData.title.trim()) {
      setFormError("Campaign Title is required.");
      return;
    }
    if (!formData.description.trim()) {
      setFormError("Campaign Description is required.");
      return;
    }

    setSubmitting(true);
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
      await loadData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id, title) => {
    if (!window.confirm(`Are you sure you want to permanently delete campaign "${title}"?`)) {
      return;
    }
    try {
      await deleteAdminCampaign(id);
      await loadData();
    } catch (err) {
      console.error(err);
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
      {/* 1. Header Banner - Clean Project Light Theme */}
      <div className="bg-gradient-to-r from-pink-50/60 via-white to-pink-50/40 rounded-3xl p-6 sm:p-8 border border-pink-100 shadow-sm relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="relative z-10 max-w-2xl space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#fff1f8] border border-[#fbcfe8] text-[#ee008f] text-xs font-bold uppercase tracking-wider shadow-sm">
            <Megaphone size={14} className="animate-pulse" /> Marketing & Broadcast Desk
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Targeted Community Broadcasts
          </h1>
          <p className="text-slate-600 text-xs sm:text-sm leading-relaxed max-w-xl">
            Publish casting notices, commercial promotions, and group updates targeted by Craft or Audience Role. Users only see opportunities tailored for them.
          </p>
        </div>

        {/* CTA Button */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={handleOpenCreateModal}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#ee008f] hover:bg-[#d80081] text-white font-bold text-sm shadow-md hover:shadow-pink-500/25 active:scale-[0.98] transition"
          >
            <Plus size={16} /> Create Broadcast Ad
          </button>
        </div>
      </div>

      {/* 2. Metrics Bar - Light Theme Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-wider text-slate-500 font-bold">Total Broadcasts</p>
            <p className="text-2xl font-black text-slate-900 mt-1">{metrics.total}</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-center text-slate-700 shadow-inner">
            <Layers size={22} />
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-wider text-slate-500 font-bold">Active Broadcasts</p>
            <p className="text-2xl font-black text-emerald-600 mt-1">{metrics.active}</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 shadow-inner">
            <CheckCircle2 size={22} />
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-wider text-slate-500 font-bold">Interested Leads</p>
            <p className="text-2xl font-black text-[#ee008f] mt-1">{metrics.totalLeads}</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-[#fff1f8] border border-[#fbcfe8] flex items-center justify-center text-[#ee008f] shadow-inner">
            <Users size={22} />
          </div>
        </div>
      </div>

      {/* 3. Filter & Search Controls */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Search */}
        <div className="relative w-full md:w-80">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by title, craft, keywords..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#ee008f] focus:ring-1 focus:ring-[#ee008f] transition"
          />
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          {/* Role Filter */}
          <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs">
            {["ALL", "TALENT", "CLIENT", "PARTNER"].map(role => (
              <button
                key={role}
                onClick={() => setRoleFilter(role)}
                className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
                  roleFilter === role
                    ? "bg-[#ee008f] text-white shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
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
            className="px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 focus:outline-none focus:border-[#ee008f] transition"
          >
            <option value="ALL">All Statuses</option>
            <option value="ACTIVE">Active Only</option>
            <option value="INACTIVE">Inactive Only</option>
          </select>

          <button
            onClick={loadData}
            title="Refresh Data"
            className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-600 transition"
          >
            <RefreshCw size={15} className={loading ? "animate-spin text-[#ee008f]" : ""} />
          </button>
        </div>
      </div>

      {/* 4. Campaigns Cards Grid */}
      {loading ? (
        <div className="py-20 text-center">
          <RefreshCw size={32} className="animate-spin text-[#ee008f] mx-auto mb-3" />
          <p className="text-slate-500 text-sm">Loading marketing campaigns...</p>
        </div>
      ) : filteredCampaigns.length === 0 ? (
        <div className="bg-white border border-dashed border-slate-300 rounded-3xl p-12 text-center max-w-lg mx-auto">
          <Megaphone size={48} className="text-slate-300 mx-auto mb-4" />
          <h3 className="text-lg font-bold text-slate-900">No Broadcast Campaigns Found</h3>
          <p className="text-slate-500 text-sm mt-1 max-w-md mx-auto">
            {searchTerm || roleFilter !== "ALL" || statusFilter !== "ALL"
              ? "No campaigns matched your current filters. Try resetting the search or filter parameters."
              : "No marketing campaigns have been created yet. Click 'Create Broadcast Ad' to publish your first targeted opportunity."}
          </p>
          <button
            onClick={handleOpenCreateModal}
            className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#ee008f] hover:bg-[#d80081] text-white font-bold text-sm shadow-md transition"
          >
            <Plus size={16} /> Create First Broadcast
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCampaigns.map(c => (
            <div
              key={c.id}
              className={`bg-white border rounded-3xl overflow-hidden shadow-sm hover:shadow-xl hover:border-pink-300 transition-all duration-300 flex flex-col justify-between group ${
                c.isActive
                  ? "border-slate-200/90"
                  : "border-slate-200/90 opacity-60"
              }`}
            >
              <div>
                {/* Poster / Banner Header */}
                <div className="relative h-44 bg-slate-100 overflow-hidden">
                  {c.bannerUrl ? (
                    <img
                      src={c.bannerUrl}
                      alt={c.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      onError={(e) => { e.target.style.display = 'none'; }}
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#fff1f8] via-[#fdf2f8] to-[#fce7f3] text-slate-500">
                      <Megaphone size={32} className="text-[#ee008f] mb-1.5" />
                      <span className="text-xs font-bold uppercase tracking-wider text-[#ee008f]">
                        Targeted Broadcast
                      </span>
                    </div>
                  )}

                  {/* Status Badge */}
                  <div className="absolute top-3 right-3 flex items-center gap-1.5">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-black uppercase tracking-wide backdrop-blur-md shadow-sm ${
                        c.isActive
                          ? "bg-emerald-600 text-white"
                          : "bg-slate-700 text-white"
                      }`}
                    >
                      {c.isActive ? "Active" : "Inactive"}
                    </span>
                  </div>

                  {/* Target Audience Badge */}
                  <div className="absolute bottom-3 left-3 flex flex-wrap gap-1.5">
                    <span className="px-2.5 py-0.5 rounded-md text-xs font-bold uppercase tracking-wide bg-white text-[#ee008f] border border-[#fbcfe8] shadow-sm">
                      {c.targetRole}
                    </span>
                    {c.targetCraft && c.targetCraft !== "ALL" && (
                      <span className="px-2.5 py-0.5 rounded-md text-xs font-semibold bg-white text-slate-700 border border-slate-200 shadow-sm">
                        {c.targetCraft}
                      </span>
                    )}
                  </div>
                </div>

                {/* Body Content */}
                <div className="p-5 space-y-3">
                  <h3 className="font-bold text-lg text-slate-900 group-hover:text-[#ee008f] transition-colors line-clamp-1">
                    {c.title}
                  </h3>
                  <p className="text-slate-600 text-xs line-clamp-3 leading-relaxed">
                    {c.description || "No description provided."}
                  </p>

                  {/* Contact Preview */}
                  <div className="pt-2 border-t border-slate-100 space-y-1 text-xs text-slate-500">
                    {c.contactEmail && (
                      <div className="flex items-center gap-2">
                        <Mail size={13} className="text-[#ee008f]" />
                        <span className="truncate">{c.contactEmail}</span>
                      </div>
                    )}
                    {c.contactPhone && (
                      <div className="flex items-center gap-2">
                        <Phone size={13} className="text-emerald-600" />
                        <span>{c.contactPhone}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Card Footer Actions */}
              <div className="p-4 bg-slate-50/70 border-t border-slate-100 flex items-center justify-between gap-2">
                <button
                  onClick={() => handleOpenLeads(c)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#fff1f8] border border-[#fbcfe8] text-[#ee008f] text-xs font-bold hover:bg-[#fce7f3] transition shadow-sm"
                >
                  <Users size={14} /> Leads ({c.interestedCount || 0})
                </button>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleToggleActive(c.id)}
                    title={c.isActive ? "Deactivate" : "Activate"}
                    className={`p-1.5 rounded-lg border transition ${
                      c.isActive
                        ? "border-emerald-200 text-emerald-600 hover:bg-emerald-50"
                        : "border-slate-300 text-slate-400 hover:bg-slate-100"
                    }`}
                  >
                    <CheckCircle2 size={16} />
                  </button>
                  <button
                    onClick={() => handleOpenEditModal(c)}
                    title="Edit Campaign"
                    className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-[#ee008f] transition"
                  >
                    <Edit3 size={16} />
                  </button>
                  <button
                    onClick={() => handleDelete(c.id, c.title)}
                    title="Delete Campaign"
                    className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 transition"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 5. CREATE / EDIT CAMPAIGN MODAL (Clean Light Theme) */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="sticky top-0 bg-white/95 backdrop-blur-sm px-6 py-4 border-b border-slate-200 flex items-center justify-between z-10">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-[#fff1f8] border border-[#fbcfe8] text-[#ee008f] flex items-center justify-center font-bold">
                  <Megaphone size={18} />
                </div>
                <h3 className="text-lg font-black text-slate-900">
                  {isEditing ? "Edit Marketing Broadcast" : "Create New Broadcast Campaign"}
                </h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              {formError && (
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-600 text-xs flex items-center gap-2">
                  <AlertCircle size={16} className="shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Title */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Campaign Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Urgent Casting: Anchors Wanted for Celebrity Film Festival"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-[#ee008f] focus:ring-1 focus:ring-[#ee008f]"
                />
              </div>

              {/* Targeting Options */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Target Audience Role */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Target Role Audience *
                  </label>
                  <select
                    value={formData.targetRole}
                    onChange={(e) => setFormData({ ...formData, targetRole: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-[#ee008f] focus:ring-1 focus:ring-[#ee008f]"
                  >
                    <option value="ALL">All Users (Talents + Clients + Partners)</option>
                    <option value="TALENT">Talent Only</option>
                    <option value="CLIENT">Clients Only (Brands & Agencies)</option>
                    <option value="PARTNER">Partners Only (Academies & Studios)</option>
                  </select>
                </div>

                {/* Target Craft (When Role is TALENT or ALL) */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Target Craft (Community) *
                  </label>
                  <select
                    value={formData.targetCraft}
                    onChange={(e) => setFormData({ ...formData, targetCraft: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-[#ee008f] focus:ring-1 focus:ring-[#ee008f]"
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
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Ad / Opportunity Description *
                </label>
                <textarea
                  rows={4}
                  required
                  placeholder="Provide full opportunity details, compensation, dates, location, requirements, or offer..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-[#ee008f] focus:ring-1 focus:ring-[#ee008f] resize-y"
                />
              </div>

              {/* Poster / Banner Upload or URL */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Poster Banner Image
                </label>
                <div className="flex gap-3 items-center">
                  <input
                    type="text"
                    placeholder="Paste banner image URL or upload file..."
                    value={formData.bannerUrl}
                    onChange={(e) => setFormData({ ...formData, bannerUrl: e.target.value })}
                    className="flex-1 px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-[#ee008f] focus:ring-1 focus:ring-[#ee008f]"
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
                    className="px-4 py-2.5 rounded-xl bg-slate-100 border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-200 transition flex items-center gap-1.5 shrink-0"
                  >
                    <Upload size={14} className={uploadingPoster ? "animate-spin" : ""} />
                    {uploadingPoster ? "Uploading..." : "Upload File"}
                  </button>
                </div>
                {formData.bannerUrl && (
                  <div className="mt-2 relative h-28 rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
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

              {/* Contact Information (Option C) */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3">
                <p className="text-xs font-bold text-slate-800 uppercase tracking-wider">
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
                      className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[#ee008f]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">Phone</label>
                    <input
                      type="text"
                      value={formData.contactPhone}
                      onChange={(e) => setFormData({ ...formData, contactPhone: e.target.value })}
                      placeholder="+91 98860 12345"
                      className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[#ee008f]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">WhatsApp</label>
                    <input
                      type="text"
                      value={formData.contactWhatsapp}
                      onChange={(e) => setFormData({ ...formData, contactWhatsapp: e.target.value })}
                      placeholder="+91 98860 12345"
                      className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[#ee008f]"
                    />
                  </div>
                </div>
              </div>

              {/* CTA Title and Status */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Button Action Text
                  </label>
                  <input
                    type="text"
                    value={formData.ctaTitle}
                    onChange={(e) => setFormData({ ...formData, ctaTitle: e.target.value })}
                    placeholder="I'm Interested"
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-[#ee008f]"
                  />
                </div>

                <div className="flex items-center gap-3 pt-6">
                  <input
                    type="checkbox"
                    id="isActiveCheckbox"
                    checked={formData.isActive}
                    onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                    className="w-4 h-4 rounded text-[#ee008f] focus:ring-[#ee008f] border-slate-300"
                  />
                  <label htmlFor="isActiveCheckbox" className="text-sm font-semibold text-slate-700">
                    Publish as Active (Visible immediately in user feeds)
                  </label>
                </div>
              </div>

              {/* Form Buttons */}
              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 text-sm font-bold hover:bg-slate-100 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2.5 rounded-xl bg-[#ee008f] hover:bg-[#d80081] text-white font-bold text-sm shadow-md transition disabled:opacity-50"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-4xl max-h-[85vh] overflow-hidden shadow-2xl flex flex-col">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
              <div>
                <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                  <Users size={18} className="text-[#ee008f]" />
                  Interested Leads: {selectedCampaign?.title}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 font-medium">
                  Target: {selectedCampaign?.targetRole} {selectedCampaign?.targetCraft ? `• ${selectedCampaign.targetCraft}` : ""}
                </p>
              </div>

              <div className="flex items-center gap-2">
                {leads.length > 0 && (
                  <button
                    onClick={exportLeadsToCsv}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-200 transition"
                  >
                    <Download size={13} /> Export CSV
                  </button>
                )}
                <button
                  onClick={() => setLeadsModalOpen(false)}
                  className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            <div className="p-6 overflow-y-auto flex-1">
              {leadsLoading ? (
                <div className="py-16 text-center">
                  <RefreshCw size={28} className="animate-spin text-[#ee008f] mx-auto mb-2" />
                  <p className="text-slate-500 text-xs">Loading registered responses...</p>
                </div>
              ) : leads.length === 0 ? (
                <div className="py-16 text-center text-slate-400">
                  <Users size={36} className="mx-auto mb-2 opacity-50" />
                  <p className="font-semibold text-slate-700 text-sm">No user has registered interest in this opportunity yet.</p>
                  <p className="text-xs mt-1">When users click "I'm Interested", their profile contact details appear here in real-time.</p>
                </div>
              ) : (
                <div className="overflow-x-auto rounded-2xl border border-slate-200">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-600 uppercase tracking-wider font-bold border-b border-slate-200">
                      <tr>
                        <th className="py-3 px-4">User</th>
                        <th className="py-3 px-4">Role & Craft</th>
                        <th className="py-3 px-4">Contact Info</th>
                        <th className="py-3 px-4">Note / Message</th>
                        <th className="py-3 px-4">Timestamp</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {leads.map((lead, idx) => (
                        <tr key={lead.id || idx} className="hover:bg-pink-50/20 transition">
                          <td className="py-3 px-4 font-bold text-slate-900">
                            {lead.userName || "Verified User"}
                          </td>
                          <td className="py-3 px-4">
                            <span className="bg-[#fff1f8] text-[#ee008f] border border-[#fbcfe8] px-2 py-0.5 rounded-md font-bold text-[11px] mr-1.5">
                              {lead.userRole}
                            </span>
                            <span className="text-slate-600 font-medium">
                              {lead.userCraft || "-"}
                            </span>
                          </td>
                          <td className="py-3 px-4 space-y-0.5">
                            {lead.userEmail && (
                              <div className="flex items-center gap-1.5 text-slate-700 font-medium">
                                <Mail size={12} className="text-[#ee008f]" /> {lead.userEmail}
                              </div>
                            )}
                            {lead.userPhone && (
                              <div className="flex items-center gap-1.5 text-slate-500">
                                <Phone size={12} className="text-emerald-600" /> {lead.userPhone}
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-4 text-slate-600 max-w-xs truncate">
                            {lead.message || "-"}
                          </td>
                          <td className="py-3 px-4 text-slate-400 whitespace-nowrap">
                            {lead.createdAt ? new Date(lead.createdAt).toLocaleDateString() : "-"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="px-6 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs text-slate-500">
              <span>Total leads: <strong className="text-slate-800">{leads.length}</strong></span>
              <button
                onClick={() => setLeadsModalOpen(false)}
                className="px-4 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 font-bold hover:bg-slate-100 transition shadow-sm"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
