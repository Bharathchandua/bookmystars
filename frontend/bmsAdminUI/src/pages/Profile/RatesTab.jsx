import { useState, useEffect } from "react";
import {
  Clock,
  CheckCircle,
  Plus,
  Edit3,
  Trash2,
  TrendingUp,
  X,
  Save,
  Sparkles,
  Check
} from "lucide-react";
import PagesButton from "../common/PagesButton";
import {
  getMyRatePackages,
  createRatePackage,
  updateRatePackage,
  deleteRatePackage,
  updateUserProfile
} from "../../features/bms/api";
import {
  showSuccess,
  showError,
  confirmDelete,
  showWarning
} from "../../shared/utils/alert";

export const DEFAULT_RATE_TEMPLATES = [
  {
    packageName: "Half Day",
    price: 25000,
    duration: "4 hours",
    mostPopular: false,
    customPrice: false,
    features: [
      "Up to 4 hrs on set",
      "1 outfit change",
      "Print & digital usage",
      "Travel within city"
    ]
  },
  {
    packageName: "Full Day",
    price: 45000,
    duration: "8 hours",
    mostPopular: true,
    customPrice: false,
    features: [
      "Up to 8 hrs on set",
      "Up to 3 outfit changes",
      "Print, digital & OOH usage",
      "BTS video permission"
    ]
  },
  {
    packageName: "Campaign",
    price: 0,
    duration: "Multi-day",
    mostPopular: false,
    customPrice: true,
    features: [
      "Exclusive multi-day shoot",
      "Unlimited changes",
      "All media rights",
      "Clearance support"
    ]
  }
];

const QUICK_DAY_RATES = [
  "₹15,000 / Day",
  "₹25,000 / Day",
  "₹45,000 / Day",
  "₹60,000+ / Campaign",
  "Flexible / Negotiable"
];

const QUICK_DURATIONS = ["2 hours", "4 hours", "8 hours", "1 day", "Multi-day", "Per project"];

export function formatRatePackagePrice(pkg) {
  if (!pkg) return "Custom";
  const numericPrice = Number(pkg.price || 0);
  if (pkg.customPrice) {
    return numericPrice > 0
      ? `₹${numericPrice.toLocaleString("en-IN")}+`
      : "Custom";
  }
  return `₹${numericPrice.toLocaleString("en-IN")}`;
}

export function getRatePackageIcon(name) {
  const lower = String(name || "").toLowerCase();
  if (lower.includes("half")) return "🌅";
  if (lower.includes("full")) return "⭐";
  if (lower.includes("campaign") || lower.includes("brand")) return "🏆";
  if (lower.includes("hour")) return "⏱️";
  return "💼";
}

function updateCachedProfileDayRate(newDayRate) {
  try {
    const raw = localStorage.getItem("bms_cached_profile");
    if (raw) {
      const parsed = JSON.parse(raw);
      localStorage.setItem(
        "bms_cached_profile",
        JSON.stringify({ ...parsed, dayRate: newDayRate, rate: newDayRate })
      );
    }
  } catch (_) {}
}

function buildEmptyForm(seedPkg = null) {
  if (!seedPkg) {
    return {
      packageName: "",
      price: "",
      duration: "4 hours",
      featuresText: "",
      mostPopular: false,
      customPrice: false
    };
  }
  const numericPrice = Number(seedPkg.price || 0);
  return {
    packageName: seedPkg.packageName || "",
    price: seedPkg.customPrice && numericPrice === 0 ? "" : String(numericPrice || ""),
    duration: seedPkg.duration || "4 hours",
    featuresText: Array.isArray(seedPkg.features) ? seedPkg.features.join("\n") : "",
    mostPopular: Boolean(seedPkg.mostPopular),
    customPrice: Boolean(seedPkg.customPrice)
  };
}

