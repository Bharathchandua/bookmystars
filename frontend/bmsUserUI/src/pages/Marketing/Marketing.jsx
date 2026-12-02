import React, { useState, useEffect, useMemo } from "react";
import AppLayout from "../Layout/AppLayout.jsx";
import {
  Megaphone,
  Sparkles,
  Search,
  Filter,
  CheckCircle2,
  Mail,
  Phone,
  MessageCircle,
  ExternalLink,
  Users,
  Calendar,
  X,
  Send,
  ArrowRight,
  RefreshCw,
  Heart,
  Briefcase
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { getStoredUser } from "../../features/bms/api/auth/authApi";
import {
  getMarketingFeed,
  expressMarketingInterest,
  getMyInterestedCampaignIds
} from "../../features/bms/api/marketing/marketingApi";
import { showSuccess, showError } from "../../shared/utils/alert";
import chairImg from "../../assets/opp-hero-chair.png";

export default function Marketing() {
  const navigate = useNavigate();
  const currentUser = useMemo(() => getStoredUser(), []);

  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCraftFilter, setSelectedCraftFilter] = useState("ALL");
  const [interestedIds, setInterestedIds] = useState(new Set());
  const [submittingInterestId, setSubmittingInterestId] = useState(null);

  // Option C Contact Modal state
  const [contactModalOpen, setContactModalOpen] = useState(false);
  const [activeCampaign, setActiveCampaign] = useState(null);

  const userCraft = currentUser?.craftCategory || currentUser?.craft || currentUser?.profession || "";

  useEffect(() => {
    loadFeed();
  }, []);

  const loadFeed = async () => {
    setLoading(true);
    try {
      const data = await getMarketingFeed({
        role: "TALENT",
        craft: userCraft,
        userId: currentUser?.id,
        email: currentUser?.email
      });
      setCampaigns(data);

      // Populate already interested IDs
      const interested = new Set();
      data.forEach(c => {
        if (c.isInterestedByCurrentUser) {
          interested.add(c.id);
        }
      });

      // Also query by stored IDs
      try {
        const storedIds = await getMyInterestedCampaignIds(currentUser?.id, currentUser?.email);
        storedIds.forEach(id => interested.add(id));
      } catch (e) {
        // non-fatal
      }

      setInterestedIds(interested);
    } catch (err) {
      console.error("Failed to load marketing feed:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleInterest = async (campaign) => {
    if (interestedIds.has(campaign.id)) return;

    setSubmittingInterestId(campaign.id);
    try {
      await expressMarketingInterest({
        campaignId: campaign.id,
        userId: currentUser?.id,
        userName: currentUser?.fullName || currentUser?.name || "Verified Talent",
        userEmail: currentUser?.email || "",
        userPhone: currentUser?.phone || currentUser?.mobile || "",
        userRole: "TALENT",
        userCraft: userCraft || "Artist",
        message: `Talent expressed direct interest in: ${campaign.title}`
      });

      setInterestedIds(prev => new Set(prev).add(campaign.id));
      showSuccess("Interest Registered!", "The casting coordinator will review your profile and reach out shortly.");
    } catch (err) {
      showError(err.message || "Failed to register interest");
    } finally {
      setSubmittingInterestId(null);
    }
  };

  const handleOpenContactModal = (campaign) => {
    setActiveCampaign(campaign);
    setContactModalOpen(true);
  };

  const handleDirectChat = () => {
    setContactModalOpen(false);
    navigate("/messages");
  };

  // Distinct crafts for filter
  const craftOptions = useMemo(() => {
    const set = new Set();
    campaigns.forEach(c => {
      if (c.targetCraft && c.targetCraft !== "ALL") {
        set.add(c.targetCraft);
      }
    });
    return Array.from(set);
  }, [campaigns]);

  // Filter campaigns
  const filteredCampaigns = useMemo(() => {
    return campaigns.filter(c => {
      let matchesCraft = true;
      if (selectedCraftFilter !== "ALL") {
        matchesCraft = c.targetCraft === "ALL" || c.targetCraft?.toLowerCase().includes(selectedCraftFilter.toLowerCase());
      }

      const matchesSearch = !searchTerm.trim() ||
        c.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.targetCraft?.toLowerCase().includes(searchTerm.toLowerCase());

      return matchesCraft && matchesSearch;
    });
  }, [campaigns, selectedCraftFilter, searchTerm]);

  return (
    <AppLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8 animate-fadeIn pb-16">
        
        {/* 1. Signature BookMyStars Hero Banner (Matching Project Theme) */}
        <div className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-pink-50/60 via-white to-pink-50/40 border border-pink-100 shadow-sm p-8 sm:p-10 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="relative z-10 max-w-2xl space-y-3">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#fff1f8] border border-[#fbcfe8] text-[#ee008f] text-xs font-bold uppercase tracking-wider shadow-sm">
              <Megaphone size={14} className="animate-pulse" /> Targeted Community Opportunities
            </div>
            
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-900 tracking-tight leading-tight">
              Find. Connect. <span className="text-[#ee008f]">Direct Opportunities.</span>
            </h1>
            
            <p className="text-slate-600 text-sm sm:text-base leading-relaxed max-w-xl">
              Explore curated casting calls, platform campaigns, and commercial notices verified by BookMyStars administrators.
              {userCraft && (
                <span className="block mt-2 font-medium text-slate-700">
                  Targeted for your craft: <span className="text-[#ee008f] font-bold bg-[#fff1f8] px-2 py-0.5 rounded-md border border-[#fbcfe8] ml-1">{userCraft}</span>
                </span>
              )}
            </p>
          </div>

          {/* Chair Image (BookMyStars signature visual element) */}
          <div className="hidden md:flex flex-shrink-0 items-center justify-center pr-4">
            <img 
              src={chairImg} 
              alt="BookMyStars Director's Chair" 
              className="w-48 lg:w-56 object-contain drop-shadow-md select-none pointer-events-none"
            />
          </div>
        </div>

        {/* 2. Controls & Filter Bar */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 shadow-sm border border-slate-200/80 flex flex-col md:flex-row items-center justify-between gap-4">
          {/* Search Input */}
          <div className="relative w-full md:w-96">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search opportunities, crafts, roles..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#ee008f] focus:ring-1 focus:ring-[#ee008f] transition"
            />
          </div>

          {/* Filter by Craft Buttons / Dropdown */}
          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto max-w-full pb-1 md:pb-0">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 whitespace-nowrap mr-1">
              <Filter size={14} className="text-[#ee008f]" /> Craft:
            </div>

            <button
              onClick={() => setSelectedCraftFilter("ALL")}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap shadow-sm ${
                selectedCraftFilter === "ALL"
                  ? "bg-[#ee008f] text-white"
                  : "bg-white text-slate-700 border border-slate-200 hover:border-pink-300 hover:bg-pink-50/30"
              }`}
            >
              All Crafts
            </button>

            {userCraft && (
              <button
                onClick={() => setSelectedCraftFilter(userCraft)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap shadow-sm ${
                  selectedCraftFilter === userCraft
                    ? "bg-[#ee008f] text-white"
                    : "bg-[#fff1f8] text-[#ee008f] border border-[#fbcfe8] hover:bg-[#fce7f3]"
                }`}
              >
                ★ My Craft ({userCraft})
              </button>
            )}

            {craftOptions.map(c => {
              if (c === userCraft) return null;
              return (
                <button
                  key={c}
                  onClick={() => setSelectedCraftFilter(c)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap shadow-sm ${
                    selectedCraftFilter === c
                      ? "bg-[#ee008f] text-white"
                      : "bg-white text-slate-700 border border-slate-200 hover:border-pink-300 hover:bg-pink-50/30"
                  }`}
                >
                  {c}
                </button>
              );
            })}

            <button
              onClick={loadFeed}
              title="Refresh Opportunities"
              className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition ml-auto flex-shrink-0"
            >
              <RefreshCw size={15} className={loading ? "animate-spin text-[#ee008f]" : ""} />
            </button>
          </div>
        </div>

        {/* 3. Opportunities Grid */}
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center space-y-3">
            <RefreshCw size={36} className="text-[#ee008f] animate-spin" />
            <p className="text-slate-500 font-medium text-sm">Loading verified opportunities...</p>
          </div>
        ) : filteredCampaigns.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 shadow-sm max-w-lg mx-auto space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-[#fff1f8] border border-[#fbcfe8] text-[#ee008f] mx-auto flex items-center justify-center shadow-inner">
              <Megaphone size={28} />
            </div>
            <h3 className="text-xl font-bold text-slate-900">No Opportunities Active Yet</h3>
            <p className="text-slate-500 text-sm leading-relaxed">
              There are currently no active announcements matching your craft or search criteria. New broadcasts will appear here automatically.
            </p>
            <button
              onClick={() => { setSearchTerm(""); setSelectedCraftFilter("ALL"); }}
              className="px-5 py-2.5 rounded-xl bg-[#ee008f] text-white text-sm font-bold shadow-md hover:bg-[#d80081] transition"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredCampaigns.map((campaign) => {
              const isInterested = interestedIds.has(campaign.id);
              const isSubmitting = submittingInterestId === campaign.id;

              return (
                <div
                  key={campaign.id}
                  className="bg-white rounded-3xl border border-slate-200/90 overflow-hidden shadow-sm hover:shadow-xl hover:border-pink-300 transition-all duration-300 flex flex-col justify-between group"
                >
                  {/* Banner Image or Stylized Light Header */}
                  {campaign.bannerUrl ? (
                    <div className="relative h-48 w-full overflow-hidden bg-slate-100">
                      <img
                        src={campaign.bannerUrl}
                        alt={campaign.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute top-3 right-3 bg-white/90 backdrop-blur-md px-3 py-1 rounded-full text-xs font-black text-[#ee008f] border border-pink-200 shadow-sm">
                        {campaign.targetCraft === "ALL" ? "All Crafts" : campaign.targetCraft}
                      </div>
                    </div>
                  ) : (
                    <div className="h-28 bg-gradient-to-br from-[#fff1f8] via-[#fdf2f8] to-[#fce7f3] p-5 flex items-start justify-between border-b border-pink-100/70">
                      <div className="w-10 h-10 rounded-2xl bg-white text-[#ee008f] shadow-sm flex items-center justify-center border border-pink-200">
                        <Megaphone size={18} />
                      </div>
                      <span className="bg-white text-[#ee008f] border border-[#fbcfe8] font-bold text-xs px-3 py-1 rounded-full shadow-sm">
                        {campaign.targetCraft === "ALL" ? "All Crafts" : campaign.targetCraft}
                      </span>
                    </div>
                  )}

                  {/* Body Content */}
                  <div className="p-6 space-y-4 flex-1 flex flex-col justify-between">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#ee008f] bg-[#fff1f8] px-2.5 py-0.5 rounded-md border border-[#fbcfe8]">
                          {campaign.targetRole || "TALENT"}
                        </span>
                        {campaign.targetCraft && campaign.targetCraft !== "ALL" && (
                          <span className="text-[11px] font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
                            {campaign.targetCraft}
                          </span>
                        )}
                      </div>

                      <h2 className="text-lg sm:text-xl font-bold text-slate-900 group-hover:text-[#ee008f] transition-colors line-clamp-2">
                        {campaign.title}
                      </h2>

                      <p className="text-slate-600 text-xs sm:text-sm leading-relaxed line-clamp-3">
                        {campaign.description}
                      </p>
                    </div>

                    {/* Social/Audience Proof Stats */}
                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 font-medium">
                      <div className="flex items-center gap-1.5">
                        <Users size={14} className="text-[#ee008f]" />
                        <span>{campaign.interestedCount || 0} Talents Interested</span>
                      </div>
                      <span className="text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md font-semibold text-[11px]">
                        Verified Notice
                      </span>
                    </div>
                  </div>

                  {/* Action Buttons (Strictly Option C) */}
                  <div className="p-5 bg-slate-50/70 border-t border-slate-100 grid grid-cols-2 gap-3">
                    {/* Primary Button: I'm Interested */}
                    <button
                      onClick={() => handleInterest(campaign)}
                      disabled={isInterested || isSubmitting}
                      className={`w-full py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition shadow-sm ${
                        isInterested
                          ? "bg-emerald-600 text-white cursor-default shadow-none"
                          : "bg-[#ee008f] hover:bg-[#d80081] text-white hover:shadow-pink-500/25 active:scale-[0.98]"
                      }`}
                    >
                      {isSubmitting ? (
                        <RefreshCw size={14} className="animate-spin" />
                      ) : isInterested ? (
                        <>
                          <CheckCircle2 size={15} /> Registered
                        </>
                      ) : (
                        <>
                          <Heart size={14} className="fill-current" /> {campaign.ctaTitle || "I'm Interested"}
                        </>
                      )}
                    </button>

                    {/* Secondary Button: Contact Us (Option C: Shows Phone, Email, WhatsApp & Direct Chat) */}
                    <button
                      onClick={() => handleOpenContactModal(campaign)}
                      className="w-full py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold bg-white hover:bg-[#fff1f8] border border-slate-200 hover:border-[#fbcfe8] text-slate-700 hover:text-[#ee008f] transition flex items-center justify-center gap-1.5 shadow-sm active:scale-[0.98]"
                    >
                      <MessageCircle size={14} className="text-[#ee008f]" /> Contact Us
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* 4. Option C Contact Us Popup Modal (Clean White Theme) */}
        {contactModalOpen && activeCampaign && (
          <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
            <div className="bg-white border border-slate-200 rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl space-y-6 relative animate-scaleUp">
              {/* Close Button */}
              <button
                onClick={() => setContactModalOpen(false)}
                className="absolute top-5 right-5 text-slate-400 hover:text-slate-600 p-2 rounded-full hover:bg-slate-100 transition"
              >
                <X size={18} />
              </button>

              {/* Modal Header */}
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-[#fff1f8] border border-[#fbcfe8] text-[#ee008f] flex items-center justify-center shadow-inner flex-shrink-0">
                  <Megaphone size={22} />
                </div>
                <div>
                  <h3 className="text-xl font-black text-slate-900 leading-tight">
                    Contact Casting Desk
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5 line-clamp-1 font-medium">
                    Opportunity: {activeCampaign.title}
                  </p>
                </div>
              </div>

              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Connect directly with the BookMyStars team or opportunity coordinator using any preferred communication channel below:
              </p>

              {/* Communication Channels */}
              <div className="space-y-2.5">
                {/* 1. Direct Platform Chat */}
                <button
                  onClick={handleDirectChat}
                  className="w-full p-3.5 rounded-2xl bg-[#ee008f] hover:bg-[#d80081] text-white flex items-center justify-between font-bold text-xs sm:text-sm shadow-md hover:shadow-pink-500/25 active:scale-[0.98] transition"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center">
                      <MessageCircle size={16} />
                    </div>
                    <span>Message Directly on Platform</span>
                  </div>
                  <ArrowRight size={15} />
                </button>

                {/* 2. WhatsApp Direct */}
                {activeCampaign.contactWhatsapp && (
                  <a
                    href={`https://wa.me/${activeCampaign.contactWhatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(`Hi BookMyStars, I am interested in opportunity: "${activeCampaign.title}"`)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full p-3.5 rounded-2xl bg-emerald-50 hover:bg-emerald-100/70 border border-emerald-200 text-emerald-900 flex items-center justify-between font-semibold text-xs sm:text-sm active:scale-[0.98] transition group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-xl bg-white text-emerald-600 shadow-sm flex items-center justify-center border border-emerald-200">
                        <Send size={15} />
                      </div>
                      <div className="text-left">
                        <div className="text-[11px] text-emerald-700 font-bold uppercase tracking-wider">WhatsApp</div>
                        <div className="text-xs font-bold text-slate-900">{activeCampaign.contactWhatsapp}</div>
                      </div>
                    </div>
                    <ExternalLink size={14} className="text-emerald-600 opacity-60 group-hover:opacity-100" />
                  </a>
                )}

                {/* 3. Official Email */}
                {activeCampaign.contactEmail && (
                  <a
                    href={`mailto:${activeCampaign.contactEmail}?subject=${encodeURIComponent(`Interested in Opportunity: ${activeCampaign.title}`)}&body=${encodeURIComponent(`Hello BookMyStars Team,\n\nI am registered as ${userCraft || "Talent"} on BookMyStars and would like more details about "${activeCampaign.title}".\n\nName: ${currentUser?.fullName || currentUser?.name || ""}\nPhone: ${currentUser?.phone || ""}`)}`}
                    className="w-full p-3.5 rounded-2xl bg-slate-50 hover:bg-[#fff1f8] border border-slate-200 hover:border-[#fbcfe8] text-slate-800 flex items-center justify-between font-semibold text-xs sm:text-sm active:scale-[0.98] transition group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-xl bg-white text-[#ee008f] shadow-sm flex items-center justify-center border border-slate-200">
                        <Mail size={15} />
                      </div>
                      <div className="text-left">
                        <div className="text-[11px] text-slate-500 font-bold uppercase tracking-wider">Email Inquiry</div>
                        <div className="text-xs font-bold text-slate-900">{activeCampaign.contactEmail}</div>
                      </div>
                    </div>
                    <ExternalLink size={14} className="text-slate-400 group-hover:text-[#ee008f]" />
                  </a>
                )}

                {/* 4. Phone Hotline */}
                {activeCampaign.contactPhone && (
                  <a
                    href={`tel:${activeCampaign.contactPhone}`}
                    className="w-full p-3.5 rounded-2xl bg-slate-50 hover:bg-[#fff1f8] border border-slate-200 hover:border-[#fbcfe8] text-slate-800 flex items-center justify-between font-semibold text-xs sm:text-sm active:scale-[0.98] transition group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-xl bg-white text-[#ee008f] shadow-sm flex items-center justify-center border border-slate-200">
                        <Phone size={15} />
                      </div>
                      <div className="text-left">
                        <div className="text-[11px] text-slate-500 font-bold uppercase tracking-wider">Phone Hotline</div>
                        <div className="text-xs font-bold text-slate-900">{activeCampaign.contactPhone}</div>
                      </div>
                    </div>
                    <ExternalLink size={14} className="text-slate-400 group-hover:text-[#ee008f]" />
                  </a>
                )}
              </div>

              {/* Footer Note */}
              <div className="text-center pt-2">
                <button
                  onClick={() => setContactModalOpen(false)}
                  className="text-xs font-bold text-slate-500 hover:text-slate-800"
                >
                  Close Window
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </AppLayout>
  );
}
