import React, { useState, useRef, useCallback, memo } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { UploadCloud, CheckCircle, XCircle, Loader2 } from "lucide-react";
import imageCompression from "browser-image-compression";
import { toast } from "sonner";
import { getProxyUrl } from "@/lib/utils";

export interface FormField {
  id: string;
  label: string;
  tipe: "text" | "textarea" | "select" | "checkbox" | "date" | "file" | "number" | "email";
  wajib: boolean;
  pilihan?: string[];
  maksimalUkuranMB?: number;
  formatDiterima?: string[];
  kompresiOtomatis?: boolean;
  validasi?: {
    min?: number;
    max?: number;
    maxPanjang?: number;
  };
}

interface FormRendererProps {
  strukturFormulir: FormField[];
  values: Record<string, string>;
  onChange: (id: string, value: string) => void;
  readOnly?: boolean;
}

// ── Memoized Sub-Components ──────────────────────────

interface FieldWrapperProps {
  field: FormField;
  children: React.ReactNode;
}

const FieldWrapper = memo(function FieldWrapper({ field, children }: FieldWrapperProps) {
  return (
    <div className="space-y-2">
      <label className="text-sm font-bold tracking-wide text-[var(--foreground)]">
        {field.label} {field.wajib && <span className="text-[var(--destructive)]">*</span>}
      </label>
      {children}
    </div>
  );
});

// ── TextField ────────────────────────────────────────

interface TextFieldProps {
  field: FormField;
  value: string;
  onChange: (value: string) => void;
  readOnly: boolean;
}

const TextField = memo(function TextField({ field, value, onChange, readOnly }: TextFieldProps) {
  return (
    <Input
      type="text"
      placeholder={`Masukkan ${field.label.toLowerCase()}...`}
      required={field.wajib}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      disabled={readOnly}
      maxLength={field.validasi?.maxPanjang}
      className="bg-[var(--background)] h-11"
    />
  );
});

// ── NumberField ──────────────────────────────────────

const NumberField = memo(function NumberField({ field, value, onChange, readOnly }: TextFieldProps) {
  return (
    <Input
      type="number"
      placeholder={`Masukkan ${field.label.toLowerCase()}...`}
      required={field.wajib}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      disabled={readOnly}
      min={field.validasi?.min}
      max={field.validasi?.max}
      className="bg-[var(--background)] h-11 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
    />
  );
});

// ── EmailField ───────────────────────────────────────

const EmailField = memo(function EmailField({ field, value, onChange, readOnly }: TextFieldProps) {
  return (
    <Input
      type="email"
      placeholder="contoh@email.com"
      required={field.wajib}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      disabled={readOnly}
      maxLength={field.validasi?.maxPanjang}
      className="bg-[var(--background)] h-11"
    />
  );
});

// ── TextAreaField ────────────────────────────────────

const TextAreaField = memo(function TextAreaField({ field, value, onChange, readOnly }: TextFieldProps) {
  return (
    <Textarea
      placeholder={`Masukkan ${field.label.toLowerCase()}...`}
      required={field.wajib}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      disabled={readOnly}
      maxLength={field.validasi?.maxPanjang}
      className="bg-[var(--background)] min-h-[100px] resize-y"
      rows={4}
    />
  );
});

// ── SelectField ──────────────────────────────────────

