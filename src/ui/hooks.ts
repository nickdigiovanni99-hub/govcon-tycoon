// UI callbacks that world and desk modules need from the shell, filled in by main.ts.
export const UI: { afterAction: () => void; setMode: (m: string) => void; confirmSleep: () => void; showDialog: (d: any) => void } =
  { afterAction() {}, setMode() {}, confirmSleep() {}, showDialog() {} };
