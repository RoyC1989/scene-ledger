# Benchmark data schema (values are NOT in git)

The locked numbers file is JSON. It is never committed: it is stored as the
GitHub Actions secret `SCENE_LEDGER_DATA` and encrypted at deploy time.
Locally it may exist only as `data/benchmarks.local.json` (git-ignored) while
being written, and is deleted after the secret is set.

Shape (all values come from SRD 2.0; page numbers are PDF pages). The TypeScript
type is `LockedData` in `src/core/locked.ts`; keep the two in step:

```jsonc
{
  "source": "Daggerheart SRD 2.0 (2026-08-25)",
  "tiers": {
    "1": {
      "levels": [1, 1],                              // tier sections
      "adversary": {                                 // p.95
        "attackModifier": 0,
        "damageDice": { "low": "XdY+Z", "high": "XdY+Z" },
        "difficulty": 0,
        "thresholds": { "major": 0, "severe": 0 }
      },
      "environment": {                               // p.159
        "damageDice": { "low": "XdY+Z", "high": "XdY+Z" },
        "difficulty": 0
      }
    }
    // "2", "3", "4" the same
  },
  "fear": {
    "max": 0,                                        // p.87
    "budgetBySceneType": {                           // p.88
      "incidental": [0, 0], "minor": [0, 0], "standard": [0, 0],
      "major": [0, 0], "climactic": [0, 0]
    }
  },
  "dynamicCountdown": {                              // p.91, ticks per outcome
    "progress":    { "critical": 0, "successHope": 0, "successFear": 0, "failureHope": 0, "failureFear": 0 },
    "consequence": { "critical": 0, "successHope": 0, "successFear": 0, "failureHope": 0, "failureFear": 0 }
  },
  "damageToHp": {                                    // p.50, Hit Points marked per hit
    "belowMajor": 0, "major": 0, "severe": 0
  }
}
```

Encrypted file published on the site (`locked.json`):

```jsonc
{ "v": 1, "kdf": "PBKDF2-SHA256", "iterations": 600000, "salt": "<base64>", "iv": "<base64>", "ciphertext": "<base64 AES-256-GCM>" }
```