const SelectField = memo(function SelectField({ field, value, onChange, readOnly }: TextFieldProps) {
  return (
    <Select
      required={field.wajib}
      value={value || ""}
      onValueChange={(val) => onChange(val)}
      disabled={readOnly}
    >
      <SelectTrigger className="h-11 bg-[var(--background)] border-[var(--input)] focus:ring-[var(--ring)]">
        <SelectValue placeholder={`-- Pilih ${field.label} --`} />
      </SelectTrigger>
      <SelectContent>
        {field.pilihan?.map((o: string, i: number) => (
          <SelectItem key={i} value={o}>{o}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
});

// ── CheckboxField (Multi-Select) ─────────────────────

interface CheckboxFieldProps {
  field: FormField;
  value: string;
  onChange: (v: string) => void;
  readOnly: boolean;
}

const CheckboxField = memo(function CheckboxField({ field, value, onChange, readOnly }: CheckboxFieldProps) {
  // Parse value: stored as JSON array string
  const selected: string[] = (() => {
    try { return Array.isArray(JSON.parse(value)) ? JSON.parse(value) : []; } catch { return []; }
  })();

  const toggle = (opt: string) => {
    if (readOnly) return;
    const next = selected.includes(opt) ? selected.filter(s => s !== opt) : [...selected, opt];
    onChange(JSON.stringify(next));
  };

  return (
    <div className="space-y-2">
      {field.pilihan?.map((opt, i) => (
        <label
          key={i}
          className={`flex items-center gap-3 px-4 py-3 rounded-lg border cursor-pointer transition-all ${
            selected.includes(opt)
              ? "border-[var(--primary)] bg-[var(--primary)]/5 shadow-sm"
              : "border-[var(--border)] bg-[var(--background)] hover:border-[var(--primary)]/40"
          } ${readOnly ? "opacity-60 cursor-not-allowed" : ""}`}
        >
          <input
            type="checkbox"
            checked={selected.includes(opt)}
            onChange={() => toggle(opt)}
            disabled={readOnly}
            className="h-4 w-4 rounded border-[var(--input)] text-[var(--primary)] focus:ring-[var(--primary)]"
          />
          <span className="text-sm font-medium text-[var(--foreground)]">{opt}</span>
        </label>
      ))}
      {(!field.pilihan || field.pilihan.length === 0) && (
        <p className="text-sm text-[var(--muted-foreground)] italic">Belum ada opsi kotak centang.</p>
      )}
    </div>
  );
});

// ── DateField ────────────────────────────────────────

const DateField = memo(function DateField({ field, value, onChange, readOnly }: TextFieldProps) {
  return (
    <Input
      type="date"
      required={field.wajib}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      disabled={readOnly}
      className="bg-[var(--background)] h-11"
    />
  );
});

// ── FileDropzone (Memoized) ──────────────────────────

interface FileDropzoneProps {
  field: FormField;
  value: string;
  onChange: (v: string) => void;
  readOnly: boolean;
}

const FileDropzone = memo(function FileDropzone({ field, value, onChange, readOnly }: FileDropzoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(async (file: File) => {
    if (readOnly) return;

    const maxSizeMB = field.maksimalUkuranMB || 5;
    if (file.size > maxSizeMB * 1024 * 1024) {
      toast.error(`Ukuran file melebihi batas maksimal (${maxSizeMB}MB)`);
      return;
    }

    const ext = "." + file.name.split('.').pop()?.toLowerCase();
    const formats = field.formatDiterima || [".jpg", ".png", ".pdf"];
    if (!formats.includes(ext)) {
      toast.error(`Format tidak didukung. Harap gunakan: ${formats.join(", ")}`);
      return;
    }

    setUploading(true);
    setProgress(10);

    try {
      let finalFile = file;

      if (file.type.startsWith("image/") && field.kompresiOtomatis !== false) {
        setProgress(40);
        const options = {
          maxSizeMB: 1,
          maxWidthOrHeight: 1920,
          useWebWorker: true,
          fileType: "image/webp" as string,
        };
        const compressedBlob = await imageCompression(file, options);
        finalFile = new File([compressedBlob], file.name.replace(/\.[^/.]+$/, "") + ".webp", {
          type: "image/webp",
        });
        setProgress(60);
      }

      setProgress(80);
      const formData = new FormData();
      formData.append("file", finalFile);

      const res = await fetch("/api/upload", { method: "POST", body: formData });
      if (!res.ok) throw new Error("Gagal mengunggah file");

      const data = await res.json();
      onChange(data.url);
      setProgress(100);
      toast.success("File berhasil diunggah!");
    } catch (err) {
      console.error(err);
      toast.error("Gagal memproses file.");
    } finally {
      setUploading(false);
      setTimeout(() => setProgress(0), 1000);
    }
  }, [field, readOnly, onChange]);

  const onDragOver = useCallback((e: React.DragEvent) => { e.preventDefault(); setIsDragging(true); }, []);
  const onDragLeave = useCallback(() => setIsDragging(false), []);
  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFile(e.dataTransfer.files[0]);
    }
  }, [handleFile]);

  const onInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) handleFile(e.target.files[0]);
  }, [handleFile]);

  const onClear = useCallback(() => onChange(""), [onChange]);

  const formatsLabel = (field.formatDiterima || [".jpg", ".png", ".pdf"]).join(", ");
  const maxMb = field.maksimalUkuranMB || 5;

  return (
    <div className="w-full">
      <input
        type="file"
        ref={fileInputRef}
        onChange={onInputChange}
        className="hidden"
        accept={field.formatDiterima?.join(",")}
        disabled={readOnly || uploading}
      />

      {value ? (
        <div className="flex items-center justify-between p-3 border border-green-500/30 bg-green-50/50 dark:bg-green-900/10 rounded-xl">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="h-10 w-10 shrink-0 bg-green-100 dark:bg-green-800 text-green-600 dark:text-green-300 rounded-lg flex items-center justify-center">
              <CheckCircle className="h-5 w-5" />
            </div>
            <div className="truncate">
              <p className="text-sm font-semibold text-green-800 dark:text-green-300 truncate">Dokumen Telah Diunggah</p>
              <a href={getProxyUrl(value)} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-500 hover:underline">Lihat Lampiran</a>
            </div>
          </div>
          {!readOnly && (
            <button type="button" onClick={onClear} className="p-2 hover:bg-green-100 dark:hover:bg-green-800 rounded-lg text-green-700 dark:text-green-400 transition-colors">
              <XCircle className="h-5 w-5" />
            </button>
          )}
        </div>
      ) : (
        <div
          onClick={() => !readOnly && !uploading && fileInputRef.current?.click()}
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onDrop={onDrop}
          className={`
            relative border-2 border-dashed rounded-xl p-6 flex flex-col items-center justify-center text-center transition-all cursor-pointer
            ${isDragging ? 'border-[var(--primary)] bg-[var(--primary)]/5' : 'border-[var(--border)] hover:border-[var(--primary)]/50 hover:bg-[var(--muted)]/50'}
            ${readOnly ? 'opacity-50 cursor-not-allowed' : ''}
          `}
        >
          {uploading ? (
            <div className="flex flex-col items-center gap-3">
              <Loader2 className="h-8 w-8 animate-spin text-[var(--primary)]" />
              <div>
                <p className="text-sm font-semibold text-[var(--foreground)]">Memproses File...</p>
                <div className="w-48 h-2 bg-[var(--muted)] rounded-full mt-2 overflow-hidden">
                  <div className="h-full bg-[var(--primary)] transition-all duration-300" style={{ width: `${progress}%` }} />
                </div>
              </div>
            </div>
          ) : (
            <>
              <div className="h-12 w-12 rounded-full bg-[var(--muted)] flex items-center justify-center mb-3 text-[var(--muted-foreground)]">
                <UploadCloud className="h-6 w-6" />
              </div>
              <p className="text-sm font-semibold text-[var(--foreground)]">Klik atau seret file ke sini</p>
              <p className="text-xs text-[var(--muted-foreground)] mt-1">
                Format: {formatsLabel} (Maks {maxMb}MB)
              </p>
            </>
          )}
        </div>
      )}
    </div>
  );
});

