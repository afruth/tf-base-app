---
allowed-tools: Bash(gh:*), Bash(git:*)
argument-hint: [issue-number]
description: Get GitHub issue, create branch, and assign to afruth
---

# Work on Issue Command

Replace $1 with the issue number you want to work on.

## Context

- Current git status: `git status --porcelain`
- Current branch: `git branch --show-current`
- Issue details: `gh issue view $1 --json title,body,assignees,state,number`

## Your Task

Based on the issue #$1:

1. **Fetch the latest changes from main branch**
   - Switch to main branch if not already there
   - Pull latest changes from origin/main

2. **Create a feature branch**
   - Create a new branch with format: `feature/issue-$1-brief-description`
   - Use a brief, kebab-case description based on the issue title
   - Switch to the new branch

3. **Assign the issue**
   - Assign the issue to user `afruth` using GitHub CLI
   - Add any relevant labels if the issue doesn't have them

4. **Set up the work environment**
   - Display the issue title and description for context
   - Show the current branch status
   - Provide a brief summary of next steps for working on this issue

5. **Stop after setting up the branch and assignment**
   - Do not make any code changes or commits yet

Handle any errors gracefully:
- If the issue doesn't exist, inform the user
- If the branch already exists, ask if they want to switch to it or create a new one
- If there are uncommitted changes, stash them before switching branches
