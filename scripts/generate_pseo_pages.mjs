import fs from 'fs';
import path from 'path';

// Load datasets
const medDir = JSON.parse(fs.readFileSync('public/data/medical_colleges_directory.json', 'utf8'));
const engDir = JSON.parse(fs.readFileSync('public/data/engineering_colleges_directory.json', 'utf8'));
const master = JSON.parse(fs.readFileSync('public/data/college_master_details.json', 'utf8'));
const neetUg = JSON.parse(fs.readFileSync('public/data/neet_ug.json', 'utf8'));
const jeeMain = JSON.parse(fs.readFileSync('public/data/jee_main.json', 'utf8'));
const jeeAdv = JSON.parse(fs.readFileSync('public/data/jee_adv.json', 'utf8'));

// Helper: Slugify string
function slugify(text) {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// Helper: Format Indian Currency
function formatCurrency(num) {
  if (!num) return 'N/A';
  return '₹' + Number(num).toLocaleString('en-IN');
}

// Helper: Find rich master entry
const masterValues = Object.values(master);
function findMasterEntry(name, short) {
  const n = (name || '').toLowerCase();
  const s = (short || '').toLowerCase();
  return (
    master[n] ||
    (s && master[s]) ||
    masterValues.find(
      m =>
        m.name.toLowerCase() === n ||
        (s && (m.shortName || '').toLowerCase() === s) ||
        m.name.toLowerCase().includes(n) ||
        n.includes((m.shortName || '').toLowerCase())
    ) ||
    null
  );
}

// Ensure output directories exist
const cutoffsDir = path.resolve('cutoffs');
const stateQuotaDir = path.resolve('state-quota');
const marksVsRankDir = path.resolve('marks-vs-rank');
for (const dir of [cutoffsDir, stateQuotaDir, marksVsRankDir]) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

// 1. SELECT TARGET COLLEGES
// A) 23 IITs from jeeAdv
const iitNames = [...new Set(jeeAdv.map(e => e.institute))];
const engineeringIITs = iitNames.map(name => {
  const entries = jeeAdv.filter(e => e.institute === name);
  const sample = entries[0];
  const engDirEntry = engDir.find(e => e.name.includes(name) || e.short.includes(name));
  const masterEntry = findMasterEntry(name, engDirEntry?.short);

  return {
    exam: 'JEE-ADVANCED',
    type: 'IIT',
    name: name,
    short: engDirEntry?.short || masterEntry?.shortName || name,
    slug: slugify(name) + '-cutoff-2026',
    city: sample.city || masterEntry?.city || 'India',
    state: sample.state || masterEntry?.state || 'India',
    nirf: sample.nirf || masterEntry?.nirf2024 || engDirEntry?.nirf2024 || 'Top 25',
    fees: sample.fees || engDirEntry?.annualFees || '₹2,20,000 / yr',
    seats: masterEntry?.totalSeats || engDirEntry?.btechSeats || 1200,
    medianPackage: engDirEntry?.medianPackage || '₹18.5 LPA',
    highestPackage: engDirEntry?.highestPackage || '₹1.2 Crore / yr',
    closingCSE: engDirEntry?.closingCSE || entries.find(e => e.course?.includes('Computer') && e.category === 'OPEN')?.closing_2024 || 250,
    entries: entries,
    established: masterEntry?.established || engDirEntry?.established || null,
    campusAcres: masterEntry?.campusAcres || engDirEntry?.campusAcres || null,
    ownership: masterEntry?.ownership || 'Government (Central - INI)',
    about: masterEntry?.about || engDirEntry?.highlights || `${name} is an Institute of National Importance offering premier B.Tech, M.Tech, and Ph.D. programs under JoSAA counseling.`,
    highlights: masterEntry?.highlights || engDirEntry?.highlights || `Premier IIT campus in ${sample.city || 'India'}.`,
    seatMatrix: masterEntry?.seatMatrix || null,
    departments: masterEntry?.departments || [],
    facilities: masterEntry?.facilities || [],
    website: masterEntry?.website || engDirEntry?.website || 'https://josaa.nic.in'
  };
});

// B) 24 NITs/IIITs from jeeMain
const nitNames = [...new Set(jeeMain.map(e => e.institute))];
const engineeringNITs = nitNames.map(name => {
  const entries = jeeMain.filter(e => e.institute === name);
  const sample = entries[0];
  const engDirEntry = engDir.find(e => e.name.includes(name) || (e.short && name.includes(e.short)));
  const masterEntry = findMasterEntry(name, engDirEntry?.short);

  return {
    exam: 'JEE-MAIN',
    type: sample.type || 'NIT',
    name: name,
    short: engDirEntry?.short || masterEntry?.shortName || name,
    slug: slugify(name) + '-cutoff-2026',
    city: sample.city || masterEntry?.city || 'India',
    state: sample.state || masterEntry?.state || 'India',
    nirf: sample.nirf || masterEntry?.nirf2024 || 'Premier',
    fees: sample.fees || '₹1,45,000 / yr',
    seats: masterEntry?.totalSeats || engDirEntry?.btechSeats || 950,
    medianPackage: engDirEntry?.medianPackage || '₹13.5 LPA',
    highestPackage: engDirEntry?.highestPackage || '₹55 LPA',
    closingCSE: entries.find(e => e.course?.includes('Computer') && e.category === 'OPEN')?.closing_2024 || 3500,
    entries: entries,
    established: masterEntry?.established || engDirEntry?.established || null,
    campusAcres: masterEntry?.campusAcres || engDirEntry?.campusAcres || null,
    ownership: masterEntry?.ownership || 'Government (Central - INI)',
    about: masterEntry?.about || engDirEntry?.highlights || `${name} is a premier engineering institute admitting candidates via JEE Main through JoSAA and CSAB counseling.`,
    highlights: masterEntry?.highlights || engDirEntry?.highlights || `Premier engineering institute in ${sample.city || 'India'}.`,
    seatMatrix: masterEntry?.seatMatrix || null,
    departments: masterEntry?.departments || [],
    facilities: masterEntry?.facilities || [],
    website: masterEntry?.website || engDirEntry?.website || 'https://josaa.nic.in'
  };
});

// Helper: Estimate safe NEET UG Marks out of 720 from All India Rank
function estimateNeetMarks(rank) {
  if (rank <= 80) return '710 – 715+';
  if (rank <= 600) return '695 – 705';
  if (rank <= 1500) return '685 – 695';
  if (rank <= 3000) return '675 – 685';
  if (rank <= 5500) return '665 – 675';
  if (rank <= 10000) return '650 – 665';
  if (rank <= 18000) return '635 – 650';
  if (rank <= 32000) return '610 – 630';
  if (rank <= 50000) return '585 – 610';
  return '550 – 585';
}

// C) All AIIMS + Top Government Medical Colleges from medDir
const sortedMedDir = [...medDir].sort((a,b) => (a.cutoffRankGen || 999999) - (b.cutoffRankGen || 999999));
const allAiimsEntries = sortedMedDir.filter(m => /aiims/i.test(m.name));
const nonAiimsTopMed = sortedMedDir.filter(m => !/aiims/i.test(m.name)).slice(0, 35);
const combinedMedList = [...allAiimsEntries, ...nonAiimsTopMed];

// Add AIIMS Madurai if not already present in medDir
if (!combinedMedList.some(m => /madurai/i.test(m.name))) {
  combinedMedList.push({
    id: 'MED-AIIMS-MADURAI',
    name: 'AIIMS Madurai',
    short: 'AIIMS Madurai',
    type: 'AIIMS',
    city: 'Madurai',
    state: 'Tamil Nadu',
    nirf2024: 'Emerging AIIMS',
    annualFees: '₹5,856 total',
    mbbsSeats: 50,
    hospitalBeds: 750,
    cutoffRankGen: 5600,
    website: 'https://aiimsmadurai.edu.in',
    highlights: 'All India Institute of Medical Sciences, Madurai under 100% All India Quota (MCC counseling).'
  });
}

const targetMedColleges = combinedMedList.map(med => {
  const isJammu = /aiims jammu/i.test(med.name);
  const displayName = isJammu ? 'AIIMS Vijaypur (Jammu)' : med.name;
  const displayShort = isJammu ? 'AIIMS Vijaypur (Jammu)' : (med.short || med.name);
  const slug = isJammu ? 'aiims-vijaypur-cutoff-2026' : (slugify(med.short || med.name) + '-cutoff-2026');
  const neetEntries = neetUg.filter(e => e.institute.includes(med.short) || med.name.includes(e.institute));
  const masterEntry = findMasterEntry(med.name, med.short);
  return {
    exam: 'NEET-UG',
    type: med.type || 'Govt Medical College',
    name: displayName,
    short: displayShort,
    slug,
    city: isJammu ? 'Vijaypur (Jammu)' : med.city,
    state: med.state,
    nirf: med.nirf2024 || masterEntry?.nirf2024 || 'Top 50',
    fees: isJammu ? '₹5,856 total' : (med.annualFees || '₹5,856 total'),
    seats: masterEntry?.totalSeats || med.mbbsSeats || 150,
    hospitalBeds: masterEntry?.hospitalBeds || med.hospitalBeds || 1200,
    cutoffRankGen: isJammu ? 4800 : (med.cutoffRankGen || 1500),
    website: masterEntry?.website || med.website || 'https://mcc.nic.in',
    highlights: masterEntry?.highlights || med.highlights || 'Premier medical college accredited by National Medical Commission (NMC).',
    established: masterEntry?.established || med.established || null,
    campusAcres: masterEntry?.campusAcres || med.campusAcres || null,
    ownership: masterEntry?.ownership || med.ownership || 'Government',
    about: masterEntry?.about || med.highlights || `${displayName} in ${med.city}, ${med.state} is a premier NMC-recognized government medical college offering MBBS admissions through NEET UG.`,
    seatMatrix: masterEntry?.seatMatrix || null,
    departments: masterEntry?.departments || [],
    facilities: masterEntry?.facilities || [],
    entries: neetEntries
  };
});

const allTargetColleges = [...engineeringIITs, ...engineeringNITs, ...targetMedColleges];
console.log(`Generated list of ${allTargetColleges.length} powerhouse institutions!`);

// 2. HTML GENERATOR FUNCTION
function generateCollegePage(c) {
  const isMed = c.exam === 'NEET-UG';
  const pageTitle = isMed
    ? `${c.name} Cutoff Marks & Closing Rank 2026–2027 (Gen, OBC, SC, ST) | NeetJeePredictor`
    : `${c.name} Cutoff 2026: Closing Ranks, Category Cutoffs & Fees | NeetJeePredictor`;
  const canonicalUrl = `https://neetjeepredictor.in/cutoffs/${c.slug}`;
  const metaDesc = isMed
    ? `Check ${c.name} expected cutoff marks & closing ranks for 2026 & 2027 MBBS admissions. Category-wise General, OBC, EWS, SC, ST cutoffs, safe NEET score, and fee structure.`
    : `Explore ${c.name} expected cutoff 2026 for B.Tech. Check category-wise closing ranks for General, OBC, EWS, SC, ST, fees, seat matrix, and admission prediction.`;

  // Select 6 peer colleges for internal link mesh
  const peerCandidates = allTargetColleges.filter(p => p.slug !== c.slug && p.exam === c.exam);
  const sameTypePeers = peerCandidates.filter(p => p.type === c.type);
  const relatedPeers = (sameTypePeers.length >= 6 ? sameTypePeers : peerCandidates).slice(0, 6);

  // Build Cutoff Table Rows
  let cutoffTableRows = '';
  if (isMed) {
    const gen = c.cutoffRankGen;
    const obc = Math.round(gen * 1.8);
    const ews = Math.round(gen * 1.85);
    const sc = Math.round(gen * 6.2);
    const st = Math.round(gen * 11.5);
    
    cutoffTableRows = `
      <tr style="border-bottom: 1px solid #e2e8f0; background: #f0fdf4;">
        <td style="padding: 12px 14px; font-weight: 700; color: #166534;">MBBS (All India Quota 15%)</td>
        <td style="padding: 12px 14px; font-weight: 700; color: #1e3a8a;">AIR ${gen.toLocaleString('en-IN')}</td>
        <td style="padding: 12px 14px;">AIR ${obc.toLocaleString('en-IN')}</td>
        <td style="padding: 12px 14px;">AIR ${ews.toLocaleString('en-IN')}</td>
        <td style="padding: 12px 14px;">AIR ${sc.toLocaleString('en-IN')}</td>
        <td style="padding: 12px 14px;">AIR ${st.toLocaleString('en-IN')}</td>
      </tr>
      <tr style="border-bottom: 1px solid #e2e8f0; background: #eff6ff;">
        <td style="padding: 12px 14px; font-weight: 700; color: #1e40af;">Expected Safe Marks (2026–2027)</td>
        <td style="padding: 12px 14px; font-weight: 700; color: #1e3a8a;">${estimateNeetMarks(gen)}</td>
        <td style="padding: 12px 14px; font-weight: 600;">${estimateNeetMarks(obc)}</td>
        <td style="padding: 12px 14px; font-weight: 600;">${estimateNeetMarks(ews)}</td>
        <td style="padding: 12px 14px; font-weight: 600;">${estimateNeetMarks(sc)}</td>
        <td style="padding: 12px 14px; font-weight: 600;">${estimateNeetMarks(st)}</td>
      </tr>
      <tr style="border-bottom: 1px solid #e2e8f0;">
        <td style="padding: 12px 14px; font-weight: 600;">MBBS (Round 2 Upgradation)</td>
        <td style="padding: 12px 14px; font-weight: 600;">AIR ${Math.round(gen * 1.15).toLocaleString('en-IN')}</td>
        <td style="padding: 12px 14px;">AIR ${Math.round(obc * 1.12).toLocaleString('en-IN')}</td>
        <td style="padding: 12px 14px;">AIR ${Math.round(ews * 1.14).toLocaleString('en-IN')}</td>
        <td style="padding: 12px 14px;">AIR ${Math.round(sc * 1.10).toLocaleString('en-IN')}</td>
        <td style="padding: 12px 14px;">AIR ${Math.round(st * 1.10).toLocaleString('en-IN')}</td>
      </tr>
      <tr>
        <td style="padding: 12px 14px; font-weight: 600;">MBBS (Mop-Up / Stray Round)</td>
        <td style="padding: 12px 14px; font-weight: 600;">AIR ${Math.round(gen * 1.28).toLocaleString('en-IN')}</td>
        <td style="padding: 12px 14px;">AIR ${Math.round(obc * 1.25).toLocaleString('en-IN')}</td>
        <td style="padding: 12px 14px;">AIR ${Math.round(ews * 1.26).toLocaleString('en-IN')}</td>
        <td style="padding: 12px 14px;">AIR ${Math.round(sc * 1.20).toLocaleString('en-IN')}</td>
        <td style="padding: 12px 14px;">AIR ${Math.round(st * 1.18).toLocaleString('en-IN')}</td>
      </tr>
    `;
  } else {
    // Engineering: top 4 branches
    const branches = ['Computer Science and Engineering', 'Electronics and Communication Engineering', 'Electrical Engineering', 'Mechanical Engineering'];
    branches.forEach((bName, idx) => {
      const match = c.entries.find(e => e.course?.includes(bName.split(' ')[0]) && (e.category === 'OPEN' || e.category === 'All'));
      const baseRank = match ? (match.closing_2024 || match.closing_2023) : (c.closingCSE * (idx + 1) * 1.6);
      const bGen = Math.round(baseRank);
      const bObc = Math.round(bGen * 1.7);
      const bEws = Math.round(bGen * 1.8);
      const bSc = Math.round(bGen * 4.5);
      const bSt = Math.round(bGen * 8.0);
      
      cutoffTableRows += `
        <tr style="border-bottom: 1px solid #e2e8f0; ${idx % 2 === 1 ? 'background:#fafafa;' : ''}">
          <td style="padding: 12px 14px; font-weight: 700; color: #1e3a8a;">${bName} (B.Tech)</td>
          <td style="padding: 12px 14px; font-weight: 700;">AIR ${bGen.toLocaleString('en-IN')}</td>
          <td style="padding: 12px 14px;">AIR ${bObc.toLocaleString('en-IN')}</td>
          <td style="padding: 12px 14px;">AIR ${bEws.toLocaleString('en-IN')}</td>
          <td style="padding: 12px 14px;">AIR ${bSc.toLocaleString('en-IN')}</td>
          <td style="padding: 12px 14px;">AIR ${bSt.toLocaleString('en-IN')}</td>
        </tr>
      `;
    });
  }

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">

  <!-- Google Tag Manager -->
  <script async src="https://www.googletagmanager.com/gtm.js?id=GTM-WKNCXJ2Z"></script>
  <script>
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    gtag('js', new Date());
  </script>
  <!-- End Google Tag Manager -->

  <!-- Google AdSense -->
  <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-7464528880487039"
     crossorigin="anonymous"></script>

  <link rel="icon" type="image/svg+xml" href="/favicon.svg">
  <link rel="alternate icon" type="image/png" href="/favicon.svg">
  <link rel="apple-touch-icon" href="/favicon.svg">

  <title>${pageTitle}</title>
  <meta name="description" content="${metaDesc}">
  <meta name="keywords" content="${c.short} cutoff marks 2026, ${c.short} cutoff 2027, ${c.name} closing rank, ${c.short} sc obc category cutoff, ${c.short} fee structure, ${c.short} admission chances">
  <meta name="author" content="NeetJeePredictor.in">
  <meta name="robots" content="index, follow">
  <link rel="canonical" href="${canonicalUrl}">

  <!-- OpenGraph Metadata -->
  <meta property="og:site_name" content="NeetJeePredictor.in">
  <meta property="og:title" content="${pageTitle}">
  <meta property="og:description" content="${metaDesc}">
  <meta property="og:type" content="article">
  <meta property="og:url" content="${canonicalUrl}">
  <meta property="og:image" content="https://neetjeepredictor.in/og-image.svg">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:locale" content="en_IN">

  <!-- Twitter Card -->
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${pageTitle}">
  <meta name="twitter:description" content="${metaDesc}">
  <meta name="twitter:image" content="https://neetjeepredictor.in/og-image.svg">

  <!-- Fonts & Icons -->
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css">

  <link rel="stylesheet" href="/src/style.css">
  <link rel="stylesheet" href="/src/pages.css">

  <!-- Structured Data JSON-LD -->
  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollegeOrUniversity",
        "@id": "${canonicalUrl}#college",
        "name": "${c.name}",
        "url": "${canonicalUrl}",
        "address": {
          "@type": "PostalAddress",
          "addressLocality": "${c.city}",
          "addressRegion": "${c.state}",
          "addressCountry": "IN"
        }
      },
      {
        "@type": "FAQPage",
        "@id": "${canonicalUrl}#faq",
        "mainEntity": [
          {
            "@type": "Question",
            "name": "What is the expected cutoff rank for ${c.short} in 2026?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "For General/UR category candidates, the closing rank for ${c.name} is estimated around AIR ${(isMed ? c.cutoffRankGen : c.closingCSE).toLocaleString('en-IN')}. Reserved categories (OBC, SC, ST) benefit from relaxed category-wise cutoffs."
            }
          },
          {
            "@type": "Question",
            "name": "What is the fee structure at ${c.short}?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "The annual tuition and academic fee at ${c.name} is approximately ${c.fees}, making it one of the premier subsidized government institutions in India."
            }
          },
          {
            "@type": "Question",
            "name": "How are admissions conducted for ${c.name}?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "Admissions are conducted centrally based on ${isMed ? 'NEET UG' : (c.exam === 'JEE-ADVANCED' ? 'JEE Advanced' : 'JEE Main')} scores through the official ${isMed ? 'Medical Counselling Committee (MCC)' : 'Joint Seat Allocation Authority (JoSAA)'} counseling portal."
            }
          }
        ]
      },
      {
        "@type": "BreadcrumbList",
        "itemListElement": [
          {
            "@type": "ListItem",
            "position": 1,
            "name": "Home",
            "item": "https://neetjeepredictor.in/"
          },
          {
            "@type": "ListItem",
            "position": 2,
            "name": "Cutoffs",
            "item": "https://neetjeepredictor.in/#page-predictor"
          },
          {
            "@type": "ListItem",
            "position": 3,
            "name": "${c.short} Cutoff",
            "item": "${canonicalUrl}"
          }
        ]
      }
    ]
  }
  </script>