// ── Main FormRenderer ────────────────────────────────

export function FormRenderer({ strukturFormulir, values, onChange, readOnly = false }: FormRendererProps) {
  // Stabilkan callback per field-id agar memo tidak dihancurkan
  const handleChange = useCallback((fieldId: string, value: string) => {
    onChange(fieldId, value);
  }, [onChange]);

  if (!strukturFormulir || strukturFormulir.length === 0) {
    return (
      <div className="p-4 border border-[var(--border)] bg-[var(--muted)]/30 rounded-lg text-sm text-[var(--muted-foreground)] text-center">
        Layanan ini tidak memerlukan isian form khusus. Silakan klik kirim.
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {strukturFormulir.map((field) => (
        <MemoizedFieldRenderer
          key={field.id}
          field={field}
          value={values[field.id] || ""}
          onChange={handleChange}
          readOnly={readOnly}
        />
      ))}
    </div>
  );
}

// ── Per-Field Renderer (Memoized) ────────────────────

interface MemoizedFieldProps {
  field: FormField;
  value: string;
  onChange: (fieldId: string, value: string) => void;
  readOnly: boolean;
}

const MemoizedFieldRenderer = memo(function MemoizedFieldRenderer({ field, value, onChange, readOnly }: MemoizedFieldProps) {
  // Stabilkan callback sehingga sub-komponen tidak re-render
  const handleFieldChange = useCallback((val: string) => {
    onChange(field.id, val);
  }, [onChange, field.id]);

  return (
    <FieldWrapper field={field}>
      {field.tipe === "textarea" ? (
        <TextAreaField field={field} value={value} onChange={handleFieldChange} readOnly={readOnly} />
      ) : field.tipe === "select" ? (
        <SelectField field={field} value={value} onChange={handleFieldChange} readOnly={readOnly} />
      ) : field.tipe === "checkbox" ? (
        <CheckboxField field={field} value={value} onChange={handleFieldChange} readOnly={readOnly} />
      ) : field.tipe === "date" ? (
        <DateField field={field} value={value} onChange={handleFieldChange} readOnly={readOnly} />
      ) : field.tipe === "file" ? (
        <FileDropzone field={field} value={value} onChange={handleFieldChange} readOnly={readOnly} />
      ) : field.tipe === "number" ? (
        <NumberField field={field} value={value} onChange={handleFieldChange} readOnly={readOnly} />
      ) : field.tipe === "email" ? (
        <EmailField field={field} value={value} onChange={handleFieldChange} readOnly={readOnly} />
      ) : (
        <TextField field={field} value={value} onChange={handleFieldChange} readOnly={readOnly} />
      )}
    </FieldWrapper>
  );
}, (prev, next) => {
  // Custom comparator: hanya re-render jika value atau readOnly berubah
  return prev.value === next.value && prev.readOnly === next.readOnly && prev.field === next.field;
});