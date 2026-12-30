---
name: approved
description: Close the finished step - update progress.md, commit and push
argument-hint: "[what you decided]"
disable-model-invocation: true
---

The person has approved the step that was just shown. They added: $ARGUMENTS

1. Run `node test/day1.test.js` and `dotnet build --nologo -v q`. If one fails, say so and stop.
2. Update `progress.md`: the next step, what was decided and by whom, known faults, what was tried and didn't work.
3. Look through `git status` and the changes. Nothing real goes into the public repository: no names, addresses, passwords or pictures of real systems. If you find something, stop and show it.
4. Commit with "Step 3: ..." as the message, with the right number, and push.
5. Ask the person to type `/clear` and then `/next-step`.
