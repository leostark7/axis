"use client";

import { create } from "zustand";

export type Krast7Prioridade = "baixa" | "normal" | "alta" | "urgente";

export interface Krast7Prazo {
  id: string;
  origem: "tarefa" | "os" | "das";
  titulo: string;
  descricao: string | null;
  data: string; // yyyy-MM-dd
  hora: string | null; // HH:mm
  prioridade: Krast7Prioridade;
  empresaNome: string | null;
  cnpj: string | null;
}

export interface Krast7Pendencia {
  competencia: string; // yyyy-MM
  etapa: string;
  diasParado: number;
  empresaNome: string | null;
  cnpj: string | null;
}

interface Krast7AgendaState {
  prazos: Krast7Prazo[];
  pendencias: Krast7Pendencia[];
  loaded: boolean;
  available: boolean;
  init: () => void;
}

const REFRESH_MS = 5 * 60 * 1000;
let started = false;

async function load(set: (p: Partial<Krast7AgendaState>) => void) {
  try {
    const [agendaRes, pendRes] = await Promise.all([
      fetch("/api/krast7/agenda"),
      fetch("/api/krast7/pendencias"),
    ]);
    if (!agendaRes.ok) {
      set({ loaded: true, available: false });
      return;
    }
    const agenda = await agendaRes.json();
    const pend = pendRes.ok ? await pendRes.json() : { pendencias: [] };
    set({
      prazos: agenda.itens ?? [],
      pendencias: pend.pendencias ?? [],
      loaded: true,
      available: true,
    });
  } catch {
    set({ loaded: true, available: false });
  }
}

export const useKrast7AgendaStore = create<Krast7AgendaState>()((set) => ({
  prazos: [],
  pendencias: [],
  loaded: false,
  available: false,
  init: () => {
    if (started) return;
    started = true;
    load(set);
    setInterval(() => load(set), REFRESH_MS);
  },
}));

export const KRAST7_PRIORIDADE_LABEL: Record<Krast7Prioridade, string> = {
  baixa: "Baixa",
  normal: "Normal",
  alta: "Alta",
  urgente: "Urgente",
};
