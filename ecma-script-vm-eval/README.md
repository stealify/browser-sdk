# `ecma-script-vm-eval`

Zero-dependency C11 ECMAScript VM runner (`~210 KB` shared DLL, `dup_v8 = 0 B`) for `stealify/browser-sdk`, exporting the 4-symbol `b8g-stealify-abi.h` contract (`b8g_mod_info`, `b8g_mod_init`, `b8g_mod_step`, `b8g_mod_close`).

## Build

```powershell
stealify --node module.mts --selftest
stealify --node module.mts --build-shared --out=<BIN_DIR>
```
