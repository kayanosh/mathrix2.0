"use client";

import { Printer, X } from "lucide-react";

interface Props {
  className: string;
  joinCode: string;
  pupils: Array<{ id: string; name: string; passcode: string }>;
  onClose: () => void;
}

/**
 * The slips a teacher prints and cuts up: one for each pupil, with where to go,
 * the class code, and their passcode.
 *
 * It is shown once, straight after pupils are added or a passcode is reset.
 * The site keeps only a scrambled copy of each passcode, so it cannot show one
 * again later. A pupil who loses theirs is given a new one.
 */
export default function LoginSheet({ className, joinCode, pupils, onClose }: Props) {
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 p-4 print:static print:bg-white print:p-0">
      <div className="tutor-print-root mx-auto max-w-3xl rounded-3xl bg-white p-6 shadow-xl print:max-w-none print:rounded-none print:p-0 print:shadow-none">
        <div className="print-hide mb-4 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Login slips for {className}</h2>
            <p className="mt-1 text-sm text-slate-600">
              Print these now and give one to each pupil. The passcodes cannot be shown again; a lost one is replaced
              with &quot;New passcode&quot;.
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-full p-2 text-slate-500 hover:bg-slate-100">
            <X size={18} />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 print:grid-cols-2 print:gap-2">
          {pupils.map((pupil) => (
            <div key={pupil.id} className="break-inside-avoid rounded-2xl border-2 border-dashed border-slate-300 px-4 py-3">
              <p className="text-lg font-bold text-slate-900">{pupil.name}</p>
              <p className="mt-1 text-xs text-slate-500">Go to</p>
              <p className="text-sm font-semibold text-slate-900">mathrix.co.uk/ks2/login</p>
              <div className="mt-2 flex gap-4">
                <div>
                  <p className="text-xs text-slate-500">Class code</p>
                  <p className="font-mono text-lg font-bold tracking-widest text-slate-900">{joinCode}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Your passcode</p>
                  <p className="font-mono text-lg font-bold text-indigo-700">{pupil.passcode}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="print-hide mt-5 flex flex-wrap justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
            I have them, close
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <Printer size={15} /> Print the slips
          </button>
        </div>
      </div>
    </div>
  );
}
