import React, { useState, useEffect } from "react";
import Navbar from "../Navbar.jsx";
import Footer from "../Footer.jsx";
import "./media-page.css";

/* ── Common UI Components ── */
import Button from "../common/Button.jsx";
import Card from "../common/Card.jsx";

import {
  BookOpen, Download, Star, Sparkles, ArrowRight,
  Eye, CheckCircle, Award, Heart, Globe, ShirtIcon,
  Film, TrendingUp, Palette, Calendar, Share2
} from "lucide-react";

/* ── High-Fidelity Magazine Assets ── */
import bmsMagazine from "../../assets/magazine_cover.png";
import magMediaFinal from "../../assets/mag_media_final.png";
import magFashionFinal from "../../assets/mag_fashion_final.png";
import magBusinessFinal from "../../assets/mag_business_final.png";
import ctaMagLeft from "../../assets/cta_mag_left.png";
import ctaMagMid from "../../assets/cta_mag_mid.png";
import ctaMagRight from "../../assets/cta_mag_right.png";
import ctaCamera from "../../assets/cta_camera.png";

const magazineEditions = [
  {
    title: "Fashion & Glamour Annual",
    issue: "Vol. 12 • Fall Edition",
    desc: "Haute couture trends, celebrity red-carpet styling, top model profiles, and breakthrough designers shaping modern aesthetics.",
    cover: magFashionFinal,
    category: "FASHION & BEAUTY",
    color: "#ec008c",
    readTime: "45 mins read"
  },
  {
    title: "Cinema & Spotlight Special",
    issue: "Vol. 11 • Director's Cut",
    desc: "Exclusive interviews with visionary filmmakers, lead cast members, cinematography masters, and OTT box-office analysis.",
    cover: magMediaFinal,
    category: "ENTERTAINMENT",
    color: "#6500d7",
    readTime: "50 mins read"
  },
  {
    title: "Business & Creators Quarterly",
    issue: "Vol. 09 • Innovators Edition",
    desc: "Media startup founders, indie production financing, brand building, and creative leaders driving creative commerce.",
    cover: magBusinessFinal,
    category: "BUSINESS & TECH",
    color: "#00a8e0",
    readTime: "40 mins read"
  },
  {
    title: "The Golden Era Collector's Edition",
    issue: "Vol. 08 • Iconic Issue",
    desc: "Retrospective celebrating legendary performers, timeless film music, costume artistry, and cultural heritage across arts.",
    cover: bmsMagazine,
    category: "CULTURE & ARTS",
    color: "#e85d04",
    readTime: "60 mins read"
  }
];

const editorialHighlights = [
  { icon: <Sparkles size={22} />, title: "Curated Cover Stories", desc: "In-depth investigative profiles and intimate celebrity photo shoots crafted by world-class editorial teams." },
  { icon: <Award size={22} />, title: "Industry Recognition", desc: "A definitive benchmark for emerging talent, celebrated agencies, and pioneering craft technicians." },
  { icon: <Globe size={22} />, title: "Global Digital Distribution", desc: "Read instantly on mobile, tablet, and web with interactive digital flipbooks and high-res photography." },
  { icon: <Heart size={22} />, title: "Spotlight Opportunities", desc: "Every issue dedicates featured spreads to discovery talents selected directly from the BookMyStars portal." }
];

