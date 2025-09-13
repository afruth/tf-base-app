---
allowed-tools: Bash(git:*), Bash(gh:*)
description: Prepare and create pull request from current work
---

# Prepare Pull Request Command

## Context

- Current git status: `git status --porcelain`
- Current branch: `git branch --show-current`
- Branch tracking info: `git branch -vv`
- Unstaged changes: `git diff --name-only`
- Staged changes: `git diff --cached --name-only`
- Recent commits on current branch: `git log --oneline -5`
- Commits ahead of main: `git rev-list --count HEAD ^main 2>/dev/null || echo "0"`

## Your Task

Prepare and create a pull request following this workflow:

1. **Branch Management**
   - If no branch exists or we're on main, create a new feature branch from latest main
   - Ensure we're working on a proper feature branch (not main)
   - Pull latest changes from main and rebase if necessary

2. **Stage and Commit Changes**
   - Add all relevant changes to staging area
   - Create a descriptive commit message based on the changes
   - Follow the project's commit message format from CLAUDE.md
   - Include the standard footer: "🤖 Generated with [Claude Code](https://claude.ai/code)"

3. **Push and Create PR**
   - Push the branch to origin with upstream tracking
   - Create a pull request using GitHub CLI with:
     - Descriptive title based on the changes
     - Comprehensive body including:
       - Summary of changes (bullet points)
       - Test plan or testing notes
       - Any breaking changes or migration notes
       - Links to related issues if applicable
   - Set main as the base branch

4. **Final Steps**
   - Display the PR URL for easy access
   - Show a summary of what was accomplished
   - Provide next steps (review process, etc.)

Handle edge cases:
- If there are no changes to commit, inform the user
- If already on main branch, create a new feature branch first
- If there are conflicts during rebase, guide the user through resolution
- If PR creation fails, provide troubleshooting steps
