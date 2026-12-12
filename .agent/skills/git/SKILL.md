---
name: git
description: Git workflow standards regarding branch naming, commit messages, and commit policies.
---

# Git Workflow Standards

## When to use this skill
- When creating branches.
- When committing code.
- When pushing changes.

## How to use it

### 1. Branch Naming
- Use `feature/<task-id>-<description>` or `fix/<task-id>-<description>`.

### 2. Commit Messages
- Use **Conventional Commits** format: `type(scope): description`.
- Types: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`.
- Example: `feat(auth): implement login handler`.

### 3. Atomic Commits
- Each commit should represent one logical change.

### 4. Safety Rules
- **Never Force Push**: Do not force push to shared branches.
- **Automatic Commits Are Allowed**: Agents may commit task-related changes without separate approval, including when a commit is needed to open a requested PR. Review the staged diff and keep unrelated changes out of the commit.
