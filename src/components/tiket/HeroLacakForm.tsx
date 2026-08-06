"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function HeroLacakForm() {
  const router = useRouter();
  const [nomorTiket, setNomorTiket] = useState("");
  const [pin, setPin] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nomorTiket || !pin) return;
    setLoading(true);
    // Redirect to lacak page. We can pass the params via sessionStorage or just let the user re-type if the API doesn't support search params.
    // However, saving to sessionStorage allows the lacak page to pick it up if we modify it later, or we can just navigate.
    sessionStorage.setItem("draftLacakNomor", nomorTiket.toUpperCase());
    sessionStorage.setItem("draftLacakPin", pin);
    router.push("/lacak");
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row items-stretch gap-2 w-full">
      <div className="flex-1 flex flex-col sm:flex-row gap-2">
        <Input 
          placeholder="TKT-XXXXXX" 
          className="bg-black/20 border-white/10 text-white placeholder:text-white/40 h-14 rounded-xl focus-visible:ring-brand-500 focus-visible:border-brand-500"
          value={nomorTiket}
          onChange={(e) => setNomorTiket(e.target.value)}
          required
        />
        <Input 
          placeholder="PIN Tamu" 
          className="bg-black/20 border-white/10 text-white placeholder:text-white/40 h-14 rounded-xl sm:max-w-[120px] focus-visible:ring-brand-500 focus-visible:border-brand-500 text-center tracking-widest"
          value={pin}
          onChange={(e) => setPin(e.target.value)}
          type="password"
          maxLength={6}
          required
        />
      </div>
      <Button type="submit" disabled={loading} className="h-14 px-8 font-semibold shrink-0 rounded-xl bg-gold-500 hover:bg-gold-400 text-navy-900 shadow-lg shadow-gold-500/20">
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Lacak Tiket"}
      </Button>
    </form>
  );
}
