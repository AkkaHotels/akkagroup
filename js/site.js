/**
 * Header & footer partial yükler, linkleri base path'e göre ayarlar.
 * body[data-base] → "" (kök) veya ".." (pages/ altı)
 * body[data-nav]  → aktif menü öğesi
 */
(function () {
  const base = document.body.dataset.base || "";
  const prefix = base ? `${base}/` : "";
  const currentNav = document.body.dataset.nav || "";
  const LANGUAGE_KEY = "akka_lang";

  function resolveLinks(root) {
    root.querySelectorAll("[data-href]").forEach((el) => {
      const path = el.dataset.href;
      if (path.startsWith("#") || path.startsWith("http")) {
        el.href = path;
      } else {
        el.href = prefix + path;
      }
    });

    root.querySelectorAll("[data-src]").forEach((el) => {
      const path = el.dataset.src;
      if (path && !path.startsWith("http")) {
        el.src = prefix + path;
      }
    });
  }

  function setActiveNav() {
    if (!currentNav) return;
    document.querySelectorAll(`[data-nav="${currentNav}"]`).forEach((el) => {
      el.classList.add("site-header__link--active");
    });
  }

  function loadPartial(id, url) {
    const el = document.getElementById(id);
    if (!el) return Promise.resolve();

    return fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error(url);
        return res.text();
      })
      .then((html) => {
        el.outerHTML = html;
        resolveLinks(document);
      });
  }

  const headerUrl = `${prefix}partials/header.html`;
  const footerUrl = `${prefix}partials/footer.html`;

  Promise.all([
    loadPartial("site-header-root", headerUrl),
    loadPartial("site-footer-root", footerUrl),
  ])
    .then(() => {
      setActiveNav();
      initMobileMenu();
      initLanguageToggle();
      applySavedLanguage();
    })
    .catch(() => {
      console.warn("Partial yüklenemedi — yerel sunucu kullanın.");
    });

  function initMobileMenu() {
    const toggle = document.querySelector(".site-header__toggle");
    const nav = document.querySelector(".site-header__nav");
    if (!toggle || !nav) return;

    toggle.addEventListener("click", () => {
      const open = nav.classList.toggle("site-header__nav--open");
      toggle.setAttribute("aria-expanded", open);
    });
  }

  function initLanguageToggle() {
    const toggle = document.querySelector("[data-lang-toggle='true']");
    if (!toggle) return;

    toggle.addEventListener("click", (e) => {
      e.preventDefault();
      const current = localStorage.getItem(LANGUAGE_KEY) || "tr";
      const next = current === "tr" ? "en" : "tr";
      localStorage.setItem(LANGUAGE_KEY, next);
      applyLanguage(next);
    });
  }

  function applySavedLanguage() {
    const lang = localStorage.getItem(LANGUAGE_KEY) || "tr";
    applyLanguage(lang);
  }

  function applyLanguage(lang) {
    const map = lang === "en" ? trToEn : enToTr;
    replaceTextNodes(document.body, map);
    replaceAttributes(map);
    updateLangButton(lang);
    document.documentElement.lang = lang;
  }

  function replaceTextNodes(root, map) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    let node;
    while ((node = walker.nextNode())) {
      const value = node.nodeValue.trim();
      if (!value) continue;
      if (map[value]) {
        node.nodeValue = node.nodeValue.replace(value, map[value]);
      }
    }
  }

  function replaceAttributes(map) {
    const attrs = ["placeholder", "aria-label", "title", "content"];
    document.querySelectorAll("*").forEach((el) => {
      attrs.forEach((attr) => {
        const val = el.getAttribute(attr);
        if (val && map[val]) {
          el.setAttribute(attr, map[val]);
        }
      });
    });

    if (map[document.title]) {
      document.title = map[document.title];
    }
  }

  function updateLangButton(lang) {
    const toggle = document.querySelector("[data-lang-toggle='true']");
    if (!toggle) return;
    toggle.textContent = lang === "tr" ? "EN" : "TR";
  }

  const trToEn = {
    "Hakkımızda": "About Us",
    "Kalite Anlayışı": "Quality Policy",
    "Kalite Anlayışı | AKKA GROUP": "Quality Policy | AKKA GROUP",
    "AKKA Group kalite anlayışı.": "AKKA Group quality policy.",
    "Projelerimiz": "Our Projects",
    "İletişim": "Contact",
    "Bize Ulaşın": "Get in Touch",
    "Ankara, Türkiye": "Ankara, Turkey",
    "Çerez Politikası": "Cookie Policy",
    "Gizlilik": "Privacy",
    "Gizlilik Politikası": "Privacy Policy",
    "Kullanım Koşulları": "Terms of Use",
    "Tüm Hakları Saklıdır.": "All Rights Reserved.",
    "Portföyümüz": "Our Portfolio",
    "Peyzajları dönüştürdüğümüz ve simge yapılar inşa ettiğimiz geçmişimize göz atın. Lüks otellerden son teknoloji perakende merkezlerine.": "Explore our track record of transforming landscapes and building iconic structures. From luxury hotels to state-of-the-art retail hubs.",
    "Proje ara...": "Search projects...",
    "Tüm Projeler": "All Projects",
    "İnşaat": "Construction",
    "Turizm": "Tourism",
    "Perakende": "Retail",
    "Devam ediyor. Lüks alışveriş ve yemek deneyimini bir araya getiren karma kullanımlı ticari alan.": "In progress. A mixed-use destination combining luxury shopping and dining experiences.",
    "Devam ediyor. Yeni nesil yaratıcı çalışma alanlarının inşası.": "In progress. Building next-generation creative workspaces.",
    "Aklınızda bir proje mi var?": "Have a project in mind?",
    "Birlikte çalışalım ve olağanüstü bir şey inşa edelim. Uzman ekibimiz vizyonunuzu hayata geçirmeye hazır.": "Let's collaborate and build something extraordinary. Our team is ready to bring your vision to life.",
    "Hadi konuşmaya başlayalım": "Let's start a conversation",
    "Bize Ulaşın": "Reach Out",
    "Aklınızda bir proje mi var yoksa sadece merhaba mı demek istiyorsunuz? Ekibimiz size yardımcı olmak için hazır.": "Have a project in mind or just want to say hello? Our team is here to help.",
    "Ad Soyad": "Full Name",
    "E-posta Adresi": "Email Address",
    "Konu": "Inquiry Type",
    "Genel Bilgi": "General Inquiry",
    "Proje Teklifi": "Project Proposal",
    "Kariyer": "Career",
    "İş Ortaklığı": "Partnership",
    "Mesajınız": "Your Message",
    "Mesaj Gönder": "Send Message",
    "Bizi Arayın": "Call Us",
    "E-posta": "Email",
    "Ekibimiz size yardımcı olmaktan mutluluk duyar": "Our friendly team is here to help.",
    "Genel Merkezimiz": "Our Headquarters",
    "AKKA Head Office": "AKKA Head Office",
    "Şilli Meydanı Güneş Sok. 4/4, Ankara": "Şilli Meydanı Güneş Sok. 4/4, Ankara",
    "T. +90 312 467 14 14 | F. +90 321 467 30 60": "T. +90 312 467 14 14 | F. +90 321 467 30 60",
    "Yol Tarifi": "Get Directions",
    "Bizi Takip Edin": "Connect With Us",
    "Ofislerimiz": "Our Offices",
    "Hizmet kalitemiz, yenilikçi ve yaratıcı yaklaşımımız ile tercih edilen kurum olmak.": "To be the preferred institution with our service quality and innovative, creative approach.",
    "Değer": "Value",
    "Misyon": "Mission",
    "Vizyon": "Vision",
    "AKKA Group, 1978 yılından bugüne İnşaat, Mimarlık, Turizm, Gıda, Perakende ve Mühendislik alanlarında faaliyet gösteren bir şirketler grubudur.": "AKKA Group is a group of companies operating in Construction, Architecture, Tourism, Food, Retail and Engineering since 1978.",
    "İletişime Geçin": "Get in Touch",
    "E-posta adresiniz": "Your email address",
    "Kayıt Ol": "Subscribe",
    "Uzmanlık Alanlarımız": "Our Expertise",
    "Faaliyet Gösterdiğimiz Sektörler": "Sectors We Operate In",
    "Yeni Projelerimizden Haberdar Olun": "Stay Updated on Our New Projects",
    "Anasayfa": "Home",
    "İncele": "Explore",
    "Konut, ticari ve altyapı projelerinde 45 yılı aşkın deneyim.": "Over 45 years of experience in residential, commercial and infrastructure projects.",
    "Otel ve turizm yatırımlarında dünya standartlarında tesisler.": "World-class facilities in hotel and tourism investments.",
    "Modern perakende ve karma kullanım projeleri.": "Modern retail and mixed-use projects."
    ,
    "AKKA Group şirketlerinin faaliyet gösterdikleri tüm alanlarda çalışma anlayışlarını üzerine kurdukları öncelikli kavram kalitedir.": "The primary concept on which AKKA Group companies build their way of working in all areas of activity is quality.",
    "AKKA Group'un kaliteye olan inancı ve yatırımları, başarısının yönünü belirleyen en önemli unsur olmuştur. Bu bağlamda tüm iştirakleri, sektörlerinin gerektirdiği ulusal ve uluslararası lisans ve kalite sertifikasyonlarının tamamına sahiptir.": "AKKA Group's belief in and investment in quality has been the most important factor shaping its success. In this context, all subsidiaries hold the national and international licenses and quality certifications required by their sectors.",
    "İnşaat, turizm, gıda ve perakende sektörlerinde verdiği hizmetlerde lider şirketler arasında olma hedefine ulaşmak için, sürdürülebilir kalite anlayışıyla sektörlerin teknolojik ve düşünsel tüm yeniliklerini organizasyonları arasında doğru ve hızlı bir şekilde uygulamaktadır.": "To achieve its goal of being among the leading companies in construction, tourism, food and retail services, it applies all technological and conceptual innovations across its organizations quickly and effectively through a sustainable quality approach.",
    "Personel kalitesinin üst seviyede olması için, pozisyonlara uygun nitelikte eğitim almış, gerekli bilgi, beceri ve deneyime sahip adayları tercih etmekte ve daha ileri seviyede olmalarını sağlayacak biçimde sürekli eğitim anlayışı ile hareket ederek kusursuz bir bütünün en önemli parçaları haline gelmelerini sağlamaktadır.": "To maintain high personnel quality, it prefers candidates with appropriate education, required knowledge, skills and experience, and supports them through continuous training so they become essential parts of a flawless whole."
  };

  const enToTr = {};
  Object.keys(trToEn).forEach((tr) => {
    enToTr[trToEn[tr]] = tr;
  });
})();