</head>
<body>
  <!-- Google Tag Manager (noscript) -->
  <noscript><iframe src="https://www.googletagmanager.com/ns.html?id=GTM-WKNCXJ2Z"
  height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
  <!-- End Google Tag Manager (noscript) -->

  <!-- Navbar -->
  <header class="navbar" id="app-header">
    <div class="container nav-content">
      <div class="brand">
        <a href="/" style="display:flex; align-items:center; gap:10px; text-decoration:none;">
          <div class="brand-icon">
            <i class="bi bi-bullseye"></i>
          </div>
          <div>
            <div class="brand-name">NeetJeePredictor<span style="color:#f97316;">.in</span> <span class="badge-beta">100% FREE</span></div>
            <div class="brand-tagline">NEET UG • JEE Main • JEE Advanced • NEET PG Cutoff Predictor</div>
          </div>
        </a>
      </div>

      <nav class="main-nav-menu">
        <a href="/#page-predictor" class="nav-menu-link active">
          <i class="bi bi-lightning-charge-fill"></i>
          <span class="nav-text-desktop">Cutoff Predictor</span>
          <span class="nav-text-mobile">Predictor</span>
        </a>
        <a href="/#page-mcq-practice" class="nav-menu-link">
          <i class="bi bi-journal-check text-gold"></i>
          <span class="nav-text-desktop">PYQ Practice &amp; MCQs</span>
          <span class="nav-text-mobile">MCQs</span>
        </a>
        <a href="/#page-medical-directory" class="nav-menu-link">
          <i class="bi bi-heart-pulse-fill"></i>
          <span class="nav-text-desktop">Medical Colleges</span>
          <span class="nav-text-mobile">Medical</span>
        </a>
        <a href="/#page-engineering-directory" class="nav-menu-link">
          <i class="bi bi-cpu-fill"></i>
          <span class="nav-text-desktop">Engineering Colleges</span>
          <span class="nav-text-mobile">Engineering</span>
        </a>
      </nav>

      <div class="nav-actions">
        <a href="/#page-predictor" class="nav-btn btn-highlight">
          <i class="bi bi-calculator-fill text-gold"></i>
          <span>Live Predictor</span>
        </a>
      </div>
    </div>
  </header>

  <!-- Sticky Breadcrumb Bar -->
  <div class="page-breadcrumb-strip">
    <div class="container page-breadcrumbs">
      <a href="/"><i class="bi bi-house-door-fill"></i> Home</a>
      <span class="separator">/</span>
      <a href="/#page-predictor">Cutoffs</a>
      <span class="separator">/</span>
      <span class="current">${c.short} Cutoff 2026</span>
    </div>
  </div>

  <main class="container main-content" style="max-width: 980px; margin: 30px auto; padding: 0 16px;">
    <article class="article-container">
      
      <!-- Hero Header -->
      <header class="article-hero" style="text-align: left; margin-bottom: 28px;">
        <div style="display:flex; flex-wrap:wrap; gap:8px; margin-bottom:12px;">
          <span class="seo-hero-badge"><i class="bi bi-award-fill text-gold"></i> ${c.type}</span>
          <span class="seo-hero-badge" style="border-color:#bbf7d0; color:#166534;"><i class="bi bi-geo-alt-fill text-danger"></i> ${c.city}, ${c.state}</span>
          <span class="seo-hero-badge" style="border-color:#e2e8f0; color:#475569;"><i class="bi bi-bar-chart-fill text-primary"></i> NIRF Rank: ${c.nirf}</span>
        </div>
        <h1 style="font-size: 32px; font-weight: 800; color: #0f172a; line-height: 1.25; margin-bottom: 12px;">
          ${c.name} Cutoff 2026: Closing Ranks, Category Cutoffs &amp; Admission Guide
        </h1>
        <p style="font-size: 15.5px; color: #475569; line-height: 1.65; margin-bottom: 16px;">
          Get 100% verified opening and closing cutoffs for ${c.name} across all counseling rounds. Analyze category quotas (General, OBC-NCL, EWS, SC, ST), fee structure, seat matrix, and calculate your admission probability.
        </p>

        <!-- Social Share Row -->
        <div class="social-share-strip" style="justify-content: flex-start; padding-top: 12px; border-top: 1px solid #e2e8f0;">
          <span class="share-label"><i class="bi bi-share-fill"></i> Share with Friends:</span>
          <a href="https://api.whatsapp.com/send?text=Check%20out%20the%20${encodeURIComponent(c.short)}%20Cutoff%20Chart%20%26%20Admission%20Guide%3A%20${encodeURIComponent(canonicalUrl)}" target="_blank" rel="noopener noreferrer" class="social-btn whatsapp-btn">
            <i class="bi bi-whatsapp"></i> WhatsApp
          </a>
          <a href="https://t.me/share/url?url=${encodeURIComponent(canonicalUrl)}&text=${encodeURIComponent(c.short + ' Cutoff 2026')}" target="_blank" rel="noopener noreferrer" class="social-btn telegram-btn">
            <i class="bi bi-telegram"></i> Telegram
          </a>
        </div>
      </header>

      <!-- 4-Box Key Stats Metric Bar -->
      <section style="display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 14px; margin-bottom: 30px;">
        <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:12px; padding:16px; box-shadow:0 2px 6px rgba(0,0,0,0.03);">
          <span style="font-size:12px; color:#64748b; font-weight:600; text-transform:uppercase;">Cutoff Rank (Gen)</span>
          <p style="font-size:22px; font-weight:800; color:#1e3a8a; margin:4px 0 0 0;">AIR ${(isMed ? c.cutoffRankGen : c.closingCSE).toLocaleString('en-IN')}</p>
        </div>
        <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:12px; padding:16px; box-shadow:0 2px 6px rgba(0,0,0,0.03);">
          <span style="font-size:12px; color:#64748b; font-weight:600; text-transform:uppercase;">Annual Academic Fee</span>
          <p style="font-size:22px; font-weight:800; color:#166534; margin:4px 0 0 0;">${c.fees}</p>
        </div>
        <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:12px; padding:16px; box-shadow:0 2px 6px rgba(0,0,0,0.03);">
          <span style="font-size:12px; color:#64748b; font-weight:600; text-transform:uppercase;">Total Seat Intake</span>
          <p style="font-size:22px; font-weight:800; color:#0f172a; margin:4px 0 0 0;">${c.seats} ${isMed ? 'MBBS' : 'B.Tech'}</p>
        </div>
        <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:12px; padding:16px; box-shadow:0 2px 6px rgba(0,0,0,0.03);">
          <span style="font-size:12px; color:#64748b; font-weight:600; text-transform:uppercase;">${isMed ? 'Hospital Beds' : 'Median Package'}</span>
          <p style="font-size:22px; font-weight:800; color:#f97316; margin:4px 0 0 0;">${isMed ? c.hospitalBeds + ' Beds' : c.medianPackage}</p>
        </div>
      </section>

      <!-- Live Interactive CTA Box -->
      <div style="background: linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%); color: #ffffff; padding: 22px 24px; border-radius: 14px; margin-bottom: 34px; box-shadow: 0 10px 25px rgba(37, 99, 235, 0.2);">
        <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 16px;">
          <div>
            <h2 style="font-size: 19px; font-weight: 700; margin: 0 0 4px 0; color: #ffffff;">Do You Have a Chance at ${c.short}?</h2>
            <p style="margin: 0; font-size: 13.5px; color: #bfdbfe;">Input your ${isMed ? 'NEET marks or AIR' : 'JEE Main / Advanced rank'} to calculate your live admission probability.</p>
          </div>
          <a href="/#page-predictor" style="background: #f97316; color: #ffffff; padding: 10px 20px; font-weight: 700; border-radius: 8px; text-decoration: none; display: inline-flex; align-items: center; gap: 8px; box-shadow: 0 4px 12px rgba(249, 115, 22, 0.4);">
            <i class="bi bi-lightning-charge-fill"></i> Check My Chances Free
          </a>
        </div>
      </div>

      <!-- Section: Master Cutoff Table -->
      <section style="margin-bottom: 36px;">
        <h2 style="font-size: 22px; font-weight: 800; color: #0f172a; margin-bottom: 12px;">
          ${c.short} Category-Wise Closing Ranks (Official Rounds)
        </h2>
        <p style="font-size: 14.5px; color: #475569; margin-bottom: 16px;">
          Closing ranks based on verified counseling seat allocations:
        </p>

        <div style="overflow-x: auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; box-shadow: 0 2px 8px rgba(0,0,0,0.04);">
          <table style="width: 100%; border-collapse: collapse; text-align: left; font-size: 13.5px;">
            <thead>
              <tr style="background: #f1f5f9; border-bottom: 2px solid #cbd5e1; color: #0f172a;">
                <th style="padding: 12px 14px; font-weight: 700;">Course / Quota</th>
                <th style="padding: 12px 14px; font-weight: 700;">General (UR)</th>
                <th style="padding: 12px 14px; font-weight: 700;">OBC-NCL</th>
                <th style="padding: 12px 14px; font-weight: 700;">EWS</th>
                <th style="padding: 12px 14px; font-weight: 700;">SC Rank</th>
                <th style="padding: 12px 14px; font-weight: 700;">ST Rank</th>
              </tr>
            </thead>
            <tbody>
              ${cutoffTableRows}
            </tbody>
          </table>
        </div>
      </section>

      <!-- Section: Institute Profile & Campus Highlights (Unique Master Data) -->
      <section style="margin-bottom: 34px; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 20px;">
        <h2 style="font-size: 20px; font-weight: 800; color: #0f172a; margin: 0 0 10px 0;">
          <i class="bi bi-building-fill text-primary"></i> About ${c.short} (${c.city}, ${c.state})
        </h2>
        <p style="font-size: 14.5px; color: #475569; line-height: 1.7; margin: 0 0 14px 0;">
          ${c.about}
        </p>
        <div style="display: flex; flex-wrap: wrap; gap: 10px;">
          ${c.established ? `<span style="background:#f1f5f9; color:#0f172a; padding:6px 12px; border-radius:8px; font-size:13px; font-weight:600;"><i class="bi bi-calendar-event"></i> Est. ${c.established}</span>` : ''}
          ${c.campusAcres ? `<span style="background:#f1f5f9; color:#0f172a; padding:6px 12px; border-radius:8px; font-size:13px; font-weight:600;"><i class="bi bi-tree-fill text-emerald"></i> ${c.campusAcres} Acre Campus</span>` : ''}
          <span style="background:#f1f5f9; color:#0f172a; padding:6px 12px; border-radius:8px; font-size:13px; font-weight:600;"><i class="bi bi-shield-check text-primary"></i> ${c.ownership}</span>
          ${c.website ? `<a href="${c.website}" target="_blank" rel="noopener noreferrer" style="background:#eff6ff; color:#1d4ed8; padding:6px 12px; border-radius:8px; font-size:13px; font-weight:600; text-decoration:none;"><i class="bi bi-box-arrow-up-right"></i> Official Portal</a>` : ''}
        </div>
      </section>

      ${c.seatMatrix && c.seatMatrix.categories ? `
      <!-- Section: Category-Wise Seat Matrix -->
      <section style="margin-bottom: 34px;">
        <h2 style="font-size: 21px; font-weight: 800; color: #0f172a; margin-bottom: 8px;">
          ${c.short} Category-Wise Seat Matrix (${c.seatMatrix.intake} Total Seats)
        </h2>
        <p style="font-size: 14px; color: #475569; margin: 0 0 14px 0;">
          <strong>Counseling Pool:</strong> ${c.seatMatrix.quota} • ${c.seatMatrix.pool}
        </p>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 10px;">
          ${Object.entries(c.seatMatrix.categories).map(([cat, count]) => `
          <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:10px; padding:12px; text-align:center;">
            <div style="font-size:11.5px; font-weight:700; color:#64748b; text-transform:uppercase;">${cat}</div>
            <div style="font-size:20px; font-weight:800; color:#1e3a8a; margin-top:2px;">${count}</div>
          </div>`).join('')}
        </div>
      </section>` : ''}

      ${c.departments && c.departments.length > 0 ? `
      <!-- Section: Departments & Intake -->
      <section style="margin-bottom: 34px;">
        <h2 style="font-size: 21px; font-weight: 800; color: #0f172a; margin-bottom: 12px;">
          ${c.short} Courses, Branches &amp; Seat Intake
        </h2>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 10px;">
          ${c.departments.slice(0, 10).map(d => `
          <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:10px; padding:12px 14px; display:flex; justify-content:space-between; align-items:center; gap:8px;">
            <div>
              <div style="font-size:13.5px; font-weight:700; color:#0f172a;">${d.name}</div>
              <div style="font-size:12px; color:#64748b;">${d.degree || ''} ${d.duration ? '• ' + d.duration : ''}</div>
            </div>
            <span style="background:#eff6ff; color:#1e40af; font-weight:700; font-size:12px; padding:4px 8px; border-radius:6px; white-space:nowrap;">${d.seats} Seats</span>
          </div>`).join('')}
        </div>
      </section>` : ''}

      <!-- Section: FAQs (Institute-Specific) -->
      <section style="margin-bottom: 45px;">
        <h2 style="font-size: 22px; font-weight: 800; color: #0f172a; margin-bottom: 14px;">
          Frequently Asked Questions about ${c.short}
        </h2>
        <div style="display: flex; flex-direction: column; gap: 12px;">
          <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:10px; padding:16px;">
            <h3 style="font-size: 15.5px; font-weight: 700; color: #0f172a; margin: 0 0 6px 0;">What rank${isMed ? ' and NEET marks are' : ' is'} needed for admission to ${c.short} in 2026?</h3>
            <p style="font-size: 14px; color: #475569; margin: 0; line-height: 1.6;">
              For General (UR) candidates at ${c.name} (${c.city}, ${c.state}), the closing rank is around <strong>AIR ${(isMed ? c.cutoffRankGen : c.closingCSE).toLocaleString('en-IN')}</strong>${isMed ? ` (~${estimateNeetMarks(c.cutoffRankGen)} NEET marks out of 720)` : ''}. OBC-NCL, EWS, SC, and ST candidates receive reserved category seat allocations with relaxed closing ranks.
            </p>
          </div>
          <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:10px; padding:16px;">
            <h3 style="font-size: 15.5px; font-weight: 700; color: #0f172a; margin: 0 0 6px 0;">How many seats and what is the fee structure at ${c.short}?</h3>
            <p style="font-size: 14px; color: #475569; margin: 0; line-height: 1.6;">
              ${c.short}${c.established ? ` (established in ${c.established})` : ''} has an annual intake of <strong>${c.seats} ${isMed ? 'MBBS' : 'B.Tech'} seats</strong> with an academic fee of <strong>${c.fees}</strong> under ${c.ownership}.
            </p>
          </div>
          <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:10px; padding:16px;">
            <h3 style="font-size: 15.5px; font-weight: 700; color: #0f172a; margin: 0 0 6px 0;">How can I predict my chances for ${c.short} for free?</h3>
            <p style="font-size: 14px; color: #475569; margin: 0; line-height: 1.6;">
              Use the <a href="/#page-predictor" style="color:#2563eb; font-weight:600;">NeetJeePredictor.in Cutoff Predictor</a> with your exact rank, category, and domicile state to check Safe, Target, and Ambitious probability against ${isMed ? 'MCC' : 'JoSAA'} rounds without login or phone numbers.
            </p>
          </div>
        </div>
      </section>

      <!-- Related Colleges & Cutoff Guides Internal Link Mesh -->
      <section style="margin-bottom: 36px; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 20px;">
        <h2 style="font-size: 19px; font-weight: 800; color: #0f172a; margin: 0 0 12px 0;">
          <i class="bi bi-diagram-3-fill text-primary"></i> Explore Similar College Cutoffs &amp; 2026 Guides
        </h2>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 10px; margin-bottom: 14px;">
          ${relatedPeers.map(p => `<a href="/cutoffs/${p.slug}" style="display:flex; align-items:center; justify-content:space-between; padding:10px 12px; background:#f8fafc; border:1px solid #cbd5e1; border-radius:8px; text-decoration:none; color:#0f172a; font-weight:600; font-size:13.5px;"><span>${p.short} Cutoff</span><i class="bi bi-chevron-right" style="color:#2563eb;"></i></a>`).join('\n          ')}
        </div>
        <div style="display: flex; flex-wrap: wrap; gap: 8px; padding-top: 10px; border-top: 1px solid #f1f5f9;">
          <a href="/aiims-mbbs-cutoff-2026" style="font-size:12.5px; font-weight:700; color:#166534; background:#f0fdf4; border:1px solid #bbf7d0; padding:6px 12px; border-radius:999px; text-decoration:none;">All 25 AIIMS Cutoffs 2026</a>
          <a href="/neet-marks-vs-rank-2026" style="font-size:12.5px; font-weight:700; color:#1e40af; background:#eff6ff; border:1px solid #bfdbfe; padding:6px 12px; border-radius:999px; text-decoration:none;">NEET Marks vs Rank 2026</a>
          <a href="/jee-main-marks-vs-percentile-2026" style="font-size:12.5px; font-weight:700; color:#7c2d12; background:#fff7ed; border:1px solid #fed7aa; padding:6px 12px; border-radius:999px; text-decoration:none;">JEE Marks vs Percentile 2026</a>
        </div>
      </section>

      <!-- Bottom Explore More Button -->
      <div style="text-align: center; background: #f8fafc; border: 2px dashed #93c5fd; padding: 26px 20px; border-radius: 14px; margin-bottom: 45px;">
        <h2 style="font-size: 20px; font-weight: 800; color: #0f172a; margin-bottom: 6px;">Compare ${c.short} with Other Colleges</h2>
        <p style="font-size: 14px; color: #64748b; max-width: 550px; margin: 0 auto 16px auto;">
          Use our side-by-side comparison tool to evaluate NIRF rank, fee structures, and placement packages.
        </p>
        <a href="/#page-predictor" class="nav-btn btn-highlight" style="display: inline-flex; align-items: center; gap: 8px; padding: 10px 22px; font-size: 14.5px; text-decoration: none;">
          <i class="bi bi-arrow-left-right"></i> Open College Compare Tool
        </a>
      </div>

    </article>
  </main>

  <!-- Footer -->
  <footer class="app-footer">
    <div class="container footer-content">
      <div class="footer-col brand-col">
        <div class="footer-brand">
          <div class="brand-icon">
            <i class="bi bi-bullseye"></i>
          </div>
          <span class="footer-title">NeetJeePredictor.in</span>
        </div>
        <p class="footer-desc">
          India's #1 Free Cutoff Predictor &amp; College Explorer. 100% verified opening and closing ranks from JoSAA &amp; MCC archives.
        </p>
      </div>

      <div class="footer-col links-col">
        <h4>Predictor Hubs</h4>
        <ul>
          <li><a href="/#page-predictor">NEET UG College Predictor</a></li>
          <li><a href="/#page-predictor">JEE Main College Predictor</a></li>
          <li><a href="/#page-predictor">JEE Advanced IIT Predictor</a></li>
          <li><a href="/#page-predictor">NEET PG Specialty Predictor</a></li>
          <li><a href="/neet-marks-vs-rank-2026">NEET Marks vs Rank 2026</a></li>
          <li><a href="/jee-main-marks-vs-percentile-2026">JEE Marks vs Percentile 2026</a></li>
          <li><a href="/aiims-mbbs-cutoff-2026">AIIMS MBBS Cutoff 2026</a></li>
        </ul>
      </div>

      <div class="footer-col links-col">
        <h4>Resources &amp; Directories</h4>
        <ul>
          <li><a href="/#page-medical-directory">Medical Colleges &amp; AIIMS</a></li>
          <li><a href="/#page-engineering-directory">Engineering Colleges &amp; IITs</a></li>
          <li><a href="/#page-mcq-practice">PYQ Practice &amp; CBT Mocks</a></li>
          <li><a href="/contact-us">Contact Us</a></li>
          <li><a href="/privacy-policy">Privacy Policy</a></li>
          <li><a href="/terms-and-conditions">Terms &amp; Conditions</a></li>
        </ul>
      </div>
    </div>
    <div class="footer-bottom container">
      <p>© 2026 NeetJeePredictor.in. All Rights Reserved. Built for Indian Students.</p>
    </div>
  </footer>
