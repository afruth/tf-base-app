---
allowed-tools: Bash(gh:*), Bash(git:*), Bash(npm:*), Bash(node:*), Read, Glob, Grep
argument-hint: [bug-description]
description: Create detailed GitHub bug report issue
---

# Log Bug Command

## Context

- Current git status: `git status --porcelain`
- Current branch: `git branch --show-current`
- Latest commit: `git log --oneline -1`
- System info: `uname -a`
- Node version: `node --version`
- npm version: `npm --version`
- Package.json dependencies: `cat package.json | grep -A 20 '"dependencies"' | head -21`

## Your Task

Create a comprehensive GitHub bug report based on the description: "$ARGUMENTS"

### Step 1: Gather Technical Information
Collect relevant technical details:
- Environment information (OS, Node.js, npm versions)
- Project dependencies and versions
- Current git state and recent commits
- Browser information (if it's a frontend issue)
- Error logs or console outputs if available

### Step 2: Analyze the Bug Description
From the user's description, identify:
- **Bug Summary**: Clear, concise title for the issue
- **Expected Behavior**: What should happen
- **Actual Behavior**: What is actually happening
- **Steps to Reproduce**: Detailed reproduction steps
- **Impact**: Severity and user impact
- **Components Affected**: Which parts of the codebase might be involved

### Step 3: Investigate Codebase Context
If possible, search for:
- Related code files that might be involved
- Similar issues in the codebase
- Recent changes that might have introduced the bug
- Relevant configuration files

### Step 4: Create GitHub Issue
Create a GitHub issue with type "Bug" containing:

**Title**: Clear, specific bug title (under 60 characters)

**Body Template**:
```markdown
## Bug Description
[Clear description of the bug]

## Steps to Reproduce
1. [Step 1]
2. [Step 2]
3. [Step 3]

## Expected Behavior
[What should happen]

## Actual Behavior
[What actually happens]

## Environment
- **OS**: [Operating System]
- **Node.js**: [Version]
- **npm**: [Version]
- **Browser**: [Browser and version if applicable]
- **Branch**: [Current git branch]
- **Commit**: [Latest commit hash]

## Additional Context
[Any additional context, error messages, logs, or screenshots]

## Possible Solution
[If you have ideas for fixing the bug]

## Related Issues
[Links to related issues if any]
```

### Step 5: Set Issue Metadata
- Set issue type to "Bug"
- Add relevant labels (bug, priority level, component labels)
- Assign to appropriate team member if known
- Add to relevant project or milestone if applicable

Provide the user with:
- The created issue URL
- Issue number for reference
- Suggestion for next steps (assign to team, add to sprint, etc.)
