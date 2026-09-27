# context-budget

Allocate a fixed context window across named plan sections. Each section declares a weight plus minimum and maximum token counts; the planner fills minimums first and distributes the rest proportionally.

```ini
[system]
weight = 2
min = 512
max = 2048

[webhook payload]
weight = 3
min = 256
max = 4096
```

Run:

```sh
npm run plan -- plan.ini --window 8192
```

The output is a table of section token counts, reserved tokens, and unallocated headroom. Tests run with `npm test`.
