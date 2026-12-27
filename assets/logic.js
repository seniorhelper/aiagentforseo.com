/* The check list, the scoring and the two file builders. No page code here, so it can be tested. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) { module.exports = factory(); }
  else { root.Readiness = factory(); }
})(this, function () {
  "use strict";

  var SOURCES = {
    aiGuide: ["Google Search Central: optimizing for generative AI features", "https://developers.google.com/search/docs/fundamentals/ai-optimization-guide"],
    genaiControl: ["Search Console Help: the Search generative AI control", "https://support.google.com/webmasters/answer/16908024"],
    technical: ["Google Search Central: technical requirements", "https://developers.google.com/search/docs/essentials/technical"],
    siteOp: ["Google Search Central: the site: search operator", "https://developers.google.com/search/docs/monitor-debug/search-operators/all-search-site"],
    robots: ["Google Search Central: introduction to robots.txt", "https://developers.google.com/search/docs/crawling-indexing/robots/intro"],
    googleBots: ["Google: common crawlers, including Google-Extended", "https://developers.google.com/crawling/docs/crawlers-fetchers/google-common-crawlers"],
    openai: ["OpenAI: crawler documentation", "https://developers.openai.com/api/docs/bots"],
    anthropic: ["Anthropic: crawler documentation", "https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler"],
    perplexity: ["Perplexity: crawler documentation", "https://docs.perplexity.ai/guides/bots"],
    gbpRank: ["Google Business Profile Help: how local results are ranked", "https://support.google.com/business/answer/7091"],
    gbpRules: ["Google Business Profile Help: guidelines for representing your business", "https://support.google.com/business/answer/3038177"],
    helpful: ["Google Search Central: helpful, people-first content", "https://developers.google.com/search/docs/fundamentals/creating-helpful-content"],
    lbGoogle: ["Google Search Central: LocalBusiness structured data", "https://developers.google.com/search/docs/appearance/structured-data/local-business"],
    lbSchema: ["schema.org: LocalBusiness", "https://schema.org/LocalBusiness"],
    vitals: ["Google Search Central: Core Web Vitals", "https://developers.google.com/search/docs/appearance/core-web-vitals"],
    llms: ["llmstxt.org: the llms.txt proposal", "https://llmstxt.org/"]
  };

  /* "basis": what is documented by the company named, and what is only our advice. */
  var CHECKS = [
    { id: "indexed", weight: 14, short: "Indexed on Google",
      q: "Does your website show up when you search for it on Google?",
      tip: "Search Google for site:yourdomain.com. You should see your main pages.",
      fix: "Get your pages into Google's index",
      why: "Google says a page must be indexed and able to show a snippet before it can appear in AI Overviews or AI Mode.",
      time: "1 to 4 hours of work, then days to weeks for Google to react",
      basis: "Documented by Google. The site: search may not list every page.",
      sources: ["aiGuide", "technical", "siteOp"] },
    { id: "crawlers", weight: 12, short: "AI search crawlers allowed",
      q: "Does your robots.txt let Google and the AI search crawlers in?",
      tip: "Open yourdomain.com/robots.txt. Look for \"Disallow: /\" under *, Googlebot, OAI-SearchBot, Claude-SearchBot, Claude-User or PerplexityBot.",
      fix: "Unblock the search crawlers in robots.txt",
      why: "OpenAI, Anthropic and Perplexity each tell site owners to control their search crawlers with robots.txt. Blocking them can keep your site out of their search results or reduce how often it shows. Training crawlers (GPTBot, ClaudeBot, Google-Extended) are a separate choice.",
      time: "15 to 60 minutes",
      basis: "Documented by each company. A firewall or host setting can also block bots, so check that too.",
      sources: ["openai", "anthropic", "perplexity", "googleBots", "robots"] },
    { id: "gbp", weight: 10, short: "Google Business Profile complete",
      q: "Is your Google Business Profile verified and filled out?",
      tip: "Search your business name on Google while signed in. Check hours, categories, services and phone.",
      fix: "Finish your Google Business Profile",
      why: "Google says businesses with complete and accurate information are more likely to show in local results, and its AI guide says profiles can help you show in AI answers.",
      time: "1 to 2 hours, plus verification time",
      basis: "Documented by Google. It does not promise a position.",
      sources: ["gbpRank", "aiGuide"] },
    { id: "nap", weight: 8, short: "Name, address, phone match",
      q: "Are your name, address and phone the same on your website and your Google Business Profile?",
      tip: "Open your contact page and your profile side by side. Compare letter by letter.",
      fix: "Make your name, address and phone match everywhere",
      why: "Google's rules say your profile name should match your real-world name as used on your website. Matching address and phone too is our advice: mixed details confuse people and machines.",
      time: "30 minutes on your own pages; longer for old directory listings",
      basis: "The name rule is Google's. The rest is our advice.",
      sources: ["gbpRules"] },
    { id: "reviews", weight: 8, short: "Recent reviews, answered",
      q: "Do you have recent customer reviews, and do you reply to them?",
      tip: "Open your profile and sort reviews by newest. Is there one from the last 3 months with a reply?",
      fix: "Ask real customers for reviews and reply to them",
      why: "Google says more reviews and positive ratings can help local ranking, and that replying shows you value feedback. Never pay for or fake a review.",
      time: "15 minutes a week, ongoing",
      basis: "Documented by Google for local results. The 3 month window is our rule of thumb.",
      sources: ["gbpRank"] },
    { id: "pages", weight: 8, short: "One page per main service",
      q: "Does each of your main services have its own page?",
      tip: "Click through your menu. Each service you want calls for should have a page with real detail.",
      fix: "Give each main service its own useful page",
      why: "A clear page per service helps a customer find the exact answer. Only do this for real services: Google warns against making many near-copy pages to catch every search.",
      time: "2 to 4 hours per page",
      basis: "Our advice. Google's warning about mass pages is documented.",
      sources: ["aiGuide", "helpful"] },
    { id: "answer", weight: 7, short: "Answers come first",
      q: "Do your service pages answer the main question in the first two sentences?",
      tip: "Read the top of your best service page. Does it say what you do, where, and for whom?",
      fix: "Put the plain answer at the top of each service page",
      why: "Visitors decide fast. Google says you do not need to write in a special way for AI, so write this for people.",
      time: "20 to 40 minutes per page",
      basis: "Our advice for readers. Not a Google or AI assistant requirement.",
      sources: ["aiGuide", "helpful"] },
    { id: "genai", weight: 7, short: "Google AI features turned on",
      q: "In Search Console, is your site still included in Search generative AI features?",
      tip: "Search Console, then Settings, then Search generative AI. Included is the default.",
      fix: "Check the Search generative AI setting in Search Console",
      why: "Google says a site that is excluded there will not appear in AI Overviews or AI Mode. No Search Console yet? Set it up, and pick \"not sure\" here.",
      time: "5 minutes if Search Console is set up, about 30 if not",
      basis: "Documented by Google.",
      sources: ["genaiControl", "aiGuide"] },
    { id: "schema", weight: 7, short: "LocalBusiness structured data",
      q: "Does your site have LocalBusiness structured data?",
      tip: "Paste your home page address into Google's Rich Results Test and look for a local business item.",
      fix: "Add LocalBusiness structured data",
      why: "It states your name, address and phone in a form software can read. Google says it is not required for AI features and does not guarantee any result, but it is still good SEO.",
      time: "30 to 60 minutes",
      basis: "Documented by Google, including the limits.",
      sources: ["lbGoogle", "lbSchema", "aiGuide"],
      tool: ["Google Rich Results Test", "https://search.google.com/test/rich-results"] },
    { id: "speed", weight: 7, short: "Fast on a phone",
      q: "Does your site load on a phone in a few seconds?",
      tip: "Run your address through PageSpeed Insights. Google's target for the main content (LCP) is within 2.5 seconds.",
      fix: "Speed up your pages on phones",
      why: "Slow pages lose visitors. Google recommends good Core Web Vitals and says they line up with what its ranking systems reward.",
      time: "2 hours to several days, depending on the site",
      basis: "Documented by Google for Search.",
      sources: ["vitals"],
      tool: ["PageSpeed Insights", "https://pagespeed.web.dev/"] },
    { id: "prices", weight: 6, short: "Prices or ranges shown",
      q: "Does your site state prices or price ranges?",
      tip: "Could a stranger learn roughly what you charge without calling?",
      fix: "Publish honest price ranges, or what changes the price",
      why: "Price is one of the first things people ask. If your site does not answer, they look elsewhere. Only publish numbers you will honor.",
      time: "1 to 2 hours",
      basis: "Our advice. No Google or AI company says prices are required.",
      sources: ["helpful"] },
    { id: "proof", weight: 5, short: "Your own experience on show",
      q: "Do your pages show things only your business could say?",
      tip: "Look for your own job photos, examples, and what you have learned doing the work.",
      fix: "Add first-hand detail: real photos, real examples",
      why: "Google says unique, useful content will likely influence your showing in its AI features in the long run more than the other suggestions in its guide.",
      time: "1 to 3 hours per page",
      basis: "Documented by Google.",
      sources: ["aiGuide"] },
    { id: "llms", weight: 1, short: "llms.txt file",
      q: "Does your site have an llms.txt file?",
      tip: "Open yourdomain.com/llms.txt. A short text file should load.",
      fix: "Add an llms.txt file (optional, low priority)",
      why: "It is a proposed format, not a standard. Google says Search ignores it. The AI crawler pages we checked do not say their crawlers use it. Cheap to add, so worth little here.",
      time: "15 minutes",
      basis: "A public proposal. No promise of any effect.",
      sources: ["llms", "aiGuide"] }
  ];

  var BANDS = [
    { min: 80, key: "strong", name: "Strong basics", text: "The groundwork is in place. A live check can confirm it and find the finer gaps." },
    { min: 50, key: "gaps", name: "Findable, with gaps", text: "You have a base to build on. Fix the items below in order." },
    { min: 0, key: "hard", name: "Hard to find", text: "Search and AI tools may struggle to find or trust your business. Start with the first fix." }
  ];
  var ANSWER_WORDS = { yes: "Yes", no: "No", unsure: "Not sure" };

  function norm(v) { return v === "yes" || v === "no" ? v : "unsure"; }

  function score(answers) {
    answers = answers || {};
    var points = 0, open = [], counts = { yes: 0, no: 0, unsure: 0 };
    CHECKS.forEach(function (c, i) {
      var a = norm(answers[c.id]);
      counts[a] += 1;
      if (a === "yes") { points += c.weight; return; }
      /* a confirmed "no" ranks a little above "not sure" of the same size */
      open.push({ check: c, answer: a, rank: c.weight * (a === "no" ? 1 : 0.8), order: i });
    });
    open.sort(function (x, y) { return y.rank - x.rank || x.order - y.order; });
    var cap = null;
    if (norm(answers.indexed) === "no" && points > 30) { points = 30; cap = "indexed"; }
    else if (norm(answers.crawlers) === "no" && points > 49) { points = 49; cap = "crawlers"; }
    var band = BANDS.filter(function (b) { return points >= b.min; })[0];
    return { score: points, band: band, cap: cap, counts: counts, fixes: open };
  }

  function summary(answers) {
    return CHECKS.map(function (c) { return c.short + ": " + ANSWER_WORDS[norm((answers || {})[c.id])]; }).join("\n");
  }

  /* ---------- builders ---------- */
  function clean(v, max) {
    return String(v == null ? "" : v).replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, " ").replace(/\s+/g, " ").trim().slice(0, max || 200);
  }
  function webUrl(v) {
    var s = clean(v, 300);
    if (!s) { return ""; }
    if (!/^[a-z][a-z0-9+.\-]*:/i.test(s)) { s = "https://" + s; }
    try {
      var u = new URL(s);
      if ((u.protocol !== "https:" && u.protocol !== "http:") || u.hostname.indexOf(".") === -1 || u.username || u.password) { return ""; }
      return u.href;
    } catch (e) { return ""; }
  }
  function serviceList(v) {
    var seen = {};
    return String(v == null ? "" : v).split(/[\n,;]+/).map(function (s) { return clean(s, 80); }).filter(function (s) {
      var k = s.toLowerCase();
      if (!s || seen[k]) { return false; }
      seen[k] = true; return true;
    }).slice(0, 20);
  }
  /* keep typed text from turning into Markdown or HTML */
  function md(v, max) { return clean(v, max).replace(/[\\`*_\[\]<>#|]/g, "\\$&"); }

  function llmsTxt(f) {
    var name = md(f.name, 120), type = md(f.typeLabel, 60), city = md(f.city, 80), state = md(f.state, 30);
    var place = [city, state].filter(Boolean).join(", ");
    var phone = md(f.phone, 40), url = webUrl(f.website), list = serviceList(f.services);
    var out = ["# " + (name || "Your business name")];
    var kind = type && type !== "Local business" ? type.toLowerCase() : "local business";
    out.push("", "> " + (name || "This business") + " is " + (/^[aeiou]/.test(kind) ? "an " : "a ") + kind + (place ? " in " + place : "") + ".");
    if (phone) { out.push("", "Phone: " + phone); }
    if (list.length) {
      out.push("", "Services offered:", "");
      list.forEach(function (s) { out.push("- " + md(s, 80)); });
    }
    if (url) {
      out.push("", "## Pages", "", "- [Website](" + url.replace(/\(/g, "%28").replace(/\)/g, "%29") + "): " + (name || "Our") + " home page");
    }
    return out.join("\n") + "\n";
  }

  var TYPES = [
    ["LocalBusiness", "Local business"], ["ProfessionalService", "Professional service"],
    ["HomeAndConstructionBusiness", "Home services or construction company"], ["Plumber", "Plumber"],
    ["Electrician", "Electrician"], ["HVACBusiness", "Heating and cooling company"],
    ["RoofingContractor", "Roofing contractor"], ["HousePainter", "House painter"],
    ["Dentist", "Dentist"], ["MedicalBusiness", "Medical practice"], ["LegalService", "Law firm or legal service"],
    ["Restaurant", "Restaurant"], ["AutoRepair", "Auto repair shop"], ["Store", "Store"],
    ["HealthAndBeautyBusiness", "Health or beauty business"], ["RealEstateAgent", "Real estate agent"]
  ];
  function typeLabel(t) {
    var hit = TYPES.filter(function (p) { return p[0] === t; })[0];
    return hit ? hit[1] : TYPES[0][1];
  }

  function jsonLd(f) {
    var type = TYPES.some(function (p) { return p[0] === f.type; }) ? f.type : "LocalBusiness";
    var data = { "@context": "https://schema.org", "@type": type, name: clean(f.name, 120) || "Your business name" };
    var url = webUrl(f.website), phone = clean(f.phone, 40);
    if (url) { data.url = url; }
    if (phone) { data.telephone = phone; }
    var address = { "@type": "PostalAddress" };
    [["streetAddress", f.street, 160], ["addressLocality", f.city, 80], ["addressRegion", f.state, 30], ["postalCode", f.zip, 20]].forEach(function (p) {
      var v = clean(p[1], p[2]); if (v) { address[p[0]] = v; }
    });
    if (Object.keys(address).length > 1) { address.addressCountry = "US"; data.address = address; }
    if (clean(f.city, 80)) { data.areaServed = clean(f.city, 80); }
    var list = serviceList(f.services);
    if (list.length) {
      data.makesOffer = list.map(function (s) { return { "@type": "Offer", itemOffered: { "@type": "Service", name: s } }; });
    }
    /* "<" is written as \u003c so typed text can never close the script tag */
    var json = JSON.stringify(data, null, 2).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026");
    return "<script type=\"application/ld+json\">\n" + json + "\n</" + "script>\n";
  }

  return { SOURCES: SOURCES, CHECKS: CHECKS, BANDS: BANDS, TYPES: TYPES, ANSWER_WORDS: ANSWER_WORDS,
    score: score, summary: summary, clean: clean, webUrl: webUrl, serviceList: serviceList,
    typeLabel: typeLabel, llmsTxt: llmsTxt, jsonLd: jsonLd };
});
