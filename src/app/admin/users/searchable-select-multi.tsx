"use client";

import { useMemo, useState } from "react";
import { Check, ChevronsUpDown, X } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

interface Option {
  id: number;
  label: string;
}

interface SearchableSelectMultiProps {
  options: Option[];
  selectedIds: number[];
  onChange: (ids: number[]) => void;
  placeholder?: string;
}

export function SearchableSelectMulti({
  options,
  selectedIds,
  onChange,
  placeholder = "Pilih opsi...",
}: SearchableSelectMultiProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const selectedOptions = useMemo(
    () => options.filter((o) => selectedIds.includes(o.id)),
    [options, selectedIds]
  );
  const filteredOptions = useMemo(
    () => options.filter((o) => o.label.toLowerCase().includes(search.toLowerCase())),
    [options, search]
  );

  const toggleOption = (id: number) => {
    if (selectedIds.includes(id)) {
      onChange(selectedIds.filter((x) => x !== id));
    } else {
      onChange([...selectedIds, id]);
    }
  };

  const removeOption = (id: number) => {
    onChange(selectedIds.filter((x) => x !== id));
  };

  return (
    <div className="space-y-2">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className="w-full justify-between min-h-[36px] h-auto text-left font-normal bg-background border-input p-2 rounded-md hover:bg-background/80"
          >
            <span className="truncate text-sm text-left">
              {selectedOptions.length > 0
                ? `${selectedOptions.length} domain dipilih`
                : placeholder}
            </span>
            <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-50 ml-auto self-center" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-full min-w-[280px] p-2 bg-popover border border-border" align="start">
          <div className="pb-2 border-b border-border/40">
            <Input
              placeholder="Cari..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-8 text-xs bg-background"
            />
          </div>
          <div className="max-h-[200px] overflow-y-auto pt-1.5 space-y-0.5">
            {filteredOptions.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-4">Opsi tidak ditemukan</p>
            ) : (
              filteredOptions.map((o) => {
                const isSelected = selectedIds.includes(o.id);
                return (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => toggleOption(o.id)}
                    className={cn(
                      "flex items-center justify-between w-full text-left px-2.5 py-1.5 rounded-md text-xs transition-colors hover:bg-muted text-foreground cursor-pointer",
                      isSelected && "bg-muted font-medium"
                    )}
                  >
                    <span>{o.label}</span>
                    {isSelected && <Check className="h-3.5 w-3.5 text-primary shrink-0" />}
                  </button>
                );
              })
            )}
          </div>
        </PopoverContent>
      </Popover>
      {selectedOptions.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {selectedOptions.map((o) => (
            <Badge
              key={o.id}
              variant="secondary"
              className="flex items-center gap-1 text-[11px] px-1.5 py-0.5 rounded-sm"
            >
              {o.label}
              <button
                type="button"
                className="inline-flex"
                onClick={() => removeOption(o.id)}
                aria-label={`Hapus ${o.label}`}
              >
                <X className="h-3 w-3 cursor-pointer opacity-70 hover:opacity-100" />
              </button>
            </Badge>
          ))}
        </div>
      ) : null}
    </div>
  );
}
