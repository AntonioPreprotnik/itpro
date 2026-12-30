---
name: next-step
description: Build the next step, check it, and stop for approval
argument-hint: "[number of the step]"
disable-model-invocation: true
---

Work on step $ARGUMENTS of section 9 in `instructions.md`. Without a number: the one that `progress.md` names as next.

1. If `progress.md` or sections 1 and 3 of `instructions.md` are not in this conversation yet, read them.
2. Read the text of the step, and only the sections it needs.
3. Show the plan and wait until the person agrees.
4. Build and check it as section 3 says.
5. Say what works, what doesn't, and what the person has to decide. Then stop. No commit: that is what `/approved` is for.
