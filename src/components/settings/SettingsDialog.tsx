"use client";

import { useRef, useState } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import SettingsForm from "./SettingsForm";
import type { TimerSettings } from "@/types/timer.types";

interface SettingsDialogProps {
  settings: TimerSettings;
}

export default function SettingsDialog({ settings }: SettingsDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  // The form mounts only while open, so it starts from the latest saved settings each time.
  const [open, setOpen] = useState(false);

  function openDialog() {
    setOpen(true);
    dialogRef.current?.showModal();
  }

  function closeDialog() {
    dialogRef.current?.close();
  }

  return (
    <>
      <button
        type="button"
        onClick={openDialog}
        aria-label="Settings"
        title="Settings"
        className="flex h-10 w-10 items-center justify-center rounded-[10px] text-neutral-400 transition-colors hover:bg-neutral-800 hover:text-white"
      >
        <SlidersHorizontal size={20} aria-hidden />
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby="settings-title"
        onClose={() => setOpen(false)}
        onClick={(e) => {
          if (e.target === e.currentTarget) closeDialog();
        }}
        className="m-auto w-[min(480px,calc(100vw-32px))] rounded-[20px] border border-neutral-800 bg-neutral-900 p-0 text-white backdrop:bg-black/60 backdrop:backdrop-blur-sm"
      >
        <div className="flex flex-col gap-6 p-7">
          <div className="flex items-center justify-between">
            <h2 id="settings-title" className="text-lg font-semibold">
              Timer settings
            </h2>
            <button
              type="button"
              onClick={closeDialog}
              aria-label="Close"
              className="-m-2 flex h-10 w-10 items-center justify-center rounded-[10px] text-neutral-400 transition-colors hover:bg-neutral-800 hover:text-white"
            >
              <X size={18} aria-hidden />
            </button>
          </div>
          {open && <SettingsForm initialSettings={settings} onSave={closeDialog} onCancel={closeDialog} />}
        </div>
      </dialog>
    </>
  );
}
