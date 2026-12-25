import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Bell, Flame, Gift } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import {
  claimDailyCheckin,
  hasClaimedToday,
  useEconomy,
  useFlame,
} from "@/hooks/use-economy";

const MILESTONES = [7, 14, 30, 60, 100];
const WEEK_REWARD = 3;

function nextMilestone(streak: number): number {
  return MILESTONES.find((m) => m > streak) ?? 100;
}

/**
 * Sino do cabeçalho: abre o painel da Chama Diária. O indicador acende quando
 * o presente do dia ainda não foi resgatado (fuso America/Sao_Paulo).
 */
export function DailyFlameBell() {
  const [open, setOpen] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const queryClient = useQueryClient();
  const { wallet } = useEconomy();
  const flame = useFlame();

  const flameData = flame.data;
  const streak = flameData?.currentStreak ?? 0;
  const claimedToday = hasClaimedToday(flameData);
  const available = Boolean(flameData) && !claimedToday;
  const next = nextMilestone(streak);

  async function claim() {
    if (claiming || claimedToday) return;
    setClaiming(true);
    try {
      const result = await claimDailyCheckin();
      await queryClient.invalidateQueries({ queryKey: ["flame"] });
      await queryClient.invalidateQueries({ queryKey: ["wallet"] });
      if (result.already) {
        toast("O presente de hoje já foi resgatado. Volte amanhã para manter a chama acesa.");
      } else if (result.reward > 0) {
        toast.success(`+${result.reward} ✦ — Chama do dia ${result.streak}!`);
      } else {
        toast.success(`Chama do dia ${result.streak} acesa!`);
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não deu para resgatar agora. Tente de novo.");
    } finally {
      setClaiming(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label="Chama Diária">
          <Bell className="size-4" />
          {available && (
            <span
              className="absolute right-1.5 top-1.5 size-2 rounded-full bg-amber-500 ring-2 ring-background"
              aria-hidden="true"
            />
          )}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Flame className="size-5 text-amber-500" /> Chama Diária
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-lg border border-border bg-card p-3">
              <p className="text-2xl font-semibold tabular-nums">{streak}</p>
              <p className="text-xs text-muted-foreground">dias seguidos</p>
            </div>
            <div className="rounded-lg border border-border bg-card p-3">
              <p className="text-2xl font-semibold tabular-nums">{flameData?.longestStreak ?? 0}</p>
              <p className="text-xs text-muted-foreground">seu recorde</p>
            </div>
            <div className="rounded-lg border border-border bg-card p-3">
              <p className="text-2xl font-semibold tabular-nums">{flameData?.totalCheckins ?? 0}</p>
              <p className="text-xs text-muted-foreground">presentes</p>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Próximo marco</span>
              <span className="font-medium">{next} dias</span>
            </div>
            <Progress value={Math.min(100, (streak / next) * 100)} aria-label="Progresso até o marco" />
            <p className="text-xs text-muted-foreground">
              Marcos pagam bônus especiais: 7, 14, 30, 60 e 100 dias. Perder um dia apaga a
              sequência atual, mas nunca o recorde, as Centelhas nem as conquistas.
            </p>
          </div>

          <Button
            type="button"
            className="w-full"
            disabled={!available || claiming}
            onClick={() => void claim()}
          >
            <Gift className="size-4" />
            {claimedToday
              ? "Presente de hoje resgatado"
              : claiming
                ? "Resgatando…"
                : `Resgatar presente (+${WEEK_REWARD}+ ✦)`}
          </Button>

          <p className="text-xs text-muted-foreground">
            Saldo: {wallet?.isUnlimited ? "∞ Centelhas" : `${wallet?.balance ?? 0} ✦`}
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** Selo "✦ N" com carteira ilimitada exibindo ∞. Clique vai ao Observatório. */
export function WalletChip() {
  const { wallet, isLoading } = useEconomy();
  const walletUnlimited = wallet?.isUnlimited === true;
  return (
    <Button
      asChild
      variant="ghost"
      size="sm"
      className="gap-1.5 tabular-nums"
      aria-label="Carteira de Centelhas — abrir o Observatório"
    >
      <a href="/observatorio">
        <span className="text-amber-500" aria-hidden="true">✦</span>
        {isLoading
          ? "…"
          : walletUnlimited
            ? "∞"
            : (wallet?.balance ?? 0)}
      </a>
    </Button>
  );
}

export function useInvalidateEconomy() {
  const queryClient = useQueryClient();
  return async () => {
    await queryClient.invalidateQueries({ queryKey: ["wallet"] });
    await queryClient.invalidateQueries({ queryKey: ["flame"] });
  };
}
