"use client";

import { useEffect } from "react";
import { useAxisStore } from "@/lib/store";
import { useThemeStore } from "@/lib/themeStore";
import { useClientStore } from "@/lib/clientStore";
import { useKrast7AgendaStore } from "@/lib/krast7AgendaStore";
import { usePathname } from "next/navigation";

export default function StoreInit() {
  const pathname = usePathname();
  const init = useAxisStore((s) => s.init);
  const initTheme = useThemeStore((s) => s.init);
  const initClients = useClientStore((s) => s.init);
  const initKrast7 = useKrast7AgendaStore((s) => s.init);
  useEffect(() => {
    init();
    initTheme();
  }, [init, initTheme]);
  useEffect(() => {
    if (pathname === "/login") return;
    initClients();
    initKrast7();
  }, [pathname, initClients, initKrast7]);
  return null;
}
