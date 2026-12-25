import { useEffect } from "react";
import { useLocation } from "react-router-dom";

const SITE = "https://gsetup.ru";

const ROUTE_SEO: Record<string, { title: string; description: string }> = {
  "/": {
    title: "GSETUP — игровые пространства под ключ | СПб и ЛО",
    description:
      "GSETUP проектирует и создаёт игровые комнаты, рабочие места и технологичные интерьеры под ключ в Санкт-Петербурге и Ленинградской области: дизайн, ремонт, электрика, Govee, Smart Home и настройка.",
  },
  "/catalog": {
    title: "Каталог оборудования GSETUP — Govee, подсветка, Smart Home",
    description:
      "Каталог оборудования для Gaming Setup: Govee, LED-подсветка, TV-зоны, Smart Home и комплектующие. Подбор оборудования под проект GSETUP.",
  },
  "/projects": {
    title: "Проекты GSETUP — игровые комнаты и технологичные интерьеры",
    description:
      "Проекты GSETUP: игровые комнаты, рабочие места, RGB-подсветка, TV-зоны и технологичные интерьеры. Смотрите решения и идеи для своего пространства.",
  },
  "/design": {
    title: "Проектирование игровых пространств — GSETUP",
    description:
      "Профессиональное проектирование игровых пространств: планировка, 3D-визуализация, рабочие чертежи, электрика, свет и спецификация оборудования.",
  },
  "/zones": {
    title: "Зоны подсветки GSETUP — Govee и единая система света",
    description:
      "Интерактивная схема зон подсветки GSETUP: игровой стол, мебель и полки, потолок, TV-зона, телевизор, пол и зона отдыха.",
  },
  "/privacy": {
    title: "Политика конфиденциальности — GSETUP",
    description: "Политика конфиденциальности и обработки персональных данных GSETUP.",
  },
  "/mounting": {
    title: "Монтаж Gaming Setup — GSETUP",
    description:
      "Профессиональный монтаж Gaming Setup: LED-подсветка, Govee, электрика, кабель-менеджмент, TV-зоны, Smart Home и настройка системы.",
  },
};

function setMeta(name: string, content: string) {
  let node = document.head.querySelector<HTMLMetaElement>(`meta[name="${name}"]`);
  if (!node) {
    node = document.createElement("meta");
    node.name = name;
    document.head.appendChild(node);
  }
  node.content = content;
}

function setProperty(property: string, content: string) {
  let node = document.head.querySelector<HTMLMetaElement>(`meta[property="${property}"]`);
  if (!node) {
    node = document.createElement("meta");
    node.setAttribute("property", property);
    document.head.appendChild(node);
  }
  node.content = content;
}

export default function SEO() {
  const location = useLocation();

  useEffect(() => {
    const pathname = location.pathname || "/";
    const seo = ROUTE_SEO[pathname] || ROUTE_SEO["/"];
    const isHome = pathname === "/";
    // У карточки товара свои title/description — их выставляет ProductPage.
    const isProductPage = pathname.startsWith("/catalog/");

    setMeta("robots", "index,follow,max-image-preview:large");
    if (!isProductPage) {
      document.title = seo.title;
      setMeta("description", seo.description);
      setProperty("og:title", seo.title);
      setProperty("og:description", seo.description);
      setProperty("og:type", "website");
      setProperty("og:site_name", "GSETUP");
      setProperty("og:locale", "ru_RU");
      setProperty("og:image", `${SITE}/images/hero.jpg`);
      setProperty("og:image:alt", "Игровое пространство GSETUP");
      setMeta("twitter:card", "summary_large_image");
      setMeta("twitter:title", seo.title);
      setMeta("twitter:description", seo.description);
      setMeta("twitter:image", `${SITE}/images/hero.jpg`);
    }

    // HashRouter is used by the current static deployment, so we only emit a
    // canonical URL for the real homepage. Other screens remain indexable via
    // their rendered content without claiming a server-side pathname exists.
    let canonical = document.head.querySelector<HTMLLinkElement>('link[data-gsetup-canonical="true"]');
    if (isHome) {
      if (!canonical) {
        canonical = document.createElement("link");
        canonical.dataset.gsetupCanonical = "true";
        canonical.rel = "canonical";
        document.head.appendChild(canonical);
      }
      canonical.href = SITE + "/";
    } else if (canonical) {
      canonical.remove();
    }

    const schemaId = "gsetup-structured-data";
    let schema = document.getElementById(schemaId) as HTMLScriptElement | null;
    if (!schema) {
      schema = document.createElement("script");
      schema.id = schemaId;
      schema.type = "application/ld+json";
      document.head.appendChild(schema);
    }
    schema.textContent = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "ProfessionalService",
      name: "GSETUP",
      url: SITE,
      logo: `${SITE}/favicon.svg`,
      image: `${SITE}/images/hero.jpg`,
      description: seo.description,
      areaServed: [
        { "@type": "City", name: "Санкт-Петербург" },
        { "@type": "AdministrativeArea", name: "Ленинградская область" },
      ],
      serviceType: [
        "Проектирование игровых пространств",
        "Создание Gaming Setup под ключ",
        "Монтаж LED-подсветки и Govee",
        "Настройка Smart Home",
        "Монтаж и настройка игровых зон",
      ],
    });
  }, [location.pathname]);

  return null;
}