export default function Magazines() {
  const [selectedIssue, setSelectedIssue] = useState(0);
  const [activeCoverIndex, setActiveCoverIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);

  const previewCovers = [magFashionFinal, bmsMagazine, magBusinessFinal, magMediaFinal];

  useEffect(() => {
    if (isHovered) return;
    const timer = setInterval(() => {
      setActiveCoverIndex((prev) => (prev + 1) % previewCovers.length);
    }, 3000);
    return () => clearInterval(timer);
  }, [isHovered, previewCovers.length]);

  return (
    <div className="media-page magazines-page">
      <Navbar />

      {/* ══════════════════════════════════════
          MAGAZINE HERO
      ══════════════════════════════════════ */}
      <section className="mp-hero" style={{ background: "linear-gradient(180deg, #ffffff 0%, #faf8fc 100%)", paddingBottom: "50px" }}>
        <div className="mp-hero-inner" style={{ alignItems: "center" }}>
          
          {/* Left Text */}
          <div className="mp-hero-left" style={{ flex: "0 0 540px", paddingTop: "20px" }}>
            <p className="mp-hero-badge" style={{ color: "#ec008c" }}>BOOKMYSTARS MAGAZINES</p>
            <h1 className="mp-hero-title" style={{ fontSize: "52px" }}>
              Exclusive Editions,<br />
              <span>Fashion, Culture</span><br />
              &amp; Industry Spotlights.
            </h1>
            <p className="mp-hero-desc" style={{ fontSize: "16px", color: "#555" }}>
              Immerse yourself in high-fashion editorial spreads, celebrity interviews, 
              filmmaking breakdowns, emerging talent discoveries, and creative industry insights.
            </p>

            <div className="mp-hero-buttons" style={{ display: "flex", gap: "12px", marginTop: "24px" }}>
              <Button className="mp-btn-primary">
                <BookOpen size={14} /> Read Current Issue
              </Button>
              <Button className="mp-btn-outline" onClick={() => {
                const el = document.getElementById("all-editions");
                if (el) el.scrollIntoView({ behavior: "smooth" });
              }}>
                <ArrowRight size={14} /> Explore All Issues
              </Button>
            </div>

            {/* Quick Stats Pill */}
            <div style={{ display: "flex", gap: "28px", marginTop: "32px", borderTop: "1px solid #f0eaf8", paddingTop: "20px" }}>
              <div>
                <h4 style={{ fontSize: "24px", fontWeight: "800", color: "#000", margin: 0 }}>45+</h4>
                <p style={{ fontSize: "13px", color: "#666", margin: "2px 0 0" }}>Published Editions</p>
              </div>
              <div>
                <h4 style={{ fontSize: "24px", fontWeight: "800", color: "#ec008c", margin: 0 }}>1.2M+</h4>
                <p style={{ fontSize: "13px", color: "#666", margin: "2px 0 0" }}>Monthly Readers</p>
              </div>
              <div>
                <h4 style={{ fontSize: "24px", fontWeight: "800", color: "#6500d7", margin: 0 }}>350+</h4>
                <p style={{ fontSize: "13px", color: "#666", margin: "2px 0 0" }}>Featured Stars</p>
              </div>
            </div>
          </div>

          {/* Right Magazine Showcase */}
          <div style={{ flex: "1", display: "flex", justifyContent: "center", position: "relative" }}
               onMouseEnter={() => setIsHovered(true)}
               onMouseLeave={() => setIsHovered(false)}>
            <div style={{ position: "relative", width: "360px", height: "480px" }}>
              {previewCovers.map((cover, idx) => {
                const offset = (idx - activeCoverIndex + previewCovers.length) % previewCovers.length;
                let zIndex = 10 - offset;
                let scale = 1 - offset * 0.08;
                let translateX = offset * 26;
                let translateY = offset * 12;
                let opacity = offset === 0 ? 1 : 0.7 - offset * 0.2;

                return (
                  <div
                    key={idx}
                    style={{
                      position: "absolute",
                      top: 0,
                      left: 0,
                      width: "100%",
                      height: "100%",
                      borderRadius: "16px",
                      overflow: "hidden",
                      boxShadow: "0 22px 45px rgba(0,0,0,0.18)",
                      border: "2px solid rgba(255,255,255,0.8)",
                      transform: `translate3d(${translateX}px, ${translateY}px, 0) scale(${scale})`,
                      transition: "all 0.6s cubic-bezier(0.2, 0.8, 0.2, 1)",
                      zIndex,
                      opacity,
                      cursor: "pointer"
                    }}
                    onClick={() => setActiveCoverIndex(idx)}
                  >
                    <img
                      src={cover}
                      alt="Magazine Cover"
                      style={{ width: "100%", height: "100%", objectFit: "cover" }}
                    />
                  </div>
                );
              })}
            </div>
          </div>

        </div>
      </section>

      {/* ══════════════════════════════════════
          FEATURED EDITIONS GRID
      ══════════════════════════════════════ */}
      <section id="all-editions" style={{ background: "#fff", padding: "60px 0" }}>
        <div className="mp-categories" style={{ maxWidth: "1280px", margin: "0 auto", padding: "0 24px" }}>
          
          <div className="mp-section-header" style={{ textAlign: "center", marginBottom: "40px" }}>
            <p style={{ fontSize: "14px", fontWeight: "800", color: "#ec008c", letterSpacing: "1px", textTransform: "uppercase" }}>
              DISCOVER OUR ISSUES
            </p>
            <h2 style={{ fontSize: "38px", fontWeight: "900", letterSpacing: "-1px" }}>
              FEATURED MAGAZINE EDITIONS
            </h2>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "28px" }}>
            {magazineEditions.map((ed, i) => (
              <Card
                key={i}
                style={{
                  borderRadius: "16px",
                  overflow: "hidden",
                  border: "1px solid #f0eaf8",
                  boxShadow: "0 8px 24px rgba(0,0,0,0.06)",
                  transition: "transform 0.3s ease, box-shadow 0.3s ease",
                  display: "flex",
                  flexDirection: "column"
                }}
              >
                <div style={{ position: "relative", height: "340px", overflow: "hidden", background: "#f5f3f9" }}>
                  <img
                    src={ed.cover}
                    alt={ed.title}
                    style={{ width: "100%", height: "100%", objectFit: "cover", transition: "transform 0.4s ease" }}
                  />
                  <span
                    style={{
                      position: "absolute",
                      top: "14px",
                      left: "14px",
                      background: ed.color,
                      color: "#fff",
                      fontSize: "11px",
                      fontWeight: "800",
                      padding: "4px 10px",
                      borderRadius: "6px",
                      letterSpacing: "0.5px"
                    }}
                  >
                    {ed.category}
                  </span>
                </div>

                <div style={{ padding: "22px", display: "flex", flexDirection: "column", flex: "1" }}>
                  <span style={{ fontSize: "12px", color: "#888", fontWeight: "600" }}>{ed.issue}</span>
                  <h3 style={{ fontSize: "20px", fontWeight: "800", margin: "8px 0", color: "#111" }}>{ed.title}</h3>
                  <p style={{ fontSize: "14px", color: "#666", lineHeight: "1.55", flex: "1" }}>{ed.desc}</p>
                  
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: "18px", paddingTop: "14px", borderTop: "1px solid #f2edf8" }}>
                    <span style={{ fontSize: "12.5px", color: "#666", display: "flex", alignItems: "center", gap: "5px" }}>
                      <Eye size={14} color="#888" /> {ed.readTime}
                    </span>
                    <Button className="mp-cat-explore" style={{ padding: "6px 14px", fontSize: "13px" }}>
                      Read Issue <ArrowRight size={12} />
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>

        </div>
      </section>

      {/* ══════════════════════════════════════
          WHY READ OUR MAGAZINE
      ══════════════════════════════════════ */}
      <section style={{ background: "#fcfbfe", padding: "60px 0" }}>
        <div style={{ maxWidth: "1280px", margin: "0 auto", padding: "0 24px" }}>
          
          <div className="mp-section-header" style={{ textAlign: "center", marginBottom: "40px" }}>
            <h2>WHY READ BOOKMYSTARS MAGAZINES?</h2>
          </div>

          <div className="mp-why-grid">
            {editorialHighlights.map((w, i) => (
              <Card className="mp-why-item" key={i}>
                <div className="mp-why-icon">{w.icon}</div>
                <div>
                  <h4 className="mp-why-title">{w.title}</h4>
                  <p className="mp-why-desc">{w.desc}</p>
                </div>
              </Card>
            ))}
          </div>

        </div>
      </section>

      {/* ══════════════════════════════════════
          CALL TO ACTION - GET FEATURED
      ══════════════════════════════════════ */}
      <section className="mp-cta">
        <div className="mp-cta-inner">
          <div className="mp-cta-left">
            <img src={ctaCamera} alt="Studio Camera" className="mp-cta-camera" />
          </div>
          <div className="mp-cta-center">
            <h2 className="mp-cta-title">Want to Grace Our Next Cover?</h2>
            <p className="mp-cta-desc">
              Get your profile, fashion collection, artistic journey, or brand story featured
              in the upcoming edition of BookMyStars Magazine.
            </p>
            <div className="mp-cta-buttons">
              <Button className="mp-cta-btn-white">
                Submit Profile for Feature <ArrowRight size={14} />
              </Button>
              <Button className="mp-cta-btn-outline-white">
                Download Media Kit <ArrowRight size={14} />
              </Button>
            </div>
          </div>
          <div className="mp-cta-right">
            <div className="mp-cta-magazines-group">
              <div className="mp-cta-mag-item left">
                <img src={ctaMagLeft} alt="BookMyStars Magazine Left" />
              </div>
              <div className="mp-cta-mag-item center active-loop">
                <img src={ctaMagMid} alt="BookMyStars Magazine Center" />
              </div>
              <div className="mp-cta-mag-item right">
                <img src={ctaMagRight} alt="BookMyStars Magazine Right" />
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
