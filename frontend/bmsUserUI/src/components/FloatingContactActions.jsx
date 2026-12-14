import React, { useEffect, useState } from "react";
import { FaWhatsapp } from "react-icons/fa6";
import { PhoneCall, ChevronUp } from "lucide-react";
import "./floating-contact-actions.css";

const COMPANY_WHATSAPP_NUMBER = "916363722597";
const COMPANY_WHATSAPP_URL = `https://api.whatsapp.com/send/?phone=${COMPANY_WHATSAPP_NUMBER}&text&type=phone_number&app_absent=0`;
const COMPANY_CALL_URL = `tel:+${COMPANY_WHATSAPP_NUMBER}`;

/**
 * Bottom-right floating action stack for HomePage:
 * WhatsApp company chat, direct phone call, and scroll-to-top with scroll progress ring.
 */
export default function FloatingContactActions() {
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    const updateProgress = () => {
      const doc = document.documentElement;
      const scrollTop = window.scrollY || doc.scrollTop || 0;
      const scrollable = Math.max(doc.scrollHeight - window.innerHeight, 1);
      setScrollProgress(Math.min(1, Math.max(0, scrollTop / scrollable)));
    };

    updateProgress();
    window.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress);
    return () => {
      window.removeEventListener("scroll", updateProgress);
      window.removeEventListener("resize", updateProgress);
    };
  }, []);

  const handleScrollTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Perimeter of rounded rect (x=2, y=2, w=48, h=48, rx=13) is ~170 units
  const perimeter = 170;
  const visibleArc = Math.max(scrollProgress * perimeter, 18);

  return (
    <div className="bms-float-actions" aria-label="Quick contact and navigation">
      <a
        href={COMPANY_WHATSAPP_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="bms-float-btn bms-float-whatsapp"
        aria-label="Chat on Company WhatsApp"
        title="Chat on Company WhatsApp"
      >
        <FaWhatsapp size={27} />
      </a>

      <a
        href={COMPANY_CALL_URL}
        className="bms-float-btn bms-float-call"
        aria-label="Call Book My Stars (+91 63637 22597)"
        title="Call +91 63637 22597"
      >
        <PhoneCall size={22} strokeWidth={2.3} />
      </a>

      <button
        type="button"
        onClick={handleScrollTop}
        className="bms-float-btn bms-float-top"
        aria-label="Scroll to top"
        title="Back to top"
      >
        <svg className="bms-float-progress-svg" viewBox="0 0 52 52" aria-hidden="true">
          <rect
            x="2"
            y="2"
            width="48"
            height="48"
            rx="13"
            ry="13"
            fill="none"
            stroke="rgba(255,255,255,0.16)"
            strokeWidth="2.5"
          />
          <rect
            x="2"
            y="2"
            width="48"
            height="48"
            rx="13"
            ry="13"
            fill="none"
            stroke="#ffffff"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray={`${visibleArc} ${perimeter}`}
          />
        </svg>
        <ChevronUp size={21} strokeWidth={2.6} />
      </button>
    </div>
  );
}