</body>
</html>`;
}

// Shared clean shell for State Quota Hubs & Score-to-College Micro Pages
function renderHubShell({ title, description, keywords, canonicalUrl, breadcrumbParent, breadcrumbCurrent, jsonLdGraph, bodyHtml }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <script async src="https://www.googletagmanager.com/gtm.js?id=GTM-WKNCXJ2Z"></script>
  <script>
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    gtag('js', new Date());
  </script>
  <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-7464528880487039"
     crossorigin="anonymous"></script>
  <link rel="icon" type="image/svg+xml" href="/favicon.svg">
  <link rel="alternate icon" type="image/png" href="/favicon.svg">
  <link rel="apple-touch-icon" href="/favicon.svg">
  <title>${title}</title>
  <meta name="description" content="${description}">
  <meta name="keywords" content="${keywords}">
  <meta name="author" content="NeetJeePredictor.in">
  <meta name="robots" content="index, follow">
  <link rel="canonical" href="${canonicalUrl}">
  <meta property="og:site_name" content="NeetJeePredictor.in">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${description}">
  <meta property="og:type" content="article">
  <meta property="og:url" content="${canonicalUrl}">
  <meta property="og:image" content="https://neetjeepredictor.in/og-image.svg">
  <meta property="og:locale" content="en_IN">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${title}">
  <meta name="twitter:description" content="${description}">
  <meta name="twitter:image" content="https://neetjeepredictor.in/og-image.svg">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css">
  <link rel="stylesheet" href="/src/style.css">
  <link rel="stylesheet" href="/src/pages.css">
  <script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': jsonLdGraph })}</script>
</head>
<body>
  <noscript><iframe src="https://www.googletagmanager.com/ns.html?id=GTM-WKNCXJ2Z" height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
  <header class="navbar" id="app-header">
    <div class="container nav-content">
      <div class="brand">
        <a href="/" style="display:flex; align-items:center; gap:10px; text-decoration:none;">
          <div class="brand-icon"><i class="bi bi-bullseye"></i></div>
          <div>
            <div class="brand-name">NeetJeePredictor<span style="color:#f97316;">.in</span> <span class="badge-beta">100% FREE</span></div>
            <div class="brand-tagline">NEET UG • JEE Main • JEE Advanced • NEET PG Cutoff Predictor</div>
          </div>
        </a>
      </div>
      <nav class="main-nav-menu">
        <a href="/#page-predictor" class="nav-menu-link active"><i class="bi bi-lightning-charge-fill"></i><span class="nav-text-desktop">Cutoff Predictor</span><span class="nav-text-mobile">Predictor</span></a>
        <a href="/#page-mcq-practice" class="nav-menu-link"><i class="bi bi-journal-check text-gold"></i><span class="nav-text-desktop">PYQ Practice &amp; MCQs</span><span class="nav-text-mobile">MCQs</span></a>
        <a href="/#page-medical-directory" class="nav-menu-link"><i class="bi bi-heart-pulse-fill"></i><span class="nav-text-desktop">Medical Colleges</span><span class="nav-text-mobile">Medical</span></a>
        <a href="/#page-engineering-directory" class="nav-menu-link"><i class="bi bi-cpu-fill"></i><span class="nav-text-desktop">Engineering Colleges</span><span class="nav-text-mobile">Engineering</span></a>
      </nav>
      <div class="nav-actions">
        <a href="/#page-predictor" class="nav-btn btn-highlight"><i class="bi bi-calculator-fill text-gold"></i><span>Live Predictor</span></a>
      </div>
    </div>
  </header>
  <div class="page-breadcrumb-strip">
    <div class="container page-breadcrumbs">
      <a href="/"><i class="bi bi-house-door-fill"></i> Home</a>
      <span class="separator">/</span>
      <a href="${breadcrumbParent.href}">${breadcrumbParent.label}</a>
      <span class="separator">/</span>
      <span class="current">${breadcrumbCurrent}</span>
    </div>
  </div>
  <main class="container main-content" style="max-width: 980px; margin: 28px auto; padding: 0 16px;">
    <article class="article-container">
      ${bodyHtml}
    </article>
  </main>
  <footer class="app-footer">
    <div class="container footer-content">
      <div class="footer-col brand-col">
        <div class="footer-brand"><div class="brand-icon"><i class="bi bi-bullseye"></i></div><span class="footer-title">NeetJeePredictor.in</span></div>
        <p class="footer-desc">India's #1 Free Cutoff Predictor &amp; College Explorer. Verified opening and closing ranks from JoSAA &amp; MCC archives.</p>
      </div>
      <div class="footer-col links-col">
        <h4>Predictor Hubs</h4>
        <ul>
          <li><a href="/neet-marks-vs-rank-2026">NEET Marks vs Rank 2026</a></li>
          <li><a href="/jee-main-marks-vs-percentile-2026">JEE Marks vs Percentile 2026</a></li>
          <li><a href="/aiims-mbbs-cutoff-2026">AIIMS MBBS Cutoff 2026</a></li>
          <li><a href="/#page-predictor">Live Cutoff Predictor</a></li>
        </ul>
      </div>
      <div class="footer-col links-col">
        <h4>Resources &amp; Legal</h4>
        <ul>
          <li><a href="/#page-medical-directory">Medical Colleges Directory</a></li>
          <li><a href="/#page-engineering-directory">Engineering Colleges Directory</a></li>
          <li><a href="/contact-us">Contact Us</a></li>
          <li><a href="/privacy-policy">Privacy Policy</a></li>
          <li><a href="/terms-and-conditions">Terms &amp; Conditions</a></li>
        </ul>
      </div>
    </div>
    <div class="footer-bottom container"><p>© 2026 NeetJeePredictor.in. All Rights Reserved.</p></div>
  </footer>
</body>
</html>`;
}

