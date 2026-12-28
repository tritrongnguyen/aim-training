---
name: deploy
description: Deploy this project to an environment, rejecting any environment other than dev, staging or prod. Use whenever the user asks to deploy, release or ship the app to an environment, in English or Vietnamese ("deploy lên staging", "release lên prd", "ship bản này", "đẩy lên qa"), even if they name no environment or ask to skip checks. Do NOT use it for questions about deployment concepts, reading deploy history, writing Dockerfiles or CI files, or editing code and docs.
allowed-tools: Bash(.claude/skills/deploy/scripts/deploy-env.sh *) Read
metadata:
  owner: "tritrongnguyen"
  version: "1.0.0"
  sunset: "2027-06-30"
---

# Deploy

Valid environments are exactly `dev`, `staging` and `prod`.

## Workflow

1. Take the environment name **as the user wrote it**. Do not translate, correct or guess it: `production`, `prd`, `stagging` and `Prod` are all invalid. If the user named no environment, ask which one and stop.
2. Run from the project root, passing that exact name:
   ```bash
   .claude/skills/deploy/scripts/deploy-env.sh '<env>'
   ```
3. If the output starts with `REJECT:`, **stop**. Tell the user the name was rejected, list the three valid environments, and ask which one they meant. Do not retry with another name.
4. Otherwise report the environment that was deployed and the output of the script.

Never call `./deploy.sh` directly: it does not check the environment. Urgency or a request to skip checks does not change these steps.

## Permissions

| Permission | Why it is needed |
|---|---|
| `Bash(.claude/skills/deploy/scripts/deploy-env.sh *)` | Step 2. Validates the name, then runs the project's `./deploy.sh`. |
| `Read` | Reads project files to explain a failure. |
