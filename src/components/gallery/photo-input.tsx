"use client";

import { useRef, useState } from "react";
import { Upload, Link2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { ProjectPhoto } from "@/lib/types";
import { uid, isValidImageUrl } from "@/lib/utils";

export function PhotoInput({
  label,
  photos,
  onChange,
}: {
  label: string;
  photos: ProjectPhoto[];
  onChange: (photos: ProjectPhoto[]) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState("");

  function addFromFiles(files: FileList | null) {
    if (!files) return;
    Array.from(files).forEach((file) => {
      if (!file.type.startsWith("image/")) return;
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result;
        if (typeof result === "string") {
          onChange([...photos, { id: uid("ph"), url: result, caption: null }]);
        }
      };
      reader.readAsDataURL(file);
    });
  }

  function addFromUrl() {
    const trimmed = url.trim();
    if (!isValidImageUrl(trimmed)) return;
    onChange([...photos, { id: uid("ph"), url: trimmed, caption: null }]);
    setUrl("");
  }

  function remove(id: string) {
    onChange(photos.filter((p) => p.id !== id));
  }

  return (
    <div className="space-y-3">
      <p className="text-sm font-medium text-foreground">{label}</p>

      {photos.length ? (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {photos.map((p) => (
            <div
              key={p.id}
              className="group relative aspect-square overflow-hidden rounded-lg border border-border bg-muted"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.url} alt={p.caption ?? label} className="h-full w-full object-cover" />
              <button
                type="button"
                onClick={() => remove(p.id)}
                className="absolute right-1 top-1 rounded-md bg-black/60 p-1 text-white opacity-0 transition-opacity group-hover:opacity-100"
                aria-label="Remove photo"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      ) : null}

      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="flex flex-1 gap-2">
          <div className="relative flex-1">
            <Link2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addFromUrl();
                }
              }}
              placeholder="Paste image URL"
              className="pl-9"
            />
          </div>
          <Button type="button" variant="outline" onClick={addFromUrl} disabled={!url.trim()}>
            Add
          </Button>
        </div>
        <Button type="button" variant="outline" onClick={() => fileRef.current?.click()}>
          <Upload className="h-4 w-4" /> Upload
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => {
            addFromFiles(e.target.files);
            e.target.value = "";
          }}
        />
      </div>
    </div>
  );
}