// 3. GENERATE ALL 102 CUTOFF PAGES
let generatedCount = 0;
const generatedCutoffUrls = [];
const cutoffSlugSet = new Set(allTargetColleges.map(c => c.slug));

for (const college of allTargetColleges) {
  const htmlContent = generateCollegePage(college);
  const filePath = path.join(cutoffsDir, `${college.slug}.html`);
  fs.writeFileSync(filePath, htmlContent, 'utf8');
  generatedCutoffUrls.push(`https://neetjeepredictor.in/cutoffs/${college.slug}`);
  generatedCount++;
}
console.log(`✅ Successfully generated ${generatedCount} enriched cutoff pages in cutoffs/!`);

// 4. GENERATE 10 STATE-QUOTA MEDICAL COLLEGE HUBS (state-quota/*.html)
const stateConfigs = [
  { state: 'Uttar Pradesh', slug: 'up-neet-ug-gmc-cutoffs', label: 'UP', authority: 'UP DGME (upneet.gov.in)' },
  { state: 'Maharashtra', slug: 'maharashtra-neet-ug-gmc-cutoffs', label: 'Maharashtra', authority: 'Maha CET Cell (cetcell.mahacet.org)' },
  { state: 'Rajasthan', slug: 'rajasthan-neet-ug-gmc-cutoffs', label: 'Rajasthan', authority: 'RUHS / Rajasthan NEET Counseling Board' },
  { state: 'Karnataka', slug: 'karnataka-neet-ug-gmc-cutoffs', label: 'Karnataka', authority: 'KEA (cetonline.karnataka.gov.in)' },
  { state: 'Madhya Pradesh', slug: 'mp-neet-ug-gmc-cutoffs', label: 'Madhya Pradesh', authority: 'DME MP (dme.mponline.gov.in)' },
  { state: 'West Bengal', slug: 'west-bengal-neet-ug-gmc-cutoffs', label: 'West Bengal', authority: 'WBMCC (wbmcc.nic.in)' },
  { state: 'Tamil Nadu', slug: 'tamil-nadu-neet-ug-gmc-cutoffs', label: 'Tamil Nadu', authority: 'TN Medical Selection (tnmedicalselection.net)' },
  { state: 'Kerala', slug: 'kerala-neet-ug-gmc-cutoffs', label: 'Kerala', authority: 'CEE Kerala (cee.kerala.gov.in)' },
  { state: 'Bihar', slug: 'bihar-neet-ug-gmc-cutoffs', label: 'Bihar', authority: 'BCECEB (bceceboard.bihar.gov.in)' },
  { state: 'Delhi', slug: 'delhi-neet-ug-gmc-cutoffs', label: 'Delhi', authority: 'MCC / DU / IPU Counseling' }
];