export function RatesTab({ profileRate = "", onRateUpdated }) {
  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [customRateInput, setCustomRateInput] = useState(profileRate || "");
  const [savingRate, setSavingRate] = useState(false);

  const [showModal, setShowModal] = useState(false);
  const [editingPkg, setEditingPkg] = useState(null);
  const [form, setForm] = useState(() => buildEmptyForm());
  const [savingPkg, setSavingPkg] = useState(false);
  const [bulkSeeding, setBulkSeeding] = useState(false);
  const [activatingKey, setActivatingKey] = useState(null);

  useEffect(() => {
    setCustomRateInput(profileRate || "");
  }, [profileRate]);

  useEffect(() => {
    let active = true;
    async function loadPackages() {
      try {
        setLoading(true);
        const list = await getMyRatePackages();
        if (active) setPackages(list);
      } catch (err) {
        if (active) {
          showError("Failed to Load Packages", err.message || "Could not load your saved rate packages.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadPackages();
    return () => {
      active = false;
    };
  }, []);

  const persistDayRate = async (rawValue, toastTitle = "Custom Rate Updated") => {
    const cleaned = String(rawValue || "").trim() || "Flexible / Negotiable";
    try {
      setSavingRate(true);
      const saved = await updateUserProfile({ dayRate: cleaned });
      const resolved = saved?.dayRate || cleaned;
      setCustomRateInput(resolved);
      updateCachedProfileDayRate(resolved);
      onRateUpdated?.(resolved);
      showSuccess(toastTitle, `Your headline rate is now set to "${resolved}".`);
      return resolved;
    } catch (err) {
      showError("Rate Update Failed", err.message || "Could not save your custom rate.");
      return null;
    } finally {
      setSavingRate(false);
    }
  };

  const handleSaveCustomRate = async (e) => {
    e.preventDefault();
    await persistDayRate(customRateInput);
  };

  const openCreateModal = (seedTemplate = null) => {
    setEditingPkg(null);
    setForm(buildEmptyForm(seedTemplate));
    setShowModal(true);
  };

  const openEditModal = (pkg) => {
    setEditingPkg(pkg.id ? pkg : null);
    setForm(buildEmptyForm(pkg));
    setShowModal(true);
  };

  const buildPayloadFromForm = () => {
    const trimmedName = form.packageName.trim();
    const trimmedDuration = form.duration.trim();
    if (!trimmedName) {
      showWarning("Package Name Required", "Please enter a name for this rate package.");
      return null;
    }
    if (!trimmedDuration) {
      showWarning("Duration Required", "Please specify the duration or scope (e.g. 4 hours, Full Day).");
      return null;
    }

    const rawPriceStr = String(form.price ?? "").trim();
    let numericPrice = 0;
    if (form.customPrice) {
      if (rawPriceStr !== "") {
        numericPrice = Number(rawPriceStr);
        if (!Number.isFinite(numericPrice) || numericPrice < 0) {
          showWarning("Invalid Starting Rate", "Please enter a valid non-negative number or leave blank.");
          return null;
        }
      }
    } else {
      if (rawPriceStr === "" || !Number.isFinite(Number(rawPriceStr)) || Number(rawPriceStr) < 0) {
        showWarning("Valid Price Required", "Please enter a valid non-negative price in ₹.");
        return null;
      }
      numericPrice = Number(rawPriceStr);
    }

    const features = form.featuresText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);

    return {
      packageName: trimmedName,
      price: numericPrice,
      duration: trimmedDuration,
      features,
      mostPopular: Boolean(form.mostPopular),
      customPrice: Boolean(form.customPrice)
    };
  };

  const handleSavePackage = async (e) => {
    e.preventDefault();
    const payload = buildPayloadFromForm();
    if (!payload) return;

    try {
      setSavingPkg(true);
      if (editingPkg?.id) {
        const updated = await updateRatePackage(editingPkg.id, payload);
        setPackages((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
        showSuccess("Package Updated", `"${updated.packageName}" has been updated.`);
      } else {
        const created = await createRatePackage(payload);
        setPackages((prev) => [...prev, created]);
        showSuccess("Package Saved", `"${created.packageName}" has been added to your rates.`);
      }
      setShowModal(false);
      setEditingPkg(null);
    } catch (err) {
      showError("Save Package Failed", err.message || "Could not save this rate package.");
    } finally {
      setSavingPkg(false);
    }
  };

  const handleDeletePackage = async (pkg) => {
    const confirmed = await confirmDelete(
      `Package "${pkg.packageName}"`,
      `Are you sure you want to delete the "${pkg.packageName}" rate package?`
    );
    if (!confirmed) return;

    try {
      await deleteRatePackage(pkg.id);
      setPackages((prev) => prev.filter((p) => p.id !== pkg.id));
      showSuccess("Package Deleted", `"${pkg.packageName}" has been removed.`);
    } catch (err) {
      showError("Delete Failed", err.message || "Could not delete rate package.");
    }
  };

  const handleSaveAllStarterTemplates = async () => {
    try {
      setBulkSeeding(true);
      const createdList = [];
      for (const tpl of DEFAULT_RATE_TEMPLATES) {
        const alreadyExists = packages.some(
          (p) => p.packageName.toLowerCase() === tpl.packageName.toLowerCase()
        );
        if (!alreadyExists) {
          const created = await createRatePackage(tpl);
          createdList.push(created);
        }
      }
      if (createdList.length > 0) {
        setPackages((prev) => [...prev, ...createdList]);
        showSuccess(
          "Starter Packages Saved",
          "You can now edit, customize, or delete any of your saved packages."
        );
      }
    } catch (err) {
      showError("Failed to Save Templates", err.message || "Could not save starter templates.");
    } finally {
      setBulkSeeding(false);
    }
  };

  const handleSelectAsActiveRate = async (pkg, cardKey) => {
    try {
      setActivatingKey(cardKey);
      let savedPkg = pkg;
      if (!pkg.id) {
        savedPkg = await createRatePackage({
          packageName: pkg.packageName,
          price: Number(pkg.price || 0),
          duration: pkg.duration,
          features: pkg.features || [],
          mostPopular: Boolean(pkg.mostPopular),
          customPrice: Boolean(pkg.customPrice)
        });
        setPackages((prev) => [...prev, savedPkg]);
      }

      const displayPrice = formatRatePackagePrice(savedPkg);
      const activeLabel =
        savedPkg.customPrice && Number(savedPkg.price || 0) === 0
          ? `${savedPkg.packageName} (${savedPkg.duration} · Custom Quote)`
          : `${displayPrice} / ${savedPkg.duration}`;

      await persistDayRate(activeLabel, "Active Profile Rate Updated");
    } catch (err) {
      showError("Failed to Activate Package", err.message || "Could not activate this rate package.");
    } finally {
      setActivatingKey(null);
    }
  };

  const hasSavedPackages = packages.length > 0;
  const displayCards = hasSavedPackages
    ? packages
    : DEFAULT_RATE_TEMPLATES.map((tpl) => ({ ...tpl, isTemplate: true }));

  const remainingTemplates = hasSavedPackages
    ? DEFAULT_RATE_TEMPLATES.filter(
        (tpl) =>
          !packages.some(
            (p) => (p.packageName || "").trim().toLowerCase() === tpl.packageName.toLowerCase()
          )
      )
    : [];

  return (
    <div className="rates-container">
      {/* ── Top Header Row ── */}
      <div
        className="wexp-header"
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          flexWrap: "wrap",
          gap: "12px",
          marginBottom: "16px"
        }}
      >
        <div>
          <h2 className="ptab-title">Rates &amp; Packages</h2>
          <p className="ptab-subtitle">
            Set your custom headline rate and manage editable booking packages
          </p>
        </div>

        <button
          type="button"
          id="rates-add-package-btn"
          onClick={() => openCreateModal(null)}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
            background: "#e91e8c",
            color: "#ffffff",
            border: "none",
            borderRadius: "10px",
            padding: "9px 16px",
            fontSize: "13px",
            fontWeight: "700",
            cursor: "pointer",
            boxShadow: "0 2px 8px rgba(233, 30, 140, 0.28)"
          }}
        >
          <Plus size={15} /> Add Custom Package
        </button>
      </div>

      {/* ── Custom Headline Rate Editor Card ── */}
      <form
        onSubmit={handleSaveCustomRate}
        style={{
          background: "#ffffff",
          border: "1.5px solid #e2e8f0",
          borderRadius: "16px",
          padding: "18px 20px",
          marginBottom: "18px",
          boxShadow: "0 2px 10px rgba(15, 23, 42, 0.04)"
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "8px",
            marginBottom: "10px"
          }}
        >
          <div>
            <div style={{ fontSize: "14px", fontWeight: "800", color: "#0f172a" }}>
              Custom Headline Rate
            </div>
            <div style={{ fontSize: "12px", color: "#64748b" }}>
              Shown on your profile header and public portfolio card
            </div>
          </div>
          <span
            style={{
              background: "#fdf2f8",
              color: "#db2777",
              border: "1px solid #fbcfe8",
              padding: "4px 12px",
              borderRadius: "20px",
              fontSize: "12px",
              fontWeight: "800"
            }}
          >
            Current: {profileRate || "Flexible / Negotiable"}
          </span>
        </div>

        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", alignItems: "center" }}>
          <input
            type="text"
            id="rates-custom-headline-input"
            value={customRateInput}
            onChange={(e) => setCustomRateInput(e.target.value)}
            placeholder="e.g. ₹35,000 / Day, ₹5,000 / Hour, or Custom Quote"
            style={{
              flex: "1 1 240px",
              padding: "10px 14px",
              borderRadius: "10px",
              border: "1.5px solid #cbd5e1",
              fontSize: "13.5px",
              color: "#0f172a",
              outline: "none"
            }}
          />
          <button
            type="submit"
            id="rates-save-custom-rate-btn"
            disabled={savingRate}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              background: "#0f172a",
              color: "#ffffff",
              border: "none",
              borderRadius: "10px",
              padding: "10px 18px",
              fontSize: "13px",
              fontWeight: "700",
              cursor: savingRate ? "wait" : "pointer",
              opacity: savingRate ? 0.7 : 1
            }}
          >
            <Save size={14} /> {savingRate ? "Saving..." : "Save Custom Rate"}
          </button>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginTop: "10px" }}>
          {QUICK_DAY_RATES.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setCustomRateInput(preset)}
              style={{
                background: customRateInput === preset ? "#fdf2f8" : "#f8fafc",
                color: customRateInput === preset ? "#db2777" : "#475569",
                border: customRateInput === preset ? "1px solid #f472b6" : "1px solid #e2e8f0",
                borderRadius: "16px",
                padding: "4px 10px",
                fontSize: "11.5px",
                fontWeight: "600",
                cursor: "pointer"
              }}
            >
              {preset}
            </button>
          ))}
        </div>
      </form>

      {/* ── Starter Templates Info Banner (when DB has 0 saved packages yet) ── */}
      {!loading && !hasSavedPackages && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "12px",
            background: "#f8fafc",
            border: "1px dashed #cbd5e1",
            borderRadius: "12px",
            padding: "12px 16px",
            marginBottom: "16px"
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "12.5px", color: "#475569" }}>
            <Sparkles size={16} color="#e91e8c" />
            <span>
              Showing starter package templates. Click <strong>Edit</strong> on any card to customize &amp; save it, or save all 3 at once.
            </span>
          </div>
          <button
            type="button"
            onClick={handleSaveAllStarterTemplates}
            disabled={bulkSeeding}
            style={{
              background: "#ffffff",
              color: "#e91e8c",
              border: "1.5px solid #e91e8c",
              borderRadius: "8px",
              padding: "6px 12px",
              fontSize: "12px",
              fontWeight: "700",
              cursor: bulkSeeding ? "wait" : "pointer"
            }}
          >
            {bulkSeeding ? "Saving..." : "Save All 3 Templates"}
          </button>
        </div>
      )}

      {/* ── Quick-Add Remaining Starter Templates ── */}
      {!loading && remainingTemplates.length > 0 && (
        <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "8px", marginBottom: "14px" }}>
          <span style={{ fontSize: "12px", fontWeight: "700", color: "#64748b" }}>Quick Add Template:</span>
          {remainingTemplates.map((tpl) => (
            <button
              key={tpl.packageName}
              type="button"
              onClick={() => openCreateModal(tpl)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "4px",
                background: "#ffffff",
                border: "1px dashed #e91e8c",
                color: "#db2777",
                borderRadius: "20px",
                padding: "4px 12px",
                fontSize: "12px",
                fontWeight: "700",
                cursor: "pointer"
              }}
            >
              <Plus size={12} /> {tpl.packageName} ({formatRatePackagePrice(tpl)})
            </button>
          ))}
        </div>
      )}

      {/* ── Packages Grid ── */}
      {loading ? (
        <div style={{ padding: "40px", textAlign: "center", color: "#64748b", fontSize: "14px" }}>
          Loading rate packages...
        </div>
      ) : (
        <div className="rates-grid">
          {displayCards.map((pkg, i) => {
            const cardKey = pkg.id || `tpl-${pkg.packageName}-${i}`;
            const displayPrice = formatRatePackagePrice(pkg);
            const expectedLabel =
              pkg.customPrice && Number(pkg.price || 0) === 0
                ? `${pkg.packageName} (${pkg.duration} · Custom Quote)`
                : `${displayPrice} / ${pkg.duration}`;
            const isSelected = Boolean(pkg.id) && profileRate === expectedLabel;

            return (
              <div
                key={cardKey}
                className={`rates-card ${pkg.mostPopular ? "rates-card--highlight" : ""}`}
                style={
                  isSelected
                    ? { borderColor: "#16a34a", boxShadow: "0 6px 22px rgba(22, 163, 74, 0.14)" }
                    : undefined
                }
              >
                {pkg.mostPopular && <div className="rates-popular-badge">Popular</div>}

                {/* Top-right Edit & Delete Controls */}
                <div
                  style={{
                    position: "absolute",
                    top: "12px",
                    right: "12px",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px"
                  }}
                >
                  <button
                    type="button"
                    onClick={() => openEditModal(pkg)}
                    title={pkg.id ? `Edit ${pkg.packageName}` : `Customize & Save ${pkg.packageName}`}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "4px",
                      background: "#f8fafc",
                      border: "1px solid #cbd5e1",
                      borderRadius: "6px",
                      padding: "4px 8px",
                      fontSize: "11.5px",
                      fontWeight: "700",
                      color: "#334155",
                      cursor: "pointer"
                    }}
                  >
                    <Edit3 size={12} /> Edit
                  </button>
                  {pkg.id && (
                    <button
                      type="button"
                      onClick={() => handleDeletePackage(pkg)}
                      title={`Delete ${pkg.packageName}`}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        background: "#fef2f2",
                        border: "1px solid #fee2e2",
                        borderRadius: "6px",
                        padding: "5px 7px",
                        color: "#ef4444",
                        cursor: "pointer"
                      }}
                    >
                      <Trash2 size={12} />
                    </button>
                  )}
                </div>

                {pkg.isTemplate && (
                  <span
                    style={{
                      position: "absolute",
                      top: "13px",
                      left: "12px",
                      fontSize: "10px",
                      fontWeight: "700",
                      color: "#64748b",
                      background: "#f1f5f9",
                      padding: "2px 7px",
                      borderRadius: "10px"
                    }}
                  >
                    Template
                  </span>
                )}

                <div className="rates-icon" style={{ marginTop: "14px" }}>
                  {getRatePackageIcon(pkg.packageName)}
                </div>
                <h3 className="rates-pkg-name">{pkg.packageName}</h3>
                <div className="rates-price">{displayPrice}</div>
                <div className="rates-duration">
                  <Clock size={13} /> {pkg.duration}
                </div>

                <ul className="rates-includes">
                  {(pkg.features || []).map((item, ii) => (
                    <li key={ii} className="rates-include-item">
                      <CheckCircle size={13} className="rates-check-icon" />
                      {item}
                    </li>
                  ))}
                </ul>

                <PagesButton
                  type="button"
                  onClick={() => handleSelectAsActiveRate(pkg, cardKey)}
                  disabled={activatingKey === cardKey}
                  className={`rates-cta-btn ${
                    pkg.mostPopular ? "rates-cta-btn--primary" : "rates-cta-btn--outline"
                  }`}
                  style={
                    isSelected
                      ? { background: "#16a34a", color: "#ffffff", borderColor: "#16a34a" }
                      : undefined
                  }
                >
                  {activatingKey === cardKey ? (
                    "Saving..."
                  ) : isSelected ? (
                    <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                      <Check size={14} /> Active Profile Rate
                    </span>
                  ) : pkg.isTemplate ? (
                    "Save & Select Package"
                  ) : (
                    "Set as Active Rate"
                  )}
                </PagesButton>
              </div>
            );
          })}
        </div>
      )}

      <div className="rates-note-card">
        <TrendingUp size={16} className="meas-note-icon" />
        <p>
          Prices can be negotiated depending on usage rights, exclusive brand ambassadorships, and travel requirements.
        </p>
      </div>

      {/* ── Add / Edit Rate Package Modal ── */}
      {showModal && (
        <div
          onClick={() => !savingPkg && setShowModal(false)}
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(15, 23, 42, 0.65)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: "16px"
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "#ffffff",
              borderRadius: "16px",
              width: "100%",
              maxWidth: "500px",
              padding: "24px",
              boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)",
              border: "1px solid #e2e8f0",
              maxHeight: "90vh",
              overflowY: "auto"
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "18px" }}>
              <h3 style={{ fontSize: "18px", fontWeight: "700", color: "#0f172a", margin: 0 }}>
                {editingPkg ? `Edit "${editingPkg.packageName}" Package` : "Add Rate Package"}
              </h3>
              <button
                type="button"
                onClick={() => !savingPkg && setShowModal(false)}
                style={{ background: "none", border: "none", cursor: "pointer", color: "#64748b", display: "flex", padding: "4px" }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSavePackage} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <div>
                <label style={{ fontSize: "13px", fontWeight: "600", color: "#334155", display: "block", marginBottom: "6px" }}>
                  Package Name <span style={{ color: "#e91e8c" }}>*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Half Day, Full Day, Brand Reel, Campaign"
                  value={form.packageName}
                  onChange={(e) => setForm((prev) => ({ ...prev, packageName: e.target.value }))}
                  style={{ width: "100%", padding: "10px 12px", border: "1px solid #cbd5e1", borderRadius: "8px", fontSize: "14px" }}
                />
              </div>

              <div>
                <label style={{ fontSize: "13px", fontWeight: "600", color: "#334155", display: "block", marginBottom: "6px" }}>
                  Pricing Mode
                </label>
                <div style={{ display: "flex", gap: "8px" }}>
                  <button
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, customPrice: false }))}
                    style={{
                      flex: 1,
                      padding: "8px 12px",
                      borderRadius: "8px",
                      border: !form.customPrice ? "1.5px solid #e91e8c" : "1px solid #cbd5e1",
                      background: !form.customPrice ? "#fdf2f8" : "#ffffff",
                      color: !form.customPrice ? "#db2777" : "#475569",
                      fontSize: "13px",
                      fontWeight: "700",
                      cursor: "pointer"
                    }}
                  >
                    Fixed Price (₹)
                  </button>
                  <button
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, customPrice: true }))}
                    style={{
                      flex: 1,
                      padding: "8px 12px",
                      borderRadius: "8px",
                      border: form.customPrice ? "1.5px solid #e91e8c" : "1px solid #cbd5e1",
                      background: form.customPrice ? "#fdf2f8" : "#ffffff",
                      color: form.customPrice ? "#db2777" : "#475569",
                      fontSize: "13px",
                      fontWeight: "700",
                      cursor: "pointer"
                    }}
                  >
                    Custom / Starting From
                  </button>
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                <div>
                  <label style={{ fontSize: "13px", fontWeight: "600", color: "#334155", display: "block", marginBottom: "6px" }}>
                    {form.customPrice ? "Starting Rate ₹ (Optional)" : <>Price in ₹ <span style={{ color: "#e91e8c" }}>*</span></>}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="100"
                    required={!form.customPrice}
                    placeholder={form.customPrice ? 'Blank = "Custom", or 60000' : "e.g. 25000"}
                    value={form.price}
                    onChange={(e) => setForm((prev) => ({ ...prev, price: e.target.value }))}
                    style={{ width: "100%", padding: "10px 12px", border: "1px solid #cbd5e1", borderRadius: "8px", fontSize: "14px" }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: "13px", fontWeight: "600", color: "#334155", display: "block", marginBottom: "6px" }}>
                    Duration / Scope <span style={{ color: "#e91e8c" }}>*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 4 hours, 8 hours, Multi-day"
                    value={form.duration}
                    onChange={(e) => setForm((prev) => ({ ...prev, duration: e.target.value }))}
                    style={{ width: "100%", padding: "10px 12px", border: "1px solid #cbd5e1", borderRadius: "8px", fontSize: "14px" }}
                  />
                </div>
              </div>

              <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                {QUICK_DURATIONS.map((dur) => (
                  <button
                    key={dur}
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, duration: dur }))}
                    style={{
                      background: form.duration === dur ? "#fdf2f8" : "#f8fafc",
                      color: form.duration === dur ? "#db2777" : "#475569",
                      border: form.duration === dur ? "1px solid #f472b6" : "1px solid #e2e8f0",
                      borderRadius: "14px",
                      padding: "3px 9px",
                      fontSize: "11px",
                      fontWeight: "600",
                      cursor: "pointer"
                    }}
                  >
                    {dur}
                  </button>
                ))}
              </div>

              <div>
                <label style={{ fontSize: "13px", fontWeight: "600", color: "#334155", display: "block", marginBottom: "6px" }}>
                  What&apos;s Included (one item per line)
                </label>
                <textarea
                  rows={4}
                  placeholder={"Up to 4 hrs on set\n1 outfit change\nPrint & digital usage\nTravel within city"}
                  value={form.featuresText}
                  onChange={(e) => setForm((prev) => ({ ...prev, featuresText: e.target.value }))}
                  style={{ width: "100%", padding: "10px 12px", border: "1px solid #cbd5e1", borderRadius: "8px", fontSize: "13px", resize: "vertical" }}
                />
              </div>

              <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "13px", fontWeight: "600", color: "#334155", cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={form.mostPopular}
                  onChange={(e) => setForm((prev) => ({ ...prev, mostPopular: e.target.checked }))}
                />
                Highlight as &ldquo;Popular&rdquo; package
              </label>

              <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end", marginTop: "6px" }}>
                <button
                  type="button"
                  disabled={savingPkg}
                  onClick={() => setShowModal(false)}
                  style={{
                    background: "#f1f5f9",
                    color: "#475569",
                    border: "none",
                    padding: "10px 18px",
                    borderRadius: "8px",
                    fontSize: "13px",
                    fontWeight: "600",
                    cursor: "pointer"
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingPkg}
                  style={{
                    background: "#e91e8c",
                    color: "#ffffff",
                    border: "none",
                    padding: "10px 22px",
                    borderRadius: "8px",
                    fontSize: "13px",
                    fontWeight: "700",
                    cursor: savingPkg ? "wait" : "pointer",
                    opacity: savingPkg ? 0.75 : 1
                  }}
                >
                  {savingPkg ? "Saving..." : editingPkg ? "Save Changes" : "Save Package"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default RatesTab;
