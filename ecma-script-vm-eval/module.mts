/* SPDX-License-Identifier: BSD-3-Clause */
/**
 * stealify/browser-sdk/ecma-script-vm-eval/module.mts
 *
 * Zero-dependency C11 ECMAScript VM runner (`ecma-script-vm-eval.dll`)
 * wrapped behind the universal 4-symbol `b8g-stealify-abi.h` contract.
 */

import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineBuild, runMain } from '../../lang/src/build-api.mts';

const HERE = dirname(fileURLToPath(import.meta.url));

export function emitEcmaScriptVmEvalC11(): string {
  return String.raw`/* SPDX-License-Identifier: BSD-3-Clause */
#include "b8g-stealify-abi.h"
#include "ecma-script-vm-eval.h"
#include "ecma-script-vm-eval.c"
#include <stddef.h>
#include <stdint.h>
#include <stdio.h>
#include <string.h>

#define ES_VM_OP_EVAL  1u
#define ES_VM_OP_RESET 2u

typedef struct {
  uint32_t magic;
  uint32_t status;
  uint32_t src_len;
  uint32_t out_len;
  uint32_t did_print;
  uint32_t reserved[3];
  char filename[256];
  char req[262144];
  char resp[65536];
} es_vm_arena_t;

static es_vm_arena_t *g_arena = NULL;
static B8gEsVm *g_vm = NULL;

static const b8g_lo_info_t g_info = {
  B8G_STEALIFY_ABI_MAGIC,
  B8G_STEALIFY_ABI_VER,
  0x00000001u,
  (uint32_t)sizeof(es_vm_arena_t),
  "ecma-script-vm-eval",
  "oci://stealify/browser-sdk/ecma-script-vm-eval:1.0.0"
};

B8G_STEALIFY_EXPORT const b8g_lo_info_t *b8g_mod_info(void) {
  return &g_info;
}

B8G_STEALIFY_EXPORT int32_t b8g_mod_init(void *arena_ptr, uint64_t arena_bytes) {
  if (!arena_ptr || arena_bytes < sizeof(es_vm_arena_t)) return -1;
  g_arena = (es_vm_arena_t *)arena_ptr;
  g_arena->magic = B8G_STEALIFY_ABI_MAGIC;
  g_arena->status = 0;
  if (g_vm) b8g_es_destroy(g_vm);
  g_vm = b8g_es_create();
  return g_vm ? 0 : -2;
}

B8G_STEALIFY_EXPORT int64_t b8g_mod_step(uint32_t op, uint64_t arg) {
  (void)arg;
  if (!g_arena || !g_vm) return -1;
  if (op == ES_VM_OP_RESET) {
    b8g_es_destroy(g_vm);
    g_vm = b8g_es_create();
    return g_vm ? 0 : -2;
  }
  if (op == ES_VM_OP_EVAL) {
    g_arena->resp[0] = '\0';
    const char *fname = g_arena->filename[0] ? g_arena->filename : "<eval>";
    int rc = b8g_es_eval(g_vm, g_arena->req, fname, g_arena->resp, sizeof(g_arena->resp));
    g_arena->did_print = (uint32_t)(b8g_es_did_print(g_vm) ? 1u : 0u);
    if (rc != 0) {
      const char *err = b8g_es_last_error(g_vm);
      if (err && err[0]) {
        snprintf(g_arena->resp, sizeof(g_arena->resp), "%s", err);
      }
      g_arena->status = (uint32_t)rc;
      g_arena->out_len = (uint32_t)strlen(g_arena->resp);
      return -rc;
    }
    g_arena->status = 0;
    g_arena->out_len = (uint32_t)strlen(g_arena->resp);
    return (int64_t)g_arena->out_len;
  }
  return -3;
}

B8G_STEALIFY_EXPORT void b8g_mod_close(void) {
  if (g_vm) {
    b8g_es_destroy(g_vm);
    g_vm = NULL;
  }
  g_arena = NULL;
}

#ifndef B8G_SHARED
int main(void) {
  static es_vm_arena_t arena;
  memset(&arena, 0, sizeof(arena));
  if (b8g_mod_init(&arena, sizeof(arena)) != 0) return 1;
  snprintf(arena.filename, sizeof(arena.filename), "selftest.js");
  snprintf(arena.req, sizeof(arena.req), "globalThis.lo.runtime");
  int64_t rc = b8g_mod_step(ES_VM_OP_EVAL, 0);
  printf("[ecma-script-vm-eval] rc=%lld out=%s\n", (long long)rc, arena.resp);
  b8g_mod_close();
  return (rc > 0 && strcmp(arena.resp, "ecma-script-vm-eval") == 0) ? 0 : 2;
}
#endif
`;
}

export const ecmaScriptVmEvalBuild = defineBuild({
  name: 'ecma-script-vm-eval',
  lang: 'c11',
  emitSource: emitEcmaScriptVmEvalC11,
  extraIncludeDirs: [HERE],
  extraFlags: ['-D_CRT_SECURE_NO_WARNINGS', '-Wno-unused-function', '-Wno-unused-parameter', '-Wno-sign-compare'],
});

if (import.meta.url === `file:///${process.argv[1]?.replace(/\\/g, '/')}`) {
  runMain(ecmaScriptVmEvalBuild);
}