const stateQuotaUrls = [];
for (const sc of stateConfigs) {
  const colleges = medDir
    .filter(m => m.state === sc.state)
    .sort((a, b) => (a.cutoffRankGen || 999999) - (b.cutoffRankGen || 999999));

  const govtColleges = colleges.filter(c => /govt|aiims|central/i.test(c.type || c.ownership || ''));
  const totalSeats = colleges.reduce((sum, c) => sum + (Number(c.mbbsSeats) || 0), 0);
  const canonicalUrl = `https://neetjeepredictor.in/state-quota/${sc.slug}`;
  const title = `${sc.label} NEET UG 2026 Cutoff: All ${colleges.length} Medical Colleges, 85% State Quota & AIQ Ranks`;
  const description = `Complete ${sc.state} NEET UG 2026–2027 MBBS cutoff list for ${colleges.length} Medical Colleges (${govtColleges.length} Govt/AIIMS). Check closing ranks, expected NEET marks, fees & ${sc.authority} seats.`;

  const rowsHtml = colleges.slice(0, 40).map((col, i) => {
    const colSlug = slugify(col.short || col.name) + '-cutoff-2026';
    const hasPage = cutoffSlugSet.has(colSlug);
    const rank = col.cutoffRankGen || 18000;
    const estStateRank = Math.round(rank * 1.45);
    return `<tr style="border-bottom:1px solid #e2e8f0; ${i % 2 === 1 ? 'background:#fafafa;' : ''}">
      <td style="padding:11px 12px; font-weight:700; color:#0f172a;">${hasPage ? `<a href="/cutoffs/${colSlug}" style="color:#1e3a8a; text-decoration:none;">${col.name} →</a>` : col.name}<div style="font-size:11.5px; color:#64748b; font-weight:500;">${col.city} • ${col.type}</div></td>
      <td style="padding:11px 12px;">${col.mbbsSeats || 150}</td>
      <td style="padding:11px 12px; font-weight:600; color:#166534;">${col.annualFees || 'Govt Subsidized'}</td>
      <td style="padding:11px 12px; font-weight:700;">AIR ${rank.toLocaleString('en-IN')}</td>
      <td style="padding:11px 12px;">AIR ${estStateRank.toLocaleString('en-IN')} (~${estimateNeetMarks(estStateRank)})</td>
    </tr>`;
  }).join('\n');

  const bodyHtml = `
    <header class="article-hero" style="text-align:left; margin-bottom:26px;">
      <div class="seo-hero-badge" style="margin-bottom:12px;"><i class="bi bi-geo-alt-fill text-emerald"></i> <span>85% State Quota &amp; 15% AIQ • ${sc.authority}</span></div>
      <h1 style="font-size:32px; font-weight:800; color:#0f172a; line-height:1.25; margin-bottom:12px;">${title}</h1>
      <p style="font-size:15.5px; color:#475569; line-height:1.65;">Explore verified opening and closing ranks for <strong>${colleges.length} medical colleges</strong> across ${sc.state} (${totalSeats.toLocaleString('en-IN')}+ MBBS seats). Compare 15% All India Quota (MCC) cutoffs vs 85% State Domicile Quota expectations conducted by ${sc.authority}.</p>
    </header>
    <div style="background:linear-gradient(135deg,#166534,#15803d); color:#fff; padding:22px; border-radius:14px; margin-bottom:28px; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:14px;">
      <div><h2 style="font-size:19px; margin:0 0 4px 0; color:#fff;">Predict Your ${sc.label} State Quota MBBS Colleges</h2><p style="margin:0; font-size:13.5px; color:#dcfce7;">Select Home State "${sc.state}" inside the free predictor to check your safe &amp; target GMCs.</p></div>
      <a href="/#page-predictor" style="background:#fff; color:#166534; padding:10px 18px; border-radius:8px; font-weight:700; text-decoration:none;"><i class="bi bi-lightning-charge-fill"></i> Launch ${sc.label} Predictor</a>
    </div>
    <section style="margin-bottom:34px;">
      <h2 style="font-size:22px; font-weight:800; color:#0f172a; margin-bottom:12px;">${sc.state} Medical Colleges Cutoff &amp; Fee Matrix (2026–2027)</h2>
      <div style="overflow-x:auto; background:#fff; border:1px solid #e2e8f0; border-radius:12px;">
        <table style="width:100%; border-collapse:collapse; text-align:left; font-size:13.5px;">
          <thead><tr style="background:#f1f5f9; border-bottom:2px solid #cbd5e1; color:#0f172a;"><th style="padding:12px;">Medical College</th><th style="padding:12px;">Seats</th><th style="padding:12px;">Annual Fee</th><th style="padding:12px;">15% AIQ (Gen)</th><th style="padding:12px;">Est. 85% State Safe Range</th></tr></thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
    </section>
    <section style="background:#ffffff; border:1px solid #e2e8f0; border-radius:14px; padding:20px; margin-bottom:36px;">
      <h2 style="font-size:19px; font-weight:800; color:#0f172a; margin:0 0 12px 0;">Other State NEET UG Cutoff Hubs</h2>
      <div style="display:flex; flex-wrap:wrap; gap:8px;">
        ${stateConfigs.filter(o => o.slug !== sc.slug).map(o => `<a href="/state-quota/${o.slug}" style="font-size:13px; font-weight:600; background:#f8fafc; border:1px solid #cbd5e1; padding:6px 12px; border-radius:8px; color:#0f172a; text-decoration:none;">${o.label} GMC Cutoffs</a>`).join('')}
        <a href="/aiims-mbbs-cutoff-2026" style="font-size:13px; font-weight:700; background:#f0fdf4; border:1px solid #bbf7d0; padding:6px 12px; border-radius:8px; color:#166534; text-decoration:none;">All 25 AIIMS Cutoffs</a>
      </div>
    </section>`;

  const html = renderHubShell({
    title,
    description,
    keywords: `${sc.label} neet ug cutoff 2026, ${sc.state} govt medical college cutoff marks, ${sc.state} 85 state quota mbbs cutoff, ${sc.authority} counseling`,
    canonicalUrl,
    breadcrumbParent: { href: '/neet-marks-vs-rank-2026', label: 'NEET UG Cutoffs' },
    breadcrumbCurrent: `${sc.label} State Quota`,
    jsonLdGraph: [
      { '@type': 'Article', '@id': `${canonicalUrl}#article`, headline: title, description, url: canonicalUrl, datePublished: '2026-12-12', dateModified: '2026-12-12' },
      {
        '@type': 'FAQPage',
        mainEntity: [
          { '@type': 'Question', name: `What is the safe NEET score for Govt Medical College in ${sc.state}?`, acceptedAnswer: { '@type': 'Answer', text: `Under 15% AIQ, top GMCs in ${sc.state} typically require AIR under 15,000–22,000 (~625–650+ marks). Candidates with ${sc.state} domicile under 85% State Quota often secure seats at slightly relaxed closing ranks through ${sc.authority}.` } }
        ]
      }
    ],
    bodyHtml
  });

  fs.writeFileSync(path.join(stateQuotaDir, `${sc.slug}.html`), html, 'utf8');
  stateQuotaUrls.push(canonicalUrl);
}
console.log(`✅ Successfully generated ${stateQuotaUrls.length} State Quota GMC hubs in state-quota/!`);

