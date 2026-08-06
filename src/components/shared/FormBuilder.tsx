import { useState } from "react";
import { Plus, Trash2, ChevronUp, ChevronDown, Settings2, X, GripVertical, MoreHorizontal, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export interface FormFieldDef {
  id: string;
  label: string;
  tipe: "text" | "textarea" | "select" | "checkbox" | "date" | "file" | "number" | "email";
  wajib: boolean;
  deskripsi?: string;
  pilihan?: string[]; // For select & checkbox options
  maksimalUkuranMB?: number;
  formatDiterima?: string[];
  kompresiOtomatis?: boolean;
  validasi?: {
    min?: number;        // Untuk number: nilai minimum
    max?: number;        // Untuk number: nilai maksimum
    maxPanjang?: number; // Untuk text/email: maks karakter
  };
}

// ── Custom Switch Component ──────────────────────────
function Switch({ checked, onCheckedChange }: { checked: boolean; onCheckedChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onCheckedChange(!checked)}
      className={`relative inline-flex h-5.5 w-10 shrink-0 cursor-pointer items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${
        checked ? "bg-brand-600" : "bg-slate-200 dark:bg-slate-800"
      }`}
    >
      <span
        className={`pointer-events-none block h-4.5 w-4.5 rounded-full bg-white shadow-md ring-0 transition-transform ${
          checked ? "translate-x-4.5" : "translate-x-0.5"
        }`}
      />
    </button>
  );
}

// ── Tag Editor for Options (Select/Checkbox) ──────────
function SelectOptionsEditor({ 
  field, 
  updateField 
}: { 
  field: FormFieldDef; 
  updateField: (id: string, updates: Partial<FormFieldDef>) => void;
}) {
  const [inputValue, setInputValue] = useState("");
  
  const handleAdd = () => {
    if (!inputValue.trim()) return;
    const current = field.pilihan || [];
    if (!current.includes(inputValue.trim())) {
      updateField(field.id, { pilihan: [...current, inputValue.trim()] });
    }
    setInputValue("");
  };

  const handleRemove = (opt: string) => {
    updateField(field.id, { pilihan: (field.pilihan || []).filter(o => o !== opt) });
  };

  return (
    <div className="pl-4 py-3 bg-blue-50/30 dark:bg-blue-950/10 border-l-2 border-blue-500 rounded-r-xl mt-2.5 space-y-2">
      <label className="text-[10px] uppercase tracking-wider font-bold text-blue-600 dark:text-blue-400 block">
        Opsi Jawaban (Ketik opsi lalu tekan Enter)
      </label>
      <div className="flex flex-wrap gap-1.5 p-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl min-h-[44px] items-center">
        {(field.pilihan || []).map((opt, i) => (
          <span
            key={i}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold bg-blue-50 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300 border border-blue-100 dark:border-blue-900/60"
          >
            {opt}
            <button
              type="button"
              onClick={() => handleRemove(opt)}
              className="text-blue-500 hover:text-red-500 transition-colors cursor-pointer"
            >
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}
        <input
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              handleAdd();
            }
          }}
          className="flex-1 bg-transparent border-none outline-none text-xs text-slate-800 dark:text-slate-200 placeholder-slate-400 min-w-[120px] px-1 h-7"
          placeholder={(field.pilihan || []).length === 0 ? "Masukkan opsi..." : "Tambah opsi..."}
        />
      </div>
    </div>
  );
}

interface FormBuilderProps {
  fields: FormFieldDef[];
  onChange: (fields: FormFieldDef[]) => void;
}

