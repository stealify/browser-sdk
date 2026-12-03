# `stealify/browser-sdk`

Lightweight browser runtime primitives for the Stealify / Sectium stack (`dup_v8 = 0 B`).

## Packages

| Directory | Role |
| :--- | :--- |
| [`ecma-script-vm-eval/`](./ecma-script-vm-eval/) | Tiny zero-V8 C11 ECMAScript VM runner (`ecma-script-vm-eval.dll` / standalone binary), exporting the 4-symbol `b8g-stealify-abi.h` contract with `globalThis`, `lo`, `host`, and `stealifyModules`. |