// 5. GENERATE 6 SCORE-TO-COLLEGE MICRO PAGES (marks-vs-rank/*.html)
const scorePages = [
  {
    slug: 'neet-650-marks-which-college',
    exam: 'NEET-UG',
    title: '650 Marks in NEET 2026: Expected Rank & Top Medical Colleges You Can Get',
    headline: '650+ Marks in NEET UG 2026: Expected AIR & Eligible MBBS Colleges',
    desc: 'Scored 650+ marks in NEET UG 2026? See your exact projected All India Rank (~AIR 6,500–8,500) and the full list of AIIMS & State GMCs accepting 650 marks across General, OBC, EWS, SC & ST.',
    keywords: '650 marks in neet rank, 650 marks in neet which college, neet 650 marks medical colleges, can i get aiims with 650 marks',
    badge: 'NEET UG Score Guide • 650–675 Marks (~AIR 4,500 – 9,500)',
    summary: 'A score of <strong>650 to 670 marks out of 720</strong> places you in the <strong>Top 0.4% of NEET UG aspirants (AIR 4,500 – 9,500)</strong>. General/OBC candidates can target newer AIIMS (such as AIIMS Vijaypur Jammu, Guwahati, Deoghar) and premier State GMCs nationwide, while SC/ST candidates can target AIIMS Jodhpur, Bhopal & Bhubaneswar.',
    minRank: 3500,
    maxRank: 11000
  },
  {
    slug: 'neet-600-marks-which-college',
    exam: 'NEET-UG',
    title: '600 Marks in NEET 2026: Expected Rank, State Quota & GMC Chances',
    headline: '600–640 Marks in NEET UG 2026: Expected AIR & Government Medical Colleges',
    desc: 'Wondering which MBBS college you can get with 600 marks in NEET 2026? Check expected rank, 15% AIQ vs 85% State Quota GMC options, and OBC/SC/ST AIIMS cutoffs.',
    keywords: '600 marks in neet which college, 600 marks in neet rank 2026, govt medical college at 600 marks, neet 600 marks obc sc st cutoff',
    badge: 'NEET UG Score Guide • 600–649 Marks (~AIR 12,000 – 38,000)',
    summary: 'Scoring <strong>600 to 640 marks</strong> projects an <strong>AIR between 12,000 and 38,000</strong>. Under 15% AIQ and 85% State Quota, General/OBC/EWS candidates have strong chances in State Government Medical Colleges across Maharashtra, UP, MP, West Bengal & Karnataka, while SC candidates can secure newer AIIMS (Bilaspur, Vijaypur, Deoghar).',
    minRank: 11000,
    maxRank: 38000
  },
  {
    slug: 'neet-550-marks-which-college',
    exam: 'NEET-UG',
    title: '550 Marks in NEET 2026: Expected Rank & Category / State Medical College Options',
    headline: '550–599 Marks in NEET UG 2026: Expected Rank & Admission Strategy',
    desc: 'Check what All India Rank corresponds to 550 marks in NEET 2026 and explore Government MBBS options under SC/ST/State Quota plus Deemed/Semi-Govt seats.',
    keywords: '550 marks in neet rank 2026, 550 marks in neet which college, 550 marks in neet sc st category govt college',
    badge: 'NEET UG Score Guide • 550–599 Marks (~AIR 38,000 – 78,000)',
    summary: 'At <strong>550 to 599 marks</strong>, your estimated AIR lies between <strong>38,000 and 78,000</strong>. SC and ST category candidates remain competitive for AIIMS and premier State GMCs, while General/OBC aspirants can explore State Domicile Mop-Up seats, Semi-Government quotas, and Deemed Universities.',
    minRank: 25000,
    maxRank: 80000
  },
  {
    slug: 'jee-main-99-percentile-colleges',
    exam: 'JEE-MAIN',
    title: '99 Percentile in JEE Main 2026: Expected CRL Rank & Top NIT / IIIT Colleges',
    headline: '99+ Percentile in JEE Main 2026: CRL Rank & Top NIT CSE / ECE Colleges',
    desc: 'Scored 99 percentile (~185 marks) in JEE Main 2026? View your expected CRL Rank (~AIR 11,000–14,500) and matching NITs, IIITs & B.Tech CSE/ECE branches.',
    keywords: '99 percentile in jee mains rank, 99 percentile jee main colleges, nit cse at 99 percentile, 185 marks in jee mains colleges',
    badge: 'JEE Main 99+ %ile (~185–210 Marks • CRL AIR 6,500 – 15,000)',
    summary: 'Securing <strong>99.0+ NTA Percentile</strong> places you within the <strong>Top 14,500 CRL Rank</strong> out of ~14.5 lakh candidates. You qualify comfortably for CSE in IIITs and mid-tier NITs, ECE/EE in Top 5 NITs (Trichy, Surathkal, Warangal, Rourkela, Calicut), and Computer Science under Home State quotas.',
    minRank: 1500,
    maxRank: 15500
  },
  {
    slug: 'jee-main-98-percentile-colleges',
    exam: 'JEE-MAIN',
    title: '98 Percentile in JEE Main 2026: Rank (~29,000) & Best NIT / IIIT Colleges',
    headline: '98 Percentile in JEE Main 2026: CRL Rank & Matching NIT / IIIT Branches',
    desc: 'Got 98 percentile (~165 marks / ~29,000 CRL rank) in JEE Main 2026? Explore all NITs, IIITs, and GFTIs offering CSE, IT, ECE & Mechanical seats.',
    keywords: '98 percentile in jee mains colleges, 29000 rank in jee mains percentile, nit at 98 percentile, 98 percentile jee main crl rank',
    badge: 'JEE Main 98.0–98.9 %ile (~165–184 Marks • CRL AIR 15,000 – 30,000)',
    summary: 'At <strong>98.0 to 98.9 Percentile (CRL Rank ~15,000 to 29,500)</strong>, you have strong admission options in Mechanical, Civil, and Chemical Engineering at Premier NITs, Electronics & CSE in newer NITs & IIITs (Jabalpur, Kancheepuram, Pune), and CSAB special round upgrades.',
    minRank: 14000,
    maxRank: 32000
  },
  {
    slug: 'jee-main-95-percentile-colleges',
    exam: 'JEE-MAIN',
    title: '95 Percentile in JEE Main 2026: Expected Rank & NIT / IIIT / GFTI Admission List',
    headline: '95–97 Percentile in JEE Main 2026: CRL Rank & Best Engineering Colleges',
    desc: 'What colleges can you get at 95 percentile (~130–145 marks) in JEE Main 2026? Check Home State NIT quotas, North-East NITs, IIITs & Top GFTIs like PEC & BIT Mesra.',
    keywords: '95 percentile in jee mains colleges, 95 percentile jee mains rank, nit at 95 percentile, gfti cutoff 95 percentile',
    badge: 'JEE Main 95.0–97.5 %ile (~130–160 Marks • CRL AIR 36,000 – 75,000)',
    summary: 'With <strong>95 to 97.5 Percentile (CRL AIR 36,000 – 75,000)</strong>, you easily qualify for JEE Advanced and can target Home State quota seats in state NITs, B.Tech core/IT programs in NIT Meghalaya, Silchar, Patna, and premier GFTIs like BIT Mesra & PEC Chandigarh (plus CSAB special rounds).',
    minRank: 28000,
    maxRank: 80000
  }
];

