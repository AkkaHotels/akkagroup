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
  const SITE_BUILD = "16";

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

    const parentMap = {
      about: "kurumsal",
      yonetisim: "kurumsal",
      kvkk: "kurumsal",
      gizlilik: "kurumsal",
      "bilgi-guvenligi": "kurumsal",
      "is-surekliligi": "kurumsal",
      "kullanici-sozlesmesi": "kurumsal",
      "group-profile": "kurumsal",
      kalite: "kurumsal",
      sektorler: "sektorler",
    };
    const parentKey = parentMap[currentNav];
    if (parentKey) {
      const parent = document.querySelector(`[data-nav-parent="${parentKey}"]`);
      const toggle = parent?.querySelector(".site-header__dropdown-toggle");
      toggle?.classList.add("site-header__link--active");
    }
  }

  function loadPartial(id, url) {
    const el = document.getElementById(id);
    if (!el) return Promise.resolve();

    return fetch(url, { cache: "no-store" })
      .then((res) => {
        if (!res.ok) throw new Error(url);
        return res.text();
      })
      .then((html) => {
        el.outerHTML = html;
        resolveLinks(document);
      });
  }

  const headerUrl = `${prefix}partials/header.html?v=${SITE_BUILD}`;
  const footerUrl = `${prefix}partials/footer.html?v=${SITE_BUILD}`;

  Promise.all([
    loadPartial("site-header-root", headerUrl),
    loadPartial("site-footer-root", footerUrl),
  ])
    .then(() => {
      setActiveNav();
      initMobileMenu();
      initHeaderDropdowns();
      initHeaderSearch();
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

  function initHeaderDropdowns() {
    const dropdowns = document.querySelectorAll("[data-dropdown]");
    if (!dropdowns.length) return;

    const isDesktop = () => window.matchMedia("(min-width: 901px)").matches;

    dropdowns.forEach((dropdown) => {
      const btn = dropdown.querySelector(".site-header__dropdown-toggle");
      if (!btn) return;

      let closeTimer;

      dropdown.addEventListener("mouseenter", () => {
        if (!isDesktop()) return;
        clearTimeout(closeTimer);
        dropdown.classList.add("site-header__dropdown--open");
        btn.setAttribute("aria-expanded", "true");
      });

      dropdown.addEventListener("mouseleave", () => {
        if (!isDesktop()) return;
        closeTimer = setTimeout(() => {
          dropdown.classList.remove("site-header__dropdown--open");
          btn.setAttribute("aria-expanded", "false");
        }, 120);
      });

      btn.addEventListener("click", (e) => {
        if (isDesktop()) return;
        e.preventDefault();
        const isOpen = dropdown.classList.toggle("site-header__dropdown--open");
        btn.setAttribute("aria-expanded", isOpen);
      });
    });
  }

  function initHeaderSearch() {
    const form = document.querySelector("[data-search-form]");
    const input = document.querySelector("[data-search-input]");
    if (!form || !input) return;

    const params = new URLSearchParams(window.location.search);
    const urlQuery = params.get("q");
    if (urlQuery) {
      input.value = urlQuery;
    }

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const q = input.value.trim();
      if (!q) return;
      const searchUrl = `${prefix}pages/search.html?q=${encodeURIComponent(q)}`;
      window.location.href = searchUrl;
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
    document.dispatchEvent(new CustomEvent("akka:languagechange", { detail: { lang } }));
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

    const target = lang === "tr" ? "en" : "tr";
    const code = toggle.querySelector("[data-lang-code]");
    const flag = toggle.querySelector("[data-lang-flag]");

    if (code) code.textContent = target.toUpperCase();
    if (flag) flag.innerHTML = langFlagSvg(target);

    toggle.setAttribute(
      "aria-label",
      target === "en" ? "Switch to English" : "Türkçe'ye geç"
    );
    toggle.setAttribute("title", target === "en" ? "English" : "Türkçe");
  }

  function langFlagSvg(lang) {
    if (lang === "tr") {
      return `<svg viewBox="0 0 22 16" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect width="22" height="16" rx="2.5" fill="#E30A17"/><circle cx="8.4" cy="8" r="4" fill="#fff"/><circle cx="9.7" cy="8" r="3.15" fill="#E30A17"/><path fill="#fff" d="M12.6 8l3.1 1.05V6.95L12.6 8zm0 0l.95 2.95-2.45-1.78h3.05l-2.45 1.78z"/></svg>`;
    }

    return `<svg viewBox="0 0 22 16" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect width="22" height="16" rx="2.5" fill="#012169"/><path d="M0 0l22 16M22 0L0 16" stroke="#fff" stroke-width="2.8"/><path d="M0 0l22 16M22 0L0 16" stroke="#C8102E" stroke-width="1.4"/><path d="M11 0v16M0 8h22" stroke="#fff" stroke-width="4.6"/><path d="M11 0v16M0 8h22" stroke="#C8102E" stroke-width="2.6"/></svg>`;
  }

  const trToEn = {
    "Hakkımızda": "About Us",
    "Grup Profili": "Group Profile",
    "AKKA Hotels": "AKKA Hotels",
    "Kalite Anlayışı": "Quality Policy",
    "Kurumsal": "Corporate",
    "Kariyer": "Career",
    "Tüm Sektörler": "All Sectors",
    "Giyim & Perakende": "Fashion & Retail",
    "Giyim &amp; Perakende": "Fashion & Retail",
    "Sektörlerimiz": "Our Sectors",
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
    "Arama...": "Search...",
    "Arama Sonuçları": "Search Results",
    "Kelime veya proje adı yazın...": "Enter a keyword or project name...",
    "Ara": "Search",
    "Arama | AKKA GROUP": "Search | AKKA GROUP",
    "Aramanızla eşleşen sonuç bulunamadı.": "No results found for your search.",
    "Arama": "Search",
    "Yatırım Haritamız": "Our Investment Map",
    "Türkiye genelinde gerçekleştirdiğimiz projeleri harita üzerinde inceleyebilirsiniz.": "Explore our projects across Turkey on the map below.",
    "Yatırım yapılan şehirlerin üzerine gelerek projeleri görüntüleyebilirsiniz.": "Hover over cities with investments to view projects.",
    "Harita yüklenemedi.": "Map could not be loaded.",
    "Harita verisi yüklenemedi.": "Map data could not be loaded.",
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
    "Faaliyet Alanlarımız": "Our Business Areas",
    "Sektörlerimiz | AKKA GROUP": "Our Sectors | AKKA GROUP",
    "Tüm Sektörler →": "All Sectors →",
    "Tüm Yatırımlarımızı Keşfedin": "Explore All Our Investments",
    "Sektörlerimizdeki öne çıkan projeleri portföyümüzde inceleyebilirsiniz.": "Browse featured projects across our sectors in our portfolio.",
    "İnşaat Projeleri →": "Construction Projects →",
    "Turizm Projeleri →": "Tourism Projects →",
    "Perakende Projeleri →": "Retail Projects →",
    "Yeni Projelerimizden Haberdar Olun": "Stay Updated on Our New Projects",
    "Anasayfa": "Home",
    "AKKA GROUP": "AKKA GROUP",
    "Üç Sektör. Tek Vizyon.": "Three Sectors. One Vision.",
    "Üç Sektör.": "Three Sectors.",
    "Tek Vizyon.": "One Vision.",
    "Yarını İnşa Ediyoruz. Güvenle Büyüyoruz.": "Building Tomorrow. Growing with Confidence.",
    "Yarını İnşa Ediyoruz.": "Building Tomorrow.",
    "Güvenle Büyüyoruz.": "Growing with Confidence.",
    "Köklerimizden Güç. Geleceğe Vizyon.": "Strength from Our Roots. Vision for the Future.",
    "Köklerimizden Güç.": "Strength from Our Roots.",
    "Geleceğe Vizyon.": "Vision for the Future.",
    "AKKA Group · 1978'den Bugüne": "AKKA Group · Since 1978",
    "İnşaat · Turizm · Perakende": "Construction · Tourism · Retail",
    "İnşaat. Turizm. Perakende.": "Construction. Tourism. Retail.",
    "Türkiye'nin geleceğine değer katan yatırımlar.": "Investments that add value to Turkey's future.",
    "Türkiye'nin geleceğine değer katan yatırımlar. İnşaat, turizm ve perakende alanlarında sürdürülebilir büyüme.": "Investments that add value to Turkey's future. Sustainable growth in construction, tourism and retail.",
    "1978'den bu yana inşaat, turizm ve perakende alanlarında güvenilir yatırımlarla kalıcı değer üretiyoruz.": "Since 1978, we have been creating lasting value through trusted investments in construction, tourism and retail.",
    "Daha Fazlası": "Learn More",
    "Yıllık Deneyim": "Years of Exp.",
    "Tamamlanan Proje": "Projects Done",
    "Mutlu Müşteri": "Happy Clients",
    "Uzman Personel": "Team Experts",
    "İNŞAAT": "CONSTRUCTION",
    "TURİZM": "TOURISM",
    "PERAKENDE": "RETAIL",
    "Modern yaşam alanları ve kaliteli projeler üretiyoruz.": "We deliver modern living spaces and quality projects.",
    "Milyonlarca misafire unutulmaz deneyimler sunuyoruz.": "We offer unforgettable experiences to millions of guests.",
    "Yaşam merkezleri ile bölgelere değer katıyoruz.": "We add value to regions through lifestyle destinations.",
    "Detayları İncele →": "View Details →",
    "İncele": "Explore",
    "Konut, ticari ve altyapı projelerinde 45 yılı aşkın deneyim.": "Over 45 years of experience in residential, commercial and infrastructure projects.",
    "Otel ve turizm yatırımlarında dünya standartlarında tesisler.": "World-class facilities in hotel and tourism investments.",
    "Modern perakende ve karma kullanım projeleri.": "Modern retail and mixed-use projects."
    ,
    "AKKA Group şirketlerinin faaliyet gösterdikleri tüm alanlarda çalışma anlayışlarını üzerine kurdukları öncelikli kavram kalitedir.": "The primary concept on which AKKA Group companies build their way of working in all areas of activity is quality.",
    "AKKA Group'un kaliteye olan inancı ve yatırımları, başarısının yönünü belirleyen en önemli unsur olmuştur. Bu bağlamda tüm iştirakleri, sektörlerinin gerektirdiği ulusal ve uluslararası lisans ve kalite sertifikasyonlarının tamamına sahiptir.": "AKKA Group's belief in and investment in quality has been the most important factor shaping its success. In this context, all subsidiaries hold the national and international licenses and quality certifications required by their sectors.",
    "İnşaat, turizm, gıda ve perakende sektörlerinde verdiği hizmetlerde lider şirketler arasında olma hedefine ulaşmak için, sürdürülebilir kalite anlayışıyla sektörlerin teknolojik ve düşünsel tüm yeniliklerini organizasyonları arasında doğru ve hızlı bir şekilde uygulamaktadır.": "To achieve its goal of being among the leading companies in construction, tourism, food and retail services, it applies all technological and conceptual innovations across its organizations quickly and effectively through a sustainable quality approach.",
    "Personel kalitesinin üst seviyede olması için, pozisyonlara uygun nitelikte eğitim almış, gerekli bilgi, beceri ve deneyime sahip adayları tercih etmekte ve daha ileri seviyede olmalarını sağlayacak biçimde sürekli eğitim anlayışı ile hareket ederek kusursuz bir bütünün en önemli parçaları haline gelmelerini sağlamaktadır.": "To maintain high personnel quality, it prefers candidates with appropriate education, required knowledge, skills and experience, and supports them through continuous training so they become essential parts of a flawless whole.",
    "Yönetişim Kuralları": "Governance Rules",
    "Yönetişim Kuralları | AKKA GROUP": "Governance Rules | AKKA GROUP",
    "AKKA Group yönetişim kuralları ve etik davranış ilkeleri.": "AKKA Group governance rules and ethical conduct principles.",
    "Vizyonumuz": "Our Vision",
    "Misyonumuz": "Our Mission",
    "Değerlerimiz": "Our Values",
    "Kurumsal İtibar": "Corporate Reputation",
    "Dayanışma": "Solidarity",
    "Yeniliklere Açık": "Open to Innovation",
    "Katılımcı": "Participatory",
    "Toplumsal Fayda": "Social Benefit",
    "Çalışma İlkelerimiz": "Our Working Principles",
    "Etik Davranış Esasları": "Ethical Conduct Principles",
    "Risk Yönetimi ve İç Kontrol": "Risk Management and Internal Control",
    "Sorumluluk ve Uygulama": "Responsibility and Implementation",
    "AKKA Group olarak yüklendiğimiz sorumluluğun farkındayız. Hedefimiz; içinde yer aldığımız sektörlerde kalitemizle ön plana çıkarak en iyi olabilmek, ülkemiz için en yüksek toplumsal ve ekonomik değeri yaratabilmektir.": "As AKKA Group, we are aware of the responsibility we bear. Our goal is to stand out with our quality in the sectors we operate in, to be the best we can be, and to create the highest social and economic value for our country.",
    "1978'den bu yana ülkemizde ve faaliyet gösterdiğimiz alanlarda edindiğimiz iş tecrübesinin doğruladığı ilkelerle oluşturduğumuz sağlam yapıyı, geleneklere bağlı, aynı zamanda yenilik ve gelişmelere açık olarak gelecek kuşaklara taşımak; toplumdan ve çalışanlarımızdan aldığımız güçle en iyi şekilde mal ve hizmet üretmektir.": "It is to carry the solid structure we have built on principles validated by our business experience in our country and fields of activity since 1978 to future generations, remaining faithful to tradition while open to innovation and development; and to produce goods and services in the best way with the strength we draw from society and our employees.",
    "Şirketimizin çalışanları, müşterileri ve içinde yer aldığı halkın gözündeki algısını; her zaman kalite ve güven üzerine kurarak tüm çalışma ve süreçlerimizi buna göre inşa ederiz. Uzun vadeli stratejilerimizin odağındaki kalite ve güven hedefinden sapmadan kurumsal itibarımızı koruruz.": "We build all our work and processes on quality and trust, which shape how our company is perceived by employees, customers and the public. We protect our corporate reputation without deviating from the quality and trust goals at the centre of our long-term strategies.",
    "Şirketimiz, çalışanlarımız ve iş ortaklarımız arasında güçlü bir dayanışma kültürü oluşturarak, birlikte büyümeyi ve her zorlukta birbirimize destek olmayı temel ilke olarak benimseriz. Adil ve şeffaf iş süreçlerimiz ile birlikte başarmaya inanırız.": "Our company adopts growing together and supporting one another in every challenge as a core principle by fostering a strong culture of solidarity among employees and business partners. We believe in achieving together through fair and transparent business processes.",
    "Sürekli gelişimi odağa alan şirket kültürümüz ile geleceğimizi daha da güçlendirmeyi amaçlarız. Şirketin yenilikçi kültürünü beslemek ve çalışanların yaratıcılıklarını destekleyerek farklı bakış açıları ve çözümler geliştirmelerine olanak sağlarız.": "With our company culture focused on continuous improvement, we aim to strengthen our future. We nurture an innovative culture and support employees' creativity, enabling them to develop different perspectives and solutions.",
    "Şirket içerisindeki her bir çalışanın düşüncesinin kıymetli olduğuna inanır, karar alma süreçlerimize herkesin eşit şekilde katılabilmesini önemseriz. Fırsat eşitliği ve iş birliğini öncelik alarak, çalışanların farklı bakış açılarına ve bireysel farklılıklarına saygı duyan bir kültür oluştururuz.": "We believe every employee's opinion is valuable and value equal participation in our decision-making processes. Prioritising equal opportunity and collaboration, we build a culture that respects different perspectives and individual differences.",
    "Her çalışanın farklılıklarına saygı duyarak eşit fırsatlar sunar, eşit ölçüde davranarak potansiyelini en üst düzeye çıkarabileceği bir ortam yaratmayı hedefleriz.": "We respect each employee's differences, offer equal opportunities, and aim to create an environment where everyone can reach their full potential through fair treatment.",
    "Şirket içi ve dışı tüm iş süreçlerimizde, çevrenin korunması, yaşam kalitesinin artırılması ve sosyal sorumluluk bilinciyle projelere odaklanmaktır. Sürdürülebilir bir bakış açısıyla, finansal istikrar, yerel kalkınma ve ülke ekonomisine katkı sağlamaktır. Bu değer, geleceğe yapılan yatırımlarla hem topluma hem de çevreye katkı sunmayı amaçlar.": "In all internal and external business processes, we focus on environmental protection, improving quality of life, and projects driven by social responsibility. With a sustainable outlook, we contribute to financial stability, local development and the national economy. This value aims to benefit both society and the environment through investments in the future.",
    "Etik, en basit anlamıyla; insan ilişkilerinde genel geçerliliğe sahip ve evrensel olarak kabul görmüş değer yargılarını inceler. İş etiği ise, iş dünyasındaki davranışlara rehberlik etmek üzere geliştirilen ilkeler bütünüdür.": "Ethics, in its simplest sense, examines value judgments of general validity and universally accepted in human relations. Business ethics is the set of principles developed to guide behaviour in the business world.",
    "AKKA GROUP, faaliyet gösterdiği tüm sektörlerde yasal düzenlemelere, ulusal ve uluslararası standartlara tam uyum göstermeyi esas alır. Şeffaflık, hesap verebilirlik ve dürüstlük ilkeleri doğrultusunda hareket eder; paydaşlarımızla olan ilişkilerimizde güvene dayalı, uzun vadeli iş birlikleri kurmayı hedefleriz.": "AKKA GROUP is committed to full compliance with legal regulations and national and international standards in all sectors in which it operates. It acts in line with transparency, accountability and integrity, aiming to build trust-based, long-term partnerships with stakeholders.",
    "Çalışanlarımızın, iş ortaklarımızın ve temsilcilerimizin; çıkar çatışmasından kaçınması, gizlilik yükümlülüklerine uyması, rüşvet ve yolsuzlukla mücadele etmesi ve adil rekabet koşullarına saygı göstermesi beklenir. AKKA GROUP, ayrımcılığa, tacize ve her türlü etik dışı davranışa karşı sıfır tolerans ilkesini benimser.": "Employees, business partners and representatives are expected to avoid conflicts of interest, comply with confidentiality obligations, combat bribery and corruption, and respect fair competition. AKKA GROUP adopts a zero-tolerance policy towards discrimination, harassment and all unethical behaviour.",
    "Grubumuz, operasyonel, finansal ve itibar risklerini proaktif biçimde yönetmek için iç kontrol mekanizmaları oluşturur. Karar alma süreçlerinde veriye dayalı yaklaşımı destekler; sürdürülebilir büyüme hedefleriyle uyumlu risk yönetimi politikalarını düzenli olarak gözden geçirir.": "Our group establishes internal control mechanisms to proactively manage operational, financial and reputational risks. It supports data-driven decision-making and regularly reviews risk management policies aligned with sustainable growth objectives.",
    "AKKA Group ve iştirakleri (bu metinde birlikte \"AKKA GROUP\" olarak ifade edilecektir) için hazırlanan bu Yönetişim Kuralları; tüm iş ilişkilerimiz ve işlemlerimize temel teşkil eden düşünce ve davranışlarımız ile bu konularda yerleşmiş standartlarımızdan oluşur. Bu kurallar aynı zamanda tüm faaliyet alanlarında uyulması gereken risk yönetimi, çalışma ilkeleri, etik davranış esasları ve iç kontrolleri belirleyen politikaları açıklamaktadır. Politikalar ve Uygulama Esasları ile birlikte bu doküman, Yönetişim Kuralları'nı oluşturur ve herkesin çalışma şeklini belirleme açısından çok önemlidir.": "These Governance Rules prepared for AKKA Group and its affiliates (together referred to as \"AKKA GROUP\" in this text) consist of our thoughts and behaviours that form the basis of all our business relationships and transactions, and the established standards in these matters. These rules also explain policies defining risk management, working principles, ethical conduct and internal controls that must be complied with in all areas of activity. Together with Policies and Implementation Principles, this document forms the Governance Rules and is essential in determining how everyone works.",
    "AKKA GROUP'u, bunlar adına hareket eden üçüncü kişileri ve çalışanlarını kapsayan, ortak çalışma prensiplerimiz ve ilkelerimizi oluşturan bu Yönetişim Kuralları (\"AKKA Etik Kodu\") tüm faaliyetler ile iş ve işlemlerimizde çalışanlara yol gösterici niteliktedir.": "These Governance Rules (\"AKKA Code of Ethics\"), which set out our shared working principles and cover AKKA GROUP, third parties acting on its behalf and employees, serve as a guide for employees in all activities and business transactions.",
    "Bu Yönetişim Kuralları, AKKA GROUP bünyesindeki tüm çalışanlar ve grup adına hareket eden tüm kişiler için bağlayıcıdır. Kurallara aykırı durumların bildirilmesi teşvik edilir; bildirimler gizlilik ilkesi çerçevesinde değerlendirilir. AKKA GROUP, etik kültürünü güçlendirmek amacıyla bu dokümanı düzenli aralıklarla günceller.": "These Governance Rules are binding for all employees within AKKA GROUP and all persons acting on behalf of the group. Reporting violations is encouraged; reports are assessed under the principle of confidentiality. AKKA GROUP updates this document periodically to strengthen its ethical culture.",
    "Kişisel Verilerin Korunması": "Personal Data Protection",
    "Kişisel Verilerin Korunması | AKKA GROUP": "Personal Data Protection | AKKA GROUP",
    "KVKK Aydınlatma Metni | AKKA GROUP": "KVKK Disclosure Text | AKKA GROUP",
    "AKKA Hotels KVKK aydınlatma metni — kişisel verilerin işlenmesi ve ilgili kişi hakları.": "AKKA Hotels KVKK disclosure text on personal data processing and data subject rights.",
    "Kişisel Verilerin İşlenmesine İlişkin Aydınlatma Metni": "Disclosure Text on Processing of Personal Data",
    "Kişisel Veri ve Özel Nitelikli Kişisel Veri": "Personal Data and Special Categories of Personal Data",
    "Yasal Düzenlemenin Amacı": "Purpose of the Legal Regulation",
    "Kişisel Verilerinizin Hangi Amaçla İşleneceği, Kimlere ve Hangi Amaçla Aktarılacağı": "Purposes of Processing and Transfer of Your Personal Data",
    "Kişisel Verilerin Kanunlar Gereği Açık Rıza Olmaksızın İşlenebileceği Durumlar": "Processing Without Explicit Consent Under the Law",
    "Kişisel Verilerin Saklanma Süresi": "Retention Period of Personal Data",
    "Kişisel Veri Sahibinin Hakları": "Rights of the Data Subject",
    "AKKA Group kişisel verilerin korunması ve KVKK aydınlatma metni.": "AKKA Group personal data protection and KVKK disclosure text.",
    "Veri Sorumlusu": "Data Controller",
    "İşlenen Kişisel Veriler": "Personal Data Processed",
    "Kişisel Verilerin İşlenme Amaçları": "Purposes of Processing Personal Data",
    "Kişisel Verilerin Aktarılması": "Transfer of Personal Data",
    "Kişisel Veri Toplamanın Yöntemi ve Hukuki Sebebi": "Method and Legal Basis for Collecting Personal Data",
    "KVKK Kapsamındaki Haklarınız": "Your Rights Under KVKK",
    "Başvuru Yöntemi": "How to Apply",
    "Veri Güvenliği": "Data Security",
    "AKKA Group ve iştirakleri (birlikte \"AKKA GROUP\" olarak anılacaktır) olarak, 6698 sayılı Kişisel Verilerin Korunması Kanunu (\"KVKK\") kapsamında veri sorumlusu sıfatıyla kişisel verilerinizi hukuka ve dürüstlük kurallarına uygun, doğru ve gerektiğinde güncel biçimde; belirli, açık ve meşru amaçlar için; amaçla bağlantılı, sınırlı ve ölçülü olarak işlemekteyiz.": "As AKKA Group and its affiliates (together referred to as \"AKKA GROUP\"), we process your personal data as data controller under Law No. 6698 on the Protection of Personal Data (\"KVKK\") in accordance with law and honesty, accurately and where necessary up to date; for specific, explicit and legitimate purposes; in a manner that is relevant, limited and proportionate to those purposes.",
    "KVKK uyarınca kişisel verileriniz; AKKA GROUP tarafından aşağıda açıklanan kapsamda işlenebilecektir. Veri sorumlusu iletişim bilgileri: Şilli Meydanı Güneş Sok. 4/4, Ankara — info@akkagroup.com": "Under KVKK, your personal data may be processed by AKKA GROUP within the scope described below. Data controller contact details: Şilli Meydanı Güneş Sok. 4/4, Ankara — info@akkagroup.com",
    "AKKA GROUP tarafından; müşteri, ziyaretçi, çalışan adayı, çalışan, iş ortağı ve tedarikçi ilişkileri kapsamında kimlik, iletişim, müşteri işlem, fiziksel mekan güvenliği, finans, mesleki deneyim, görsel ve işitsel kayıtlar, hukuki işlem, pazarlama ve benzeri kategorilerde kişisel veriler işlenebilmektedir.": "AKKA GROUP may process personal data in categories including identity, contact, customer transaction, physical space security, financial, professional experience, visual and audio records, legal proceedings, marketing and similar categories within customer, visitor, job applicant, employee, business partner and supplier relationships.",
    "Kişisel verileriniz; ürün ve hizmetlerimizin sunulması, sözleşmelerin kurulması ve ifası, müşteri ilişkilerinin yönetimi, talep ve şikayetlerin değerlendirilmesi, otel ve tesis operasyonlarının yürütülmesi, insan kaynakları süreçlerinin yönetimi, yasal yükümlülüklerin yerine getirilmesi, bilgi güvenliği süreçlerinin yürütülmesi, kurumsal iletişim faaliyetlerinin planlanması ve icrası ile meşru menfaatlerimizin korunması amaçlarıyla işlenmektedir.": "Your personal data is processed for providing our products and services, establishing and performing contracts, managing customer relations, evaluating requests and complaints, operating hotels and facilities, managing human resources processes, fulfilling legal obligations, conducting information security processes, planning and executing corporate communication activities, and protecting our legitimate interests.",
    "Kişisel verileriniz; KVKK'nın 8. ve 9. maddelerinde belirtilen şartlar çerçevesinde, iş ortaklarımıza, tedarikçilerimize, grup şirketlerimize, yetkili kamu kurum ve kuruluşlarına ve özel hukuk kişilerine aktarılabilecektir. Yurt dışına aktarım söz konusu olduğunda, KVKK'da öngörülen güvenceler sağlanarak hareket edilir.": "Your personal data may be transferred to our business partners, suppliers, group companies, authorised public institutions and private law persons within the conditions set out in Articles 8 and 9 of KVKK. Where transfer abroad is involved, action is taken with the safeguards provided for in KVKK.",
    "Kişisel verileriniz; web sitemiz, iletişim formları, sözleşmeler, e-posta, telefon, otel ve tesis giriş kayıtları, işe alım süreçleri, yazılı formlar ve benzeri kanallar aracılığıyla otomatik veya otomatik olmayan yollarla toplanmaktadır. Verileriniz; kanunlarda açıkça öngörülmesi, sözleşmenin kurulması veya ifası, hukuki yükümlülüğün yerine getirilmesi, bir hakkın tesisi veya korunması ile meşru menfaatlerimiz için zorunlu olması hallerinde KVKK'nın 5. ve 6. maddelerine uygun olarak işlenmektedir.": "Your personal data is collected through automatic or non-automatic means via our website, contact forms, contracts, email, telephone, hotel and facility entry records, recruitment processes, written forms and similar channels. Your data is processed in accordance with Articles 5 and 6 of KVKK where explicitly provided for by law, necessary for contract establishment or performance, required for legal obligation, necessary for establishment or protection of a right, or mandatory for our legitimate interests.",
    "KVKK'nın 11. maddesi uyarınca; kişisel verilerinizin işlenip işlenmediğini öğrenme, işlenmişse buna ilişkin bilgi talep etme, işlenme amacını ve amacına uygun kullanılıp kullanılmadığını öğrenme, yurt içinde veya yurt dışında aktarıldığı üçüncü kişileri bilme, eksik veya yanlış işlenmişse düzeltilmesini isteme, KVKK'da öngörülen şartlar çerçevesinde silinmesini veya yok edilmesini isteme, bu işlemlerin aktarıldığı üçüncü kişilere bildirilmesini isteme, münhasıran otomatik sistemler vasıtasıyla analiz edilmesi suretiyle aleyhinize bir sonucun ortaya çıkmasına itiraz etme ve kanuna aykırı işlenmesi sebebiyle zarara uğramanız hâlinde zararın giderilmesini talep etme haklarına sahipsiniz.": "Under Article 11 of KVKK, you have the right to learn whether your personal data is processed, to request information if processed, to learn the purpose of processing and whether it is used accordingly, to know third parties to whom it is transferred domestically or abroad, to request correction if incomplete or inaccurate, to request deletion or destruction within the conditions set out in KVKK, to request notification of these actions to third parties, to object to a result against you arising solely from automated analysis, and to claim compensation if you suffer damage due to unlawful processing.",
    "KVKK kapsamındaki taleplerinizi; kimliğinizi doğrulayacak bilgi ve belgelerle birlikte info@akkagroup.com adresine e-posta göndererek veya Şilli Meydanı Güneş Sok. 4/4, Ankara adresine yazılı olarak iletebilirsiniz. Başvurularınız, niteliğine göre en geç otuz gün içinde ücretsiz olarak sonuçlandırılır; işlemin ayrıca bir maliyet gerektirmesi hâlinde Kişisel Verileri Koruma Kurulu tarafından belirlenen tarifedeki ücret alınabilir.": "You may submit your requests under KVKK by email to info@akkagroup.com or in writing to Şilli Meydanı Güneş Sok. 4/4, Ankara, together with information and documents verifying your identity. Your applications will be concluded free of charge within thirty days at the latest depending on their nature; if the process requires additional cost, the fee in the tariff determined by the Personal Data Protection Authority may be charged.",
    "AKKA GROUP; kişisel verilerin hukuka aykırı olarak işlenmesini ve erişilmesini önlemek, verilerin muhafazasını sağlamak amacıyla uygun güvenlik düzeyini temin etmeye yönelik gerekli teknik ve idari tedbirleri almaktadır. Bu politika, yasal düzenlemeler ve grup uygulamaları doğrultusunda güncellenebilir.": "AKKA GROUP takes the necessary technical and administrative measures to ensure an appropriate level of security to prevent unlawful processing of and access to personal data and to ensure their retention. This policy may be updated in line with legal regulations and group practices.",
    "Bilgi Güvenliği Politikası": "Information Security Policy",
    "Bilgi Güvenliği Politikası | AKKA GROUP": "Information Security Policy | AKKA GROUP",
    "AKKA Group bilgi güvenliği politikası ve taahhütleri.": "AKKA Group information security policy and commitments.",
    "AKKA Group Bilgi Güvenliği Yönetim Sistemi standardı doğrultusunda;": "In line with the AKKA Group Information Security Management System standard;",
    "taahhüt eder.": "commits to the following.",
    "Çalışanların, tedarikçilerin ve müşterilerin bilgi varlıklarına güvenli bir şekilde erişimini sağlamayı,": "Ensuring secure access to information assets for employees, suppliers and customers,",
    "Bilginin gizliliğini, bütünlüğünü ve erişilebilirliğini korumayı,": "Protecting the confidentiality, integrity and availability of information,",
    "Çalışanların, tedarikçilerin ve müşterilerin bilgi varlıkları üzerinde oluşabilecek riskleri değerlendirmeyi ve yönetmeyi,": "Assessing and managing risks that may arise regarding information assets of employees, suppliers and customers,",
    "Grubun güvenilirliğini ve marka imajını korumayı,": "Protecting the reliability and brand image of the Group,",
    "Bilgi güvenliği ihlali durumunda gerekli görülen yaptırımları uygulamayı,": "Applying sanctions deemed necessary in the event of an information security breach,",
    "Tabi olduğu ulusal, uluslararası düzenlemelerden, ilgili mevzuat ve standart gereklerini yerine getirmekten, anlaşmalardan doğan yükümlülüklerini karşılamaktan, iç ve dış paydaşlara yönelik kurumsal sorumluluklardan kaynaklanan bilgi güvenliği gereksinimlerini sağlamayı,": "Meeting information security requirements arising from national and international regulations, applicable legislation and standards, contractual obligations, and corporate responsibilities towards internal and external stakeholders,",
    "İş ve hizmet sürekliliğine bilgi güvenliği tehditlerinin etkisini azaltmayı, işin sürekliliği ve sürdürülebilirliğini sağlamayı,": "Reducing the impact of information security threats on business and service continuity, and ensuring business continuity and sustainability,",
    "Bilgi güvenliği farkındalığını arttırmak amacıyla yetkinlikleri geliştirecek eğitimleri sağlamayı,": "Providing training to develop competencies in order to increase information security awareness,",
    "İş Sürekliliği Politikası": "Business Continuity Policy",
    "İş Sürekliliği Politikası | AKKA GROUP": "Business Continuity Policy | AKKA GROUP",
    "AKKA Group iş sürekliliği yönetim politikası — ISO 22301.": "AKKA Group business continuity management policy — ISO 22301.",
    "ISO 22301 İş Sürekliliği Yönetimi Standardında belirtilen uygulama ilkeleri, kanun ve mevzuat yükümlülüklerini kapsamında yürütülür. İş Sürekliliği Yönetim Politikasının temel amacı, herhangi bir kesinti anında iş etki analizi ile tespit edilmiş kritik süreçleri ve varlıkları önceden belirlenmiş minimum sürelerde işlevsel hale getirmek için iş sürekliliği planının doğru zamanda ve hatasız bir şekilde yürürlüğe konulmasıdır.": "It is implemented within the scope of application principles set out in ISO 22301 Business Continuity Management Standard and legal and regulatory obligations. The primary purpose of the Business Continuity Management Policy is to activate the business continuity plan at the right time and without error to restore critical processes and assets identified through business impact analysis to operational status within predetermined minimum timeframes in the event of any disruption.",
    "Planlı ve etkin bir iş sürekliliği yönetim sistemi kurmak, kurulan bu sistemi işletmek, sürekli iyileştirme anlayışıyla gözden geçirmek ve sürdürmek,": "Establishing a planned and effective business continuity management system, operating it, reviewing it with a continuous improvement approach and maintaining it,",
    "İştiraklerimizin teknolojik altyapısının sürekliliğinin sağlanması,": "Ensuring the continuity of our affiliates' technological infrastructure,",
    "Kurum içinde proaktif risk analizi temelli düşünce yaklaşımı benimsemek ve uygulamak,": "Adopting and implementing a proactive risk analysis-based mindset within the organisation,",
    "Ülke mevzuatı ile ulusal ve uluslararası standartları takip ederek, iş sürekliliğinin sağlanması ile ilgili düzenleme koşullarını karşılamak,": "Meeting regulatory conditions related to ensuring business continuity by following national legislation and national and international standards,",
    "Beklenmeyen durum öncesinde ve süresince etkin müdahale amacı ile planlı eğitim ve tatbikatlar yapılması,": "Conducting planned training and drills before and during unexpected situations for effective intervention,",
    "Mevcut ve gelecekteki olası tehditleri belirlemek ve bunları doğru yönetmek amacı ile iş etki analizleri oluşturmak; bu sayede belirlenmiş tehditlerin risklerini fırsata çevirmek ya da olumsuz etkilerini minimize etmek,": "Creating business impact analyses to identify and manage current and future potential threats; thereby turning identified threat risks into opportunities or minimising their negative effects,",
    "Acil durumlarda, olası kayıpların boyutlarını en hızlı ve doğru şekilde değerlendirmek ve gerekli aksiyonların hızlıca alınmasını sağlamak,": "In emergencies, assessing the scale of potential losses as quickly and accurately as possible and ensuring necessary actions are taken promptly,",
    "İş sürekliliği sistemi dahilinde iç ve dış iletişim sistemini yönetmek ve güncelliğini sağlamak,": "Managing internal and external communication systems within the business continuity system and keeping them up to date,",
    "Planın uygulanması için ihtiyaç duyulan iç ve dış kaynakları tedarik etmek, güncelliğini ve sürekliliğini sağlamak.": "Procuring internal and external resources required for plan implementation, and ensuring their currency and continuity.",
    "Başlıca iş sürekliliği politikası unsurlarımızdır.": "These are the main elements of our business continuity policy.",
    "AKKA Group Hakkında": "About AKKA Group",
    "AKKA Group faaliyetlerine kuruluşu 1978 yılına dayanan AKKA İnşaat Şirketi ile başlamıştır. Bugün faaliyetlerini AKKA Group çatısı altında toplayarak, inşaat, turizm, gıda ve perakende sektöründe sahip olduğu şirketleri ile Ankara merkez olmak üzere İstanbul ve Antalya'da verdiği hizmetlerle büyümeye devam etmektedir.": "AKKA Group began its activities with AKKA Construction Company, founded in 1978. Today, it continues to grow under the AKKA Group umbrella, serving from Ankara as headquarters and from Istanbul and Antalya through its companies in construction, tourism, food and retail.",
    "AKKA Group turizm sektöründeki faaliyetlerini, turizm cenneti Antalya'nın kalbi Kemer'de 5 yıldızlı otelleri AKKA Antedon ve AKKA Alinda ile birlikte 4 yıldızlı oteli AKKA Claros ile sürdürmektedir. AKKA Antedon Hotel içerisinde 2011 yılında kurulan, VIP hizmet sunduğu villa konsepti AKKA Residence ile AKKA HOTELS, tatil keyfini maksimuma çıkaran benzersiz olanakları ve kusursuz hizmet anlayışı ile tüm konuklarına unutulmaz tatil anıları yaşatmaktadır.": "AKKA Group continues its tourism activities through the 5-star AKKA Antedon and AKKA Alinda hotels and the 4-star AKKA Claros in Kemer, the heart of Antalya. With the villa-concept AKKA Residence established in AKKA Antedon Hotel in 2011, AKKA HOTELS creates unforgettable holiday memories with unique amenities and flawless service.",
    "AKKA Group olarak her geçen gün tesislerimizde yenilikler yapıyor; misafirlerimizin ve çalışanlarımızın önceliklerini hedefliyor, hizmet odağımızın rotasını kusursuz memnuniyete çeviriyoruz. Sadık misafirlerimizin ve dürüst çalışanlarımızın destekleriyle giderek büyüyen, ivme kazanan güçlü bir aile olarak bu sektörde uzun vadeli hizmet vermeye devam edeceğiz.": "As AKKA Group, we innovate in our facilities every day, prioritise our guests and employees, and steer our service focus towards flawless satisfaction. With the support of our loyal guests and honest employees, we will continue to provide long-term service in this sector as a strong, growing family gaining momentum.",
    "Turizm ve otelcilik faaliyetlerimiz hakkında ayrıntılı bilgi için": "For detailed information about our tourism and hotel operations,",
    "turizm projelerimizi": "tourism projects",
    "Turizm ve otelcilik faaliyetlerimiz, hizmet politikamız ve tesislerimiz hakkında ayrıntılı bilgi için": "For detailed information about our tourism and hotel operations, service policy and facilities, visit our",
    "sayfamızı inceleyebilirsiniz.": "page.",
    "AKKA Hotels | AKKA GROUP": "AKKA Hotels | AKKA GROUP",
    "AKKA Hotels — Kemer otelleri, hizmet politikası ve misafir memnuniyeti.": "AKKA Hotels — Kemer hotels, service policy and guest satisfaction.",
    "AKKA Group turizm sektöründeki faaliyetlerini, Antalya'nın kalbi Kemer'de 5 yıldızlı AKKA Antedon ve AKKA Alinda otelleri ile 4 yıldızlı AKKA Claros oteli üzerinden sürdürmektedir. 2011 yılında AKKA Antedon bünyesinde kurulan villa konseptli AKKA Residence ile AKKA HOTELS, benzersiz olanakları ve kusursuz hizmet anlayışıyla konuklarına unutulmaz tatil deneyimleri sunar.": "AKKA Group continues its tourism activities through the 5-star AKKA Antedon and AKKA Alinda hotels and the 4-star AKKA Claros in Kemer, Antalya. With villa-concept AKKA Residence established within AKKA Antedon in 2011, AKKA HOTELS offers unforgettable holiday experiences with unique amenities and flawless service.",
    "AKKA Antedon Hotel": "AKKA Antedon Hotel",
    "2014 yılında \"En İyi Yönetilen Aile Oteli\" ödülüne layık görülen AKKA Antedon Hotel'in sihri; denizin doğa ile uyum içinde dans etmesinden gelir. Sizlere huzurlu ve dinlendirici bir ortam sunan AKKA Antedon, beş yıldızlı bir aile otelidir. Ormanla çevrili Beldibi Dağları'nın yamacında, size botanik bir tur sağlayacak dinlendirici bir bahçeye sahip olan tesis, çocuklu ailelerin tatillerini daha yaşanabilir kılmak ve onlara konfor ile kolaylık sunmak üzere tasarlanmıştır.": "The magic of AKKA Antedon Hotel, awarded Best Managed Family Hotel in 2014, comes from the sea dancing in harmony with nature. Offering a peaceful and relaxing environment, AKKA Antedon is a five-star family hotel on the slopes of the forest-covered Beldibi Mountains, with a relaxing garden offering a botanical tour, designed to make holidays more liveable for families with children.",
    "AKKA Antedon Hotel, aile oteli olmasının yanı sıra bir kongre otelidir. Modern kongre salonları ile toplantı organizasyonlarınız için uygunluk ve konforu bir arada barındırır; çeşitli gelenekleri içinde barındıran konsept düğün organizasyonları ile de farklı seçenekler sunar.": "AKKA Antedon Hotel is also a congress hotel as well as a family hotel. It combines suitability and comfort for meeting organisations with modern congress halls, and offers different options with concept wedding organisations embracing various traditions.",
    "Hizmet Anlayışımız": "Our Service Approach",
    "AKKA Group olarak her geçen gün tesislerimizde yenilikler yapıyor; misafirlerimizin ve çalışanlarımızın önceliklerini hedefliyor, hizmet odağımızın rotasını kusursuz memnuniyete çeviriyoruz. Sadık misafirlerimizin ve dürüst çalışanlarımızın destekleriyle giderek büyüyen, ivme kazanan güçlü bir aile olarak turizm sektöründe uzun vadeli hizmet vermeye devam edeceğiz.": "As AKKA Group, we innovate in our facilities every day and will continue long-term service in tourism as a strong, growing family.",
    "Otel Hizmet Politikamız": "Hotel Service Policy",
    "AKKA HOTELS çalışanları olarak biz; birbirimize, müşterilerimize, tedarikçilerimize ve toplumumuza, hepimiz bu işletmede sürekli bir şekilde istihdam güvencesini arttırmak için, işletmemizdeki Kalite Kontrol, Gıda Güvenliği ve Müşteri Memnuniyeti Yönetim Sistemleri'nin prensiplerinden yararlanarak, bütün pazarlarda başarılı bir şekilde rekabet edeceğimizi taahhüt ederiz.": "As AKKA HOTELS employees, we commit to competing successfully in all markets by leveraging the principles of Quality Control, Food Safety and Customer Satisfaction Management Systems to increase employment security for all of us in this business, towards each other, our customers, suppliers and society.",
    "Bu söz bizim için; Turizm Sektörü'nde en kaliteli hizmetlerin ve ürünlerin üretilmesinin ötesine geçer:": "For us, this commitment goes beyond producing the highest quality services and products in the tourism sector:",
    "Faaliyet Alanları": "Business Areas",
    "Detaylı kurumsal bilgi için": "For detailed corporate information, visit our",
    "sayfalarımıza göz atabilirsiniz.": "pages.",
    "Kullanıcı Sözleşmesi": "User Agreement",
    "Kullanıcı Sözleşmesi | AKKA GROUP": "User Agreement | AKKA GROUP",
    "AKKA Group web sitesi kullanıcı sözleşmesi ve kullanım koşulları.": "AKKA Group website user agreement and terms of use.",
    "Web Sitesi Kullanım Koşulları": "Website Terms of Use",
    "1. Ticari Markalar, Fikri Mülkiyet, Telif Hakları": "1. Trademarks, Intellectual Property, Copyright",
    "2. Kullanım Koşullarının Değiştirilmesi": "2. Changes to Terms of Use",
    "3. Kullanıcı Bilgileri Hakkında": "3. User Information",
    "4. Üçüncü Parti Sitelere Verilen Bağlantılara (Linklere) Dair": "4. Third-Party Links",
    "5. Hak ve Sorumluluklar": "5. Rights and Responsibilities",
    "Siteye erişiminizden veya siteyi kullanımınızdan önce lütfen bu sözleşmeyi dikkatle okuyunuz. Siteye erişmekle veya siteyi kullanmakla, aşağıda belirtilen şartlar ve hükümlerle bağlı olmayı kabul etmektesiniz. Eğer bu şartlar ve hükümlerle bağlı olmak istemezseniz, siteye erişmeyebilir veya siteyi kullanmayabilirsiniz; böyle bir kullanıma başladıysanız kullanımı derhal durdurmalısınız.": "Please read this agreement carefully before accessing or using the site. By accessing or using the site, you agree to be bound by the terms and conditions set out below. If you do not wish to be bound by these terms, you may not access or use the site; if you have already started such use, you must stop immediately.",
    "AKKA Group bu sözleşmede her zaman değişiklik yapabilir ve bu değişiklikler, değiştirilmiş sözleşmenin siteye konulmasıyla derhal yürürlük kazanır. Siz, bu değişikliklerden haberdar olmak amacıyla periyodik olarak sözleşmeyi gözden geçirmeyi kabul etmektesiniz; siteye devam eden erişiminiz veya siteyi kullanımınız, değiştirilmiş sözleşmeyi kesin olarak kabul ettiğiniz anlamına gelir.": "AKKA Group may amend this agreement at any time, and such amendments take effect immediately upon publication on the site. You agree to review the agreement periodically to stay informed of changes; continued access or use of the site constitutes definitive acceptance of the amended agreement.",
    "AKKA Group web sitesinin tüm hakları AKKA Group'a aittir. Bu web sayfalarında yayımlanan içerikler (ürünler, logolar, yazılım, resimler ve grafikler, ticari markalar, bilgiler, raporlar vb.) ulusal ve uluslararası kanunlar ile uluslararası sözleşmelerle korunmaktadır.": "All rights to the AKKA Group website belong to AKKA Group. Content published on these pages (products, logos, software, images and graphics, trademarks, information, reports, etc.) is protected by national and international laws and treaties.",
    "Web sitesinin tüm kullanım ve içerik hakları saklıdır. Sitenin tüm hakları sahibi olan AKKA Group'a aittir. İzinsiz kullanımı kanunlarla yasaklanmıştır.": "All usage and content rights of the website are reserved. All rights belong to AKKA Group. Unauthorised use is prohibited by law.",
    "Gizlilik Politikası": "Privacy Policy",
    "Gizlilik Politikası | AKKA GROUP": "Privacy Policy | AKKA GROUP",
    "AKKA Group gizlilik politikası ve kişisel verilerin korunması.": "AKKA Group privacy policy and personal data protection.",
    "Bilgilerin Kullanılması ve Korunması": "Use and Protection of Information",
    "Üçüncü Parti Sitelere Bağlantılar": "Third-Party Links",
    "Gizlilik Sözleşmesi": "Confidentiality Agreement",
    "AKKA Hotels Bilgi Güvenliği Yönetim Sistemi (BGYS) Politikası": "AKKA Hotels Information Security Management System (ISMS) Policy",
    "Bu web sitesini ziyaret etmeniz ve bu site vasıtasıyla sunduğumuz hizmetlerden yararlanmanız sırasında size ve talep ettiğiniz hizmetlere ilişkin olarak elde ettiğimiz bilgilerin ne şekilde kullanılacağı ve korunacağı işbu Gizlilik Politikasında belirtilen şartlara tabidir. Bu web sitesini ziyaret etmekle ve bu site vasıtasıyla sunduğumuz hizmetlerden yararlanmayı talep etmekle işbu Gizlilik Politikasında belirtilen şartları kabul etmektesiniz.": "The use and protection of information we obtain about you and the services you request when you visit this website and use the services offered through it are subject to the terms set out in this Privacy Policy. By visiting this website and requesting to use our services, you accept the terms of this Privacy Policy.",
    "Gizlilik politikasıyla ilgili sorularınız için aşağıdaki iletişim bilgilerini kullanarak bize ulaşabilirsiniz.": "For questions about the privacy policy, you can contact us using the details below.",
    "Madde 1 — Sözleşmenin Konusu ve Taraflar": "Article 1 — Subject and Parties",
    "Madde 10 — Uygulanacak Hukuk ve Yetkili Mahkeme": "Article 10 — Applicable Law and Jurisdiction"
  };

  const enToTr = {};
  Object.keys(trToEn).forEach((tr) => {
    enToTr[trToEn[tr]] = tr;
  });
})();
