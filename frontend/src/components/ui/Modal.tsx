"use client";

import { useState, type ReactNode } from "react";
import { Dialog, DialogContent, DialogTitle } from "./dialog";

type ModalProps = {
  title: string;
  children: ReactNode;
  /** Escape, a click outside, or a button of the dialog */
  onClose: () => void;
  /** While true, the dialog can't be closed (a request is running) */
  locked?: boolean;
};

/** Modal dialog, open as long as it is rendered */
export function Modal({ title, children, onClose, locked = false }: ModalProps) {
  // Radix only gives the focus back to a <DialogTrigger>, and there is none
  // here: remember what had it before the dialog took it
  const [opener] = useState(() => document.activeElement);

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !locked) {
          onClose();
        }
      }}
    >
      <DialogContent
        showCloseButton={false}
        aria-describedby={undefined}
        className="p-6 sm:max-w-md"
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          if (opener instanceof HTMLElement) {
            opener.focus();
          }
        }}
      >
        <DialogTitle className="text-lg font-semibold text-zinc-900">{title}</DialogTitle>
        {children}
      </DialogContent>
    </Dialog>
  );
}