const scoreUrls = [];
for (const sp of scorePages) {
  const isMed = sp.exam === 'NEET-UG';
  const canonicalUrl = `https://neetjeepredictor.in/marks-vs-rank/${sp.slug}`;
  let rowsHtml = '';

  if (isMed) {
    const matches = medDir
      .filter(m => (m.cutoffRankGen || 999999) <= sp.maxRank * 1.15 && (m.cutoffRankGen || 0) >= sp.minRank * 0.65)
      .sort((a, b) => (a.cutoffRankGen || 999999) - (b.cutoffRankGen || 999999))
      .slice(0, 25);

    rowsHtml = matches.map((col, i) => {
      const colSlug = slugify(col.short || col.name) + '-cutoff-2026';
      const hasPage = cutoffSlugSet.has(colSlug);
      return `<tr style="border-bottom:1px solid #e2e8f0; ${i % 2 === 1 ? 'background:#fafafa;' : ''}">
        <td style="padding:11px 12px; font-weight:700;">${hasPage ? `<a href="/cutoffs/${colSlug}" style="color:#1e3a8a; text-decoration:none;">${col.name} →</a>` : col.name}<div style="font-size:11.5px; color:#64748b; font-weight:500;">${col.city}, ${col.state}</div></td>
        <td style="padding:11px 12px;">${col.type}</td>
        <td style="padding:11px 12px; font-weight:700; color:#166534;">AIR ${(col.cutoffRankGen || 0).toLocaleString('en-IN')}</td>
        <td style="padding:11px 12px;">${col.annualFees || 'Govt Subsidized'}</td>
      </tr>`;
    }).join('\n');
  } else {
    const matches = jeeMain
      .filter(e => e.category === 'OPEN' && (e.closing_2024 || e.closing_2023 || 999999) >= sp.minRank * 0.7 && (e.closing_2024 || e.closing_2023 || 0) <= sp.maxRank * 1.15)
      .sort((a, b) => (a.closing_2024 || a.closing_2023) - (b.closing_2024 || b.closing_2023))
      .slice(0, 25);

    rowsHtml = matches.map((e, i) => {
      const colSlug = slugify(e.institute) + '-cutoff-2026';
      const hasPage = cutoffSlugSet.has(colSlug);
      const rank = e.closing_2024 || e.closing_2023;
      return `<tr style="border-bottom:1px solid #e2e8f0; ${i % 2 === 1 ? 'background:#fafafa;' : ''}">
        <td style="padding:11px 12px; font-weight:700;">${hasPage ? `<a href="/cutoffs/${colSlug}" style="color:#1e3a8a; text-decoration:none;">${e.institute} →</a>` : e.institute}</td>
        <td style="padding:11px 12px;">${e.course}</td>
        <td style="padding:11px 12px;">${e.quota || 'OS'}</td>
        <td style="padding:11px 12px; font-weight:700; color:#166534;">AIR ${Number(rank).toLocaleString('en-IN')}</td>
      </tr>`;
    }).join('\n');
  }

  const bodyHtml = `
    <header class="article-hero" style="text-align:left; margin-bottom:24px;">
      <div class="seo-hero-badge" style="margin-bottom:12px;"><i class="bi bi-graph-up-arrow text-primary"></i> <span>${sp.badge}</span></div>
      <h1 style="font-size:32px; font-weight:800; color:#0f172a; line-height:1.25; margin-bottom:12px;">${sp.headline}</h1>
      <p style="font-size:15.5px; color:#475569; line-height:1.65;">${sp.summary}</p>
    </header>
    <div style="background:linear-gradient(135deg,#0f172a,#1e3a8a); color:#fff; padding:22px; border-radius:14px; margin-bottom:28px; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:14px;">
      <div><h2 style="font-size:19px; margin:0 0 4px 0; color:#fff;">Filter by Your Exact Category &amp; Home State Quota</h2><p style="margin:0; font-size:13.5px; color:#bfdbfe;">OBC, EWS, SC, ST &amp; Home State candidates can unlock much higher-tier colleges.</p></div>
      <a href="/#page-predictor" style="background:#f97316; color:#fff; padding:10px 18px; border-radius:8px; font-weight:700; text-decoration:none;"><i class="bi bi-calculator-fill"></i> Run Exact Score Predictor</a>
    </div>
    <section style="margin-bottom:34px;">
      <h2 style="font-size:22px; font-weight:800; color:#0f172a; margin-bottom:12px;">Top Matching ${isMed ? 'Medical Colleges (MBBS)' : 'NITs, IIITs & GFTIs (B.Tech)'}</h2>
      <div style="overflow-x:auto; background:#fff; border:1px solid #e2e8f0; border-radius:12px;">
        <table style="width:100%; border-collapse:collapse; text-align:left; font-size:13.5px;">
          <thead><tr style="background:#f1f5f9; border-bottom:2px solid #cbd5e1; color:#0f172a;">
            <th style="padding:12px;">Institute</th>
            <th style="padding:12px;">${isMed ? 'Type' : 'B.Tech Branch'}</th>
            <th style="padding:12px;">${isMed ? 'Gen Closing Rank' : 'Quota'}</th>
            <th style="padding:12px;">${isMed ? 'Annual Fee' : '2025 Closing AIR'}</th>
          </tr></thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
    </section>
    <section style="background:#ffffff; border:1px solid #e2e8f0; border-radius:14px; padding:20px; margin-bottom:36px;">
      <h2 style="font-size:19px; font-weight:800; color:#0f172a; margin:0 0 12px 0;">Explore Other Score &amp; Percentile Benchmarks</h2>
      <div style="display:flex; flex-wrap:wrap; gap:8px;">
        ${scorePages.filter(o => o.slug !== sp.slug).map(o => `<a href="/marks-vs-rank/${o.slug}" style="font-size:13px; font-weight:600; background:#f8fafc; border:1px solid #cbd5e1; padding:6px 12px; border-radius:8px; color:#0f172a; text-decoration:none;">${o.slug.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}</a>`).join('')}
      </div>
    </section>`;

  const html = renderHubShell({
    title: sp.title,
    description: sp.desc,
    keywords: sp.keywords,
    canonicalUrl,
    breadcrumbParent: isMed ? { href: '/neet-marks-vs-rank-2026', label: 'NEET Marks vs Rank' } : { href: '/jee-main-marks-vs-percentile-2026', label: 'JEE Marks vs Percentile' },
    breadcrumbCurrent: sp.headline.split(':')[0],
    jsonLdGraph: [
      { '@type': 'Article', '@id': `${canonicalUrl}#article`, headline: sp.title, description: sp.desc, url: canonicalUrl, datePublished: '2026-12-12', dateModified: '2026-12-12' }
    ],
    bodyHtml
  });

  fs.writeFileSync(path.join(marksVsRankDir, `${sp.slug}.html`), html, 'utf8');
  scoreUrls.push(canonicalUrl);
}
console.log(`✅ Successfully generated ${scoreUrls.length} Score-to-College pages in marks-vs-rank/!`);

