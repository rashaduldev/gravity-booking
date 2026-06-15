import "server-only";
import { cache } from "react";
import { DEFAULT_LOCALE, type Locale } from "./config";

export type DictionaryValue = string | number | boolean | null | DictionaryNode | DictionaryArray;
export interface DictionaryNode {
  [key: string]: DictionaryValue;
}
export type DictionaryArray = DictionaryValue[];

const NAMESPACES = [
  "common",
  "home",
  "tours",
  "about",
  "gallery",
  "blog",
  "contact",
  "rider",
] as const;

export type Namespace = (typeof NAMESPACES)[number];
export type Dictionary = Record<Namespace, DictionaryNode>;

type Loader = () => Promise<{ default: DictionaryNode }>;

const LOADERS: Record<Locale, Record<Namespace, Loader>> = {
  es: {
    common: () => import("./messages/es/common.json"),
    home: () => import("./messages/es/home.json"),
    tours: () => import("./messages/es/tours.json"),
    about: () => import("./messages/es/about.json"),
    gallery: () => import("./messages/es/gallery.json"),
    blog: () => import("./messages/es/blog.json"),
    contact: () => import("./messages/es/contact.json"),
    rider: () => import("./messages/es/rider.json"),
  },
  en: {
    common: () => import("./messages/en/common.json"),
    home: () => import("./messages/en/home.json"),
    tours: () => import("./messages/en/tours.json"),
    about: () => import("./messages/en/about.json"),
    gallery: () => import("./messages/en/gallery.json"),
    blog: () => import("./messages/en/blog.json"),
    contact: () => import("./messages/en/contact.json"),
    rider: () => import("./messages/en/rider.json"),
  },
  fr: {
    common: () => import("./messages/fr/common.json"),
    home: () => import("./messages/fr/home.json"),
    tours: () => import("./messages/fr/tours.json"),
    about: () => import("./messages/fr/about.json"),
    gallery: () => import("./messages/fr/gallery.json"),
    blog: () => import("./messages/fr/blog.json"),
    contact: () => import("./messages/fr/contact.json"),
    rider: () => import("./messages/fr/rider.json"),
  },
  de: {
    common: () => import("./messages/de/common.json"),
    home: () => import("./messages/de/home.json"),
    tours: () => import("./messages/de/tours.json"),
    about: () => import("./messages/de/about.json"),
    gallery: () => import("./messages/de/gallery.json"),
    blog: () => import("./messages/de/blog.json"),
    contact: () => import("./messages/de/contact.json"),
    rider: () => import("./messages/de/rider.json"),
  },
};

async function loadNamespace(locale: Locale, ns: Namespace): Promise<DictionaryNode> {
  const mod = await LOADERS[locale][ns]();
  return mod.default;
}

export const getDictionary = cache(async (locale: Locale): Promise<Dictionary> => {
  const entries = await Promise.all(
    NAMESPACES.map(async (ns) => {
      try {
        return [ns, await loadNamespace(locale, ns)] as const;
      } catch {
        if (locale !== DEFAULT_LOCALE) {
          const fallback = await loadNamespace(DEFAULT_LOCALE, ns);
          return [ns, fallback] as const;
        }
        return [ns, {} as DictionaryNode] as const;
      }
    }),
  );
  return Object.fromEntries(entries) as Dictionary;
});
