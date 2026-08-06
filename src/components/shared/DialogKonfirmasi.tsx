"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { AlertTriangle, Loader2 } from "lucide-react";

interface DialogKonfirmasiProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  judul: string;
  deskripsi: string;
  labelKonfirmasi?: string;
  labelBatal?: string;
  variant?: "default" | "destructive";
  onKonfirmasi: () => void;
  loading?: boolean;
}

export function DialogKonfirmasi({
  open,
  onOpenChange,
  judul,
  deskripsi,
  labelKonfirmasi = "Konfirmasi",
  labelBatal = "Batal",
  variant = "default",
  onKonfirmasi,
  loading = false,
}: DialogKonfirmasiProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[90%] max-w-[380px] p-6 rounded-2xl gap-5" onOpenAutoFocus={(e) => e.preventDefault()}>
        <DialogHeader>
          <div className="flex flex-col items-center text-center">
            {variant === "destructive" ? (
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600 dark:bg-red-950/30 dark:text-red-400 mb-2">
                <AlertTriangle className="h-6 w-6" />
              </div>
            ) : (
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-blue-600 dark:bg-blue-950/30 dark:text-blue-400 mb-2">
                <AlertTriangle className="h-6 w-6" />
              </div>
            )}
            <DialogTitle className="text-center text-lg font-bold leading-tight">{judul}</DialogTitle>
            <DialogDescription className="text-center text-sm text-[var(--muted-foreground)] mt-2 leading-relaxed">
              {deskripsi}
            </DialogDescription>
          </div>
        </DialogHeader>
        <DialogFooter className="flex flex-row justify-center items-center gap-3 sm:justify-center w-full">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={loading}
            className="w-full sm:w-auto sm:min-w-[100px] cursor-pointer"
          >
            {labelBatal}
          </Button>
          <Button
            variant={variant === "destructive" ? "destructive" : "default"}
            onClick={onKonfirmasi}
            disabled={loading}
            className="w-full sm:w-auto sm:min-w-[100px] cursor-pointer"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
            {labelKonfirmasi}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
