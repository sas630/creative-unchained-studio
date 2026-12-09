import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { DEFAULT_VOICE_OPTIONS, normalizeVoiceOptions, VOICE_STORAGE_KEY, isGoogleVoice, type VoiceOptions } from "@/lib/voice-options";

function persist(options: VoiceOptions) {
  try { localStorage.setItem(VOICE_STORAGE_KEY, JSON.stringify(options)); } catch { /* session choice still works */ }
  window.dispatchEvent(new Event("lumen-voice-options"));
}

/** Save favorites for the signed-in account; localStorage stays the fallback when logged out. */
async function syncFavoritesToAccount(favorites: string[]) {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return;
  const { error } = await supabase
    .from("voice_favorites")
    .upsert({ user_id: auth.user.id, favorites, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
  if (error) console.error("[voice] favorite sync failed", error);
}

export function useVoiceOptions() {
  const [options, setOptions] = useState(DEFAULT_VOICE_OPTIONS);
  useEffect(() => {
    function load() {
      try { setOptions(normalizeVoiceOptions(JSON.parse(localStorage.getItem(VOICE_STORAGE_KEY) ?? "{}"))); } catch { /* keep defaults */ }
    }
    load();
    window.addEventListener("lumen-voice-options", load);
    window.addEventListener("storage", load);
    return () => { window.removeEventListener("lumen-voice-options", load); window.removeEventListener("storage", load); };
  }, []);
  // Ao entrar na conta, as favoritas salvas no banco entram (mescladas com as do aparelho).
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user || cancelled) return;
      const { data } = await supabase
        .from("voice_favorites")
        .select("favorites")
        .eq("user_id", auth.user.id)
        .maybeSingle();
      if (cancelled || !data || !Array.isArray(data.favorites)) return;
      const remote = data.favorites.filter((v): v is string => isGoogleVoice(v));
      if (!remote.length) return;
      setOptions((current) => {
        const merged = [...new Set([...remote, ...current.favorites])].slice(0, 12);
        const next = normalizeVoiceOptions({ ...current, favorites: merged });
        persist(next);
        return next;
      });
    })();
    return () => { cancelled = true; };
  }, []);
  function update(patch: Partial<VoiceOptions>) {
    const next = normalizeVoiceOptions({ ...options, ...patch });
    setOptions(next);
    persist(next);
    if (patch.favorites) void syncFavoritesToAccount(next.favorites);
  }
  return { options, update };
}
