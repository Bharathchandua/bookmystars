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
  Heart
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { getStoredUser } from "../../features/bms/api/auth/authApi";
import {
  getMarketingFeed,
  expressMarketingInterest,
  getMyInterestedCampaignIds
} from "../../features/bms/api/marketing/marketingApi";
import { showSuccess, showError } from "../../shared/utils/alert";

export default function Marketing() {
  const navigate = useNavigate();
  const currentUser = useMemo(() => getStoredUser(), []);

  // Determine user craft / role
  const userRole = (currentUser?.accountType || "TALENT").toUpperCase();
  const userCraft = currentUser?.primaryProfession || currentUser?.craft || currentUser?.profession || "Anchor / Emcee / Host";

  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCraftFilter, setSelectedCraftFilter] = useState("ALL");
  const [interestedIds, setInterestedIds] = useState(new Set());
  const [submittingInterestId, setSubmittingInterestId] = useState(null);

  // Option C Contact Modal State
  const [contactModalOpen, setContactModalOpen] = useState(false);
  const [activeCampaign, setActiveCampaign] = useState(null);

  useEffect(() => {
    loadFeed();
  }, [userRole, userCraft]);

  const loadFeed = async () => {
    setLoading(true);
    try {
      const data = await getMarketingFeed({
        role: userRole,
        craft: "", // retrieve all role-relevant broadcasts, filter by craft in UI or backend
        userId: currentUser?.id,
        email: currentUser?.email
      });
      setCampaigns(data);

      // Track campaigns the user already registered interest in
      const interested = new Set();
      data.forEach(c => {
        if (c.isInterestedByCurrentUser) {
          interested.add(c.id);
        }
      });
      setInterestedIds(interested);
    } catch (err) {
      console.error(err);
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
        userName: currentUser?.fullName || currentUser?.name || "Talent Member",
        userEmail: currentUser?.email || "",
        userPhone: currentUser?.phone || currentUser?.mobile || "",
        userRole: userRole,
        userCraft: userCraft,
        message: `Interested in opportunity: ${campaign.title}`
      });

      setInterestedIds(prev => new Set(prev).add(campaign.id));
      showSuccess("Your interest has been registered! The organizer has received your details.");
    } catch (err) {
      showError(err.message || "Failed to submit interest");
    } finally {
      setSubmittingInterestId(null);
    }
  };

  const handleOpenContact = (campaign) => {
    setActiveCampaign(campaign);
    setContactModalOpen(true);
  };

  const handleChatNow = (campaign) => {
    setContactModalOpen(false);
    navigate("/messages", {
      state: {
        adminRecipient: true,
        initialMessage: `Hi BookMyStars Team, I am interested in the marketing opportunity: "${campaign.title}". Could you please share more details?`
      }
    });
  };

  // Extract all distinct craft tags from campaigns for filter pills
  const availableCrafts = useMemo(() => {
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
      // Craft Match: Either targetCraft is ALL or matches selected filter (or matches user's craft)
      let matchesCraft = true;
      if (selectedCraftFilter !== "ALL") {
        matchesCraft = c.targetCraft === "ALL" || c.targetCraft?.toLowerCase().includes(selectedCraftFilter.toLowerCase());
      }

      // Search match
      const matchesSearch = !searchTerm.trim() ||
        c.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.targetCraft?.toLowerCase().includes(searchTerm.toLowerCase());

      return matchesCraft && matchesSearch;
    });
  }, [campaigns, selectedCraftFilter, searchTerm]);

  return (
    <AppLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fadeIn">
        {/* 1. Header Banner */}
        <div className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-slate-900 via-purple-950 to-slate-900 border border-purple-500/20 p-8 sm:p-10 shadow-2xl text-white">
          <div className="absolute -top-16 -right-16 w-80 h-80 bg-pink-500/20 rounded-full blur-3xl pointer-events-none" />
          <div className="relative z-10 max-w-3xl space-y-3">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-pink-500/20 border border-pink-500/30 text-pink-300 text-xs font-bold uppercase tracking-wider">
              <Megaphone size={14} className="animate-pulse" /> Targeted Community Opportunities
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              Marketing & Featured Opportunities
            </h1>
            <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
              Explore targeted casting notices, commercial opportunities, and platform broadcasts. 
              {userCraft && (
                <span className="block mt-1 text-pink-300 font-semibold">
                  Personalized for your craft: <span className="underline underline-offset-4 decoration-pink-400">{userCraft}</span>
                </span>
              )}
            </p>
          </div>
        </div>

        {/* 2. Controls & Filter Bar */}
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 flex flex-col md:flex-row items-center justify-between gap-4">
          {/* Search Input */}
          <div className="relative w-full md:w-96">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search opportunities, crafts, roles..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-pink-500"
            />
          </div>

          {/* Craft Filter Pills */}
          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
            <button
              onClick={() => setSelectedCraftFilter("ALL")}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${
                selectedCraftFilter === "ALL"
                  ? "bg-pink-600 text-white shadow-md shadow-pink-600/20"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              All Opportunities
            </button>

            {userCraft && (
              <button
                onClick={() => setSelectedCraftFilter(userCraft)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                  selectedCraftFilter === userCraft
                    ? "bg-pink-600 text-white shadow-md shadow-pink-600/20"
                    : "bg-pink-50 text-pink-700 hover:bg-pink-100 border border-pink-200"
                }`}
              >
                <Sparkles size={13} /> {userCraft}
              </button>
            )}

            {availableCrafts.filter(c => c !== userCraft).map(craft => (
              <button
                key={craft}
                onClick={() => setSelectedCraftFilter(craft)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                  selectedCraftFilter === craft
                    ? "bg-purple-600 text-white shadow-md"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {craft}
              </button>
            ))}

            <button
              onClick={loadFeed}
              title="Refresh Opportunities"
              className="p-2.5 rounded-xl bg-slate-100 text-slate-600 hover:text-pink-600 transition ml-auto"
            >
              <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            </button>
          </div>
        </div>

        {/* 3. Opportunities Feed */}
        {loading ? (
          <div className="py-24 text-center">
            <RefreshCw size={36} className="animate-spin text-pink-600 mx-auto mb-3" />
            <p className="text-slate-500 text-sm font-medium">Fetching targeted opportunities...</p>
          </div>
        ) : filteredCampaigns.length === 0 ? (
          <div className="bg-white rounded-3xl p-16 text-center border border-dashed border-slate-200">
            <Megaphone size={48} className="text-slate-300 mx-auto mb-4" />
            <h3 className="text-lg font-bold text-slate-900">No Opportunities Right Now</h3>
            <p className="text-slate-500 text-sm mt-1 max-w-md mx-auto">
              There are currently no active marketing campaigns matching your craft. Check back soon or switch filters to view all opportunities.
            </p>
            {selectedCraftFilter !== "ALL" && (
              <button
                onClick={() => setSelectedCraftFilter("ALL")}
                className="mt-5 px-5 py-2.5 rounded-xl bg-pink-600 text-white text-xs font-bold hover:bg-pink-500 transition"
              >
                View All Opportunities
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredCampaigns.map(c => {
              const isInterested = interestedIds.has(c.id);
              const isSubmitting = submittingInterestId === c.id;

              return (
                <div
                  key={c.id}
                  className="bg-white rounded-3xl border border-slate-100 shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden flex flex-col justify-between group"
                >
                  <div>
                    {/* Poster Banner */}
                    <div className="relative h-48 bg-slate-900 overflow-hidden">
                      {c.bannerUrl ? (
                        <img
                          src={c.bannerUrl}
                          alt={c.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                          onError={(e) => { e.target.style.display = 'none'; }}
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-purple-900 to-pink-900 text-white p-6 text-center">
                          <Megaphone size={36} className="text-pink-300 mb-2 opacity-90" />
                          <span className="text-xs font-extrabold tracking-wider uppercase text-pink-200">
                            BookMyStars Opportunity
                          </span>
                        </div>
                      )}

                      {/* Craft Tag Badge */}
                      <div className="absolute bottom-3 left-3 flex flex-wrap gap-1.5">
                        <span className="px-3 py-1 rounded-lg text-xs font-bold uppercase tracking-wider bg-slate-900/80 backdrop-blur-md text-pink-400 border border-pink-500/30 shadow-md">
                          {c.targetCraft && c.targetCraft !== "ALL" ? c.targetCraft : "All Talents"}
                        </span>
                      </div>

                      {/* Interested Count Badge */}
                      {c.interestedCount > 0 && (
                        <div className="absolute top-3 right-3 px-2.5 py-1 rounded-full text-xs font-bold bg-slate-900/70 backdrop-blur-md text-slate-200 border border-white/10 flex items-center gap-1 shadow-md">
                          <Heart size={12} className="text-pink-400 fill-pink-400" />
                          <span>{c.interestedCount}</span>
                        </div>
                      )}
                    </div>

                    {/* Content */}
                    <div className="p-6 space-y-3">
                      <div className="flex items-center gap-2 text-slate-400 text-xs">
                        <Calendar size={13} />
                        <span>{c.createdAt ? new Date(c.createdAt).toLocaleDateString() : "Active Now"}</span>
                      </div>

                      <h3 className="font-extrabold text-slate-900 text-lg leading-snug line-clamp-2">
                        {c.title}
                      </h3>

                      <p className="text-slate-600 text-xs leading-relaxed line-clamp-4">
                        {c.description}
                      </p>
                    </div>
                  </div>

                  {/* Card Footer Actions (Option C: Interested + Contact Us) */}
                  <div className="p-5 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-3">
                    {/* "I'm Interested" Button */}
                    <button
                      onClick={() => handleInterest(c)}
                      disabled={isInterested || isSubmitting}
                      className={`flex-1 py-2.5 px-4 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all shadow-sm ${
                        isInterested
                          ? "bg-emerald-500 text-white cursor-default"
                          : "bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white shadow-pink-600/20 hover:scale-[1.02] active:scale-[0.98]"
                      }`}
                    >
                      {isInterested ? (
                        <>
                          <CheckCircle2 size={15} /> Interested
                        </>
                      ) : isSubmitting ? (
                        <RefreshCw size={15} className="animate-spin" />
                      ) : (
                        c.ctaTitle || "I'm Interested"
                      )}
                    </button>

                    {/* "Contact Us" Button */}
                    <button
                      onClick={() => handleOpenContact(c)}
                      className="py-2.5 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-bold text-xs flex items-center justify-center gap-1.5 transition shadow-xs"
                    >
                      <Phone size={13} className="text-pink-600" /> Contact Us
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* 4. OPTION C CONTACT US MODAL */}
        {contactModalOpen && activeCampaign && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
            <div className="bg-white rounded-3xl border border-slate-100 w-full max-w-lg shadow-2xl overflow-hidden animate-scaleIn">
              {/* Header */}
              <div className="bg-gradient-to-r from-slate-900 to-purple-950 p-6 text-white relative">
                <button
                  onClick={() => setContactModalOpen(false)}
                  className="absolute top-4 right-4 p-1 rounded-full bg-white/10 hover:bg-white/20 text-white transition"
                >
                  <X size={18} />
                </button>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-pink-500/20 border border-pink-500/30 text-pink-300 text-xs font-bold uppercase mb-2">
                  <Megaphone size={12} /> Contact Organizer
                </div>
                <h3 className="text-lg font-extrabold leading-snug">
                  {activeCampaign.title}
                </h3>
              </div>

              {/* Body Details */}
              <div className="p-6 space-y-5">
                <p className="text-slate-600 text-xs leading-relaxed">
                  Get directly in touch with the BookMyStars casting directors and organizers regarding this opportunity:
                </p>

                {/* Direct Contacts List */}
                <div className="space-y-3">
                  {/* Phone */}
                  <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center font-bold">
                        <Phone size={18} />
                      </div>
                      <div>
                        <div className="text-[11px] font-bold text-slate-400 uppercase">Phone Call</div>
                        <div className="text-sm font-extrabold text-slate-900">
                          {activeCampaign.contactPhone || "+91 98860 12345"}
                        </div>
                      </div>
                    </div>
                    <a
                      href={`tel:${activeCampaign.contactPhone || "+919886012345"}`}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-500 transition shadow-sm"
                    >
                      Call
                    </a>
                  </div>

                  {/* WhatsApp */}
                  <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-green-100 text-green-600 flex items-center justify-center font-bold">
                        <MessageCircle size={18} />
                      </div>
                      <div>
                        <div className="text-[11px] font-bold text-slate-400 uppercase">WhatsApp Chat</div>
                        <div className="text-sm font-extrabold text-slate-900">
                          {activeCampaign.contactWhatsapp || activeCampaign.contactPhone || "+91 98860 12345"}
                        </div>
                      </div>
                    </div>
                    <a
                      href={`https://wa.me/${(activeCampaign.contactWhatsapp || activeCampaign.contactPhone || "919886012345").replace(/[^0-9]/g, "")}?text=${encodeURIComponent(`Hi, I am inquiring about: ${activeCampaign.title}`)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-1.5 rounded-lg bg-green-600 text-white text-xs font-bold hover:bg-green-500 transition shadow-sm"
                    >
                      Chat
                    </a>
                  </div>

                  {/* Email */}
                  <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-pink-100 text-pink-600 flex items-center justify-center font-bold">
                        <Mail size={18} />
                      </div>
                      <div>
                        <div className="text-[11px] font-bold text-slate-400 uppercase">Email Support</div>
                        <div className="text-sm font-extrabold text-slate-900 truncate max-w-[200px]">
                          {activeCampaign.contactEmail || "casting@bookmystars.com"}
                        </div>
                      </div>
                    </div>
                    <a
                      href={`mailto:${activeCampaign.contactEmail || "casting@bookmystars.com"}?subject=${encodeURIComponent(`Inquiry: ${activeCampaign.title}`)}`}
                      className="px-3 py-1.5 rounded-lg bg-pink-600 text-white text-xs font-bold hover:bg-pink-500 transition shadow-sm"
                    >
                      Email
                    </a>
                  </div>
                </div>

                {/* Option C: Direct In-App Chat Now Button */}
                <div className="pt-2">
                  <button
                    onClick={() => handleChatNow(activeCampaign)}
                    className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white font-extrabold text-sm flex items-center justify-center gap-2 transition shadow-lg shadow-pink-600/30"
                  >
                    <Send size={16} /> Open Direct In-App Chat
                  </button>
                  <p className="text-center text-[11px] text-slate-400 mt-2">
                    Takes you to your Messages tab to chat directly with BookMyStars administrators.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