export function FormBuilder({ fields, onChange }: FormBuilderProps) {
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
  const [openAdvancedIds, setOpenAdvancedIds] = useState<Record<string, boolean>>({});
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);

  const addField = () => {
    const newField: FormFieldDef = {
      id: `field_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      label: "Pertanyaan Baru",
      tipe: "text",
      wajib: false,
    };
    onChange([...fields, newField]);
    // Auto open advanced settings for new fields
    setOpenAdvancedIds(prev => ({ ...prev, [newField.id]: true }));
  };

  const updateField = (id: string, updates: Partial<FormFieldDef>) => {
    onChange(fields.map((f) => (f.id === id ? { ...f, ...updates } : f)));
  };

  const removeField = (id: string) => {
    onChange(fields.filter((f) => f.id !== id));
  };

  const duplicateField = (index: number) => {
    const source = fields[index];
    const duplicated: FormFieldDef = {
      ...source,
      id: `field_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      label: `${source.label} (Salinan)`,
    };
    const newFields = [...fields];
    newFields.splice(index + 1, 0, duplicated);
    onChange(newFields);
  };

  const toggleAdvanced = (id: string) => {
    setOpenAdvancedIds(prev => ({ ...prev, [id]: !prev[id] }));
  };

  // ── Drag & Drop Handlers ───────────────────────────
  const handleDragStart = (e: React.DragEvent, index: number) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === index) return;
    
    const newFields = [...fields];
    const temp = newFields[draggedIndex];
    newFields.splice(draggedIndex, 1);
    newFields.splice(index, 0, temp);
    onChange(newFields);
    setDraggedIndex(index);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
  };

  return (
    <div className="space-y-4">
      {/* Form Builder Title Header */}
      {fields.length > 0 && (
        <div className="flex justify-between items-center bg-slate-50/50 dark:bg-slate-950/20 p-4 rounded-xl border border-slate-200/60 dark:border-slate-800">
          <div>
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">
              Daftar Pertanyaan ({fields.length})
            </h3>
            <p className="text-xs text-slate-450 dark:text-slate-500 mt-0.5">
              Geser (drag) ikon grip untuk mengatur urutan pertanyaan.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={addField}
            className="text-xs font-bold border-brand-200 dark:border-brand-900 text-brand-600 dark:text-brand-400 hover:bg-brand-50/50 dark:hover:bg-brand-950/20 shadow-sm rounded-xl"
          >
            <Plus className="h-4 w-4 mr-1.5" /> Tambah Pertanyaan
          </Button>
        </div>
      )}

      {/* Empty State */}
      {fields.length === 0 ? (
        <div className="text-center p-12 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 shadow-sm flex flex-col items-center justify-center py-16 gap-4">
          <div className="h-16 w-16 bg-slate-50 dark:bg-slate-950 rounded-full flex items-center justify-center border border-slate-100 dark:border-slate-800">
            <span className="text-3.5xl">📝</span>
          </div>
          <div className="space-y-1">
            <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">Belum ada pertanyaan</h4>
            <p className="text-xs text-slate-450 dark:text-slate-500">Mulailah membuat formulir pengisian tiket untuk layanan ini.</p>
          </div>
          <Button
            type="button"
            onClick={addField}
            className="text-xs font-bold bg-brand-600 hover:bg-brand-700 text-white rounded-xl shadow-sm h-10 px-5"
          >
            <Plus className="h-4 w-4 mr-1.5" /> Tambah Pertanyaan
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {fields.map((field, index) => {
            const isAdvancedOpen = !!openAdvancedIds[field.id];
            return (
              <div
                key={field.id}
                draggable
                onDragStart={(e) => handleDragStart(e, index)}
                onDragOver={(e) => handleDragOver(e, index)}
                onDragEnd={handleDragEnd}
                className={`group relative flex flex-col p-4 bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 rounded-2xl shadow-sm transition-all duration-200 ${
                  draggedIndex === index ? "opacity-30 border-dashed border-brand-500" : "hover:border-slate-300 dark:hover:border-slate-700"
                }`}
              >
                {/* Deletion Warning Overlay */}
                {pendingDeleteId === field.id && (
                  <div className="absolute inset-0 bg-red-50/95 dark:bg-slate-950/95 z-30 flex flex-col items-center justify-center gap-2 rounded-2xl border border-red-200 dark:border-red-900/50 p-4 transition-all">
                    <p className="text-sm font-bold text-red-700 dark:text-red-400 text-center">Apakah Anda yakin ingin menghapus pertanyaan "{field.label || "Pertanyaan Baru"}"?</p>
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        onClick={() => {
                          removeField(field.id);
                          setPendingDeleteId(null);
                        }}
                        className="rounded-xl font-bold"
                      >
                        Ya, Hapus
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setPendingDeleteId(null)}
                        className="rounded-xl"
                      >
                        Batal
                      </Button>
                    </div>
                  </div>
                )}

                {/* Card Main Row (Compact Layout) */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 w-full">
                  {/* Grip Icon */}
                  <div className="hidden sm:flex items-center shrink-0">
                    <GripVertical className="h-5 w-5 text-slate-400 dark:text-slate-600 shrink-0 cursor-grab active:cursor-grabbing hover:text-slate-650" />
                  </div>

                  {/* Inputs Grid */}
                  <div className="flex-1 w-full grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                    <div className="sm:col-span-6">
                      <Input
                        value={field.label}
                        onChange={(e) => updateField(field.id, { label: e.target.value })}
                        className="h-10 text-sm border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40 rounded-xl focus-visible:ring-brand-500 font-semibold"
                        placeholder="Tulis pertanyaan di sini..."
                      />
                    </div>
                    
                    <div className="sm:col-span-3">
                      <Select
                        value={field.tipe}
                        onValueChange={(v) =>
                          updateField(field.id, {
                            tipe: v as any,
                            pilihan: (v === "select" || v === "checkbox") ? ["Opsi 1", "Opsi 2"] : undefined,
                          })
                        }
                      >
                        <SelectTrigger className="w-full h-10 rounded-xl bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800 text-sm">
                          <SelectValue placeholder="Pilih Tipe" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="text">Teks Pendek</SelectItem>
                          <SelectItem value="textarea">Teks Panjang</SelectItem>
                          <SelectItem value="number">Angka / Numerik</SelectItem>
                          <SelectItem value="email">Email</SelectItem>
                          <SelectItem value="select">Dropdown (Pilih Satu)</SelectItem>
                          <SelectItem value="checkbox">Pilihan Ganda (Centang)</SelectItem>
                          <SelectItem value="date">Tanggal (Kalender)</SelectItem>
                          <SelectItem value="file">Unggah File/Gambar</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="sm:col-span-3 flex items-center justify-between sm:justify-end gap-6">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 select-none">Wajib</span>
                        <Switch
                          checked={field.wajib}
                          onCheckedChange={(v) => updateField(field.id, { wajib: v })}
                        />
                      </div>
                      
                      {/* Action Menu (Toolbar Dropdown) */}
                      <div className="relative">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => setActiveMenuId(activeMenuId === field.id ? null : field.id)}
                          className="h-9 w-9 text-slate-400 hover:text-slate-650 hover:bg-slate-100 dark:hover:bg-slate-850 rounded-xl transition-all"
                        >
                          <MoreHorizontal className="h-4.5 w-4.5" />
                        </Button>

                        {activeMenuId === field.id && (
                          <>
                            {/* Backdrop click outside */}
                            <div className="fixed inset-0 z-30" onClick={() => setActiveMenuId(null)} />
                            <div className="absolute right-0 top-10 z-40 w-32 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-lg py-1 animate-in fade-in slide-in-from-top-1 duration-100">
                              <button
                                type="button"
                                onClick={() => {
                                  duplicateField(index);
                                  setActiveMenuId(null);
                                }}
                                className="w-full text-left px-3 py-2 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800/50 text-slate-700 dark:text-slate-200 flex items-center gap-2 transition-colors cursor-pointer"
                              >
                                <Copy className="h-3.5 w-3.5 text-slate-400" /> Duplikat
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setPendingDeleteId(field.id);
                                  setActiveMenuId(null);
                                }}
                                className="w-full text-left px-3 py-2 text-xs font-bold hover:bg-red-50 dark:hover:bg-red-950/20 text-red-650 dark:text-red-400 flex items-center gap-2 transition-colors cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5 text-red-500" /> Hapus
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Progressive Disclosure (Accordion for Advanced Settings) */}
                <div className="w-full border-t border-slate-100 dark:border-slate-850 pt-2 mt-3.5">
                  <button
                    type="button"
                    onClick={() => toggleAdvanced(field.id)}
                    className="flex items-center gap-1 text-[9px] font-black text-slate-400 dark:text-slate-500 hover:text-brand-500 transition-colors uppercase tracking-wider cursor-pointer"
                  >
                    {isAdvancedOpen ? (
                      <>
                        <ChevronUp className="h-3.5 w-3.5" /> Sembunyikan Detail
                      </>
                    ) : (
                      <>
                        <ChevronDown className="h-3.5 w-3.5" /> Pengaturan Tambahan (Panduan & Validasi)
                      </>
                    )}
                  </button>

                  {isAdvancedOpen && (
                    <div className="mt-3.5 space-y-3.5 animate-slide-down">
                      {/* Panduan / Deskripsi */}
                      <div>
                        <label className="text-[10px] uppercase tracking-wider font-bold text-slate-400 dark:text-slate-500 mb-1 block">
                          Deskripsi Tambahan / Panduan (Opsional)
                        </label>
                        <Input
                          value={field.deskripsi || ""}
                          onChange={(e) => updateField(field.id, { deskripsi: e.target.value })}
                          className="h-9.5 text-xs border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40 rounded-xl focus-visible:ring-brand-500 text-slate-600 dark:text-slate-350"
                          placeholder="Petunjuk atau deskripsi pengisian untuk membantu pengguna..."
                        />
                      </div>

                      {/* Options Editor (Select & Checkbox) */}
                      {(field.tipe === "select" || field.tipe === "checkbox") && (
                        <SelectOptionsEditor field={field} updateField={updateField} />
                      )}

                      {/* Number Range Validaion */}
                      {field.tipe === "number" && (
                        <div className="grid grid-cols-2 gap-4 pl-4 py-3 bg-emerald-50/20 dark:bg-emerald-950/10 border-l-2 border-emerald-500 rounded-r-xl">
                          <div>
                            <label className="text-[10px] uppercase tracking-wider font-bold text-emerald-600 dark:text-emerald-450 mb-1 block">
                              Nilai Minimum
                            </label>
                            <Input
                              type="number"
                              value={field.validasi?.min ?? ""}
                              onChange={(e) => {
                                const val = e.target.value === "" ? undefined : Number(e.target.value);
                                updateField(field.id, {
                                  validasi: { ...field.validasi, min: val }
                                });
                              }}
                              className="h-9 text-xs bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-sm"
                              placeholder="Tanpa batas"
                            />
                          </div>
                          <div>
                            <label className="text-[10px] uppercase tracking-wider font-bold text-emerald-600 dark:text-emerald-450 mb-1 block">
                              Nilai Maksimum
                            </label>
                            <Input
                              type="number"
                              value={field.validasi?.max ?? ""}
                              onChange={(e) => {
                                const val = e.target.value === "" ? undefined : Number(e.target.value);
                                updateField(field.id, {
                                  validasi: { ...field.validasi, max: val }
                                });
                              }}
                              className="h-9 text-xs bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-sm"
                              placeholder="Tanpa batas"
                            />
                          </div>
                        </div>
                      )}

                      {/* Character Count Validation */}
                      {["text", "textarea", "email"].includes(field.tipe) && (
                        <div className="pl-4 py-3 bg-amber-50/20 dark:bg-amber-950/10 border-l-2 border-amber-500 rounded-r-xl">
                          <div className="max-w-xs">
                            <label className="text-[10px] uppercase tracking-wider font-bold text-amber-600 dark:text-amber-450 mb-1 block">
                              Batas Karakter Maksimum
                            </label>
                            <Input
                              type="number"
                              value={field.validasi?.maxPanjang ?? ""}
                              onChange={(e) => {
                                const val = e.target.value === "" ? undefined : Number(e.target.value);
                                updateField(field.id, {
                                  validasi: { ...field.validasi, maxPanjang: val }
                                });
                              }}
                              className="h-9 text-xs bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-sm"
                              placeholder="Contoh: 200"
                            />
                          </div>
                        </div>
                      )}

                      {/* File Limitations */}
                      {field.tipe === "file" && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pl-4 py-3 bg-purple-50/20 dark:bg-purple-950/10 border-l-2 border-purple-500 rounded-r-xl">
                          <div>
                            <label className="text-[10px] uppercase tracking-wider font-bold text-purple-600 dark:text-purple-450 mb-1 block">
                              Ukuran File Maksimum
                            </label>
                            <Select
                              value={String(field.maksimalUkuranMB || 5)}
                              onValueChange={(v) => updateField(field.id, { maksimalUkuranMB: Number(v) })}
                            >
                              <SelectTrigger className="w-full h-9 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-sm text-xs">
                                <SelectValue placeholder="Pilih batas ukuran" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="1">1 MB</SelectItem>
                                <SelectItem value="2">2 MB</SelectItem>
                                <SelectItem value="5">5 MB (Disarankan)</SelectItem>
                                <SelectItem value="10">10 MB</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div>
                            <label className="text-[10px] uppercase tracking-wider font-bold text-purple-600 dark:text-purple-450 mb-1 block">
                              Format File Diterima
                            </label>
                            <div className="flex flex-col gap-1.5 mt-1.5">
                              <div className="flex items-center gap-2">
                                <input
                                  type="checkbox"
                                  id={`fmt-img-${field.id}`}
                                  checked={(field.formatDiterima || [".jpg", ".png", ".pdf"]).includes(".jpg")}
                                  onChange={(e) => {
                                    const current = field.formatDiterima || [".jpg", ".png", ".pdf"];
                                    const hasImg = current.includes(".jpg");
                                    if (e.target.checked && !hasImg) {
                                      updateField(field.id, { formatDiterima: [...current, ".jpg", ".png", ".jpeg"] });
                                    } else if (!e.target.checked && hasImg) {
                                      updateField(field.id, { formatDiterima: current.filter(f => !['.jpg', '.png', '.jpeg'].includes(f)) });
                                    }
                                  }}
                                  className="rounded border-purple-300 text-purple-600 focus:ring-purple-500 h-4 w-4 cursor-pointer"
                                />
                                <label htmlFor={`fmt-img-${field.id}`} className="text-xs font-semibold text-purple-800 dark:text-purple-300 cursor-pointer select-none">
                                  Gambar (.jpg, .png, .jpeg)
                                </label>
                              </div>
                              <div className="flex items-center gap-2">
                                <input
                                  type="checkbox"
                                  id={`fmt-pdf-${field.id}`}
                                  checked={(field.formatDiterima || [".jpg", ".png", ".pdf"]).includes(".pdf")}
                                  onChange={(e) => {
                                    const current = field.formatDiterima || [".jpg", ".png", ".pdf"];
                                    const hasPdf = current.includes(".pdf");
                                    if (e.target.checked && !hasPdf) {
                                      updateField(field.id, { formatDiterima: [...current, ".pdf"] });
                                    } else if (!e.target.checked && hasPdf) {
                                      updateField(field.id, { formatDiterima: current.filter(f => f !== ".pdf") });
                                    }
                                  }}
                                  className="rounded border-purple-300 text-purple-600 focus:ring-purple-500 h-4 w-4 cursor-pointer"
                                />
                                <label htmlFor={`fmt-pdf-${field.id}`} className="text-xs font-semibold text-purple-800 dark:text-purple-300 cursor-pointer select-none">
                                  Dokumen PDF (.pdf)
                                </label>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
