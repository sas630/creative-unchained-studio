import { useCallback } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type Wallet = { balance: number; isUnlimited: boolean };

export type Flame = {
  currentStreak: number;
  longestStreak: number;
  totalCheckins: number;
  lastCheckinDate: string | null;
};

export type TransactionRow = {
  id: string;
  amount: number;
  reason: string;
  balance_after: number | null;
  created_at: string;
};

type WalletRpc = { balance?: number; is_unlimited?: boolean } | null;

function parseWallet(raw: unknown): Wallet {
  const w = raw as WalletRpc;
  return { balance: w?.balance ?? 0, isUnlimited: w?.is_unlimited === true };
}

export function useEconomy() {
  const queryClient = useQueryClient();

  const wallet = useQuery({
    queryKey: ["wallet"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_wallet");
      if (error) throw error;
      return parseWallet((data as unknown[] | null)?.[0] ?? null);
    },
    staleTime: 30_000,
  });

  const invalidate = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: ["wallet"] });
    void queryClient.invalidateQueries({ queryKey: ["transactions"] });
    void queryClient.invalidateQueries({ queryKey: ["flame"] });
    void queryClient.invalidateQueries({ queryKey: ["expeditions"] });
    void queryClient.invalidateQueries({ queryKey: ["relics-owned"] });
  }, [queryClient]);

  return { wallet: wallet.data, isLoading: wallet.isLoading, isError: wallet.isError, invalidate };
}

export function useTransactions() {
  return useQuery({
    queryKey: ["transactions"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("wallet_transactions")
        .select("id,amount,reason,balance_after,created_at")
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return (data ?? []) as TransactionRow[];
    },
  });
}

export function useFlame() {
  return useQuery({
    queryKey: ["flame"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("daily_flame")
        .select("current_streak,longest_streak,total_checkins,last_checkin_date")
        .maybeSingle();
      if (error) throw error;
      if (!data) return null;
      return {
        currentStreak: data.current_streak,
        longestStreak: data.longest_streak,
        totalCheckins: data.total_checkins,
        lastCheckinDate: data.last_checkin_date,
      } satisfies Flame;
    },
  });
}

/** Data de hoje no fuso America/Sao_Paulo (mesma usada pelo servidor). */
export function saoPauloToday(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
}

export function hasClaimedToday(flame: Flame | null | undefined): boolean {
  return Boolean(flame?.lastCheckinDate && flame.lastCheckinDate === saoPauloToday());
}

export async function claimDailyCheckin(): Promise<{ reward: number; already: boolean; streak: number }> {
  const { data, error } = await supabase.rpc("claim_daily_checkin");
  if (error) throw error;
  const r = (data ?? {}) as { reward?: number; already?: boolean; streak?: number };
  return { reward: r.reward ?? 0, already: r.already === true, streak: r.streak ?? 0 };
}