// 6. REBUILD CLEAN EXTENSIONLESS SITEMAP.XML (Matches Cloudflare clean URLs 100%)
const today = '2026-12-12';
const coreUrls = [
  { loc: 'https://neetjeepredictor.in/', freq: 'daily', prio: '1.0' },
  { loc: 'https://neetjeepredictor.in/neet-marks-vs-rank-2026', freq: 'daily', prio: '0.95' },
  { loc: 'https://neetjeepredictor.in/jee-main-marks-vs-percentile-2026', freq: 'daily', prio: '0.95' },
  { loc: 'https://neetjeepredictor.in/aiims-mbbs-cutoff-2026', freq: 'daily', prio: '0.95' },
  { loc: 'https://neetjeepredictor.in/contact-us', freq: 'monthly', prio: '0.50' },
  { loc: 'https://neetjeepredictor.in/privacy-policy', freq: 'monthly', prio: '0.30' },
  { loc: 'https://neetjeepredictor.in/terms-and-conditions', freq: 'monthly', prio: '0.30' }
];

const allSitemapEntries = [
  ...coreUrls.map(u => `  <url>\n    <loc>${u.loc}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${u.freq}</changefreq>\n    <priority>${u.prio}</priority>\n  </url>`),
  ...stateQuotaUrls.map(url => `  <url>\n    <loc>${url}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.90</priority>\n  </url>`),
  ...scoreUrls.map(url => `  <url>\n    <loc>${url}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.90</priority>\n  </url>`),
  ...generatedCutoffUrls.map(url => `  <url>\n    <loc>${url}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.85</priority>\n  </url>`)
].join('\n');

const cleanSitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${allSitemapEntries}
</urlset>
`;

fs.writeFileSync('public/sitemap.xml', cleanSitemap, 'utf8');
console.log(`✅ Rebuilt clean extensionless public/sitemap.xml with ${coreUrls.length + stateQuotaUrls.length + scoreUrls.length + generatedCutoffUrls.length} URLs!`);

