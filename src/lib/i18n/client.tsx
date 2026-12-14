"use client";
import { createContext, useContext } from "react";
import type { Locale } from "../config";
import { DICTS, type Dict } from "./index";

const Ctx = createContext<{ locale: Locale; t: Dict }>({ locale: "ka", t: DICTS.ka });

export function I18nProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  return <Ctx.Provider value={{ locale, t: DICTS[locale] }}>{children}</Ctx.Provider>;
}

export function useI18n() {
  return useContext(Ctx);
}
